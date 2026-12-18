"""Turns an employee's stored photo_url into something the public API can
serve. Uploaded photos are kept as data: URIs (see src/lib/image-upload.ts),
pasted ones as plain web links."""

import base64
import binascii
import re
from dataclasses import dataclass

# Raster formats only: an SVG served from the API's own origin could run script.
SERVABLE_IMAGE_TYPES = frozenset({"image/jpeg", "image/png", "image/gif", "image/webp"})

_DATA_URI = re.compile(r"^data:(?P<type>[\w.+/-]+);base64,(?P<data>.+)$", re.DOTALL)


@dataclass(frozen=True)
class InlinePhoto:
    media_type: str
    content: bytes


@dataclass(frozen=True)
class LinkedPhoto:
    url: str


def resolve_photo(photo_url: str | None) -> InlinePhoto | LinkedPhoto | None:
    """None when there's no photo, or it isn't one we can safely serve."""
    if not photo_url:
        return None
    value = photo_url.strip()
    match = _DATA_URI.match(value)
    if match:
        media_type = match["type"].lower()
        if media_type == "image/jpg":
            media_type = "image/jpeg"
        if media_type not in SERVABLE_IMAGE_TYPES:
            return None
        try:
            content = base64.b64decode(match["data"], validate=True)
        except (binascii.Error, ValueError):
            return None
        return InlinePhoto(media_type, content) if content else None
    if value.lower().startswith(("https://", "http://")):
        return LinkedPhoto(value)
    return None
