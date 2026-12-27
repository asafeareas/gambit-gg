"""DuckDB local storage layer for gambit.gg."""

from pathlib import Path
from types import TracebackType
from typing import Any, Self

import duckdb
import pandas as pd


class GambitStore:
    """Manages local DuckDB persistence for games, moves, and engine evaluations."""

    def __init__(self, db_path: Path | str) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.conn = duckdb.connect(str(self.db_path))
        self.init_schema()

    def close(self) -> None:
        self.conn.close()

    def __enter__(self) -> Self:
        return self

    def __exit__(
        self,
        exc_type: type[BaseException] | None,
        exc_val: BaseException | None,
        exc_tb: TracebackType | None,
    ) -> None:
        self.close()

    def init_schema(self) -> None:
        """Create normalized tables if they do not exist."""
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS games (
                game_url VARCHAR PRIMARY KEY,
                username VARCHAR NOT NULL,
                played_at TIMESTAMP,
                time_class VARCHAR,
                time_control VARCHAR,
                rated BOOLEAN,
                player_color VARCHAR,
                player_rating INTEGER,
                opponent_username VARCHAR,
                opponent_rating INTEGER,
                result VARCHAR,
                termination VARCHAR,
                eco_code VARCHAR,
                opening_name VARCHAR,
                num_plies INTEGER,
                pgn VARCHAR
            )
            """
        )
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS moves (
                game_url VARCHAR NOT NULL,
                ply INTEGER NOT NULL,
                move_number INTEGER,
                side VARCHAR,
                is_player_move BOOLEAN,
                san VARCHAR,
                uci VARCHAR,
                fen_before VARCHAR,
                clock_seconds DOUBLE,
                time_spent_seconds DOUBLE,
                material_balance INTEGER,
                PRIMARY KEY (game_url, ply)
            )
            """
        )
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS move_evaluations (
                game_url VARCHAR NOT NULL,
                ply INTEGER NOT NULL,
                eval_before_cp INTEGER,
                eval_after_cp INTEGER,
                cp_loss INTEGER,
                best_move_uci VARCHAR,
                game_phase VARCHAR,
                error_type VARCHAR,
                depth INTEGER,
                PRIMARY KEY (game_url, ply)
            )
            """
        )
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS player_profiles (
                username VARCHAR PRIMARY KEY,
                display_name VARCHAR,
                avatar_url VARCHAR,
                title VARCHAR,
                profile_url VARCHAR,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )

    def upsert_player_profile(self, profile: dict[str, Any]) -> None:
        """Store or refresh cached Chess.com profile metadata (avatar, title, name)."""
        uname = str(profile.get("username", "")).lower()
        if not uname:
            return
        self.conn.execute("DELETE FROM player_profiles WHERE username = ?", [uname])
        self.conn.execute(
            """
            INSERT INTO player_profiles (username, display_name, avatar_url, title, profile_url)
            VALUES (?, ?, ?, ?, ?)
            """,
            [
                uname,
                profile.get("name") or profile.get("display_name"),
                profile.get("avatar") or profile.get("avatar_url"),
                profile.get("title"),
                profile.get("url") or profile.get("profile_url"),
            ],
        )

    def get_player_profile(self, username: str) -> dict[str, Any] | None:
        """Return cached profile metadata for a player, if stored."""
        row = self.conn.execute(
            """
            SELECT username, display_name, avatar_url, title, profile_url
            FROM player_profiles
            WHERE username = ?
            """,
            [username.lower()],
        ).fetchone()
        if not row:
            return None
        return {
            "username": row[0],
            "display_name": row[1],
            "avatar_url": row[2],
            "title": row[3],
            "profile_url": row[4],
        }

    def get_existing_game_urls(self, username: str) -> set[str]:
        """Return already-stored game URLs for a given user."""
        rows = self.conn.execute(
            "SELECT game_url FROM games WHERE username = ?",
            [username.lower()],
        ).fetchall()
        return {row[0] for row in rows}

    def upsert_games_and_moves(
        self,
        games: list[dict[str, Any]],
        moves: list[dict[str, Any]],
    ) -> tuple[int, int]:
        """Idempotently store games and their moves in DuckDB."""
        if not games:
            return 0, 0

        games_df = pd.DataFrame(games)
        game_urls = games_df["game_url"].tolist()

        self.conn.register("tmp_games_df", games_df)
        self.conn.execute(
            "DELETE FROM games WHERE game_url IN (SELECT game_url FROM tmp_games_df)"
        )
        self.conn.execute("INSERT INTO games SELECT * FROM tmp_games_df")
        self.conn.unregister("tmp_games_df")

        moves_count = 0
        if moves:
            moves_df = pd.DataFrame(moves)
            self.conn.register("tmp_moves_df", moves_df)
            self.conn.execute(
                "DELETE FROM moves WHERE game_url IN (SELECT DISTINCT game_url FROM tmp_moves_df)"
            )
            self.conn.execute("INSERT INTO moves SELECT * FROM tmp_moves_df")
            self.conn.unregister("tmp_moves_df")
            moves_count = len(moves_df)

        return len(game_urls), moves_count

    def get_player_summary(self, username: str) -> dict[str, Any]:
        """Return quick aggregate stats for a stored player."""
        row = self.conn.execute(
            """
            SELECT
                COUNT(*) AS total_games,
                SUM(CASE WHEN result = 'win' THEN 1 ELSE 0 END) AS wins,
                SUM(CASE WHEN result = 'loss' THEN 1 ELSE 0 END) AS losses,
                SUM(CASE WHEN result = 'draw' THEN 1 ELSE 0 END) AS draws,
                ROUND(AVG(player_rating), 1) AS avg_rating,
                MIN(played_at) AS first_game,
                MAX(played_at) AS last_game
            FROM games
            WHERE username = ?
            """,
            [username.lower()],
        ).fetchone()

        move_count = self.conn.execute(
            """
            SELECT COUNT(*)
            FROM moves m
            JOIN games g ON m.game_url = g.game_url
            WHERE g.username = ?
            """,
            [username.lower()],
        ).fetchone()[0]

        return {
            "username": username.lower(),
            "total_games": int(row[0] or 0),
            "wins": int(row[1] or 0),
            "losses": int(row[2] or 0),
            "draws": int(row[3] or 0),
            "avg_rating": float(row[4]) if row[4] is not None else 0.0,
            "first_game": row[5],
            "last_game": row[6],
            "total_moves": int(move_count or 0),
        }
