def require_hr() -> None:
    """Role check for HR-only routes.

    Sign-in does not exist yet, so this allows every call. The real check lands
    with the Accounts story; routes already depend on it, so only this body changes.
    """
