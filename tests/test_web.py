"""API tests for the FastAPI OP.GG web server."""

from fastapi.testclient import TestClient

from gambit_gg.web.server import app

client = TestClient(app)


def test_index_and_config_endpoints() -> None:
    resp = client.get("/")
    assert resp.status_code == 200
    assert "gambit.gg" in resp.text

    rev = client.get("/review")
    assert rev.status_code == 200
    assert "reviewMount" in rev.text

    cfg = client.get("/api/config")
    assert cfg.status_code == 200
    assert "default_username" in cfg.json()


def test_live_position_evaluate_endpoint() -> None:
    start_fen = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
    resp = client.get("/api/position/evaluate", params={"fen": start_fen, "depth": 8})
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] in ("ok", "no_engine")
    if body["status"] == "ok":
        assert isinstance(body["eval_white_cp"], int)
        assert body["best_move_uci"] is not None
