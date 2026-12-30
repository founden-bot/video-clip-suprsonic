import json
import pathlib
import tempfile
import unittest
from unittest.mock import patch

from video_clip_suprsonic import SuprsonicClipError, clip_many, clip_video, parse_timestamp


class TestVideoClipSuprsonic(unittest.TestCase):
    def test_parse_timestamp(self):
        self.assertEqual(parse_timestamp(15), 15.0)
        self.assertEqual(parse_timestamp("0:45"), 45.0)
        self.assertEqual(parse_timestamp("1:02:03.5"), 3723.5)
        with self.assertRaises(ValueError):
            parse_timestamp("-5")

    def test_span_validation(self):
        with self.assertRaises(ValueError):
            clip_video("https://youtu.be/abc", start=30, end=20, api_key="omk_test")
        with self.assertRaises(ValueError):
            clip_video("https://youtu.be/abc", start=0, end=200, api_key="omk_test")

    def test_clip_video_and_save(self):
        with tempfile.TemporaryDirectory() as td:
            with patch("video_clip_suprsonic.client._post_json") as mock_post, patch(
                "video_clip_suprsonic.client._download_file"
            ) as mock_dl:
                mock_post.return_value = {
                    "success": True,
                    "credits_used": 3,
                    "data": {
                        "status": "done",
                        "job_id": "vdl_1",
                        "download_url": "https://cdn.example/clip.mp4",
                        "filename": "clip.mp4",
                        "quality": "720p",
                        "format": "mp4",
                    },
                }
                def fake_dl(url, dest, timeout=180.0):
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_bytes(b"mp4bytes")
                    return dest
                mock_dl.side_effect = fake_dl

                out = clip_video("https://youtu.be/abc", start="0:15", end="0:45", api_key="omk_test", output_dir=td)
                self.assertEqual(out["credits_used"], 3)
                self.assertTrue(pathlib.Path(out["saved_path"]).exists())
                sent_body = mock_post.call_args[0][1]
                self.assertEqual(sent_body["start_seconds"], 15.0)
                self.assertEqual(sent_body["end_seconds"], 45.0)

    def test_clip_many(self):
        with patch("video_clip_suprsonic.client._post_json") as mock_post:
            mock_post.side_effect = [
                {"success": True, "credits_used": 3, "data": {"status": "done", "download_url": "https://cdn/1.mp4"}},
                {"success": True, "credits_used": 0, "data": {"status": "done", "download_url": "https://cdn/2.mp4"}},
            ]
            res = clip_many(
                "https://youtu.be/abc",
                [{"start": 0, "end": 15, "name": "a"}, {"start": 30, "end": 45, "name": "b"}],
                api_key="omk_test",
            )
            self.assertEqual([r["credits_used"] for r in res], [3, 0])


if __name__ == "__main__":
    unittest.main()
