"""CLI pipeline to sync Chess.com games into local DuckDB storage."""

import argparse
from pathlib import Path
from typing import Any

from gambit_gg.config import DUCKDB_PATH
from gambit_gg.ingestion.chess_com import fetch_recent_games
from gambit_gg.ingestion.parser import parse_game_record
from gambit_gg.ingestion.storage import GambitStore


def sync_player_games(
    username: str,
    max_games: int = 100,
    db_path: Path | str = DUCKDB_PATH,
) -> dict[str, Any]:
    """Fetch new Chess.com games, parse PGNs, and store them in DuckDB."""
    with GambitStore(db_path) as store:
        existing_urls = store.get_existing_game_urls(username)
        raw_games = fetch_recent_games(
            username=username,
            max_games=max_games,
            existing_urls=existing_urls,
        )

        parsed_games: list[dict[str, Any]] = []
        parsed_moves: list[dict[str, Any]] = []
        for raw_game in raw_games:
            parsed = parse_game_record(raw_game, username)
            if parsed is None:
                continue
            game_rec, move_recs = parsed
            parsed_games.append(game_rec)
            parsed_moves.extend(move_recs)

        inserted_games, inserted_moves = store.upsert_games_and_moves(
            parsed_games,
            parsed_moves,
        )
        summary = store.get_player_summary(username)
        summary["newly_synced_games"] = inserted_games
        summary["newly_synced_moves"] = inserted_moves
        return summary


def main() -> None:
    parser = argparse.ArgumentParser(description="Sync Chess.com games into DuckDB.")
    parser.add_argument("username", help="Chess.com username")
    parser.add_argument(
        "--max-games",
        type=int,
        default=100,
        help="Maximum number of new games to fetch (default: 100)",
    )
    parser.add_argument(
        "--db-path",
        type=str,
        default=str(DUCKDB_PATH),
        help="Path to DuckDB file",
    )
    args = parser.parse_args()

    summary = sync_player_games(
        username=args.username,
        max_games=args.max_games,
        db_path=args.db_path,
    )
    print(f"Sync concluído para '{summary['username']}':")
    print(
        f"  Novas partidas: {summary['newly_synced_games']} "
        f"({summary['newly_synced_moves']} lances)"
    )
    print(
        f"  Total em cache: {summary['total_games']} partidas | "
        f"{summary['wins']}V / {summary['draws']}E / {summary['losses']}D | "
        f"Rating médio: {summary['avg_rating']}"
    )


if __name__ == "__main__":
    main()
