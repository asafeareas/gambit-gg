"""PGN and Chess.com JSON parser into normalized game and move records."""

import io
import re
from datetime import datetime, timezone
from typing import Any

import chess
import chess.pgn

CLK_PATTERN = re.compile(r"\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]")
PIECE_VALUES = {
    chess.PAWN: 1,
    chess.KNIGHT: 3,
    chess.BISHOP: 3,
    chess.ROOK: 5,
    chess.QUEEN: 9,
}

DRAW_CODES = {
    "agreed",
    "repetition",
    "stalemate",
    "insufficient",
    "50move",
    "timevsinsufficient",
}


def parse_clock_seconds(comment: str) -> float | None:
    """Extract remaining clock time in seconds from a PGN node comment."""
    match = CLK_PATTERN.search(comment)
    if not match:
        return None
    hours, minutes, seconds = match.groups()
    return int(hours) * 3600 + int(minutes) * 60 + float(seconds)


def parse_time_control(time_control: str) -> tuple[float | None, float]:
    """Parse Chess.com time_control (e.g. '600', '180+2') into (base_seconds, increment)."""
    if not time_control or "/" in time_control:
        return None, 0.0
    parts = time_control.split("+")
    try:
        base = float(parts[0])
        increment = float(parts[1]) if len(parts) > 1 else 0.0
        return base, increment
    except ValueError:
        return None, 0.0


def extract_opening_name(eco_url: str | None) -> str:
    """Derive a clean opening name from Chess.com's ECOUrl."""
    if not eco_url:
        return "Unknown"
    slug = eco_url.rstrip("/").split("/")[-1]
    return slug.replace("-", " ")


def normalize_result(result_code: str) -> str:
    """Map Chess.com per-player result string to win/loss/draw."""
    if result_code == "win":
        return "win"
    if result_code in DRAW_CODES:
        return "draw"
    return "loss"


def compute_material_balance(board: chess.Board, player_color: chess.Color) -> int:
    """Compute material balance from the player's perspective (in pawns)."""
    white_score = sum(
        len(board.pieces(piece_type, chess.WHITE)) * value
        for piece_type, value in PIECE_VALUES.items()
    )
    black_score = sum(
        len(board.pieces(piece_type, chess.BLACK)) * value
        for piece_type, value in PIECE_VALUES.items()
    )
    diff = white_score - black_score
    return diff if player_color == chess.WHITE else -diff


def parse_game_record(
    raw_game: dict[str, Any],
    username: str,
) -> tuple[dict[str, Any], list[dict[str, Any]]] | None:
    """Parse a raw Chess.com game JSON into a game dict and list of move dicts."""
    pgn_text = raw_game.get("pgn")
    game_url = raw_game.get("url")
    if not pgn_text or not game_url:
        return None

    pgn_game = chess.pgn.read_game(io.StringIO(pgn_text))
    if pgn_game is None:
        return None

    white_info = raw_game.get("white", {})
    black_info = raw_game.get("black", {})
    uname_lower = username.lower()

    if str(white_info.get("username", "")).lower() == uname_lower:
        player_side = "white"
        player_color = chess.WHITE
        player_info, opp_info = white_info, black_info
    elif str(black_info.get("username", "")).lower() == uname_lower:
        player_side = "black"
        player_color = chess.BLACK
        player_info, opp_info = black_info, white_info
    else:
        return None

    end_time = raw_game.get("end_time")
    played_at = (
        datetime.fromtimestamp(end_time, tz=timezone.utc).replace(tzinfo=None)
        if end_time
        else None
    )

    time_control = str(raw_game.get("time_control", ""))
    base_seconds, increment = parse_time_control(time_control)

    headers = pgn_game.headers
    eco_code = headers.get("ECO", "")
    opening_name = extract_opening_name(raw_game.get("eco") or headers.get("ECOUrl"))

    result_code = str(player_info.get("result", ""))
    opp_result_code = str(opp_info.get("result", ""))
    result = normalize_result(result_code)
    termination = opp_result_code if result == "win" else result_code

    board = pgn_game.board()
    moves_records: list[dict[str, Any]] = []
    prev_clock: dict[str, float | None] = {"white": base_seconds, "black": base_seconds}

    ply = 0
    for node in pgn_game.mainline():
        ply += 1
        move = node.move
        side = "white" if board.turn == chess.WHITE else "black"
        move_number = board.fullmove_number
        fen_before = board.fen()
        san = board.san(move)
        uci = move.uci()
        material_before = compute_material_balance(board, player_color)

        clock_sec = parse_clock_seconds(node.comment)
        time_spent: float | None = None
        if clock_sec is not None and prev_clock[side] is not None:
            raw_spent = prev_clock[side] - clock_sec + increment
            time_spent = max(0.0, round(raw_spent, 2))
        if clock_sec is not None:
            prev_clock[side] = clock_sec

        board.push(move)

        moves_records.append(
            {
                "game_url": game_url,
                "ply": ply,
                "move_number": move_number,
                "side": side,
                "is_player_move": side == player_side,
                "san": san,
                "uci": uci,
                "fen_before": fen_before,
                "clock_seconds": clock_sec,
                "time_spent_seconds": time_spent,
                "material_balance": material_before,
            }
        )

    game_record = {
        "game_url": game_url,
        "username": uname_lower,
        "played_at": played_at,
        "time_class": str(raw_game.get("time_class", "")),
        "time_control": time_control,
        "rated": bool(raw_game.get("rated", False)),
        "player_color": player_side,
        "player_rating": int(player_info.get("rating", 0)),
        "opponent_username": str(opp_info.get("username", "")).lower(),
        "opponent_rating": int(opp_info.get("rating", 0)),
        "result": result,
        "termination": termination,
        "eco_code": eco_code,
        "opening_name": opening_name,
        "num_plies": ply,
        "pgn": pgn_text,
    }

    return game_record, moves_records
