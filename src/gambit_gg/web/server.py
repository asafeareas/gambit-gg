"""FastAPI server exposing gambit.gg analytics, Stockfish, ML, and custom OP.GG UI."""

from datetime import datetime
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from gambit_gg.analysis.metrics import (
    get_activity_heatmap,
    get_blunder_anatomy,
    get_game_error_details,
    get_game_replay,
    get_opening_performance,
    get_phase_error_summary,
    get_rating_by_time_class,
    get_recent_matches,
    get_tilt_analysis,
    get_time_trouble_summary,
    get_worst_blunders,
)
from gambit_gg.analysis.stockfish_eval import evaluate_player_games, score_to_cp
from gambit_gg.config import CHESS_COM_USERNAME, DUCKDB_PATH, STOCKFISH_DEPTH, STOCKFISH_PATH
from gambit_gg.ingestion.chess_com import get_player_profile as fetch_chess_com_profile
from gambit_gg.ingestion.pipeline import sync_player_games
from gambit_gg.ingestion.storage import GambitStore
from gambit_gg.ml.models import (
    build_move_feature_dataset,
    cluster_error_patterns,
    generate_profile_tags_and_advice,
    train_blunder_predictor,
)

STATIC_DIR = Path(__file__).resolve().parent / "static"

app = FastAPI(title="gambit.gg API", version="0.2.0")
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


class SyncRequest(BaseModel):
    max_games: int = 100


class EvaluateRequest(BaseModel):
    max_games: int = 25
    depth: int = STOCKFISH_DEPTH


def _clean_value(value: Any) -> Any:
    if isinstance(value, (datetime, pd.Timestamp)):
        return value.isoformat()
    if pd.isna(value):
        return None
    if hasattr(value, "item"):
        return value.item()
    return value


def _df_to_records(df: pd.DataFrame) -> list[dict[str, Any]]:
    if df.empty:
        return []
    return [
        {col: _clean_value(val) for col, val in row.items()}
        for row in df.to_dict(orient="records")
    ]


@app.get("/")
def serve_index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/review")
def serve_review() -> FileResponse:
    return FileResponse(STATIC_DIR / "review.html")


@app.get("/api/config")
def get_client_config() -> dict[str, Any]:
    return {
        "default_username": CHESS_COM_USERNAME or "asafeareas",
        "default_depth": STOCKFISH_DEPTH,
    }


def _ensure_player_profile(
    store: GambitStore,
    username: str,
    force_refresh: bool = False,
) -> dict[str, Any]:
    """Return cached Chess.com profile (avatar, title, name) or fetch from public API."""
    cached = None if force_refresh else store.get_player_profile(username)
    if cached is not None:
        return cached
    try:
        raw = fetch_chess_com_profile(username, timeout=8)
        store.upsert_player_profile(raw)
        return store.get_player_profile(username) or {"username": username}
    except Exception:
        return store.get_player_profile(username) or {"username": username}


