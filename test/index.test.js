import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { clipMany, clipVideo, parseTimestamp } from "../index.js";

test("parseTimestamp parses seconds, mm:ss, and hh:mm:ss", () => {
  assert.equal(parseTimestamp(12.5), 12.5);
  assert.equal(parseTimestamp("1:23"), 83);
  assert.equal(parseTimestamp("01:02:03.5"), 3723.5);
  assert.throws(() => parseTimestamp("abc"), /Invalid timestamp/);
});

test("clipVideo sends start_seconds/end_seconds, validates 180s cap, and saves output", async () => {
  await assert.rejects(
    () => clipVideo("https://www.youtube.com/watch?v=_eeZQw9PBc0", { start: 0, end: 200, apiKey: "omk_test" }),
    /180 seconds/,
  );

  const dir = await mkdtemp(join(tmpdir(), "clip-suprsonic-"));
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, headers: init.headers, body: init.body ? JSON.parse(init.body) : null });
    if (String(url).endsWith("/v1/video/download")) {
      return new Response(
        JSON.stringify({
          success: true,
          credits_used: 3,
          data: {
            status: "done",
            download_url: "https://files.test/clip.mp4",
            filename: "artemis-clip.mp4",
            duration_seconds: 30,
          },
        }),
      );
    }
    return new Response("CLIPBYTES", { status: 200 });
  };

  try {
    const res = await clipVideo("https://www.youtube.com/watch?v=_eeZQw9PBc0", {
      start: "0:15",
      end: "0:45",
      outputDir: dir,
      apiKey: "omk_test",
      fetchImpl,
    });
    assert.equal(calls[0].body.start_seconds, 15);
    assert.equal(calls[0].body.end_seconds, 45);
    assert.match(calls[0].headers["User-Agent"], /^video-clip-suprsonic\//);
    assert.equal(await readFile(res.savedPath, "utf8"), "CLIPBYTES");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("clipMany writes named highlight clips into outputDir", async () => {
  const dir = await mkdtemp(join(tmpdir(), "clip-many-"));
  const fetchImpl = async (url) => {
    if (String(url).endsWith("/v1/video/download")) {
      return new Response(JSON.stringify({ success: true, credits_used: 0, data: { status: "done", download_url: "https://files.test/c.mp4" } }));
    }
    return new Response("PART", { status: 200 });
  };
  try {
    const clips = await clipMany(
      "https://www.youtube.com/watch?v=_eeZQw9PBc0",
      [
        { start: 0, end: 10, name: "intro" },
        { start: 20, end: 35, name: "hook" },
      ],
      { outputDir: dir, apiKey: "omk_test", fetchImpl },
    );
    assert.equal(clips.length, 2);
    assert.equal(await readFile(join(dir, "intro.mp4"), "utf8"), "PART");
    assert.equal(await readFile(join(dir, "hook.mp4"), "utf8"), "PART");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
