"""Frame-accurate video clip cutter for Python backed by Suprsonic."""

from .client import (
    DEFAULT_BASE_URL,
    SuprsonicClipError,
    clip_many,
    clip_video,
    parse_timestamp,
)

__version__ = "0.1.0"
__all__ = [
    "DEFAULT_BASE_URL",
    "SuprsonicClipError",
    "clip_many",
    "clip_video",
    "parse_timestamp",
    "__version__",
]
