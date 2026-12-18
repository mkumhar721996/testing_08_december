from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="API_")

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/core_api"
    # Dev-only stand-in for sign-in: "hr_admin" acts as an HR admin. Empty refuses every request.
    dev_acting_role: str = ""


def get_settings() -> Settings:
    return Settings()
