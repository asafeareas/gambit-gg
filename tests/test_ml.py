"""Unit tests for ML blunder predictor and error clustering."""

import numpy as np
import pandas as pd

from gambit_gg.ml.models import cluster_error_patterns, train_blunder_predictor


def _synthetic_move_df(n: int = 120) -> pd.DataFrame:
    rng = np.random.default_rng(42)
    clock = rng.uniform(5, 500, size=n)
    ply = rng.integers(8, 70, size=n)
    eval_before = rng.integers(-400, 400, size=n)
    is_blunder = ((clock < 80) | (rng.random(n) < 0.25)).astype(int)
    cp_loss = np.where(is_blunder == 1, rng.integers(220, 600, size=n), rng.integers(0, 80, size=n))

    return pd.DataFrame(
        {
            "game_url": [f"https://chess.com/game/{i // 10}" for i in range(n)],
            "ply": ply,
            "move_number": ply // 2,
            "is_white": rng.integers(0, 2, size=n),
            "player_rating": rng.integers(250, 400, size=n),
            "rating_diff": rng.integers(-50, 50, size=n),
            "clock_seconds": clock,
            "time_spent_seconds": rng.uniform(1, 20, size=n),
            "material_balance": rng.integers(-5, 5, size=n),
            "eval_before_cp": eval_before,
            "abs_eval_before": np.abs(eval_before),
            "phase_opening": (ply <= 20).astype(int),
            "phase_middlegame": ((ply > 20) & (ply <= 50)).astype(int),
            "phase_endgame": (ply > 50).astype(int),
            "game_phase": np.where(ply <= 20, "opening", np.where(ply <= 50, "middlegame", "endgame")),
            "cp_loss": cp_loss,
            "error_type": np.where(is_blunder == 1, "blunder", "good"),
            "is_blunder": is_blunder,
        }
    )


def test_train_blunder_predictor_and_shap() -> None:
    df = _synthetic_move_df(120)
    res = train_blunder_predictor(df)
    assert res["status"] == "ok"
    assert 0.0 <= res["roc_auc"] <= 1.0
    assert not res["shap_importance"].empty
    assert "mean_abs_shap" in res["shap_importance"].columns


def test_cluster_error_patterns() -> None:
    df = _synthetic_move_df(120)
    clusters = cluster_error_patterns(df, n_clusters=3)
    assert not clusters.empty
    assert "archetype" in clusters.columns
