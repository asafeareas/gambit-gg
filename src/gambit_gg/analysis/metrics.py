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


def get_rating_by_time_class(
    conn: duckdb.DuckDBPyConnection,
    username: str,
) -> pd.DataFrame:
    """Return latest rating, peak rating, and W/D/L breakdown per time class."""
    return conn.execute(
        """
        WITH ranked AS (
            SELECT
                time_class,
                player_rating,
                result,
                ROW_NUMBER() OVER (PARTITION BY time_class ORDER BY played_at DESC) AS rn
            FROM games
            WHERE username = ?
        )
        SELECT
            time_class,
            MAX(CASE WHEN rn = 1 THEN player_rating END) AS current_rating,
            MAX(player_rating) AS peak_rating,
            COUNT(*) AS games,
            SUM(CASE WHEN result = 'win' THEN 1 ELSE 0 END) AS wins,
            SUM(CASE WHEN result = 'draw' THEN 1 ELSE 0 END) AS draws,
            SUM(CASE WHEN result = 'loss' THEN 1 ELSE 0 END) AS losses,
            ROUND(100.0 * AVG(CASE WHEN result = 'win' THEN 1.0 ELSE 0.0 END), 1) AS winrate_pct
        FROM ranked
        GROUP BY time_class
        ORDER BY games DESC
        """,
        [username.lower()],
    ).df()


def get_activity_heatmap(
    conn: duckdb.DuckDBPyConnection,
    username: str,
) -> list[dict[str, Any]]:
    """Return 24-hour activity count and winrate for OP.GG-style AM/PM heatmap."""
    rows = conn.execute(
        """
        SELECT
            EXTRACT(HOUR FROM played_at)::INTEGER AS hour,
            COUNT(*) AS games,
            ROUND(100.0 * AVG(CASE WHEN result = 'win' THEN 1.0 ELSE 0.0 END), 1) AS winrate_pct
        FROM games
        WHERE username = ? AND played_at IS NOT NULL
        GROUP BY hour
        """,
        [username.lower()],
    ).fetchall()
    by_hour = {int(h): {"games": int(g), "winrate_pct": float(w or 0.0)} for h, g, w in rows}
    return [
        {
            "hour": h,
            "games": by_hour.get(h, {}).get("games", 0),
            "winrate_pct": by_hour.get(h, {}).get("winrate_pct", 0.0),
        }
        for h in range(24)
    ]


def get_recent_matches(
    conn: duckdb.DuckDBPyConnection,
    username: str,
    limit: int = 30,
) -> pd.DataFrame:
    """Return recent matches enriched with Stockfish evaluation and clock metrics."""
    return conn.execute(
        """
        WITH eval_agg AS (
            SELECT
                game_url,
                COUNT(*) AS evaluated_moves,
                ROUND(AVG(cp_loss), 1) AS avg_cp_loss,
                SUM(CASE WHEN error_type = 'blunder' THEN 1 ELSE 0 END) AS blunders,
                SUM(CASE WHEN error_type = 'mistake' THEN 1 ELSE 0 END) AS mistakes,
                SUM(CASE WHEN error_type = 'inaccuracy' THEN 1 ELSE 0 END) AS inaccuracies
            FROM move_evaluations
            GROUP BY game_url
        ),
        clock_agg AS (
            SELECT
                game_url,
                MIN(clock_seconds) AS min_clock_sec,
                ROUND(AVG(time_spent_seconds), 1) AS avg_move_sec
            FROM moves
            WHERE is_player_move = TRUE
            GROUP BY game_url
        )
        SELECT
            g.game_url,
            g.played_at,
            g.time_class,
            g.time_control,
            g.player_color,
            g.player_rating,
            g.opponent_username,
            g.opponent_rating,
            g.result,
            g.termination,
            g.eco_code,
            g.opening_name,
            g.num_plies,
            COALESCE(e.evaluated_moves, 0) AS evaluated_moves,
            e.avg_cp_loss,
            COALESCE(e.blunders, 0) AS blunders,
            COALESCE(e.mistakes, 0) AS mistakes,
            COALESCE(e.inaccuracies, 0) AS inaccuracies,
            c.min_clock_sec,
            c.avg_move_sec
        FROM games g
        LEFT JOIN eval_agg e ON g.game_url = e.game_url
        LEFT JOIN clock_agg c ON g.game_url = c.game_url
        WHERE g.username = ?
        ORDER BY g.played_at DESC
        LIMIT ?
        """,
        [username.lower(), limit],
    ).df()


