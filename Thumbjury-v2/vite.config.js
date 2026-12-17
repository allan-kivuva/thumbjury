import { defineConfig, loadEnv } from "vite";
import feed from "./api/feed.js";
import thumbnail from "./api/thumbnail.js";
function serve(server) {
  const localKey = loadEnv(
    server.config.mode,
    process.cwd(),
    "YOUTUBE_",
  ).YOUTUBE_API_KEY;
  if (!process.env.YOUTUBE_API_KEY && localKey) process.env.YOUTUBE_API_KEY = localKey;
  for (const [path, handler] of [["/api/feed", feed], ["/api/thumbnail", thumbnail]]) server.middlewares.use(path, (req, res) => {
    req.query = Object.fromEntries(
      new URL(req.url, "http://localhost").searchParams,
    );
    res.status = (n) => {
      res.statusCode = n;
      return res;
    };
    res.json = (obj) => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(obj));
    };
    return handler(req, res);
  });
}
export default defineConfig({
  plugins: [
    {
      name: "local-feed",
      configureServer: serve,
      configurePreviewServer: serve,
    },
  ],
});
