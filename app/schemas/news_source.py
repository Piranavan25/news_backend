from typing import Any

from pydantic import BaseModel, HttpUrl


class NewsSourceCreate(BaseModel):
    name: str
    base_url: HttpUrl
    language: str = "ta"
    is_active: bool = True
    config: dict[str, Any] = {}


class NewsSourceUpdate(BaseModel):
    name: str | None = None
    base_url: HttpUrl | None = None
    language: str | None = None
    is_active: bool | None = None
    config: dict[str, Any] | None = None
