# Thumbjury

A simple YouTube thumbnail simulator. Upload or paste an image, see it beside **real public YouTube thumbnails**, edit its title, views and duration, and test it on desktop or mobile in light or dark mode. No database, visitor accounts, paid AI service or uploaded image storage is required.

## Run in VS Code (Windows / macOS / Linux)

1. Install Node.js 22 or 24 from https://nodejs.org/.
2. Extract the ZIP and open the extracted folder in VS Code (the folder with package.json).
3. Open Terminal > New Terminal and run:

   ```sh
   npm ci
   npm run dev
   ```

4. Open the localhost address printed in the terminal (normally http://localhost:5173).
5. The curated feed already shows real YouTube videos and needs no API key. For live data, make a file called .env.local in the project root and add:

   ```env
   YOUTUBE_API_KEY=your_new_key_here
   ```

   Restart the development server after editing the file. Do not put the key in browser code or commit .env.local.

## Deploy on Vercel

1. Extract the ZIP and upload its contents to a GitHub repository. Include the api and public folders, package.json, package-lock.json, real-videos.js, markets.js and all other source files.
2. In [Google Cloud](https://console.cloud.google.com/apis/library/youtube.googleapis.com), enable YouTube Data API v3. On [Credentials](https://console.cloud.google.com/apis/credentials), create a fresh API key and restrict API access to YouTube Data API v3. Replace the old exposed key. The app requests data server-side, so browser HTTP-referrer restrictions will not work.
3. Import the repository at [Vercel](https://vercel.com/new). Select Vite and the root containing package.json. Add a server environment variable called YOUTUBE_API_KEY for Production (and Preview if you use it). Do not use a VITE_ prefix. Deploy.
4. Test /api/feed?region=KE&topic=popular. The JSON should have mode:"live" and a videos array. On the site, find a public channel via @handle. If you change environment variables, redeploy.
5. The architecture needs no paid database or AI API. Google's and Vercel's usage limits and plan terms still apply. Monitor quota in Google Cloud and usage in Vercel. For high-traffic deployments consider rate limits for /api/feed, especially search requests. Verify your Vercel plan permits your intended use.

## Preview features

- The title is optional. Thumbjury uses the uploaded filename, cleaned up, if it is descriptive; otherwise it uses "Your next video". Edit or leave the title blank. The app does not generate metadata from image content.
- Enter a public @handle, channel URL or UC channel ID and press Find channel. The server fetches the real channel name, avatar, public subscriber count and up to 30 recent public uploads. The preview uses the imported name and avatar. Select another region to return to the broader feed, or choose My channel uploads to compare with past uploads.
- Choose a country or topic, search other public videos by niche, or use your title as a search query. Shuffle moves the preview and reorders the displayed pool locally without spending API quota.
- Without a working API key or if quota is exhausted, the curated feed uses real public watch links with thumbnails served by YouTube, not generated images. This is a selected collection, not live recommendations. It does not invent competitor views or durations. Individual remote images can become unavailable if a video is removed. If a visitor’s browser cannot reach YouTube’s thumbnail CDN, a fixed-host server relay retrieves the same public image; this can consume Vercel bandwidth.
- Popular charts use videos.list; topic/search use search.list followed by videos.list; channel profiles and uploads use channels.list and playlistItems.list. The app requests edge caching (30 minutes for popular/channel, six hours for topic/search). Personal Home recommendations aren't provided by the public API.
- The thumbnail score is an independent image-based check (contrast, concentration and density of detail, timestamp area and framing). It cannot predict CTR, assess the quality of an idea, or read thumbnail text. Use actual YouTube Studio analytics to judge performance.
- Thumbnail images and manual edits stay on the visitor's device. Channel handles and search queries are sent to the server/YouTube API Services; Google delivers the public images.
- The app uses the original smiling judge mascot in public/judge.webp. The alternate play-button logo in artwork is a private concept, not displayed.

## Test

Run `npm test` and `npm run build`. The tests cover the fallback, channel handles, search, API response formatting and scoring. The live endpoint was also tested against YouTube using a real key at development time; credentials are never shipped in the ZIP.
