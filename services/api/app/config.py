from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="API_")

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/core_api"
    # Temporary seam until sign-in exists: trust an X-User-Id header. Never enable in production.
    allow_header_auth: bool = False


def get_settings() -> Settings:
    return Settings()
