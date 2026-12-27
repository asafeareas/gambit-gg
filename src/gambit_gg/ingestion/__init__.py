"""Chess.com public API ingestion, PGN parsing, and DuckDB storage."""

from gambit_gg.ingestion.chess_com import (
    fetch_archive_games,
    fetch_recent_games,
    get_player_archives,
    get_player_profile,
)
from gambit_gg.ingestion.parser import parse_game_record
from gambit_gg.ingestion.storage import GambitStore

__all__ = [
    "GambitStore",
    "fetch_archive_games",
    "fetch_recent_games",
    "get_player_archives",
    "get_player_profile",
    "parse_game_record",
]
