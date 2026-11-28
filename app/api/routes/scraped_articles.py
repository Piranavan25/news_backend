from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Request
from supabase import AsyncClient

from app.repositories.scraped_article_repository import (
    ScrapedArticleRepository,
)
from app.schemas.scraped_article import (
    ScrapedArticleStatusUpdate,
    ScrapedArticleUpdate,
)


router = APIRouter(
    prefix="/api/scraped-articles",
    tags=["Scraped Articles"],
)


def get_repository(request: Request) -> ScrapedArticleRepository:
    supabase: AsyncClient = request.app.state.supabase
    return ScrapedArticleRepository(supabase)


@router.get("/")
async def get_scraped_articles(
    request: Request,
    status: str | None = None,
    category: str | None = None,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
):
    repository = get_repository(request)

    articles = await repository.list_articles(
        status=status,
        category=category,
        limit=limit,
        offset=offset,
    )

    return {
        "total": len(articles),
        "articles": articles,
    }


@router.get("/categories")
async def get_categories(request: Request):
    repository = get_repository(request)
    categories = await repository.get_categories()
    return {"categories": categories}


@router.get("/stats")
async def get_statistics(request: Request):
    repository = get_repository(request)
    return await repository.get_statistics()


@router.get("/pending")
async def get_pending_articles(
    request: Request,
    limit: int = Query(default=50, ge=1, le=100),
):
    repository = get_repository(request)

    articles = await repository.get_pending(limit)

    return {
        "total": len(articles),
        "articles": articles,
    }


@router.get("/{article_id}")
async def get_scraped_article(
    article_id: UUID,
    request: Request,
):
    repository = get_repository(request)

    article = await repository.get_by_id(article_id)

    if article is None:
        raise HTTPException(
            status_code=404,
            detail="Scraped article not found",
        )

    return article


@router.patch("/{article_id}")
async def update_scraped_article(
    article_id: UUID,
    payload: ScrapedArticleUpdate,
    request: Request,
):
    repository = get_repository(request)
    updates = payload.model_dump(mode="json", exclude_unset=True)

    article = await repository.update_article(article_id, updates)

    if article is None:
        raise HTTPException(
            status_code=404,
            detail="Scraped article not found",
        )

    return article


@router.patch("/{article_id}/status")
async def update_scraped_article_status(
    article_id: UUID,
    payload: ScrapedArticleStatusUpdate,
    request: Request,
):
    repository = get_repository(request)

    article = await repository.update_status(
        article_id,
        payload.status,
    )

    if article is None:
        raise HTTPException(
            status_code=404,
            detail="Scraped article not found",
        )

    return article


@router.delete("/{article_id}")
async def delete_scraped_article(
    article_id: UUID,
    request: Request,
):
    repository = get_repository(request)
    deleted = await repository.delete_article(article_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Scraped article not found",
        )

    return {"deleted": True, "id": str(article_id)}
