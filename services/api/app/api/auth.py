from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_session
from app.models import User
from app.schemas import UserOut

router = APIRouter()


def get_current_user(
    session: Annotated[Session, Depends(get_session)],
    x_user_id: Annotated[str | None, Header()] = None,
) -> User:
    """The single seam for the signed-in user.

    Until sign-in exists this reads a temporary X-User-Id header, and only when
    API_ALLOW_HEADER_AUTH is set.
    """
    user = None
    if get_settings().allow_header_auth and x_user_id:
        user = session.get(User, x_user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="Not signed in")
    return user


@router.get("/me")
def me(user: Annotated[User, Depends(get_current_user)]) -> UserOut:
    return UserOut(id=user.id, display_name=user.display_name)
