from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import CurrentUser, get_access_policy, get_comment_store, get_current_user
from app.comments.schemas import CommentCreate, CommentOut
from app.comments.service import AccessDenied, AccessPolicy, CommentService, CommentStore

router = APIRouter()

_NOT_FOUND = HTTPException(status_code=404, detail="Defect not found")


def get_service(
    store: Annotated[CommentStore, Depends(get_comment_store)],
    access: Annotated[AccessPolicy, Depends(get_access_policy)],
) -> CommentService:
    return CommentService(store, access)


@router.get("/defects/{defect_id}/comments", response_model=list[CommentOut])
def list_comments(
    defect_id: str,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    service: Annotated[CommentService, Depends(get_service)],
):
    try:
        return service.list_comments(user, defect_id)
    except AccessDenied:
        raise _NOT_FOUND from None


@router.post("/defects/{defect_id}/comments", response_model=CommentOut, status_code=201)
def add_comment(
    defect_id: str,
    payload: CommentCreate,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    service: Annotated[CommentService, Depends(get_service)],
):
    try:
        return service.add_comment(user, defect_id, payload.body)
    except AccessDenied:
        raise _NOT_FOUND from None
