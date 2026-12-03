"""Unit tests for FastAPI health, auth, user profile, and organization routes."""

import httpx


async def test_health_and_readiness(api_client: httpx.AsyncClient) -> None:
    live_res = await api_client.get("/api/v1/health")
    assert live_res.status_code == 200
    assert live_res.json()["status"] == "ok"
    assert live_res.json()["service"] == "tracepulse-api"
    assert "x-correlation-id" in live_res.headers

    ready_res = await api_client.get("/api/v1/health/ready")
    assert ready_res.status_code == 200
    assert ready_res.json()["checks"] == {"postgres": "up", "redis": "up"}


async def test_register_login_refresh_and_logout_flow(api_client: httpx.AsyncClient) -> None:
    reg_res = await api_client.post(
        "/api/v1/auth/register",
        json={
            "name": "Alex Rivera",
            "email": "alex@tracepulse.dev",
            "password": "StrongPassword123!",
            "organizationName": "Platform Ops",
        },
    )
    assert reg_res.status_code == 201
    reg_body = reg_res.json()
    assert reg_body["tokenType"] == "Bearer"
    assert reg_body["user"]["email"] == "alex@tracepulse.dev"
    assert len(reg_body["user"]["memberships"]) == 1
    assert reg_body["user"]["memberships"][0]["role"] == "OWNER"

    access_token = reg_body["accessToken"]
    refresh_token = reg_body["refreshToken"]

    me_res = await api_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "alex@tracepulse.dev"

    profile_res = await api_client.patch(
        "/api/v1/users/me",
        json={"name": "Alex R."},
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert profile_res.status_code == 200
    assert profile_res.json()["name"] == "Alex R."

    refresh_res = await api_client.post(
        "/api/v1/auth/refresh",
        json={"refreshToken": refresh_token},
    )
    assert refresh_res.status_code == 200
    rotated_refresh = refresh_res.json()["refreshToken"]
    assert rotated_refresh != refresh_token

    # Reusing already rotated refresh token must revoke family
    reuse_res = await api_client.post(
        "/api/v1/auth/refresh",
        json={"refreshToken": refresh_token},
    )
    assert reuse_res.status_code == 401

    login_res = await api_client.post(
        "/api/v1/auth/login",
        json={"email": "alex@tracepulse.dev", "password": "StrongPassword123!"},
    )
    assert login_res.status_code == 200
    fresh_access = login_res.json()["accessToken"]

    logout_res = await api_client.post(
        "/api/v1/auth/logout",
        json={"allSessions": True},
        headers={"Authorization": f"Bearer {fresh_access}"},
    )
    assert logout_res.status_code == 200
    assert logout_res.json()["revoked"] is True


async def test_organization_creation_and_membership(api_client: httpx.AsyncClient) -> None:
    owner_res = await api_client.post(
        "/api/v1/auth/register",
        json={
            "name": "Owner User",
            "email": "owner@tracepulse.dev",
            "password": "StrongPassword123!",
        },
    )
    owner_token = owner_res.json()["accessToken"]
    headers = {"Authorization": f"Bearer {owner_token}"}

    await api_client.post(
        "/api/v1/auth/register",
        json={
            "name": "Member User",
            "email": "member@tracepulse.dev",
            "password": "StrongPassword123!",
        },
    )

    org_res = await api_client.post(
        "/api/v1/organizations",
        json={"name": "Core Observability"},
        headers=headers,
    )
    assert org_res.status_code == 201
    org_id = org_res.json()["id"]

    add_res = await api_client.post(
        f"/api/v1/organizations/{org_id}/members",
        json={"email": "member@tracepulse.dev", "role": "ADMIN"},
        headers=headers,
    )
    assert add_res.status_code == 201
    member_id = add_res.json()["id"]

    members_res = await api_client.get(
        f"/api/v1/organizations/{org_id}/members",
        headers=headers,
    )
    assert members_res.status_code == 200
    assert len(members_res.json()) == 2

    del_res = await api_client.delete(
        f"/api/v1/organizations/{org_id}/members/{member_id}",
        headers=headers,
    )
    assert del_res.status_code == 200
    assert del_res.json()["removed"] is True
