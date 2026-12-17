import { markets, topics } from "../markets.js";
import { realVideos } from "../real-videos.js";

function lengthText(s) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s);
  if (!m) return "";
  const [, h, min = "0", sec = "0"] = m;
  return (h ? h + ":" + min.padStart(2, "0") : min) + ":" + sec.padStart(2, "0");
}
export function channelFilter(raw) {
  if (typeof raw !== "string" || raw.length > 200) return null;
  let value = raw.trim();
  if (/^(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\//i.test(value)) {
    try {
      const u = new URL(value.startsWith("http") ? value : "https://" + value);
      const parts = u.pathname.split("/").filter(Boolean).map(decodeURIComponent);
      value = parts[0] === "channel" ? parts[1] : parts[0];
    } catch { return null; }
  }
  if (/^UC[A-Za-z0-9_-]{22}$/.test(value)) return { id: value };
  if (typeof value !== "string") return null;
  value = value.replace(/^@/, "");
  if (!/^[\p{L}\p{M}\p{N}_.·-]{3,100}$/u.test(value)) return null;
  return { forHandle: "@" + value };
}

export default async function feed(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  res.setHeader("Cache-Control", "no-store");
  const region = req.query.region || "US";
  const topic = req.query.topic || "popular";
  const action = req.query.action || "feed";
  const q = req.query.q;
  if (typeof region !== "string" || !Object.hasOwn(markets, region)) return res.status(400).json({ error: "Choose a supported region." });
  if (typeof topic !== "string" || !Object.hasOwn(topics, topic)) return res.status(400).json({ error: "Choose a supported topic." });
  if (!["feed", "channel", "search"].includes(action)) return res.status(400).json({ error: "Unknown request." });
  const channelQuery = action === "channel" ? channelFilter(req.query.handle) : null;
  if (action === "channel" && !channelQuery) return res.status(400).json({ error: "Enter a valid YouTube handle, channel URL or channel ID." });
  if (action === "search" && (typeof q !== "string" || !q.trim() || q.length > 100)) return res.status(400).json({ error: "Search for a topic using 1–100 characters." });
  const key = process.env.YOUTUBE_API_KEY?.trim();
  if (!key || key === "undefined") {
    if (action !== "feed") return res.status(503).json({ error: "Live lookup is unavailable. The site owner needs to configure the YouTube API key." });
    return res.json({ mode: "curated", videos: realVideos });
  }
  async function get(endpoint, params) {
    const u = new URL("https://www.googleapis.com/youtube/v3/" + endpoint);
    u.search = new URLSearchParams(params);
    const r = await fetch(u, { headers: { "X-Goog-Api-Key": key }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) {
      const problem = await r.json().catch(() => ({}));
      const reason = problem.error?.errors?.[0]?.reason;
      throw Error(["quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded"].includes(reason) || r.status === 429 ? "quota" : "unavailable");
    }
    return (await r.json()).items || [];
  }
  async function videos(filter, knownChannel) {
    const items = await get("videos", {
      part: "snippet,statistics,contentDetails", ...filter,
      fields: "items(id,snippet(title,channelId,channelTitle,thumbnails,publishedAt),statistics/viewCount,contentDetails/duration)"
    });
    const candidates = items.filter(v => v.snippet?.thumbnails?.medium);
    if (!candidates.length) return [];
    const channelIds = [...new Set(candidates.map(v => v.snippet.channelId))];
    const channels = knownChannel ? [knownChannel] : await get("channels", {
      part: "snippet", id: channelIds.join(","), maxResults: 50,
      fields: "items(id,snippet/thumbnails/default/url)"
    }).catch(() => []);
    const avatars = new Map(channels.map(c => [c.id, c.snippet.thumbnails?.default?.url]));
    return candidates.map(({id, snippet: s, statistics, contentDetails}) => ({
      id, title: s.title, channel: s.channelTitle, avatar: avatars.get(s.channelId),
      image: (s.thumbnails.maxres || s.thumbnails.high || s.thumbnails.medium).url,
      date: s.publishedAt, views: statistics?.viewCount ?? null, duration: lengthText(contentDetails?.duration)
    }));
  }
  function cache(seconds) {
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=" + seconds + ", stale-while-revalidate=120");
  }
  try {
    if (action === "channel") {
      const [c] = await get("channels", {
        part: "snippet,contentDetails,statistics", ...channelQuery,
        fields: "items(id,snippet(title,customUrl,thumbnails),contentDetails/relatedPlaylists/uploads,statistics(subscriberCount,hiddenSubscriberCount,videoCount))"
      });
      if (!c) return res.status(404).json({ error: "That channel wasn't found. Check the handle and try again." });
      const playlistId = c.contentDetails?.relatedPlaylists?.uploads;
      const uploads = playlistId ? await get("playlistItems", {
        part: "contentDetails", playlistId, maxResults: 30, fields: "items(contentDetails/videoId)"
      }) : [];
      const ids = uploads.map(x => x.contentDetails?.videoId).filter(Boolean);
      const items = ids.length ? await videos({ id: ids.join(",") }, c) : [];
      const channel = {
        id: c.id, name: c.snippet.title, handle: c.snippet.customUrl,
        avatar: c.snippet.thumbnails?.medium?.url || c.snippet.thumbnails?.default?.url,
        subscribers: c.statistics?.hiddenSubscriberCount ? null : c.statistics?.subscriberCount,
        videoCount: c.statistics?.videoCount
      };
      cache(1800);
      return res.json({ mode: "live", channel, videos: items, updated: Date.now() });
    }
    let filter = { regionCode: region, chart: "mostPopular", maxResults: 50 };
    if (topic !== "popular" || action === "search") {
      const found = await get("search", {
        part: "snippet", type: "video", q: action === "search" ? q.trim() : topics[topic],
        regionCode: region, maxResults: 36, fields: "items(id/videoId)"
      });
      const ids = found.map(x => x.id?.videoId).filter(Boolean);
      if (!ids.length) return res.status(404).json({ error: "No videos found. Try another search." });
      filter = { id: ids.join(",") };
    }
    const items = await videos(filter);
    if (!items.length) return res.status(404).json({ error: "No public videos found." });
    cache(action === "search" || topic !== "popular" ? 21600 : 1800);
    return res.json({ mode: "live", region, topic, videos: items, updated: Date.now() });
  } catch (e) {
    if (e.message === "quota") return res.status(429).json({ error: "YouTube quota reached. Try again later." });
    return res.status(503).json({ error: "Couldn’t load YouTube videos. Check the server key and quota, or try again." });
  }
}
