import os
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ON_VERCEL = os.environ.get("VERCEL") == "1"
if not ON_VERCEL:
    load_dotenv(BASE_DIR / ".env")

DEBUG = not ON_VERCEL and os.environ.get("DJANGO_DEBUG", "1") == "1"
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "")
if not SECRET_KEY and DEBUG:
    SECRET_KEY = "django-insecure-bitecraft-local-preview"
if not DEBUG and (len(SECRET_KEY) < 50 or len(set(SECRET_KEY)) < 5 or SECRET_KEY.startswith("django-insecure-")):
    raise ImproperlyConfigured("Set DJANGO_SECRET_KEY to a private, randomly generated key of at least 50 characters.")


def env_list(name, default=""):
    return [value.strip() for value in os.environ.get(name, default).split(",") if value.strip()]


ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1" if DEBUG else "")
if not DEBUG and (not ALLOWED_HOSTS or any(
    host.startswith(".") or "*" in host or "/" in host or ":" in host for host in ALLOWED_HOSTS
)):
    raise ImproperlyConfigured("Set DJANGO_ALLOWED_HOSTS to the exact frontend and backend hostnames.")
CSRF_TRUSTED_ORIGINS = env_list("DJANGO_CSRF_TRUSTED_ORIGINS")
if not DEBUG:
    for origin in CSRF_TRUSTED_ORIGINS:
        parsed_origin = urlsplit(origin)
        if (parsed_origin.scheme != "https" or not parsed_origin.hostname or "*" in parsed_origin.netloc
                or parsed_origin.username is not None or parsed_origin.path or parsed_origin.query or parsed_origin.fragment):
            raise ImproperlyConfigured("Use exact https:// origins in DJANGO_CSRF_TRUSTED_ORIGINS.")
WHATSAPP_BUSINESS_NUMBER = os.environ.get("WHATSAPP_BUSINESS_NUMBER", "").strip()
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https") if ON_VERCEL else None
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_HTTPONLY = True
CSRF_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SAMESITE = "Lax"
SECURE_SSL_REDIRECT = not DEBUG
SECURE_HSTS_SECONDS = 31536000 if not DEBUG else 0

ROOT_URLCONF = "bitecraft.urls"
WSGI_APPLICATION = "bitecraft.wsgi.application"
AUTH_USER_MODEL = "storefront.User"
INSTALLED_APPS = [
    "django.contrib.admin", "django.contrib.auth", "django.contrib.contenttypes",
    "django.contrib.sessions", "django.contrib.messages", "django.contrib.staticfiles",
    "storefront", "strategy",
]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware", "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware", "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware", "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "APP_DIRS": True,
    "OPTIONS": {"context_processors": [
        "django.template.context_processors.request", "django.contrib.auth.context_processors.auth",
        "django.contrib.messages.context_processors.messages",
    ]},
}]
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 10}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]


def database_config():
    use_local_database = DEBUG and os.environ.get("DJANGO_LOCAL_SQLITE") == "1"
    url = None if use_local_database else os.environ.get("DATABASE_URL")
    if not url:
        if not DEBUG:
            raise ImproperlyConfigured("Set DATABASE_URL to your Neon PostgreSQL connection string.")
        return {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / "db.sqlite3"}

    connection = urlsplit(url)
    if connection.scheme not in {"postgres", "postgresql"} or not connection.hostname or not connection.path.strip("/"):
        raise ImproperlyConfigured("DATABASE_URL must be a PostgreSQL URI with a database name.")
    parameters = parse_qs(connection.query)
    options = {name: parameters[name][-1] for name in ("sslmode", "channel_binding", "sslrootcert") if name in parameters}
    options.setdefault("sslmode", "require")
    if not DEBUG and options["sslmode"] not in {"require", "verify-ca", "verify-full"}:
        raise ImproperlyConfigured("DATABASE_URL must require TLS in production.")
    options["connect_timeout"] = 8
    pooled = connection.hostname.split(".", 1)[0].endswith("-pooler")
    if pooled:
        options["prepare_threshold"] = None
    return {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": unquote(connection.path.lstrip("/")),
        "USER": unquote(connection.username or ""),
        "PASSWORD": unquote(connection.password or ""),
        "HOST": connection.hostname,
        "PORT": connection.port or 5432,
        "OPTIONS": options,
        "CONN_MAX_AGE": 0,
        "DISABLE_SERVER_SIDE_CURSORS": pooled,
    }


DATABASES = {"default": database_config()}
LANGUAGE_CODE = "en-in"
TIME_ZONE = "Asia/Kolkata"
USE_TZ = True
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
# Strategy imports read the upload once and store the parsed rows in PostgreSQL.
if ON_VERCEL:
    FILE_UPLOAD_HANDLERS = ["django.core.files.uploadhandler.MemoryFileUploadHandler"]
    FILE_UPLOAD_MAX_MEMORY_SIZE = 4_500_000
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
STRATEGY_FORECAST_START = os.environ.get("STRATEGY_FORECAST_START", "2027-01-01")

