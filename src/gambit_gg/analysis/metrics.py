"""SQL-backed OP.GG-style analytics on top of DuckDB games, moves, and evaluations."""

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


def get_phase_error_summary(
    conn: duckdb.DuckDBPyConnection,
    username: str,
) -> pd.DataFrame:
    """Summarize centipawn loss and blunder rates across opening, middlegame, and endgame."""
    return conn.execute(
        """
        SELECT
            e.game_phase,
            COUNT(*) AS evaluated_moves,
            ROUND(AVG(e.cp_loss), 1) AS avg_cp_loss,
            SUM(CASE WHEN e.error_type = 'blunder' THEN 1 ELSE 0 END) AS blunders,
            SUM(CASE WHEN e.error_type = 'mistake' THEN 1 ELSE 0 END) AS mistakes,
            SUM(CASE WHEN e.error_type = 'inaccuracy' THEN 1 ELSE 0 END) AS inaccuracies,
            ROUND(100.0 * AVG(CASE WHEN e.error_type = 'blunder' THEN 1.0 ELSE 0.0 END), 1) AS blunder_rate_pct
        FROM move_evaluations e
        JOIN games g ON e.game_url = g.game_url
        WHERE g.username = ?
        GROUP BY e.game_phase
        ORDER BY CASE e.game_phase
            WHEN 'opening' THEN 1
            WHEN 'middlegame' THEN 2
            ELSE 3
        END
        """,
        [username.lower()],
    ).df()


def get_blunder_anatomy(
    conn: duckdb.DuckDBPyConnection,
    username: str,
    time_trouble_seconds: float = 30.0,
) -> pd.DataFrame:
    """Categorize blunders by primary context (time trouble, opening, middlegame, endgame)."""
    return conn.execute(
        """
        SELECT
            CASE
                WHEN m.clock_seconds IS NOT NULL AND m.clock_seconds < ? THEN 'Apuro de Tempo (< 30s)'
                WHEN e.game_phase = 'opening' THEN 'Erro de Abertura'
                WHEN e.game_phase = 'endgame' THEN 'Erro no Final'
                ELSE 'Falha Tática no Meio-jogo'
            END AS blunder_category,
            COUNT(*) AS count,
            ROUND(AVG(e.cp_loss), 1) AS avg_cp_loss
        FROM move_evaluations e
        JOIN moves m ON e.game_url = m.game_url AND e.ply = m.ply
        JOIN games g ON e.game_url = g.game_url
        WHERE g.username = ? AND e.error_type = 'blunder'
        GROUP BY blunder_category
        ORDER BY count DESC
        """,
        [time_trouble_seconds, username.lower()],
    ).df()


def get_worst_blunders(
    conn: duckdb.DuckDBPyConnection,
    username: str,
    limit: int = 10,
) -> pd.DataFrame:
    """Return the player's biggest blunders for direct study."""
    return conn.execute(
        """
        SELECT
            g.played_at,
            g.opening_name,
            g.player_color,
            m.move_number,
            m.san AS played_move,
            e.best_move_uci AS stockfish_best,
            e.cp_loss,
            e.game_phase,
            ROUND(m.clock_seconds, 1) AS clock_sec,
            g.game_url
        FROM move_evaluations e
        JOIN moves m ON e.game_url = m.game_url AND e.ply = m.ply
        JOIN games g ON e.game_url = g.game_url
        WHERE g.username = ? AND e.error_type = 'blunder'
        ORDER BY e.cp_loss DESC, g.played_at DESC
        LIMIT ?
        """,
        [username.lower(), limit],
    ).df()
