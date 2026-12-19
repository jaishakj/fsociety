import logging
import uuid
from collections.abc import Callable
from pathlib import Path
from urllib.parse import quote
from xml.sax.saxutils import escape as xml_escape

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from slowapi.errors import RateLimitExceeded
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from vercel.headers import set_headers

from app.api.router import api_router
from app.core.config import settings
from app.core.rate_limit import limiter
from app.db.session import get_db
from app.modules.products.constants import MIN_PRODUCT_PRICE_INR
from app.modules.products.models import Category, Product, ProductStatus

logger = logging.getLogger(__name__)

app = FastAPI(title=settings.app_name)
app.state.limiter = limiter

upload_path = Path(settings.upload_dir)
upload_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=upload_path), name="uploads")


@app.exception_handler(RateLimitExceeded)
async def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": "Rate limit exceeded. Protocol cooldown active."},
    )


@app.exception_handler(SQLAlchemyError)
async def database_exception_handler(request: Request, exc: SQLAlchemyError):
    ref = uuid.uuid4().hex[:8]
    logger.exception(
        "Database error ref=%s on %s %s",
        ref,
        request.method,
        request.url.path,
        exc_info=exc,
    )
    return JSONResponse(
        status_code=503,
        content={
            "detail": (
                f"Store service is temporarily unavailable (ref {ref}). "
                "Your bag is saved — please try again in a moment."
            ),
            "reference_id": ref,
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    ref = uuid.uuid4().hex[:8]
    logger.exception(
        "Unhandled server error ref=%s on %s %s",
        ref,
        request.method,
        request.url.path,
        exc_info=exc,
    )
    return JSONResponse(
        status_code=500,
        content={
            "detail": (
                f"Something went wrong while processing your request (ref {ref}). "
                "Your bag and form details are preserved — please try again."
            ),
            "reference_id": ref,
        },
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def vercel_context_middleware(request: Request, call_next: Callable):
    set_headers(request.headers)
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault(
        "Content-Security-Policy",
        "default-src 'self'; img-src 'self' data: https:; font-src 'self' data: https://api.fontshare.com https://fonts.gstatic.com; style-src 'self' 'unsafe-inline' https://api.fontshare.com https://fonts.googleapis.com https://cdn.jsdelivr.net; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; connect-src 'self' https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    )
    return response


app.include_router(api_router, prefix="/api/v1")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/sitemap.xml")
def dynamic_sitemap(db: Session = Depends(get_db)):  # noqa: B008
    base = (settings.public_site_url or settings.frontend_url).rstrip("/")
    static_paths = [
        "/",
        "/shop",
        "/about",
        "/contact",
        "/shipping",
        "/returns",
        "/privacy-policy",
        "/terms-of-service",
        "/reality",
        "/reality/topics",
        "/reality/concepts",
    ]

    entries: list[str] = []
    for path in static_paths:
        entries.append(f"  <url><loc>{xml_escape(f'{base}{path}')}</loc></url>")

    # Include only categories that actually have published products above the price floor
    cat_rows = db.execute(
        select(Category.slug, func.count(Product.id))
        .join(Product, Product.category_id == Category.id)
        .where(
            Product.status == ProductStatus.PUBLISHED,
            Product.price >= MIN_PRODUCT_PRICE_INR,
        )
        .group_by(Category.slug)
        .order_by(Category.slug.asc())
    ).all()
    for cat_slug, _count in cat_rows:
        loc = f"{base}/shop?category={quote(cat_slug, safe='')}"
        entries.append(f"  <url><loc>{xml_escape(loc)}</loc></url>")

    products = db.execute(
        select(Product.slug, Product.updated_at)
        .where(
            Product.status == ProductStatus.PUBLISHED,
            Product.price >= MIN_PRODUCT_PRICE_INR,
        )
        .order_by(Product.created_at.desc())
    ).all()
    for slug, updated_at in products:
        loc = f"{base}/product/{quote(slug, safe='')}"
        if updated_at is not None:
            lastmod = updated_at.date().isoformat()
            entries.append(
                f"  <url><loc>{xml_escape(loc)}</loc><lastmod>{lastmod}</lastmod></url>"
            )
        else:
            entries.append(f"  <url><loc>{xml_escape(loc)}</loc></url>")

    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(entries)
        + "\n</urlset>\n"
    )
    return Response(content=xml, media_type="application/xml; charset=utf-8")
