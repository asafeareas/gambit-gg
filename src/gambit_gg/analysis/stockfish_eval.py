"""Stockfish-backed move evaluation, game phase detection, and blunder classification."""

import argparse
from pathlib import Path
from typing import Any

import chess
import chess.engine
import pandas as pd

from gambit_gg.config import DUCKDB_PATH, STOCKFISH_DEPTH, STOCKFISH_PATH
from gambit_gg.ingestion.storage import GambitStore

MATE_CP_CAP = 1000
NON_PAWN_VALUES = {
    chess.KNIGHT: 3,
    chess.BISHOP: 3,
    chess.ROOK: 5,
    chess.QUEEN: 9,
}


def detect_game_phase(board: chess.Board, ply: int) -> str:
    """Classify position into opening, middlegame, or endgame."""
    if ply <= 20:
        return "opening"
    non_pawn_material = sum(
        (len(board.pieces(pt, chess.WHITE)) + len(board.pieces(pt, chess.BLACK))) * val
        for pt, val in NON_PAWN_VALUES.items()
    )
    if non_pawn_material <= 24:
        return "endgame"
    return "middlegame"


def classify_error(cp_loss: int) -> str:
    """Classify centipawn loss into standard chess error buckets."""
    if cp_loss >= 200:
        return "blunder"
    if cp_loss >= 100:
        return "mistake"
    if cp_loss >= 50:
        return "inaccuracy"
    return "good"


def score_to_cp(score: chess.engine.PovScore, perspective: chess.Color) -> int:
    """Convert a Stockfish PovScore into capped centipawns from `perspective`."""
    pov = score.pov(perspective)
    if pov.is_mate():
        if pov == chess.engine.MateGiven:
            return MATE_CP_CAP
        mate_in = pov.mate()
        return MATE_CP_CAP if (mate_in is not None and mate_in > 0) else -MATE_CP_CAP
    cp = pov.score()
    if cp is None:
        return 0
    return max(-MATE_CP_CAP, min(MATE_CP_CAP, cp))


def evaluate_player_games(
    username: str,
    stockfish_path: str = STOCKFISH_PATH,
    db_path: Path | str = DUCKDB_PATH,
    depth: int = STOCKFISH_DEPTH,
    max_games: int = 30,
    skip_opening_plies: int = 6,
) -> int:
    """Evaluate unanalyzed player moves with Stockfish and cache results in DuckDB.

    Trade-off: skips the first `skip_opening_plies` book moves and uses moderate depth
    (default 12) so 30-50 games can be analyzed locally in minutes rather than hours.
    """
    if not stockfish_path or not Path(stockfish_path).exists():
        raise FileNotFoundError(
            "Stockfish binary not found. Set STOCKFISH_PATH in .env to your Stockfish executable."
        )

    evaluated_moves = 0
    with GambitStore(db_path) as store:
        pending_games = store.conn.execute(
            """
            SELECT g.game_url, g.player_color
            FROM games g
            WHERE g.username = ?
              AND NOT EXISTS (
                  SELECT 1 FROM move_evaluations e WHERE e.game_url = g.game_url
              )
            ORDER BY g.played_at DESC
            LIMIT ?
            """,
            [username.lower(), max_games],
        ).fetchall()

        if not pending_games:
            return 0

        limit = chess.engine.Limit(depth=depth)
        with chess.engine.SimpleEngine.popen_uci(stockfish_path) as engine:
            for game_url, player_color_str in pending_games:
                perspective = chess.WHITE if player_color_str == "white" else chess.BLACK
                moves_rows = store.conn.execute(
                    """
                    SELECT ply, uci, fen_before
                    FROM moves
                    WHERE game_url = ? AND is_player_move = TRUE AND ply > ?
                    ORDER BY ply ASC
                    """,
                    [game_url, skip_opening_plies],
                ).fetchall()

                eval_records: list[dict[str, Any]] = []
                for ply, uci, fen_before in moves_rows:
                    board = chess.Board(fen_before)
                    phase = detect_game_phase(board, ply)

                    info_before = engine.analyse(board, limit)
                    eval_before = score_to_cp(info_before["score"], perspective)
                    pv = info_before.get("pv")
                    best_move_uci = pv[0].uci() if pv else ""

                    move = chess.Move.from_uci(uci)
                    board.push(move)

                    if board.is_checkmate():
                        eval_after = MATE_CP_CAP
                    elif board.is_stalemate() or board.is_insufficient_material():
                        eval_after = 0
                    else:
                        info_after = engine.analyse(board, limit)
                        eval_after = score_to_cp(info_after["score"], perspective)

                    cp_loss = 0 if uci == best_move_uci else max(0, eval_before - eval_after)
                    eval_records.append(
                        {
                            "game_url": game_url,
                            "ply": ply,
                            "eval_before_cp": eval_before,
                            "eval_after_cp": eval_after,
                            "cp_loss": cp_loss,
                            "best_move_uci": best_move_uci,
                            "game_phase": phase,
                            "error_type": classify_error(cp_loss),
                            "depth": depth,
                        }
                    )

                if eval_records:
                    eval_df = pd.DataFrame(eval_records)
                    store.conn.register("tmp_eval_df", eval_df)
                    store.conn.execute(
                        "DELETE FROM move_evaluations WHERE game_url = ?",
                        [game_url],
                    )
                    store.conn.execute(
                        "INSERT INTO move_evaluations SELECT * FROM tmp_eval_df"
                    )
                    store.conn.unregister("tmp_eval_df")
                    evaluated_moves += len(eval_records)

    return evaluated_moves


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Evaluate cached Chess.com games with local Stockfish."
    )
    parser.add_argument("username", help="Chess.com username")
    parser.add_argument(
        "--max-games",
        type=int,
        default=30,
        help="Maximum number of unanalyzed games to evaluate (default: 30)",
    )
    parser.add_argument(
        "--depth",
        type=int,
        default=STOCKFISH_DEPTH,
        help="Stockfish search depth (default from .env or 12)",
    )
    parser.add_argument(
        "--db-path",
        type=str,
        default=str(DUCKDB_PATH),
        help="Path to DuckDB file",
    )
    args = parser.parse_args()

    count = evaluate_player_games(
        username=args.username,
        depth=args.depth,
        max_games=args.max_games,
        db_path=args.db_path,
    )
    print(f"Stockfish avaliou {count} lances de '{args.username}' (depth={args.depth}).")


if __name__ == "__main__":
    main()
