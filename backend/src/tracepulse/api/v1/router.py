"""API v1 router aggregating all TracePulse REST domain endpoints."""

from fastapi import APIRouter

from tracepulse.api.v1.ai.routes import router as ai_router
from tracepulse.api.v1.alerts.routes import router as alerts_router
from tracepulse.api.v1.api_keys.routes import router as api_keys_router
from tracepulse.api.v1.applications.routes import router as applications_router
from tracepulse.api.v1.auth.routes import router as auth_router
from tracepulse.api.v1.auth.routes import users_router
from tracepulse.api.v1.health import router as health_router
from tracepulse.api.v1.incidents.routes import router as incidents_router
from tracepulse.api.v1.logs.routes import router as logs_router
from tracepulse.api.v1.metrics.routes import router as metrics_router
from tracepulse.api.v1.organizations.routes import router as organizations_router
from tracepulse.api.v1.projects.routes import router as projects_router
from tracepulse.api.v1.services.routes import router as services_router
from tracepulse.api.v1.telemetry.routes import router as telemetry_router
from tracepulse.api.v1.traces.routes import router as traces_router

api_v1_router = APIRouter()
api_v1_router.include_router(health_router)
api_v1_router.include_router(auth_router)
api_v1_router.include_router(users_router)
api_v1_router.include_router(organizations_router)
api_v1_router.include_router(projects_router)
api_v1_router.include_router(applications_router)
api_v1_router.include_router(api_keys_router)
api_v1_router.include_router(telemetry_router)
api_v1_router.include_router(logs_router)
api_v1_router.include_router(metrics_router)
api_v1_router.include_router(traces_router)
api_v1_router.include_router(services_router)
api_v1_router.include_router(alerts_router)
api_v1_router.include_router(incidents_router)
api_v1_router.include_router(ai_router)
