from typing import Any

from pydantic import BaseModel, HttpUrl


class NewsSourceSectionCreate(BaseModel):
    name: str
    listing_url: HttpUrl
    category: str
    selectors: dict[str, Any] = {}
    article_selectors: dict[str, Any] = {}
    is_active: bool = True


class NewsSourceSectionUpdate(BaseModel):
    name: str | None = None
    listing_url: HttpUrl | None = None
    category: str | None = None
    selectors: dict[str, Any] | None = None
    article_selectors: dict[str, Any] | None = None
    is_active: bool | None = None