def get_game_replay(
    conn: duckdb.DuckDBPyConnection,
    game_url: str,
) -> dict[str, Any]:
    """Return full move-by-move timeline (with FENs and Stockfish evals) for board replay."""
    import chess

    game_row = conn.execute(
        """
        SELECT username, player_color, player_rating, opponent_username,
               opponent_rating, opening_name, eco_code, time_class, result
        FROM games
        WHERE game_url = ?
        """,
        [game_url],
    ).fetchone()
    if game_row:
        game_meta = {
            "username": game_row[0],
            "player_color": str(game_row[1]),
            "player_rating": int(game_row[2] or 0),
            "opponent_username": game_row[3],
            "opponent_rating": int(game_row[4] or 0),
            "opening_name": game_row[5],
            "eco_code": game_row[6],
            "time_class": game_row[7],
            "result": game_row[8],
        }
    else:
        game_meta = {"player_color": "white"}
    player_color = game_meta["player_color"]

    rows = conn.execute(
        """
        SELECT
            m.ply,
            m.move_number,
            m.side,
            m.is_player_move,
            m.san,
            m.uci,
            m.fen_before,
            ROUND(m.clock_seconds, 1) AS clock_sec,
            e.eval_before_cp,
            e.eval_after_cp,
            e.cp_loss,
            e.best_move_uci,
            e.game_phase,
            e.error_type
        FROM moves m
        LEFT JOIN move_evaluations e
            ON m.game_url = e.game_url AND m.ply = e.ply
        WHERE m.game_url = ?
        ORDER BY m.ply ASC
        """,
        [game_url],
    ).fetchall()

    moves: list[dict[str, Any]] = []
    total = len(rows)
    for idx, row in enumerate(rows):
        (
            ply,
            move_number,
            side,
            is_player_move,
            san,
            uci,
            fen_before,
            clock_sec,
            eval_before_cp,
            eval_after_cp,
            cp_loss,
            best_move_uci,
            game_phase,
            error_type,
        ) = row

        if idx + 1 < total:
            fen_after = rows[idx + 1][6]
        else:
            board = chess.Board(fen_before)
            board.push(chess.Move.from_uci(uci))
            fen_after = board.fen()

        moves.append(
            {
                "ply": int(ply),
                "move_number": int(move_number),
                "side": side,
                "is_player_move": bool(is_player_move),
                "san": san,
                "uci": uci,
                "fen_before": fen_before,
                "fen_after": fen_after,
                "clock_sec": float(clock_sec) if clock_sec is not None else None,
                "eval_before_cp": int(eval_before_cp) if eval_before_cp is not None else None,
                "eval_after_cp": int(eval_after_cp) if eval_after_cp is not None else None,
                "cp_loss": int(cp_loss) if cp_loss is not None else None,
                "best_move_uci": best_move_uci,
                "game_phase": game_phase,
                "error_type": error_type,
            }
        )

    return {
        "game_url": game_url,
        "player_color": player_color,
        "game_meta": game_meta,
        "initial_fen": chess.STARTING_FEN,
        "moves": moves,
    }


def get_game_error_details(
    conn: duckdb.DuckDBPyConnection,
    game_url: str,
) -> pd.DataFrame:
    """Return key mistakes and blunders for a single game (for expandable match cards)."""
    return conn.execute(
        """
        SELECT
            m.move_number,
            m.ply,
            m.san AS played_move,
            e.best_move_uci AS stockfish_best,
            e.eval_before_cp,
            e.eval_after_cp,
            e.cp_loss,
            e.game_phase,
            e.error_type,
            ROUND(m.clock_seconds, 1) AS clock_sec
        FROM move_evaluations e
        JOIN moves m ON e.game_url = m.game_url AND e.ply = m.ply
        WHERE e.game_url = ? AND e.error_type IN ('blunder', 'mistake', 'inaccuracy')
        ORDER BY m.ply ASC
        """,
        [game_url],
    ).df()
