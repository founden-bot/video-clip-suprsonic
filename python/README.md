# video-clip-suprsonic (Python)

Cut exact, frame-accurate MP4, MP3, or M4A clips (up to 3 minutes each) directly from public **YouTube, TikTok, Instagram Reels, Facebook, X (Twitter), and 1,000+ sites** from Python without installing FFmpeg, managing proxies, or hitting cloud-IP bot walls.

Zero runtime dependencies (Python 3.9+ stdlib only). Works on AWS Lambda, Docker, GitHub Actions, Render, Modal, and Colab.

**Key economics for clipping pipelines:** Once a video is charged (**3 credits** for MP4, **2 credits** for MP3/M4A), **clips 2 through 50 from that same video at the same quality and format within 24 hours cost 0 extra credits**.

## Install

```bash
pip install video-clip-suprsonic
```

Get a free API key with **25 free credits** (no card needed, enough for 8 source videos or up to 400 clips): [suprsonic.ai/get-api-key](https://suprsonic.ai/get-api-key?utm_source=video-clip-suprsonic&utm_medium=pypi).

## CLI Quickstart

```bash
export SUPRSONIC_API_KEY="omk_..."

# Cut 0:15 to 0:45 from a YouTube video and save to ./clips
video-clip-suprsonic "https://www.youtube.com/watch?v=_eeZQw9PBc0" --start 0:15 --end 0:45 --out ./clips

# Push a clip straight to your S3 or Cloudflare R2 presigned PUT URL (zero server egress)
video-clip-suprsonic "https://www.youtube.com/watch?v=_eeZQw9PBc0" --start 1:00 --end 1:30 --upload-url "$S3_PRESIGNED_PUT_URL"
```

## Python SDK

```python
from video_clip_suprsonic import clip_video, clip_many

# Cut one exact frame-accurate clip
clip = clip_video(
    "https://www.youtube.com/watch?v=_eeZQw9PBc0",
    start="0:15",
    end="0:45",
    quality="720",
    format="mp4",
    output_dir="./clips",
)
print(clip["saved_path"], clip["download_url"], clip["credits_used"])

# Extract multiple highlights from one podcast or talk (charged once for up to 50 clips in 24h)
highlights = clip_many(
    "https://www.youtube.com/watch?v=_eeZQw9PBc0",
    [
        {"start": "0:05", "end": "0:30", "name": "hook"},
        {"start": "0:45", "end": "1:15", "name": "demo"},
        {"start": "1:30", "end": "2:00", "name": "takeaway"},
    ],
    output_dir="./highlights",
    quality="1080",
)
```

## Direct S3 / Cloudflare R2 Upload and Webhooks

Pass `upload_url` (any presigned PUT URL for S3, Cloudflare R2, GCS, Backblaze B2, or Azure SAS) and optional `webhook_url` so Suprsonic delivers the clip straight into your bucket without passing bytes through your server:

```python
job = clip_video(
    "https://www.youtube.com/watch?v=_eeZQw9PBc0",
    start=15,
    end=45,
    upload_url=presigned_s3_put_url,
    webhook_url="https://api.example.com/webhooks/clip-ready",
)
print(job["job_id"])
```

## Pricing

| Action | Credits | Notes |
|---|---|---|
| First clip of a video (MP4) | 3 credits | Frame-accurate cut up to 180 seconds |
| Clips 2 to 50 of the same video (within 24h) | **0 extra credits** | Same quality and format reused |
| Audio-only clip (MP3 / M4A) | 2 credits | Up to 50 clips from one source in 24h |
| Private, deleted, or failed request | **0 credits** | Failed calls are never charged |

- **25 free credits** on signup (no card): [Get API Key](https://suprsonic.ai/get-api-key?utm_source=video-clip-suprsonic&utm_medium=pypi)
- **Starter Pack ($9 once, 500 credits, valid 12 months):** ~166 source videos (up to 8,300 clips) -> [Buy $9 Starter Pack](https://suprsonic.ai/get-api-key?buy_pack=starter_500&utm_source=video-clip-suprsonic&utm_medium=pypi)
- **Builder Pack ($25 once, 2,000 credits, valid 12 months):** ~666 source videos -> [Buy $25 Builder Pack](https://suprsonic.ai/get-api-key?buy_pack=builder_2000&utm_source=video-clip-suprsonic&utm_medium=pypi)
- **Pro Plan ($29/mo, 2,000 credits/mo, 7-day free trial):** [See all plans](https://suprsonic.ai/plans?plan=pro&utm_source=video-clip-suprsonic&utm_medium=pypi)

Also available for Node.js (`npm install video-clip-suprsonic`), in the browser at [suprsonic.ai/video-clipper](https://suprsonic.ai/video-clipper?utm_source=video-clip-suprsonic&utm_medium=pypi), and via Hosted Video MCP (`https://suprsonic.ai/v1/mcp/video`).

MIT licensed. Made by [Suprsonic](https://suprsonic.ai/apis/video-download?utm_source=video-clip-suprsonic&utm_medium=pypi).
