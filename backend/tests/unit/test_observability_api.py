"""Unit tests for TracePulse observability domains (projects, apps, telemetry, alerts, AI)."""

import httpx


async def _register_user(api_client: httpx.AsyncClient) -> tuple[str, str]:
    res = await api_client.post(
        "/api/v1/auth/register",
        json={
            "name": "SRE Lead",
            "email": "sre@tracepulse.dev",
            "password": "StrongPassword123!",
            "organizationName": "SRE Core",
        },
    )
    data = res.json()
    return data["accessToken"], data["user"]["memberships"][0]["organizationId"]


async def test_projects_applications_keys_and_telemetry_ingest(
    api_client: httpx.AsyncClient,
) -> None:
    token, org_id = await _register_user(api_client)
    headers = {"Authorization": f"Bearer {token}", "X-Organization-Id": org_id}

    project_res = await api_client.post(
        "/api/v1/projects",
        json={"name": "Checkout Platform", "description": "Core payment pipeline"},
        headers=headers,
    )
    assert project_res.status_code == 201
    project_id = project_res.json()["id"]

    app_res = await api_client.post(
        "/api/v1/applications",
        json={
            "projectId": project_id,
            "name": "checkout-api",
            "environment": "production",
            "serviceName": "checkout-api",
            "language": "python",
        },
        headers=headers,
    )
    assert app_res.status_code == 201
    app_id = app_res.json()["id"]

    key_res = await api_client.post(
        "/api/v1/api-keys",
        json={"applicationId": app_id, "name": "Prod OTel Collector"},
        headers=headers,
    )
    assert key_res.status_code == 201
    raw_key = key_res.json()["rawKey"]
    assert raw_key.startswith("tp_live_")

    ingest_res = await api_client.post(
        "/api/v1/telemetry/ingest",
        headers={"X-Api-Key": raw_key},
        json={
            "serviceName": "checkout-api",
            "environment": "production",
            "logs": [
                {
                    "severity": "ERROR",
                    "body": "Payment gateway timeout",
                    "traceId": "abc12345",
                }
            ],
            "metrics": [{"name": "http.server.duration", "value": 420.5, "unit": "ms"}],
            "spans": [
                {
                    "traceId": "abc12345",
                    "spanId": "span-1",
                    "operationName": "POST /checkout",
                    "statusCode": "ERROR",
                    "durationMs": 420.5,
                }
            ],
        },
    )
    assert ingest_res.status_code == 202
    assert ingest_res.json()["acceptedCounts"] == {"logs": 1, "metrics": 1, "traces": 1}

    overview_res = await api_client.get("/api/v1/services/overview", headers=headers)
    assert overview_res.status_code == 200
    assert overview_res.json()["totalApplications"] == 1


async def test_alerts_incidents_and_ai_investigation(api_client: httpx.AsyncClient) -> None:
    token, org_id = await _register_user(api_client)
    headers = {"Authorization": f"Bearer {token}", "X-Organization-Id": org_id}

    alert_res = await api_client.post(
        "/api/v1/alerts",
        json={
            "name": "High Error Rate",
            "metricName": "http.server.error_rate",
            "conditionOperator": "gt",
            "threshold": 5.0,
            "severity": "CRITICAL",
        },
        headers=headers,
    )
    assert alert_res.status_code == 201

    inc_res = await api_client.post(
        "/api/v1/incidents",
        json={
            "title": "Elevated 5xx on checkout-api",
            "serviceName": "checkout-api",
            "severity": "HIGH",
        },
        headers=headers,
    )
    assert inc_res.status_code == 201
    incident_id = inc_res.json()["id"]

    unscoped_res = await api_client.post(
        "/api/v1/ai/investigate",
        json={
            "question": "Why did latency spike?",
            "organizationId": org_id,
        },
        headers=headers,
    )
    assert unscoped_res.status_code == 422

    inv_res = await api_client.post(
        "/api/v1/ai/investigate",
        json={
            "question": "Why did checkout-api error rate spike?",
            "serviceName": "checkout-api",
            "organizationId": org_id,
            "incidentId": incident_id,
        },
        headers=headers,
    )
    assert inv_res.status_code == 202
    req_id = inv_res.json()["request"]["id"]

    list_res = await api_client.get("/api/v1/ai/requests", headers=headers)
    assert list_res.status_code == 200
    assert list_res.json()["meta"]["total"] == 1

    get_res = await api_client.get(f"/api/v1/ai/requests/{req_id}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["status"] == "PENDING"
