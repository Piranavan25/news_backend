from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from supabase import AsyncClient

from app.schemas.scraped_article import ScrapedArticleCreate


class ScrapedArticleRepository:

    def __init__(self, supabase: AsyncClient):
        self.supabase = supabase

    async def create(
        self,
        article: ScrapedArticleCreate,
    ) -> dict[str, Any]:

        article_data = article.model_dump(mode="json")

        response = (
            await self.supabase
            .table("scraped_articles")
            .insert(article_data)
            .execute()
        )

        return response.data[0]

    async def get_by_canonical_url(
        self,
        source_id: UUID,
        canonical_url: str,
    ) -> dict[str, Any] | None:

        response = (
            await self.supabase
            .table("scraped_articles")
            .select("*")
            .eq("source_id", str(source_id))
            .eq("canonical_url", canonical_url)
            .limit(1)
            .execute()
        )

        return response.data[0] if response.data else None

    async def get_pending(
        self,
        limit: int = 50,
    ) -> list[dict[str, Any]]:

        response = (
            await self.supabase
            .table("scraped_articles")
            .select("*, news_sources(name)")
            .eq("status", "pending")
            .order("scraped_at", desc=True)
            .limit(limit)
            .execute()
        )

        return response.data or []

    async def list_articles(
        self,
        status: str | None = None,
        category: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> list[dict[str, Any]]:

        query = (
            self.supabase
            .table("scraped_articles")
            .select("*, news_sources(name)")
            .order("scraped_at", desc=True)
            .range(offset, offset + limit - 1)
        )

        if status and status != "all":
            query = query.eq("status", status)

        if category:
            query = query.eq("category", category)

        response = await query.execute()
        return response.data or []

    async def get_by_id(
        self,
        article_id: UUID,
    ) -> dict[str, Any] | None:

        response = (
            await self.supabase
            .table("scraped_articles")
            .select("*, news_sources(name, base_url)")
            .eq("id", str(article_id))
            .limit(1)
            .execute()
        )

        return response.data[0] if response.data else None

    async def update_status(
        self,
        article_id: UUID,
        status: str,
    ) -> dict[str, Any] | None:

        response = (
            await self.supabase
            .table("scraped_articles")
            .update({"status": status})
            .eq("id", str(article_id))
            .execute()
        )

        return response.data[0] if response.data else None

    async def update_article(
        self,
        article_id: UUID,
        payload: dict[str, Any],
    ) -> dict[str, Any] | None:

        if not payload:
            return await self.get_by_id(article_id)

        response = (
            await self.supabase
            .table("scraped_articles")
            .update(payload)
            .eq("id", str(article_id))
            .execute()
        )

        if not response.data:
            return None

        return await self.get_by_id(article_id)

    async def delete_article(
        self,
        article_id: UUID,
    ) -> bool:

        response = (
            await self.supabase
            .table("scraped_articles")
            .delete()
            .eq("id", str(article_id))
            .execute()
        )

        return bool(response.data)

    async def get_by_status(
        self,
        status: str,
        limit: int = 50,
    ) -> list[dict[str, Any]]:

        response = (
            await self.supabase
            .table("scraped_articles")
            .select("*, news_sources(name)")
            .eq("status", status)
            .order("scraped_at", desc=True)
            .limit(limit)
            .execute()
        )

        return response.data or []

    async def get_categories(self) -> list[str]:
        sections_res = (
            await self.supabase
            .table("news_source_sections")
            .select("category")
            .execute()
        )
        articles_res = (
            await self.supabase
            .table("scraped_articles")
            .select("category")
            .execute()
        )

        seen: set[str] = set()
        ordered: list[str] = []

        for row in (sections_res.data or []) + (articles_res.data or []):
            cat = (row.get("category") or "").strip()
            if cat and cat not in seen:
                seen.add(cat)
                ordered.append(cat)

        return ordered

    async def get_statistics(self) -> dict[str, Any]:
        sources_res = (
            await self.supabase
            .table("news_sources")
            .select("id, name, base_url, is_active, last_scraped_at, last_scrape_status")
            .order("name")
            .execute()
        )
        articles_res = (
            await self.supabase
            .table("scraped_articles")
            .select("id, source_id, category, status, scraped_at")
            .execute()
        )

        sources = sources_res.data or []
        articles = articles_res.data or []

        today_utc = datetime.now(timezone.utc).date()
        scraped_today = 0
        status_counts: dict[str, int] = {}
        category_counts: dict[str, int] = {}
        source_article_counts: dict[str, int] = {}

        for art in articles:
            st = art.get("status") or "pending"
            status_counts[st] = status_counts.get(st, 0) + 1

            cat = art.get("category") or "uncategorized"
            category_counts[cat] = category_counts.get(cat, 0) + 1

            sid = str(art.get("source_id") or "")
            if sid:
                source_article_counts[sid] = source_article_counts.get(sid, 0) + 1

            scraped_at = art.get("scraped_at")
            if scraped_at:
                try:
                    dt = datetime.fromisoformat(scraped_at.replace("Z", "+00:00"))
                    if dt.astimezone(timezone.utc).date() == today_utc:
                        scraped_today += 1
                except ValueError:
                    pass

        total_articles = len(articles)
        categories = [
            {
                "category": cat,
                "count": count,
                "percentage": round((count / total_articles) * 100) if total_articles else 0,
            }
            for cat, count in sorted(
                category_counts.items(),
                key=lambda item: item[1],
                reverse=True,
            )
        ]

        source_activity = [
            {
                "source_id": src["id"],
                "name": src["name"],
                "base_url": src["base_url"],
                "is_active": src["is_active"],
                "last_scraped_at": src.get("last_scraped_at"),
                "last_scrape_status": src.get("last_scrape_status"),
                "article_count": source_article_counts.get(str(src["id"]), 0),
            }
            for src in sources
        ]

        active_sources = sum(1 for s in sources if s.get("is_active"))
        failed_sources = sum(
            1 for s in sources if s.get("last_scrape_status") == "failed"
        )

        return {
            "total_sources": len(sources),
            "active_sources": active_sources,
            "failed_sources": failed_sources,
            "total_articles": total_articles,
            "scraped_today": scraped_today,
            "status_counts": status_counts,
            "categories": categories,
            "source_activity": source_activity,
        }
