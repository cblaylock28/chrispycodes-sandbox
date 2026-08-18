import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    app_name: str = "chrispycodes-checkout-service"
    environment: str = os.getenv("ENVIRONMENT", "development")
    port: int = int(os.getenv("PORT", "8001"))
    
    # Infrastructure
    database_url: str = os.getenv("DATABASE_URL", "postgresql://sandbox_user:sandbox_secret_pass@localhost:5432/sandbox_db")
    redis_host: str = os.getenv("REDIS_HOST", "localhost")
    redis_port: int = int(os.getenv("REDIS_PORT", "6379"))
    auth_service_url: str = os.getenv("AUTH_SERVICE_URL", "http://localhost:3001")
    
    # New Relic
    new_relic_license_key: str = os.getenv("NEW_RELIC_LICENSE_KEY", "")
    new_relic_app_name: str = os.getenv("NEW_RELIC_APP_NAME", "chrispycodes-checkout-service")
    new_relic_distributed_tracing: bool = os.getenv("NEW_RELIC_DISTRIBUTED_TRACING_ENABLED", "true").lower() == "true"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
