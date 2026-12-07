from typing import Any

from fastapi import APIRouter, Request

router = APIRouter()


@router.get("/api/health")
async def health(request: Request) -> dict[str, Any]:
    return {"status": "ok", "providers": request.app.state.settings.enabled_providers}
