from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://passedby:passedby_secret@localhost:5435/passedby"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    DEFAULT_ENCOUNTER_MODE: str = "fast"  # "prod" | "fast" | "instant"
    PROXIMITY_RADIUS_METERS: float = 100.0

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
