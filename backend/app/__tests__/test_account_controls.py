from types import SimpleNamespace
from fastapi.testclient import TestClient
from app.core.auth import get_current_user
from app.routers import account
from main import app


def test_delete_uses_verified_identity_not_request_body(monkeypatch):
    deleted = []
    monkeypatch.setattr(
        account,
        "supabase",
        SimpleNamespace(
            auth=SimpleNamespace(admin=SimpleNamespace(delete_user=deleted.append))
        ),
    )
    app.dependency_overrides[get_current_user] = lambda: "verified-owner"
    try:
        with TestClient(app) as client:
            response = client.request(
                "DELETE", "/api/account", json={"user_id": "someone-else"}
            )
            assert response.status_code == 200
            assert deleted == ["verified-owner"]
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_new_financial_routes_require_authentication():
    with TestClient(app) as client:
        for method, path in [
            ("GET", "/api/decisions/workspace"),
            ("DELETE", "/api/account"),
            ("GET", "/api/account/export"),
        ]:
            assert client.request(method, path).status_code in (401, 403)
