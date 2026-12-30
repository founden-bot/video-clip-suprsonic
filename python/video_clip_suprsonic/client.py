from __future__ import annotations

import json
import os
import pathlib
import re
import time
import urllib.error
import urllib.request
from typing import Any, Iterable, Mapping

DEFAULT_BASE_URL = "https://suprsonic.ai"
USER_AGENT = "video-clip-suprsonic-py/0.1.0"
STARTER_PACK_URL = "https://suprsonic.ai/get-api-key?buy_pack=starter_500&utm_source=video-clip-suprsonic&utm_medium=pypi"


class SuprsonicClipError(RuntimeError):
    def __init__(self, message: str, status_code: int | None = None, payload: dict[str, Any] | None = None):
        super().__init__(message)
        self.status_code = status_code
        self.payload = payload or {}


def parse_timestamp(value: int | float | str) -> float:
    """Convert seconds, mm:ss, or hh:mm:ss into non-negative seconds."""
    if isinstance(value, (int, float)):
        if value < 0:
            raise ValueError("Timestamp must be >= 0")
        return float(value)
    text = str(value).strip()
    if not text:
        raise ValueError("Timestamp cannot be empty")
    if re.fullmatch(r"\d+(?:\.\d+)?", text):
        return float(text)
    parts = text.split(":")
    if len(parts) not in (2, 3):
        raise ValueError(f"Unsupported timestamp format: {value!r}")
    nums = [float(p) for p in parts]
    if any(n < 0 for n in nums):
        raise ValueError("Timestamp parts must be >= 0")
    if len(parts) == 2:
        return nums[0] * 60.0 + nums[1]
    return nums[0] * 3600.0 + nums[1] * 60.0 + nums[2]


def _resolve_key(api_key: str | None) -> str:
    key = (api_key or os.environ.get("SUPRSONIC_API_KEY") or "").strip()
    if not key:
        raise SuprsonicClipError(
            "Missing SUPRSONIC_API_KEY. Get 25 free credits (no card) at "
            "https://suprsonic.ai/get-api-key?utm_source=video-clip-suprsonic&utm_medium=pypi"
        )
    return key


def _post_json(
    url: str,
    body: dict[str, Any],
    api_key: str,
    timeout: float = 120.0,
) -> dict[str, Any]:
    data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": USER_AGENT,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", "replace")
        try:
            payload = json.loads(raw)
        except Exception:
            payload = {"raw": raw}
        err = payload.get("error") if isinstance(payload, dict) else None
        if exc.code == 402:
            detail = (err or {}).get("detail") if isinstance(err, dict) else None
            msg = detail or "Insufficient Suprsonic credits for this clip."
            msg = f"{msg} Add 500 credits ($9 once, valid 12 months): {STARTER_PACK_URL}"
            raise SuprsonicClipError(msg, status_code=402, payload=payload) from exc
        title = (err or {}).get("title") if isinstance(err, dict) else f"HTTP {exc.code}"
        detail = (err or {}).get("detail") if isinstance(err, dict) else raw[:300]
        raise SuprsonicClipError(f"{title}: {detail}", status_code=exc.code, payload=payload) from exc


def _download_file(download_url: str, dest: pathlib.Path, timeout: float = 180.0) -> pathlib.Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(download_url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp, dest.open("wb") as fh:
        while True:
            chunk = resp.read(65536)
            if not chunk:
                break
            fh.write(chunk)
    return dest


def _safe_filename(name: str, fallback: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", (name or "").strip()).strip("._")
    return cleaned or fallback


def clip_video(
    url: str,
    *,
    start: int | float | str,
    end: int | float | str,
    quality: str = "720",
    format: str = "mp4",
    api_key: str | None = None,
    base_url: str | None = None,
    output_dir: str | pathlib.Path | None = None,
    filename: str | None = None,
    upload_url: str | None = None,
    upload_headers: Mapping[str, str] | None = None,
    webhook_url: str | None = None,
    poll_timeout_s: float = 300.0,
) -> dict[str, Any]:
    """Cut one frame-accurate clip (up to 180 seconds) from a public video URL."""
    key = _resolve_key(api_key)
    start_s = parse_timestamp(start)
    end_s = parse_timestamp(end)
    if end_s <= start_s:
        raise ValueError("end must be greater than start")
    if end_s - start_s > 180.0:
        raise ValueError("Clip length cannot exceed 180 seconds (3 minutes)")

    root = (base_url or os.environ.get("SUPRSONIC_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    endpoint = f"{root}/v1/video/download"
    payload: dict[str, Any] = {
        "url": url,
        "quality": str(quality),
        "format": str(format),
        "start_seconds": start_s,
        "end_seconds": end_s,
    }
    if upload_url:
        payload["upload_url"] = upload_url
    if upload_headers:
        payload["upload_headers"] = dict(upload_headers)
    if webhook_url:
        payload["webhook_url"] = webhook_url

    resp = _post_json(endpoint, payload, key)
    data = resp.get("data") or {}
    deadline = time.monotonic() + poll_timeout_s

    while data.get("status") == "processing" and not webhook_url and not upload_url:
        if time.monotonic() >= deadline:
            raise SuprsonicClipError(f"Timed out waiting for clip job {data.get('job_id')}")
        wait_s = min(max(float(data.get("retry_after_seconds") or 4.0), 1.0), 15.0)
        time.sleep(wait_s)
        poll_body: dict[str, Any] = {"job_id": data["job_id"]}
        resp = _post_json(endpoint, poll_body, key)
        data = resp.get("data") or {}

    if resp.get("success") is False:
        err = resp.get("error") or {}
        raise SuprsonicClipError(f"{err.get('title', 'Clip failed')}: {err.get('detail', '')}", payload=resp)

    saved_path: str | None = None
    if output_dir and data.get("download_url"):
        out_root = pathlib.Path(output_dir)
        ext = str(format).lower()
        default_name = _safe_filename(
            filename or data.get("filename") or f"clip_{int(start_s)}_{int(end_s)}.{ext}",
            f"clip_{int(start_s)}_{int(end_s)}.{ext}",
        )
        if not default_name.lower().endswith(f".{ext}"):
            default_name = f"{default_name}.{ext}"
        saved = _download_file(data["download_url"], out_root / default_name)
        saved_path = str(saved)

    return {
        "download_url": data.get("download_url"),
        "expires_at": data.get("expires_at"),
        "filename": data.get("filename"),
        "filesize_mb": data.get("filesize_mb"),
        "duration_seconds": data.get("duration_seconds"),
        "quality": data.get("quality"),
        "format": data.get("format"),
        "title": data.get("title"),
        "status": data.get("status"),
        "job_id": data.get("job_id"),
        "credits_used": resp.get("credits_used", 0),
        "saved_path": saved_path,
    }


def clip_many(
    url: str,
    segments: Iterable[Mapping[str, Any]],
    *,
    quality: str = "720",
    format: str = "mp4",
    api_key: str | None = None,
    base_url: str | None = None,
    output_dir: str | pathlib.Path | None = None,
) -> list[dict[str, Any]]:
    """Extract multiple highlight clips from one video (charged once for up to 50 clips in 24h)."""
    results: list[dict[str, Any]] = []
    for idx, seg in enumerate(segments, start=1):
        name = seg.get("name")
        fname = f"{name}.{format}" if name else None
        res = clip_video(
            url,
            start=seg["start"],
            end=seg["end"],
            quality=quality,
            format=format,
            api_key=api_key,
            base_url=base_url,
            output_dir=output_dir,
            filename=fname or (f"clip_{idx:02d}.{format}" if output_dir else None),
        )
        results.append(res)
    return results
