from __future__ import annotations

import argparse
import json
import sys

from .client import SuprsonicClipError, clip_video


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="video-clip-suprsonic",
        description="Cut frame-accurate clips from YouTube, TikTok, Instagram, Facebook & X without FFmpeg.",
    )
    parser.add_argument("url", help="Public video URL")
    parser.add_argument("--start", required=True, help="Start time (seconds, mm:ss, or hh:mm:ss)")
    parser.add_argument("--end", required=True, help="End time (seconds, mm:ss, or hh:mm:ss, max 180s span)")
    parser.add_argument("--quality", default="720", choices=["360", "480", "720", "1080", "best"])
    parser.add_argument("--format", default="mp4", choices=["mp4", "mp3", "m4a"])
    parser.add_argument("--out", default=None, help="Directory to save the clip file")
    parser.add_argument("--name", default=None, help="Output filename inside --out")
    parser.add_argument("--upload-url", default=None, help="Presigned S3/R2/GCS PUT URL for direct delivery")
    parser.add_argument("--webhook-url", default=None, help="HTTPS webhook URL for async completion")
    parser.add_argument("--api-key", default=None, help="Suprsonic API key (defaults to SUPRSONIC_API_KEY)")
    args = parser.parse_args(argv)

    try:
        result = clip_video(
            args.url,
            start=args.start,
            end=args.end,
            quality=args.quality,
            format=args.format,
            api_key=args.api_key,
            output_dir=args.out,
            filename=args.name,
            upload_url=args.upload_url,
            webhook_url=args.webhook_url,
        )
        print(json.dumps(result, indent=2))
        return 0
    except (SuprsonicClipError, ValueError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
