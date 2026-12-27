"""Tests for SQL analytics metrics."""

from datetime import datetime, timedelta
from pathlib import Path

from gambit_gg.analysis.metrics import (
    get_opening_performance,
    get_tilt_analysis,
    get_time_trouble_summary,
)
from gambit_gg.ingestion.storage import GambitStore


def test_metrics_queries(tmp_path: Path) -> None:
    db_file = tmp_path / "metrics.duckdb"
    base_time = datetime(2026, 1, 1, 12, 0, 0)

    games = [
        {
            "game_url": f"https://chess.com/game/{i}",
            "username": "alice",
            "played_at": base_time + timedelta(minutes=15 * i),
            "time_class": "rapid",
            "time_control": "600",
            "rated": True,
            "player_color": "white",
            "player_rating": 1200,
            "opponent_username": "bob",
            "opponent_rating": 1200,
            "result": res,
            "termination": "resigned",
            "eco_code": "C20",
            "opening_name": "Kings Pawn",
            "num_plies": 40,
            "pgn": "",
        }
        for i, res in enumerate(["loss", "loss", "loss", "win"])
    ]
    moves = [
        {
            "game_url": "https://chess.com/game/0",
            "ply": 1,
            "move_number": 1,
            "side": "white",
            "is_player_move": True,
            "san": "e4",
            "uci": "e2e4",
            "fen_before": "start",
            "clock_seconds": 15.0,
            "time_spent_seconds": 4.0,
            "material_balance": 0,
        },
        {
            "game_url": "https://chess.com/game/3",
            "ply": 1,
            "move_number": 1,
            "side": "white",
            "is_player_move": True,
            "san": "e4",
            "uci": "e2e4",
            "fen_before": "start",
            "clock_seconds": 400.0,
            "time_spent_seconds": 2.0,
            "material_balance": 0,
        },
    ]

    with GambitStore(db_file) as store:
        store.upsert_games_and_moves(games, moves)

        openings = get_opening_performance(store.conn, "alice", min_games=2)
        assert len(openings) == 1
        assert int(openings.iloc[0]["games"]) == 4

        tilt = get_tilt_analysis(store.conn, "alice")
        assert "2+ derrotas seguidas (Tilt)" in set(tilt["previous_state"])

        tt = get_time_trouble_summary(store.conn, "alice", threshold_seconds=30.0)
        assert tt["time_trouble_games"] == 1
        assert tt["winrate_in_time_trouble"] == 0.0
        assert tt["winrate_without_time_trouble"] == 100.0
