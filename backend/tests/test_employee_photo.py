import base64

from app.services.employee_photo import InlinePhoto, LinkedPhoto, resolve_photo

JPEG_BYTES = b"\xff\xd8\xff\xe0fake-jpeg"


def _data_uri(media_type: str, content: bytes) -> str:
    return f"data:{media_type};base64,{base64.b64encode(content).decode()}"


def test_uploaded_jpeg_is_decoded():
    assert resolve_photo(_data_uri("image/jpeg", JPEG_BYTES)) == InlinePhoto(
        "image/jpeg", JPEG_BYTES
    )


def test_image_jpg_alias_is_normalised():
    photo = resolve_photo(_data_uri("image/jpg", JPEG_BYTES))
    assert isinstance(photo, InlinePhoto)
    assert photo.media_type == "image/jpeg"


def test_web_link_is_passed_through():
    assert resolve_photo("https://example.com/a.jpg") == LinkedPhoto("https://example.com/a.jpg")


def test_missing_photo_returns_none():
    assert resolve_photo(None) is None
    assert resolve_photo("") is None
    assert resolve_photo("   ") is None


def test_svg_and_non_image_data_are_refused():
    assert resolve_photo(_data_uri("image/svg+xml", b"<svg/>")) is None
    assert resolve_photo(_data_uri("text/html", b"<script></script>")) is None


def test_unusable_values_are_refused():
    assert resolve_photo("data:image/jpeg;base64,not base64!!") is None
    assert resolve_photo("javascript:alert(1)") is None
    assert resolve_photo("ftp://example.com/a.jpg") is None
