#!/usr/bin/env node
import { clipVideo } from "../index.js";

const args = process.argv.slice(2);
const VALUE_FLAGS = new Set(["--start", "-s", "--end", "-e", "--format", "-f", "--quality", "-q", "--out", "-o"]);
function flagValue(names, fallback) {
  for (const name of names) {
    const idx = args.indexOf(name);
    if (idx >= 0 && args[idx + 1]) return args[idx + 1];
  }
  return fallback;
}

let url = null;
for (let i = 0; i < args.length; i++) {
  if (VALUE_FLAGS.has(args[i])) {
    i++;
    continue;
  }
  if (!args[i].startsWith("-")) {
    url = args[i];
    break;
  }
}

const start = flagValue(["--start", "-s"], undefined);
const end = flagValue(["--end", "-e"], undefined);

if (!url || !start || !end || args.includes("--help") || args.includes("-h")) {
  console.log(
    "Usage: video-clip-suprsonic <video-url> --start <sec|mm:ss> --end <sec|mm:ss> [--format mp4|mp3|m4a] [--quality 720|1080] [--out ./clips]",
  );
  process.exit(args.includes("--help") || args.includes("-h") ? 0 : 1);
}

try {
  const format = flagValue(["--format", "-f"], "mp4");
  const quality = flagValue(["--quality", "-q"], "720");
  const outputDir = flagValue(["--out", "-o"], ".");
  const res = await clipVideo(url, { start, end, format, quality, outputDir });
  console.log(
    `${res.savedPath ?? res.downloadUrl} (${res.startSeconds}s-${res.endSeconds}s, ${res.quality}, ${res.format}, ${res.creditsUsed} credits)`,
  );
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