@app.get("/api/player/{username}")
def get_player_dashboard(
    username: str,
    db_path: Path = DUCKDB_PATH,
) -> dict[str, Any]:
    uname = username.strip().lower()
    if not uname:
        raise HTTPException(status_code=400, detail="Username is required.")

    with GambitStore(db_path) as store:
        profile = _ensure_player_profile(store, uname)
        summary = store.get_player_summary(uname)
        for key in ("first_game", "last_game"):
            summary[key] = _clean_value(summary.get(key))

        if summary["total_games"] == 0:
            return {
                "username": uname,
                "has_data": False,
                "profile": profile,
                "summary": summary,
            }

        ratings_df = get_rating_by_time_class(store.conn, uname)
        heatmap = get_activity_heatmap(store.conn, uname)
        openings_df = get_opening_performance(store.conn, uname, min_games=1)
        tilt_df = get_tilt_analysis(store.conn, uname)
        time_stats = get_time_trouble_summary(store.conn, uname)
        phase_df = get_phase_error_summary(store.conn, uname)
        anatomy_df = get_blunder_anatomy(store.conn, uname)
        worst_df = get_worst_blunders(store.conn, uname, limit=12)
        matches_df = get_recent_matches(store.conn, uname, limit=40)
        ml_df = build_move_feature_dataset(store.conn, uname)

    ml_raw = train_blunder_predictor(ml_df) if not ml_df.empty else {"status": "insufficient_data"}
    clusters_df = cluster_error_patterns(ml_df, n_clusters=3) if not ml_df.empty else pd.DataFrame()
    tags, advice = generate_profile_tags_and_advice(
        summary, phase_df, tilt_df, time_stats, ml_raw
    )

    ml_payload: dict[str, Any] = {
        "status": ml_raw.get("status"),
        "message": ml_raw.get("message"),
        "n_samples": ml_raw.get("n_samples", 0),
        "blunder_rate_pct": ml_raw.get("blunder_rate_pct", 0.0),
        "roc_auc": ml_raw.get("roc_auc"),
        "pr_auc": ml_raw.get("pr_auc"),
        "shap_importance": (
            _df_to_records(ml_raw["shap_importance"])
            if ml_raw.get("status") == "ok"
            else []
        ),
    }

    return {
        "username": uname,
        "has_data": True,
        "profile": profile,
        "summary": summary,
        "evaluated_moves_count": len(ml_df),
        "ratings_by_time_class": _df_to_records(ratings_df),
        "activity_heatmap": heatmap,
        "openings": _df_to_records(openings_df),
        "tilt": _df_to_records(tilt_df),
        "time_stats": time_stats,
        "phase_summary": _df_to_records(phase_df),
        "blunder_anatomy": _df_to_records(anatomy_df),
        "worst_blunders": _df_to_records(worst_df),
        "recent_matches": _df_to_records(matches_df),
        "ml": ml_payload,
        "error_clusters": _df_to_records(clusters_df),
        "tags": [{"label": lbl, "tone": tone} for lbl, tone in tags],
        "advice": advice,
    }


@app.get("/api/game/details")
def get_game_details(game_url: str = Query(...)) -> dict[str, Any]:
    with GambitStore(DUCKDB_PATH) as store:
        details_df = get_game_error_details(store.conn, game_url)
        replay = get_game_replay(store.conn, game_url)
    return {
        "game_url": game_url,
        "player_color": replay["player_color"],
        "game_meta": replay.get("game_meta", {}),
        "initial_fen": replay["initial_fen"],
        "moves": replay["moves"],
        "errors": _df_to_records(details_df),
    }


@app.get("/api/position/evaluate")
def evaluate_single_position(
    fen: str = Query(...),
    depth: int = Query(10, ge=4, le=16),
) -> dict[str, Any]:
    """Evaluate a single simulated FEN position live with local Stockfish."""
    import chess
    import chess.engine

    try:
        board = chess.Board(fen)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="FEN inválido.") from exc

    if board.is_checkmate():
        winner_cp = -1000 if board.turn == chess.WHITE else 1000
        return {"eval_white_cp": winner_cp, "best_move_uci": None, "status": "checkmate"}
    if board.is_stalemate() or board.is_insufficient_material():
        return {"eval_white_cp": 0, "best_move_uci": None, "status": "draw"}

    if not STOCKFISH_PATH or not Path(STOCKFISH_PATH).exists():
        return {"eval_white_cp": None, "best_move_uci": None, "status": "no_engine"}

    with chess.engine.SimpleEngine.popen_uci(STOCKFISH_PATH) as engine:
        info = engine.analyse(board, chess.engine.Limit(depth=depth))
        eval_white_cp = score_to_cp(info["score"], chess.WHITE)
        pv = info.get("pv")
        best_move_uci = pv[0].uci() if pv else None

    return {
        "eval_white_cp": eval_white_cp,
        "best_move_uci": best_move_uci,
        "status": "ok",
    }


@app.post("/api/player/{username}/sync")
def trigger_sync(username: str, payload: SyncRequest) -> dict[str, Any]:
    try:
        uname = username.strip()
        res = sync_player_games(username=uname, max_games=payload.max_games)
        with GambitStore(DUCKDB_PATH) as store:
            _ensure_player_profile(store, uname.lower(), force_refresh=True)
        for key in ("first_game", "last_game"):
            res[key] = _clean_value(res.get(key))
        return {"status": "ok", "summary": res}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Erro ao sincronizar com Chess.com: {exc}") from exc


@app.post("/api/player/{username}/evaluate")
def trigger_evaluate(username: str, payload: EvaluateRequest) -> dict[str, Any]:
    try:
        evaluated = evaluate_player_games(
            username=username.strip(),
            max_games=payload.max_games,
            depth=payload.depth,
        )
        return {"status": "ok", "evaluated_moves": evaluated}
    except FileNotFoundError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Erro na avaliação Stockfish: {exc}") from exc
