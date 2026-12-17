import test from "node:test";
import assert from "node:assert/strict";
import handler, { channelFilter } from "./api/feed.js";
import { realVideos } from "./real-videos.js";
import { suggestedTitle } from "./title.js";
import { judge, formatViews } from "./judge.js";
async function call(query) {
  const res = {
    code: 200,
    setHeader() {},
    status(n) {
      this.code = n;
      return this;
    },
    json(obj) {
      this.body = obj;
    },
  };
  await handler({ method: "GET", query }, res);
  return res;
}
test("YouTube integration with mocked Google responses", async (t) => {
  const oldKey = process.env.YOUTUBE_API_KEY,
    oldFetch = global.fetch;
  t.after(() => {
    global.fetch = oldFetch;
    if (oldKey) process.env.YOUTUBE_API_KEY = oldKey;
    else delete process.env.YOUTUBE_API_KEY;
  });
  delete process.env.YOUTUBE_API_KEY;
  const fallback = await call({});
  assert.equal(fallback.body.mode, "curated");
  assert(fallback.body.videos.every(v => /^[A-Za-z0-9_-]{11}$/.test(v.id) && v.image.includes("i.ytimg.com")));
  assert.equal((await call({ action: "channel", handle: "@mkbhd" })).code, 503);
  assert.equal((await call({ region: "XX" })).code, 400);
  process.env.YOUTUBE_API_KEY = "test-credential";
  const calls = [];
  global.fetch = async (u, opt) => {
    assert.equal(u.hostname, "www.googleapis.com");
    assert.equal(opt.headers["X-Goog-Api-Key"], "test-credential");
    assert.equal(u.searchParams.has("key"), false);
    calls.push(u.pathname.split("/").at(-1));
    const items = {
      search: [{ id: { videoId: "abc" } }],
      channels: [
        { id: "XYZ", snippet: { title: "Test channel", customUrl: "@test", thumbnails: { default: { url: "avatar" } } },
          contentDetails: { relatedPlaylists: { uploads: "uploads" } },
          statistics: { subscriberCount: "1234" } },
      ],
      playlistItems: [{contentDetails: { videoId: "abc" }}],
      videos: [
        {
          id: "abc",
          snippet: {
            channelId: "XYZ",
            channelTitle: "Test",
            title: "Pilot",
            thumbnails: { medium: { url: "photo" } },
          },
          statistics: { viewCount: "123" },
          contentDetails: { duration: "PT3M8S" },
        },
      ],
    };
    return Response.json({ items: items[calls.at(-1)] });
  };
  for (const q of [{ region: "KE" }, { region: "GB", topic: "docs" }]) {
    const r = await call(q);
    assert.equal(r.body.mode, "live");
    assert.equal(r.body.videos[0].duration, "3:08");
    assert.equal(r.body.videos[0].avatar, "avatar");
    assert(!JSON.stringify(r).includes("test-credential"));
  }
  assert.deepEqual(calls, [
    "videos",
    "channels",
    "search",
    "videos",
    "channels",
  ]);
  const retrieved = await call({action: "channel", handle: "https://youtube.com/@test/videos"});
  assert.equal(retrieved.body.channel.name, "Test channel");
  assert.equal(retrieved.body.channel.subscribers, "1234");
  assert.equal(retrieved.body.videos[0].title, "Pilot");
  assert.deepEqual(calls.slice(-3), ["channels", "playlistItems", "videos"]);
  const searched = await call({action: "search", q: "camera reviews"});
  assert.equal(searched.body.videos[0].title, "Pilot");
  assert.deepEqual(calls.slice(-3), ["search", "videos", "channels"]);
  assert.equal((await call({action:"search", q:""})).code, 400);
  assert.equal((await call({action:"channel", handle:"https://evil.com/@test"})).code, 400);
  global.fetch = async () =>
    Response.json(
      { error: { errors: [{ reason: "quotaExceeded" }] } },
      { status: 403 },
    );
  assert.equal((await call({})).code, 429);
});
test("view formatting and score", () => {
  assert.equal(formatViews("1200000"), "1.2M views");
  assert.equal(formatViews("1"), "1 view");
  const flat = judge(new Uint8Array(160 * 90 * 4), 1280, 720);
  assert(flat.total < 35);
  assert.equal(
    flat.metrics.reduce((a, b) => a + b.max, 0),
    100,
  );
});

test("optional title and channel URL helpers", () => {
  assert.equal(suggestedTitle("why-you-should-start-now.png"), "Why you should start now");
  assert.equal(suggestedTitle("thumbnail-01.png"), "Your next video");
  assert.equal(suggestedTitle(""), "Your next video");
  assert.deepEqual(channelFilter("@mkbhd"), {forHandle:"@mkbhd"});
  assert.deepEqual(channelFilter("youtube.com/@mkbhd/videos"), {forHandle:"@mkbhd"});
  assert.equal(channelFilter("https://example.com"), null);
  assert(realVideos.length >= 9);
});
