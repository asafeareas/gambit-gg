"""Unit tests for PGN parsing and DuckDB storage."""

from pathlib import Path

from gambit_gg.ingestion.parser import (
    extract_opening_name,
    parse_clock_seconds,
    parse_game_record,
)
from gambit_gg.ingestion.storage import GambitStore

SAMPLE_PGN = """[Event "Live Chess"]
[Site "Chess.com"]
[White "alice"]
[Black "bob"]
[Result "1-0"]
[ECO "C20"]
[ECOUrl "https://www.chess.com/openings/Kings-Pawn-Opening-1...e5"]

1. e4 {[%clk 0:09:58.5]} 1... e5 {[%clk 0:09:57.0]} 2. Qh5 {[%clk 0:09:55.0]} 2... Nc6 {[%clk 0:09:52.0]} 3. Bc4 {[%clk 0:09:50.0]} 3... Nf6 {[%clk 0:09:49.0]} 4. Qxf7# {[%clk 0:09:48.0]} 1-0
"""

SAMPLE_RAW_GAME = {
    "url": "https://www.chess.com/game/live/123456789",
    "pgn": SAMPLE_PGN,
    "time_control": "600",
    "end_time": 1735000000,
    "rated": True,
    "time_class": "rapid",
    "rules": "chess",
    "eco": "https://www.chess.com/openings/Kings-Pawn-Opening-1...e5",
    "white": {"username": "Alice", "rating": 1250, "result": "win"},
    "black": {"username": "Bob", "rating": 1230, "result": "checkmated"},
}


def test_parse_clock_seconds() -> None:
    assert parse_clock_seconds("{[%clk 0:09:58.5]}") == 598.5
    assert parse_clock_seconds("no clock here") is None


def test_extract_opening_name() -> None:
    assert (
        extract_opening_name("https://www.chess.com/openings/Sicilian-Defense-Open")
        == "Sicilian Defense Open"
    )


def test_parse_and_store_roundtrip(tmp_path: Path) -> None:
    parsed = parse_game_record(SAMPLE_RAW_GAME, "alice")
    assert parsed is not None
    game_rec, move_recs = parsed

    assert game_rec["player_color"] == "white"
    assert game_rec["result"] == "win"
    assert game_rec["termination"] == "checkmated"
    assert game_rec["num_plies"] == 7
    assert len(move_recs) == 7
    assert move_recs[0]["san"] == "e4"
    assert move_recs[0]["time_spent_seconds"] == 1.5

    db_file = tmp_path / "test.duckdb"
    with GambitStore(db_file) as store:
        g_count, m_count = store.upsert_games_and_moves([game_rec], move_recs)
        assert g_count == 1
        assert m_count == 7

        # Re-upserting the same game should stay idempotent
        store.upsert_games_and_moves([game_rec], move_recs)
        summary = store.get_player_summary("alice")
        assert summary["total_games"] == 1
        assert summary["wins"] == 1
        assert summary["total_moves"] == 7
