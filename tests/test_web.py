"""API tests for the FastAPI OP.GG web server."""

from fastapi.testclient import TestClient

from gambit_gg.web.server import app

client = TestClient(app)


def test_index_and_config_endpoints() -> None:
    resp = client.get("/")
    assert resp.status_code == 200
    assert "gambit.gg" in resp.text

    cfg = client.get("/api/config")
    assert cfg.status_code == 200
    assert "default_username" in cfg.json()
