"""Authentication and user profile routes."""

from fastapi import APIRouter, Cookie, Depends, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import get_current_user
from tracepulse.api.dependencies.db import get_app_settings, get_db_session
from tracepulse.common.normalization import parse_duration_seconds
from tracepulse.config.settings import Settings
from tracepulse.core.constants import REFRESH_COOKIE_NAME
from tracepulse.core.exceptions import UnauthorizedError
from tracepulse.schemas.auth import (
    AuthenticatedUser,
    AuthTokensResponse,
    LoginRequest,
    LogoutRequest,
    LogoutResponse,
    RefreshTokenRequest,
    RegisterRequest,
    UpdateProfileRequest,
    UserProfileResponse,
)
from tracepulse.services.auth_service import AuthService
from tracepulse.services.user_service import UserService

router = APIRouter(prefix="/auth", tags=["Auth"])
users_router = APIRouter(prefix="/users", tags=["Users"])


def _set_refresh_cookie(
    response: Response,
    *,
    refresh_token: str,
    settings: Settings,
) -> None:
    max_age = parse_duration_seconds(settings.refresh_token_ttl)
    cookie_path = f"{settings.api_prefix}/auth"
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        samesite="lax",
        secure=settings.is_production,
        path=cookie_path,
        max_age=max_age,
    )


def _clear_refresh_cookie(response: Response, *, settings: Settings) -> None:
    response.delete_cookie(
        key=REFRESH_COOKIE_NAME,
        httponly=True,
        samesite="lax",
        secure=settings.is_production,
        path=f"{settings.api_prefix}/auth",
    )


@router.post("/register", response_model=AuthTokensResponse, status_code=status.HTTP_201_CREATED)
async def register(
    dto: RegisterRequest,
    response: Response,
    session: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_app_settings),
) -> AuthTokensResponse:
    tokens = await AuthService(session, settings).register(dto)
    _set_refresh_cookie(response, refresh_token=tokens.refresh_token, settings=settings)
    return tokens


@router.post("/login", response_model=AuthTokensResponse)
async def login(
    dto: LoginRequest,
    response: Response,
    session: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_app_settings),
) -> AuthTokensResponse:
    tokens = await AuthService(session, settings).login(dto)
    _set_refresh_cookie(response, refresh_token=tokens.refresh_token, settings=settings)
    return tokens


@router.post("/refresh", response_model=AuthTokensResponse)
async def refresh(
    request: Request,
    response: Response,
    dto: RefreshTokenRequest | None = None,
    cookie_token: str | None = Cookie(default=None, alias=REFRESH_COOKIE_NAME),
    legacy_cookie: str | None = Cookie(default=None, alias="mp_refresh_token"),
    session: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_app_settings),
) -> AuthTokensResponse:
    body_token = dto.refresh_token.strip() if dto and dto.refresh_token else None
    token = body_token or cookie_token or legacy_cookie
    if not token:
        raise UnauthorizedError("Refresh token is required")
    tokens = await AuthService(session, settings).refresh(token)
    _set_refresh_cookie(response, refresh_token=tokens.refresh_token, settings=settings)
    return tokens


@router.post("/logout", response_model=LogoutResponse)
async def logout(
    response: Response,
    dto: LogoutRequest | None = None,
    user: AuthenticatedUser = Depends(get_current_user),
    cookie_token: str | None = Cookie(default=None, alias=REFRESH_COOKIE_NAME),
    session: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_app_settings),
) -> LogoutResponse:
    payload = dto or LogoutRequest()
    if payload.refresh_token is None and cookie_token:
        payload.refresh_token = cookie_token
    result = await AuthService(session, settings).logout(user.id, payload)
    _clear_refresh_cookie(response, settings=settings)
    return result


@router.get("/me", response_model=AuthenticatedUser)
async def get_me(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return user


@users_router.get("/me", response_model=UserProfileResponse)
async def get_user_profile(
    user: AuthenticatedUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> UserProfileResponse:
    return await UserService(session).get_profile(user.id)


@users_router.patch("/me", response_model=UserProfileResponse)
async def update_user_profile(
    dto: UpdateProfileRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> UserProfileResponse:
    return await UserService(session).update_profile(user.id, dto.name)
