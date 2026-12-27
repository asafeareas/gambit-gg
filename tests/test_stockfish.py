"""Unit tests for Stockfish evaluation score conversion and win-probability classification."""

import chess
import chess.engine

from gambit_gg.analysis.stockfish_eval import (
    MATE_CP_CAP,
    classify_error,
    cp_to_win_prob,
    score_to_cp,
)


def test_score_to_cp_mate_given_is_positive() -> None:
    pov_score = chess.engine.PovScore(chess.engine.Mate(0), chess.BLACK)
    assert score_to_cp(pov_score, chess.WHITE) == MATE_CP_CAP
    assert score_to_cp(pov_score, chess.BLACK) == -MATE_CP_CAP


def test_score_to_cp_mate_in_one() -> None:
    pov_score = chess.engine.PovScore(chess.engine.Mate(1), chess.WHITE)
    assert score_to_cp(pov_score, chess.WHITE) == MATE_CP_CAP
    assert score_to_cp(pov_score, chess.BLACK) == -MATE_CP_CAP


def test_win_prob_avoids_false_blunders_when_decided() -> None:
    # Already completely winning (+9.0 -> +6.5): still ~98% winning, NOT a blunder
    assert classify_error(900, 650) == "good"
    # Already completely lost (-7.0 -> -9.5): still ~98% lost, NOT a blunder
    assert classify_error(-700, -950) == "good"
    # Real blunder in balanced game (+1.0 -> -1.5): huge win% drop
    assert classify_error(100, -150) == "blunder"
    # Playing the engine's exact best move is always good
    assert classify_error(100, -200, is_best_move=True) == "good"
    assert 49.9 <= cp_to_win_prob(0) <= 50.1
