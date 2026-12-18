from fastapi import Depends, HTTPException, status

from app.config import Settings, get_settings


def require_hr_admin(settings: Settings = Depends(get_settings)) -> None:
    """Refuse the request unless the caller is an HR admin (ADR-0002).

    Sign-in belongs to the Accounts story, so until it exists the acting role
    comes from the dev-only `API_DEV_ACTING_ROLE` setting. It is empty by
    default, so every request is refused.
    """
    if settings.dev_acting_role != "hr_admin":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Sign in as an HR admin to continue.")
