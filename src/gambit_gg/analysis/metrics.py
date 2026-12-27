"""SQL-backed OP.GG-style analytics on top of DuckDB games and moves tables."""

from typing import Any

import duckdb
import pandas as pd


def get_opening_performance(
    conn: duckdb.DuckDBPyConnection,
    username: str,
    min_games: int = 2,
) -> pd.DataFrame:
    """Return win/draw/loss performance grouped by color and opening."""
    return conn.execute(
        """
        SELECT
            player_color,
            eco_code,
            opening_name,
            COUNT(*) AS games,
            SUM(CASE WHEN result = 'win' THEN 1 ELSE 0 END) AS wins,
            SUM(CASE WHEN result = 'draw' THEN 1 ELSE 0 END) AS draws,
            SUM(CASE WHEN result = 'loss' THEN 1 ELSE 0 END) AS losses,
            ROUND(100.0 * AVG(CASE WHEN result = 'win' THEN 1.0 ELSE 0.0 END), 1) AS winrate_pct,
            ROUND(AVG(num_plies) / 2.0, 1) AS avg_moves
        FROM games
        WHERE username = ?
        GROUP BY player_color, eco_code, opening_name
        HAVING COUNT(*) >= ?
        ORDER BY games DESC, winrate_pct DESC
        """,
        [username.lower(), min_games],
    ).df()


def get_tilt_analysis(
    conn: duckdb.DuckDBPyConnection,
    username: str,
) -> pd.DataFrame:
    """Measure winrate drop after consecutive losses (tilt detector)."""
    return conn.execute(
        """
        WITH ordered AS (
            SELECT
                game_url,
                played_at,
                result,
                LAG(result, 1) OVER (ORDER BY played_at) AS prev_1,
                LAG(result, 2) OVER (ORDER BY played_at) AS prev_2
            FROM games
            WHERE username = ? AND played_at IS NOT NULL
        ),
        bucketed AS (
            SELECT
                result,
                CASE
                    WHEN prev_1 = 'loss' AND prev_2 = 'loss' THEN '2+ derrotas seguidas (Tilt)'
                    WHEN prev_1 = 'loss' THEN 'Após 1 derrota'
                    WHEN prev_1 = 'win' THEN 'Após vitória'
                    ELSE 'Início / Após empate'
                END AS previous_state
            FROM ordered
        )
        SELECT
            previous_state,
            COUNT(*) AS games,
            ROUND(100.0 * AVG(CASE WHEN result = 'win' THEN 1.0 ELSE 0.0 END), 1) AS winrate_pct
        FROM bucketed
        GROUP BY previous_state
        ORDER BY games DESC
        """,
        [username.lower()],
    ).df()


def get_time_trouble_summary(
    conn: duckdb.DuckDBPyConnection,
    username: str,
    threshold_seconds: float = 30.0,
) -> dict[str, Any]:
    """Summarize time management and performance in games with low clock."""
    row = conn.execute(
        """
        WITH per_game AS (
            SELECT
                g.game_url,
                g.result,
                MIN(m.clock_seconds) AS min_clock,
                AVG(m.time_spent_seconds) AS avg_time_per_move
            FROM games g
            JOIN moves m ON g.game_url = m.game_url
            WHERE g.username = ? AND m.is_player_move = TRUE
            GROUP BY g.game_url, g.result
        )
        SELECT
            COUNT(*) AS games_with_clock,
            ROUND(AVG(avg_time_per_move), 2) AS avg_seconds_per_move,
            SUM(CASE WHEN min_clock IS NOT NULL AND min_clock < ? THEN 1 ELSE 0 END) AS time_trouble_games,
            ROUND(
                100.0 * AVG(CASE WHEN min_clock IS NOT NULL AND min_clock < ? THEN CASE WHEN result = 'win' THEN 1.0 ELSE 0.0 END END),
                1
            ) AS winrate_in_time_trouble,
            ROUND(
                100.0 * AVG(CASE WHEN min_clock IS NOT NULL AND min_clock >= ? THEN CASE WHEN result = 'win' THEN 1.0 ELSE 0.0 END END),
                1
            ) AS winrate_without_time_trouble
        FROM per_game
        """,
        [username.lower(), threshold_seconds, threshold_seconds, threshold_seconds],
    ).fetchone()

    return {
        "games_with_clock": int(row[0] or 0),
        "avg_seconds_per_move": float(row[1]) if row[1] is not None else 0.0,
        "time_trouble_games": int(row[2] or 0),
        "winrate_in_time_trouble": float(row[3]) if row[3] is not None else None,
        "winrate_without_time_trouble": float(row[4]) if row[4] is not None else None,
    }
