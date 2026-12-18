from dataclasses import dataclass

from fastapi import HTTPException


@dataclass(frozen=True)
class CurrentUser:
    id: int
    name: str


def get_current_user() -> CurrentUser:
    """Identity seam: no sign-in exists yet, so every request is unauthenticated.

    The sign-in story replaces this body; endpoints and tests (which override
    this dependency) do not change.
    """
    raise HTTPException(status_code=401, detail="not_signed_in")
