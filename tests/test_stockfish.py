"""Unit tests for Stockfish evaluation score conversion and checkmate handling."""

import chess
import chess.engine

from gambit_gg.analysis.stockfish_eval import MATE_CP_CAP, classify_error, score_to_cp


def test_score_to_cp_mate_given_is_positive() -> None:
    # After White delivers checkmate, it is Black's turn and Black is mated (Mate(-0))
    pov_score = chess.engine.PovScore(chess.engine.Mate(0), chess.BLACK)
    assert score_to_cp(pov_score, chess.WHITE) == MATE_CP_CAP
    assert score_to_cp(pov_score, chess.BLACK) == -MATE_CP_CAP


def test_score_to_cp_mate_in_one() -> None:
    pov_score = chess.engine.PovScore(chess.engine.Mate(1), chess.WHITE)
    assert score_to_cp(pov_score, chess.WHITE) == MATE_CP_CAP
    assert score_to_cp(pov_score, chess.BLACK) == -MATE_CP_CAP


def test_classify_error_zero_loss_is_good() -> None:
    assert classify_error(0) == "good"
    assert classify_error(200) == "blunder"
