import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# ------------------------------------------------------------------------------
# Initialize New Relic Python Agent if config/license key exists
# ------------------------------------------------------------------------------
try:
    import newrelic.agent
    config_file = os.getenv("NEW_RELIC_CONFIG_FILE", "newrelic.ini")
    env_name = os.getenv("NEW_RELIC_ENVIRONMENT", "production")
    if os.path.exists(config_file):
        newrelic.agent.initialize(config_file, env_name)
        print(f"[New Relic] Python Agent initialized with config: {config_file}")
    else:
        newrelic.agent.initialize()
        print("[New Relic] Python Agent initialized via environment variables")
except Exception as e:
    print(f"[New Relic] Notice: Agent initialization skipped or running without license ({e})")

from app.config import settings
from app.routes import checkout, health

@asynccontextmanager
async def lifespan(app: FastAPI):
    print(f"[Checkout Service] Starting on port {settings.port} ({settings.environment})")
    yield
    print("[Checkout Service] Shutting down...")

app = FastAPI(
    title="chrispycodes Checkout Service",
    description="Python FastAPI service with New Relic APM and Distributed Tracing",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(health.router)
app.include_router(checkout.router)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Report unexpected exceptions to New Relic
    try:
        import newrelic.agent
        newrelic.agent.notice_error(
            attributes={
                "http.url": str(request.url),
                "http.method": request.method
            }
        )
    except Exception:
        pass

    return JSONResponse(
        status_code=500,
        content={
            "error": "InternalServerError",
            "message": str(exc),
            "path": str(request.url.path)
        }
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.port, reload=True)
