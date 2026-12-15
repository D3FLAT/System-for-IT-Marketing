from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import models, schemas
from ..db import get_db

router = APIRouter(prefix="/users", tags=["users"])

_ROLES = {"manager", "admin"}


def _check_email(email: str) -> str:
    email = email.strip()
    if "@" not in email or email.startswith("@") or email.endswith("@"):
        raise HTTPException(status_code=422, detail="Укажите адрес электронной почты")
    return email


def _check_role(role: str) -> str:
    if role not in _ROLES:
        raise HTTPException(status_code=422, detail="Роль: manager или admin")
    return role


@router.get("", response_model=list[schemas.UserOut])
def list_users(db: Session = Depends(get_db)):
    return db.scalars(select(models.User).order_by(models.User.id)).all()


@router.post("", response_model=schemas.UserOut, status_code=201)
def create_user(data: schemas.UserIn, db: Session = Depends(get_db)):
    user = models.User(email=_check_email(data.email), role=_check_role(data.role), active=data.active)
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Пользователь с таким адресом уже есть")
    db.refresh(user)
    return user


@router.patch("/{user_id}", response_model=schemas.UserOut)
def update_user(user_id: int, data: schemas.UserPatch, db: Session = Depends(get_db)):
    user = db.get(models.User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    if data.email is not None:
        user.email = _check_email(data.email)
    if data.role is not None:
        user.role = _check_role(data.role)
    if data.active is not None:
        user.active = data.active
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Пользователь с таким адресом уже есть")
    db.refresh(user)
    return user
