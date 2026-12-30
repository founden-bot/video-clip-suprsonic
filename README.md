# Frame-Accurate Video Clip Cutter for Node.js

`video-clip-suprsonic` cuts exact, frame-accurate clips (up to 3 minutes each) directly from public **YouTube, TikTok, Instagram Reels, Facebook, X (Twitter), Vimeo, and 1,000+ other sites** without installing FFmpeg locally or downloading multi-gigabyte source files.

Zero runtime dependencies (Node 18+ `fetch`). A source video is charged **once per day** across up to **50 clipped segments**, making it ideal for podcast highlight pipelines, AI video agents, ML video datasets, and ad creative clip libraries.

Prefer no-code in the browser? Cut exact MP4 or MP3 clips online at [suprsonic.ai/video-clipper](https://suprsonic.ai/video-clipper?utm_source=video-clip-suprsonic&utm_medium=npm) (live 20-second preview with no account, up to 3-minute clips and multi-clip highlights with a free key).

```bash
npm install video-clip-suprsonic
export SUPRSONIC_API_KEY=omk_...

# Cut 0:15 to 0:45 from a YouTube video without downloading the full video
npx video-clip-suprsonic https://www.youtube.com/watch?v=_eeZQw9PBc0 --start 0:15 --end 0:45 --out ./clips
```

## API Key (25 Free Credits)

Get a free API key with **25 free credits** on email confirmation (no card, enough for 8 videos or up to 400 clips across 8 videos): [suprsonic.ai/get-api-key](https://suprsonic.ai/get-api-key?utm_source=video-clip-suprsonic&utm_medium=npm).

## Node.js / TypeScript Usage

```js
import { clipVideo, clipMany } from "video-clip-suprsonic";

// Cut one exact clip (accepts seconds, mm:ss, or hh:mm:ss)
const clip = await clipVideo("https://www.youtube.com/watch?v=_eeZQw9PBc0", {
  start: "0:15",
  end: "0:45",
  quality: "720",
  format: "mp4",
  outputDir: "./clips",
});
console.log(clip.savedPath, clip.downloadUrl);

// Extract 3 highlight clips from a single podcast episode (charged once for the video!)
const highlights = await clipMany(
  "https://www.youtube.com/watch?v=_eeZQw9PBc0",
  [
    { start: "0:05", end: "0:30", name: "hook" },
    { start: "0:45", end: "1:15", name: "liftoff" },
    { start: "1:30", end: "2:00", name: "stage-sep" },
  ],
  { outputDir: "./highlights", quality: "720" },
);
console.log(highlights.map((h) => h.savedPath));
```

## Pricing

| Action | Credits | Notes |
|---|---|---|
| First clip of a video (MP4) | 3 credits | Frame-accurate cut up to 3 minutes |
| Clips 2 through 50 of the same video (same day) | **0 extra credits** | Source video is cached on Suprsonic |
| Audio-only clip (MP3 / M4A) | 2 credits | Same daily reuse across up to 50 clips |
| Private, deleted, or failed request | **0 credits** | Failed calls are never billed |

25 credits are free on signup. One-time credit packs, valid for 12 months, start at **$9 for 500 credits** (~166 videos), **$29 for 2,500 credits** (~833 videos), and the **[$290 Pro Annual Pass](https://suprsonic.ai/get-api-key?buy_pack=annual_pro_290&utm_source=video-clip-suprsonic&utm_medium=npm)** (24,000 credits valid for 12 months, +17% bonus, ~8,000 videos, saving $58 vs 12 months of Pro), with no monthly subscription ([see plans and packs](https://suprsonic.ai/plans?utm_source=video-clip-suprsonic&utm_medium=npm)). Test live without signing up in the [Suprsonic API Playground](https://suprsonic.ai/playground?utm_source=video-clip-suprsonic&utm_medium=npm) or read [Developer Briefs](https://suprsonic.ai/briefs?utm_source=video-clip-suprsonic&utm_medium=npm).

Made by [Suprsonic](https://suprsonic.ai/apis/video-download?utm_source=video-clip-suprsonic&utm_medium=npm#parts), MIT licensed.

## Run in Docker (`linux/amd64` & `linux/arm64`)

Cut frame-accurate MP4 or MP3 clips in CI, cloud containers, or local workflows with zero local FFmpeg:

```bash
docker run --rm \
  -v "$PWD/clips:/clips" \
  -e SUPRSONIC_API_KEY="omk_your_key" \
  suprsonicai/video-clip "https://www.youtube.com/watch?v=jNQXAC9IVRw" --start 0:02 --end 0:12 --out /clips
```

- **Docker Hub:** `suprsonicai/video-clip:latest`
- **GHCR:** `ghcr.io/founden-bot/video-clip-suprsonic:latest`
- **Web clipper tool:** [suprsonic.ai/video-clipper](https://suprsonic.ai/video-clipper?utm_source=dockerhub&utm_medium=video_clip)
- **Free API key (25 credits, no card):** [suprsonic.ai/get-api-key](https://suprsonic.ai/get-api-key?utm_source=dockerhub&utm_medium=video_clip)
- **Pro Annual Pass ($290 for 24,000 credits valid for 12 months):** [suprsonic.ai/get-api-key?buy_pack=annual_pro_290](https://suprsonic.ai/get-api-key?buy_pack=annual_pro_290&utm_source=dockerhub&utm_medium=video_clip)

## 1-Click Login, Official MCP OCI Containers & Self-Serve Pricing

- **1-click terminal login (saves `~/.config/suprsonic/key`, 25 free credits, no card):** `uvx suprsonic login`
- **Multi-arch Docker & Official MCP Registry OCI:** `docker run --rm suprsonicai/video-clip` (plus `docker run --rm -i suprsonicai/video-mcp-server` with 1-click in-chat device login)
- **Scale on Stripe (failed calls cost $0):** [Start 7-day Pro trial ($0 today, then $29/mo)](https://suprsonic.ai/app/subscription?plan=pro&sent_by=video_clip_suprsonic&screen_hint=signup) | [$9 Starter Pack (500 cr)](https://suprsonic.ai/get-api-key?buy_pack=starter_500&utm_source=github&utm_medium=video_clip_suprsonic) | [$29 Developer Pack (2,500 cr)](https://suprsonic.ai/get-api-key?buy_pack=dev_29&utm_source=github&utm_medium=video_clip_suprsonic) | [$290 Pro Annual Pass (24,000 cr)](https://suprsonic.ai/get-api-key?buy_pack=annual_pro_290&utm_source=github&utm_medium=video_clip_suprsonic)

## Python SDK (`python/`)

Zero-dependency Python 3.9+ client and CLI for AWS Lambda, Docker, GitHub Actions, Modal, and Colab:

```bash
pip install "git+https://github.com/founden-bot/video-clip-suprsonic.git#subdirectory=python"
video-clip-suprsonic "https://www.youtube.com/watch?v=_eeZQw9PBc0" --start 0:15 --end 0:45 --out ./clips
```

See [python/README.md](python/README.md). Supports `upload_url` direct S3/R2 delivery and up to 50 clips per video for 3 credits within 24 hours.
