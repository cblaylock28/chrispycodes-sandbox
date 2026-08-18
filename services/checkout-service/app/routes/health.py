from datetime import datetime
from fastapi import APIRouter
from app.config import settings
from app.models import HealthResponse

try:
    import newrelic.agent
    has_newrelic = True
except ImportError:
    has_newrelic = False

router = APIRouter(tags=["Health"])

@router.get("/health", response_model=HealthResponse)
async def health_check():
    nr_active = False
    if has_newrelic:
        try:
            app = newrelic.agent.application()
            nr_active = app is not None and app.active
        except Exception:
            nr_active = False

    return HealthResponse(
        status="healthy",
        service=settings.app_name,
        environment=settings.environment,
        timestamp=datetime.utcnow(),
        newrelic={
            "configured": bool(settings.new_relic_license_key),
            "agentActive": nr_active,
            "appName": settings.new_relic_app_name,
            "distributedTracing": settings.new_relic_distributed_tracing
        },
        storage={
            "mode": "in-memory-with-postgres-fallback",
            "databaseUrl": settings.database_url.split("@")[-1] if "@" in settings.database_url else "configured"
        }
    )
