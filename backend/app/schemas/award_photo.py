import base64
import binascii
import re

MAX_PHOTO_BYTES = 1024 * 1024


def validate_award_photo(value: str | None) -> str | None:
    if value is None:
        return None
    if len(value) > 1_400_000:
        raise ValueError("Photo must be smaller than 1 MB after processing")
    match = re.fullmatch(r"data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)", value)
    if not match:
        raise ValueError("Upload a JPG, PNG, or WebP photo")
    try:
        data = base64.b64decode(match[2], validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError("Invalid photo data") from exc
    if not data or len(data) > MAX_PHOTO_BYTES:
        raise ValueError("Photo must be smaller than 1 MB after processing")
    valid = {
        "jpeg": data.startswith(b"\xff\xd8\xff"),
        "png": data.startswith(b"\x89PNG\r\n\x1a\n"),
        "webp": data.startswith(b"RIFF") and data[8:12] == b"WEBP",
    }
    if not valid[match[1]]:
        raise ValueError("Photo content does not match its image type")
    return value
