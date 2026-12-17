// Fixed-host relay for public thumbnails when a visitor cannot reach YouTube's CDN.
// Never accepts a target URL or forwards credentials.
export default async function thumbnail(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const id = req.query?.id;
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{11}$/.test(id)) {
    return res.status(400).json({error: "Invalid video ID."});
  }
  try {
    const url = "https://i.ytimg.com/vi/" + id + "/mqdefault.jpg";
    const upstream = await fetch(url, {signal: AbortSignal.timeout(7000), redirect: "error"});
    if (!upstream.ok || !upstream.headers.get("content-type")?.startsWith("image/jpeg")) {
      return res.status(404).end();
    }
    const bytes = Buffer.from(await upstream.arrayBuffer());
    if (bytes.length > 400_000) return res.status(502).end();
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return res.end(bytes);
  } catch {
    return res.status(503).end();
  }
}
