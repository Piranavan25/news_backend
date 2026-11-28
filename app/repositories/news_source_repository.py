from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from supabase import AsyncClient


class NewsSourceRepository:
    def __init__(self, supabase: AsyncClient):
        self.supabase = supabase

    async def get_all_sources(self) -> list[dict[str, Any]]:
        response = (
            await self.supabase
            .table("news_sources")
            .select("*")
            .order("name")
            .execute()
        )
        return response.data or []

    async def get_active_sources(self) -> list[dict[str, Any]]:
        response = (
            await self.supabase
            .table("news_sources")
            .select("*")
            .eq("is_active", True)
            .order("name")
            .execute()
        )
        return response.data or []

    async def get_source_by_id(
        self, source_id: UUID
    ) -> dict[str, Any] | None:
        response = (
            await self.supabase
            .table("news_sources")
            .select("*")
            .eq("id", str(source_id))
            .limit(1)
            .execute()
        )
        return response.data[0] if response.data else None

    async def create_source(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = (
            await self.supabase
            .table("news_sources")
            .insert(payload)
            .execute()
        )
        return response.data[0]

    async def update_source(
        self, source_id: UUID, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        response = (
            await self.supabase
            .table("news_sources")
            .update(payload)
            .eq("id", str(source_id))
            .execute()
        )
        return response.data[0] if response.data else None

    async def get_active_sections(
        self, source_id: UUID
    ) -> list[dict[str, Any]]:
        response = (
            await self.supabase
            .table("news_source_sections")
            .select("*")
            .eq("source_id", str(source_id))
            .eq("is_active", True)
            .order("name")
            .execute()
        )
        return response.data or []

    async def get_all_sections(
        self, source_id: UUID
    ) -> list[dict[str, Any]]:
        response = (
            await self.supabase
            .table("news_source_sections")
            .select("*")
            .eq("source_id", str(source_id))
            .order("name")
            .execute()
        )
        return response.data or []

    async def get_all_sections_global(self) -> list[dict[str, Any]]:
        response = (
            await self.supabase
            .table("news_source_sections")
            .select("*")
            .order("category")
            .execute()
        )
        return response.data or []

    async def create_section(
        self, source_id: UUID, payload: dict[str, Any]
    ) -> dict[str, Any]:
        record = {**payload, "source_id": str(source_id)}
        response = (
            await self.supabase
            .table("news_source_sections")
            .insert(record)
            .execute()
        )
        return response.data[0]

    async def update_section(
        self, section_id: UUID, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        response = (
            await self.supabase
            .table("news_source_sections")
            .update(payload)
            .eq("id", str(section_id))
            .execute()
        )
        return response.data[0] if response.data else None

    async def delete_section(self, section_id: UUID) -> bool:
        response = (
            await self.supabase
            .table("news_source_sections")
            .delete()
            .eq("id", str(section_id))
            .execute()
        )
        return bool(response.data)

    async def update_scrape_status(
        self, source_id: UUID, status: str
    ) -> None:
        await (
            self.supabase
            .table("news_sources")
            .update({
                "last_scraped_at": datetime.now(timezone.utc).isoformat(),
                "last_scrape_status": status,
            })
            .eq("id", str(source_id))
            .execute()
        )
