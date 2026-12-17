"""Knowledge-base article and category endpoints."""

from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..models import KbArticle, KbCategory
from ..schemas import KbArticleIn, KbArticleOut, KbArticleUpdate, KbCategoryOut
from .deps import get_db

router = APIRouter()


# ─── Categories ─────────────────────────────────────────────────────────────

@router.get("/kb/categories", response_model=List[KbCategoryOut])
def list_categories(db: Session = Depends(get_db)):
    return db.query(KbCategory).order_by(KbCategory.position).all()


@router.get("/kb/categories/{slug}", response_model=KbCategoryOut)
def get_category(slug: str, db: Session = Depends(get_db)):
    cat = db.query(KbCategory).filter(KbCategory.slug == slug).first()
    if not cat:
        raise HTTPException(404, "Category not found")
    return cat


# ─── Articles ───────────────────────────────────────────────────────────────

@router.get("/kb/articles", response_model=List[KbArticleOut])
def list_articles(
    category_id: Optional[int] = Query(None),
    q: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    qs = db.query(KbArticle)
    if category_id is not None:
        qs = qs.filter(KbArticle.category_id == category_id)
    if q:
        qs = qs.filter(
            or_(
                KbArticle.title.ilike(f"%{q}%"),
                KbArticle.body.ilike(f"%{q}%"),
                KbArticle.tags.ilike(f"%{q}%"),
            )
        )
    return qs.order_by(KbArticle.position).all()


@router.get("/kb/articles/{slug}", response_model=KbArticleOut)
def get_article(slug: str, db: Session = Depends(get_db)):
    a = db.query(KbArticle).filter(KbArticle.slug == slug).first()
    if not a:
        raise HTTPException(404, "Article not found")
    return a


@router.post("/kb/articles", response_model=KbArticleOut, status_code=201)
def create_article(body: KbArticleIn, db: Session = Depends(get_db)):
    if db.query(KbCategory).get(body.category_id) is None:
        raise HTTPException(422, "Category does not exist")
    if db.query(KbArticle).filter(KbArticle.slug == body.slug).first():
        raise HTTPException(409, "Slug already taken")
    a = KbArticle(**body.model_dump())
    db.add(a)
    db.commit()
    db.refresh(a)
    return a


@router.put("/kb/articles/{slug}", response_model=KbArticleOut)
def update_article(slug: str, body: KbArticleUpdate, db: Session = Depends(get_db)):
    a = db.query(KbArticle).filter(KbArticle.slug == slug).first()
    if not a:
        raise HTTPException(404, "Article not found")
    for key, val in body.model_dump(exclude_unset=True).items():
        setattr(a, key, val)
    db.commit()
    db.refresh(a)
    return a


@router.delete("/kb/articles/{slug}", status_code=204)
def delete_article(slug: str, db: Session = Depends(get_db)):
    a = db.query(KbArticle).filter(KbArticle.slug == slug).first()
    if not a:
        raise HTTPException(404, "Article not found")
    db.delete(a)
    db.commit()