from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    APP_NAME: str = "Tamil News Scraper"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    SCRAPING_SCHEDULE_MODE: str = "both"
    SCRAPING_INTERVAL_MINUTES: int = 2
    SCRAPING_DAILY_TIMES: list[str] = ["06:00", "18:00"]
    SCRAPING_TIMEZONE: str = "Asia/Colombo"

    SUPABASE_URL: str
    SUPABASE_SECRET_KEY: str

    HTTP_TIMEOUT: int = 30
    HTTP_MAX_CONNECTIONS: int = 20
    HTTP_MAX_KEEPALIVE_CONNECTIONS: int = 10
    MAX_CONCURRENT_ARTICLES: int = 5
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    model_config = SettingsConfigDict(
        env_file=(BASE_DIR / ".env", ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()