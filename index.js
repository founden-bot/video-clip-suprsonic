/**
 * Frame-accurate video clip cutter for Node.js (YouTube, TikTok, Instagram Reels, Facebook, X, and 1,000+ sites).
 * Zero runtime dependencies: cuts exact segments on Suprsonic's servers without local FFmpeg or downloading full hours of video.
 * A video is charged once per day across up to 50 clipped segments.
 */

import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

export const VERSION = "0.1.1";
export const DEFAULT_BASE_URL = "https://suprsonic.ai";
export const KEY_URL =
  "https://suprsonic.ai/get-api-key?utm_source=video-clip-suprsonic&utm_medium=npm";

const USER_AGENT = `video-clip-suprsonic/${VERSION}`;

function resolveKey(apiKey) {
  const key = (apiKey ?? process.env.SUPRSONIC_API_KEY ?? "").trim();
  if (!key) {
    throw new Error(`Set SUPRSONIC_API_KEY or pass { apiKey }. Get 25 free credits (no card): ${KEY_URL}`);
  }
  return key;
}

function normalizeBase(baseUrl) {
  return (baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
}

/**
 * Parse a timestamp in seconds (`83.5`), `mm:ss` (`1:23`), or `hh:mm:ss` (`01:02:03.5`) into numeric seconds.
 */
export function parseTimestamp(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`Invalid timestamp: ${value}`);
    }
    return value;
  }
  const trimmed = String(value ?? "").trim();
  if (!trimmed) {
    throw new Error("Timestamp cannot be empty.");
  }
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }
  const parts = trimmed.split(":");
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !/^\d+(?:\.\d+)?$/.test(p))) {
    throw new Error(`Invalid timestamp "${trimmed}". Use seconds, mm:ss, or hh:mm:ss.`);
  }
  return parts.reduce((acc, part) => acc * 60 + Number(part), 0);
}

async function postJson(endpoint, body, { apiKey, baseUrl, fetchImpl = globalThis.fetch } = {}) {
  const key = resolveKey(apiKey);
  const url = `${normalizeBase(baseUrl)}${endpoint}`;
  const response = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "User-Agent": USER_AGENT,
    },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload?.success) {
    const err = payload?.error ?? payload?.detail ?? {};
    const errObj = typeof err === "object" && err !== null ? err : { message: String(err) };
    const baseMsg = errObj.message || errObj.detail || errObj.title || `HTTP ${response.status}`;
    const payUrl = errObj.payment_url || null;
    const alt = errObj.alternative_action || null;
    let message = baseMsg;
    if (payUrl && !message.includes(payUrl)) {
      message = `${message} (${payUrl})`;
    } else if (alt && !message.includes(alt)) {
      message = `${message} ${alt}`;
    }
    const error = new Error(message);
    error.status = response.status;
    error.code = errObj.code ?? null;
    error.paymentUrl = payUrl;
    throw error;
  }
  return payload;
}

async function sleep(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Cut an exact frame-accurate clip (up to 180 seconds) from any public video URL as MP4 or MP3/M4A.
 * Accepts `start` and `end` as seconds or `mm:ss` / `hh:mm:ss` timestamps.
 */
export async function clipVideo(url, options = {}) {
  const {
    start,
    end,
    quality = "720",
    format = "mp4",
    webhookUrl,
    outputDir,
    outputPath,
    maxWaitMs = 10 * 60 * 1000,
    apiKey,
    baseUrl,
    fetchImpl = globalThis.fetch,
    sleepImpl = sleep,
  } = options;

  const targetUrl = String(url ?? "").trim();
  if (!targetUrl) {
    throw new Error("Pass a video URL.");
  }
  if (start === undefined || end === undefined) {
    throw new Error("Pass both `start` and `end` timestamps (seconds or mm:ss).");
  }
  const startSeconds = parseTimestamp(start);
  const endSeconds = parseTimestamp(end);
  if (endSeconds <= startSeconds) {
    throw new Error("`end` must be greater than `start`.");
  }
  if (endSeconds - startSeconds > 180) {
    throw new Error("Clip length cannot exceed 180 seconds (3 minutes) per clip.");
  }

  const requestBody = {
    url: targetUrl,
    quality,
    format,
    start_seconds: startSeconds,
    end_seconds: endSeconds,
  };
  if (webhookUrl !== undefined) requestBody.webhook_url = webhookUrl;

  let payload = await postJson("/v1/video/download", requestBody, { apiKey, baseUrl, fetchImpl });
  let data = payload.data ?? {};
  const deadline = Date.now() + maxWaitMs;

  while (!webhookUrl && data.status === "processing" && data.job_id) {
    if (Date.now() >= deadline) {
      throw new Error(`Video clip timed out while processing (job_id: ${data.job_id})`);
    }
    const waitSeconds = Number(data.retry_after_seconds ?? 5);
    await sleepImpl(Math.max(0, Math.min(waitSeconds * 1000, deadline - Date.now())));
    payload = await postJson("/v1/video/download", { job_id: data.job_id }, { apiKey, baseUrl, fetchImpl });
    data = payload.data ?? {};
  }

  let savedPath = null;
  if ((outputDir || outputPath) && data.download_url) {
    const defaultName = `clip-${Math.round(startSeconds)}s-${Math.round(endSeconds)}s.${format}`;
    const target = outputPath || join(outputDir, basename(data.filename || defaultName));
    if (outputDir) await mkdir(outputDir, { recursive: true });
    const fileResp = await fetchImpl(data.download_url, { headers: { "User-Agent": USER_AGENT } });
    if (!fileResp.ok || !fileResp.body) {
      throw new Error(`Failed to fetch clip bytes: HTTP ${fileResp.status}`);
    }
    await pipeline(Readable.fromWeb(fileResp.body), createWriteStream(target));
    savedPath = target;
  }

  return {
    url: targetUrl,
    startSeconds,
    endSeconds,
    status: data.status ?? "done",
    downloadUrl: data.download_url ?? null,
    expiresAt: data.expires_at ?? null,
    filename: data.filename ?? null,
    filesizeMb: data.filesize_mb ?? null,
    durationSeconds: data.duration_seconds ?? endSeconds - startSeconds,
    quality: data.quality ?? quality,
    format: data.format ?? format,
    title: data.title ?? null,
    jobId: data.job_id ?? null,
    creditsUsed: payload.credits_used ?? 0,
    savedPath,
  };
}

/**
 * Extract multiple highlight clips from a single video (up to 50 clips/day from the same video for one download charge).
 */
export async function clipMany(url, segments, options = {}) {
  const { outputDir, format = "mp4", ...rest } = options;
  const results = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const startSec = parseTimestamp(seg.start);
    const endSec = parseTimestamp(seg.end);
    const fileName = seg.name
      ? seg.name.endsWith(`.${format}`)
        ? seg.name
        : `${seg.name}.${format}`
      : `clip-${String(i + 1).padStart(2, "0")}-${Math.round(startSec)}s-${Math.round(endSec)}s.${format}`;
    const outputPath = outputDir ? join(outputDir, basename(fileName)) : undefined;
    if (outputDir) await mkdir(outputDir, { recursive: true });
    results.push(
      await clipVideo(url, {
        ...rest,
        format,
        start: startSec,
        end: endSec,
        outputPath,
      }),
    );
  }
  return results;
}
