import base64
import binascii
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from supabase import AsyncClient

router = APIRouter(
    prefix="/api/uploads",
    tags=["Uploads"],
)

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
BUCKET_NAME = "documents"


class ImageUploadPayload(BaseModel):
    filename: str
    content_type: str
    data_base64: str


@router.post("/image")
async def upload_article_image(payload: ImageUploadPayload, request: Request):
    content_type = payload.content_type.lower().strip()
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Use JPEG, PNG, WebP, or GIF.",
        )

    raw_b64 = payload.data_base64
    if "," in raw_b64 and raw_b64.startswith("data:"):
        raw_b64 = raw_b64.split(",", 1)[1]

    try:
        image_bytes = base64.b64decode(raw_b64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(status_code=400, detail="Invalid base64 image data") from exc

    if not image_bytes:
        raise HTTPException(status_code=400, detail="Image file is empty")

    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Image exceeds 5 MB limit",
        )

    ext = Path(payload.filename).suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        ext = ALLOWED_IMAGE_TYPES[content_type]

    object_path = f"article-images/{uuid4()}{ext}"
    supabase: AsyncClient = request.app.state.supabase

    await supabase.storage.from_(BUCKET_NAME).upload(
        path=object_path,
        file=image_bytes,
        file_options={"content-type": content_type, "upsert": "false"},
    )

    public_url = await supabase.storage.from_(BUCKET_NAME).get_public_url(object_path)
    return {"url": public_url, "path": object_path}
