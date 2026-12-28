import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _bool_env(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _int_env(name: str, default: int) -> int:
    raw = os.getenv(name)
    if not raw:
        return default
    try:
        return int(raw.strip())
    except ValueError:
        return default


class Settings:
    APP_NAME: str = "KuttyKoodu E-Commerce API"
    VERSION: str = "2.0.0"

    # Database: SQLite locally, PostgreSQL-compatible via DATABASE_URL
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{(BASE_DIR / 'kuttykoodu.db').as_posix()}",
    )

    # JWT
    SECRET_KEY: str = os.getenv("SECRET_KEY") or "kuttykoodu-dev-only-secret-change-in-production-2026"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = _int_env("ACCESS_TOKEN_EXPIRE_MINUTES", 1440)

    # CORS
    CORS_ORIGINS: list[str] = [
        o.strip()
        for o in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
        ).split(",")
        if o.strip()
    ]

    # Razorpay (Test Mode keys from backend env ONLY - never exposed in frontend)
    RAZORPAY_KEY_ID: str = os.getenv("RAZORPAY_KEY_ID", "").strip()
    RAZORPAY_KEY_SECRET: str = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
    RAZORPAY_WEBHOOK_SECRET: str = os.getenv("RAZORPAY_WEBHOOK_SECRET", "").strip()

    # COD defaults (also editable via DB store_settings table)
    COD_ENABLED: bool = _bool_env("COD_ENABLED", True)
    COD_MAX_ORDER_VALUE: int = _int_env("COD_MAX_ORDER_VALUE", 5000)
    COD_ALLOWED_PINCODES: str = os.getenv("COD_ALLOWED_PINCODES", "").strip()

    # Delivery defaults
    FREE_DELIVERY_THRESHOLD: int = _int_env("FREE_DELIVERY_THRESHOLD", 999)
    DELIVERY_CHARGE: int = _int_env("DELIVERY_CHARGE", 79)

    # Default Admin seed
    DEFAULT_ADMIN_EMAIL: str = os.getenv("DEFAULT_ADMIN_EMAIL", "admin@kuttykoodu.com").strip().lower()
    DEFAULT_ADMIN_PASSWORD: str = os.getenv("DEFAULT_ADMIN_PASSWORD", "admin123")
    DEFAULT_ADMIN_NAME: str = os.getenv("DEFAULT_ADMIN_NAME", "Admin")

    # Rate limits (per IP per minute)
    RATE_LIMIT_AUTH_PER_MIN: int = _int_env("RATE_LIMIT_AUTH_PER_MIN", 40)
    RATE_LIMIT_CHECKOUT_PER_MIN: int = _int_env("RATE_LIMIT_CHECKOUT_PER_MIN", 40)

    @property
    def razorpay_configured(self) -> bool:
        return bool(self.RAZORPAY_KEY_ID and self.RAZORPAY_KEY_SECRET)


settings = Settings()
