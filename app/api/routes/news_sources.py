from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Request
from supabase import AsyncClient

from app.repositories.news_source_repository import NewsSourceRepository
from app.schemas.news_source import NewsSourceCreate, NewsSourceUpdate
from app.schemas.news_source_section import (
    NewsSourceSectionCreate,
    NewsSourceSectionUpdate,
)


router = APIRouter(
    prefix="/api/sources",
    tags=["News Sources"],
)


def get_repository(request: Request) -> NewsSourceRepository:
    supabase: AsyncClient = request.app.state.supabase
    return NewsSourceRepository(supabase)


@router.get("/")
async def get_sources(
    request: Request,
    active_only: bool = Query(default=False),
):
    repository = get_repository(request)

    if active_only:
        sources = await repository.get_active_sources()
    else:
        sources = await repository.get_all_sources()

    sections = await repository.get_all_sections_global()
    sections_by_source: dict[str, list[dict]] = {}
    for sec in sections:
        sid = str(sec.get("source_id"))
        sections_by_source.setdefault(sid, []).append(sec)

    enriched = [
        {
            **src,
            "sections": sections_by_source.get(str(src["id"]), []),
        }
        for src in sources
    ]

    return {
        "total": len(enriched),
        "sources": enriched,
    }


@router.post("/", status_code=201)
async def create_source(payload: NewsSourceCreate, request: Request):
    repository = get_repository(request)
    return await repository.create_source(payload.model_dump(mode="json"))


@router.get("/{source_id}")
async def get_source(source_id: UUID, request: Request):
    repository = get_repository(request)

    source = await repository.get_source_by_id(source_id)

    if source is None:
        raise HTTPException(
            status_code=404,
            detail="News source not found",
        )

    return source


@router.patch("/{source_id}")
async def update_source(
    source_id: UUID,
    payload: NewsSourceUpdate,
    request: Request,
):
    repository = get_repository(request)
    updates = payload.model_dump(mode="json", exclude_unset=True)

    source = await repository.update_source(source_id, updates)
    if source is None:
        raise HTTPException(
            status_code=404,
            detail="News source not found",
        )

    return source


@router.get("/{source_id}/sections")
async def get_source_sections(
    source_id: UUID,
    request: Request,
    active_only: bool = Query(default=False),
):
    repository = get_repository(request)

    source = await repository.get_source_by_id(source_id)

    if source is None:
        raise HTTPException(
            status_code=404,
            detail="News source not found",
        )

    sections = (
        await repository.get_active_sections(source_id)
        if active_only
        else await repository.get_all_sections(source_id)
    )

    return {
        "source_id": str(source_id),
        "total": len(sections),
        "sections": sections,
    }


@router.post("/{source_id}/sections", status_code=201)
async def create_source_section(
    source_id: UUID,
    payload: NewsSourceSectionCreate,
    request: Request,
):
    repository = get_repository(request)
    source = await repository.get_source_by_id(source_id)
    if source is None:
        raise HTTPException(
            status_code=404,
            detail="News source not found",
        )

    return await repository.create_section(
        source_id,
        payload.model_dump(mode="json"),
    )


@router.patch("/sections/{section_id}")
async def update_source_section(
    section_id: UUID,
    payload: NewsSourceSectionUpdate,
    request: Request,
):
    repository = get_repository(request)
    updates = payload.model_dump(mode="json", exclude_unset=True)
    section = await repository.update_section(section_id, updates)
    if section is None:
        raise HTTPException(
            status_code=404,
            detail="News source section not found",
        )
    return section


@router.delete("/sections/{section_id}")
async def delete_source_section(section_id: UUID, request: Request):
    repository = get_repository(request)
    deleted = await repository.delete_section(section_id)
    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="News source section not found",
        )
    return {"deleted": True, "id": str(section_id)}
