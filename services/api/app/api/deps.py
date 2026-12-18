from fastapi import Depends, HTTPException

from app.history.schemas import Actor


def get_current_user() -> Actor:
    """Seam for sign-in; fails closed until the real implementation is wired."""
    raise HTTPException(status_code=401, detail="not_signed_in")


def get_project_membership(defect_id: int, user: Actor = Depends(get_current_user)) -> bool:
    """Seam for project membership (STORY-024); denies until wired."""
    return False
