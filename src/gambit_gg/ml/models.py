"""Machine learning models: error pattern clustering (KMeans) and blunder prediction (LightGBM + SHAP)."""

from typing import Any

import duckdb
import lightgbm as lgb
import numpy as np
import pandas as pd
import shap
from sklearn.cluster import KMeans
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

FEATURE_LABELS_PT = {
    "ply": "Momento da partida (lance)",
    "is_white": "Jogar de Brancas",
    "player_rating": "Seu rating",
    "rating_diff": "Diferença de rating vs. oponente",
    "clock_seconds": "Tempo restante no relógio (s)",
    "time_spent_seconds": "Tempo gasto no lance (s)",
    "material_balance": "Vantagem/desvantagem de material",
    "eval_before_cp": "Avaliação da posição antes do lance",
    "abs_eval_before": "Desequilíbrio/tensão da posição",
    "phase_opening": "Fase: Abertura",
    "phase_middlegame": "Fase: Meio-jogo",
    "phase_endgame": "Fase: Final",
}

MODEL_FEATURES = list(FEATURE_LABELS_PT.keys())


def build_move_feature_dataset(
    conn: duckdb.DuckDBPyConnection,
    username: str,
) -> pd.DataFrame:
    """Build a move-level tabular dataset joining games, moves, and Stockfish evaluations."""
    df = conn.execute(
        """
        SELECT
            e.game_url,
            e.ply,
            m.move_number,
            CASE WHEN g.player_color = 'white' THEN 1 ELSE 0 END AS is_white,
            g.player_rating,
            (g.player_rating - g.opponent_rating) AS rating_diff,
            COALESCE(m.clock_seconds, -1.0) AS clock_seconds,
            COALESCE(m.time_spent_seconds, 0.0) AS time_spent_seconds,
            m.material_balance,
            e.eval_before_cp,
            ABS(e.eval_before_cp) AS abs_eval_before,
            CASE WHEN e.game_phase = 'opening' THEN 1 ELSE 0 END AS phase_opening,
            CASE WHEN e.game_phase = 'middlegame' THEN 1 ELSE 0 END AS phase_middlegame,
            CASE WHEN e.game_phase = 'endgame' THEN 1 ELSE 0 END AS phase_endgame,
            e.game_phase,
            e.cp_loss,
            e.error_type,
            CASE WHEN e.error_type = 'blunder' THEN 1 ELSE 0 END AS is_blunder
        FROM move_evaluations e
        JOIN moves m ON e.game_url = m.game_url AND e.ply = m.ply
        JOIN games g ON e.game_url = g.game_url
        WHERE g.username = ?
        """,
        [username.lower()],
    ).df()
    return df


def train_blunder_predictor(df: pd.DataFrame, random_state: int = 42) -> dict[str, Any]:
    """Train a LightGBM classifier to predict blunders and compute SHAP feature importance."""
    if len(df) < 40 or df["is_blunder"].nunique() < 2:
        return {
            "status": "insufficient_data",
            "message": "Avalie mais partidas com o Stockfish para treinar o modelo de previsão de blunders.",
        }

    x = df[MODEL_FEATURES].astype(float)
    y = df["is_blunder"].astype(int)

    class_counts = y.value_counts()
    if int(class_counts.min()) < 5:
        return {
            "status": "insufficient_data",
            "message": "Poucos exemplos de blunders/não-blunders para validação estratificada.",
        }

    x_train, x_test, y_train, y_test = train_test_split(
        x, y, test_size=0.25, random_state=random_state, stratify=y
    )

    model = lgb.LGBMClassifier(
        n_estimators=120,
        learning_rate=0.05,
        num_leaves=15,
        min_child_samples=10,
        class_weight="balanced",
        random_state=random_state,
        verbose=-1,
    )
    model.fit(x_train, y_train)

    y_prob = model.predict_proba(x_test)[:, 1]
    roc_auc = float(roc_auc_score(y_test, y_prob))
    pr_auc = float(average_precision_score(y_test, y_prob))

    explainer = shap.TreeExplainer(model)
    shap_values = explainer.shap_values(x_test)
    if isinstance(shap_values, list):
        shap_arr = np.asarray(shap_values[1])
    elif np.asarray(shap_values).ndim == 3:
        shap_arr = np.asarray(shap_values)[:, :, 1]
    else:
        shap_arr = np.asarray(shap_values)

    mean_abs_shap = np.abs(shap_arr).mean(axis=0)
    importance_df = (
        pd.DataFrame(
            {
                "feature": MODEL_FEATURES,
                "label": [FEATURE_LABELS_PT[f] for f in MODEL_FEATURES],
                "mean_abs_shap": np.round(mean_abs_shap, 4),
            }
        )
        .sort_values("mean_abs_shap", ascending=False)
        .reset_index(drop=True)
    )

    return {
        "status": "ok",
        "n_samples": len(df),
        "blunder_rate_pct": round(100.0 * float(y.mean()), 1),
        "roc_auc": round(roc_auc, 3),
        "pr_auc": round(pr_auc, 3),
        "shap_importance": importance_df,
    }


def _name_error_cluster(row: pd.Series) -> str:
    """Assign an intuitive Portuguese archetype name to a cluster centroid."""
    if row["clock_seconds"] >= 0 and row["clock_seconds"] < 45:
        return "Erros sob Pressão de Tempo"
    if row["ply"] <= 20:
        return "Tropeços na Abertura"
    if row["eval_before_cp"] >= 200:
        return "Vantagem Desperdiçada"
    if row["eval_before_cp"] <= -200:
        return "Colapso em Posição Difícil"
    return "Falhas Táticas no Meio-jogo"


def cluster_error_patterns(
    df: pd.DataFrame,
    n_clusters: int = 3,
    random_state: int = 42,
) -> pd.DataFrame:
    """Cluster mistakes and blunders (unsupervised KMeans) into recurring error archetypes."""
    errors = df[df["cp_loss"] >= 100].copy()
    if len(errors) < max(9, n_clusters * 3):
        return pd.DataFrame()

    cluster_cols = ["ply", "clock_seconds", "time_spent_seconds", "eval_before_cp", "cp_loss"]
    x_scaled = StandardScaler().fit_transform(errors[cluster_cols].astype(float))

    k = min(n_clusters, len(errors) // 3)
    kmeans = KMeans(n_clusters=k, random_state=random_state, n_init=10)
    errors["cluster"] = kmeans.fit_predict(x_scaled)

    summary = (
        errors.groupby("cluster")
        .agg(
            errors_count=("cp_loss", "count"),
            avg_ply=("ply", "mean"),
            avg_clock_sec=("clock_seconds", "mean"),
            avg_time_spent=("time_spent_seconds", "mean"),
            avg_eval_before=("eval_before_cp", "mean"),
            avg_cp_loss=("cp_loss", "mean"),
        )
        .reset_index()
    )

    summary["archetype"] = summary.apply(
        lambda r: _name_error_cluster(
            pd.Series(
                {
                    "ply": r["avg_ply"],
                    "clock_seconds": r["avg_clock_sec"],
                    "eval_before_cp": r["avg_eval_before"],
                }
            )
        ),
        axis=1,
    )
    for col in ["avg_ply", "avg_clock_sec", "avg_time_spent", "avg_eval_before", "avg_cp_loss"]:
        summary[col] = summary[col].round(1)

    return summary.sort_values("errors_count", ascending=False).reset_index(drop=True)


def generate_profile_tags_and_advice(
    summary: dict[str, Any],
    phase_df: pd.DataFrame,
    tilt_df: pd.DataFrame,
    time_stats: dict[str, Any],
    ml_result: dict[str, Any],
) -> tuple[list[tuple[str, str]], list[str]]:
    """Generate OP.GG-style profile badges (label, tone) and top 3 actionable study priorities."""
    tags: list[tuple[str, str]] = []
    advice: list[str] = []

    total = summary.get("total_games", 0)
    winrate = (100.0 * summary.get("wins", 0) / total) if total else 0.0
    if winrate >= 55:
        tags.append(("Em Ascensão", "good"))
    elif winrate <= 45 and total >= 10:
        tags.append(("Fase de Ajuste", "warn"))

    if not phase_df.empty:
        worst_phase = phase_df.sort_values("blunder_rate_pct", ascending=False).iloc[0]
        best_phase = phase_df.sort_values("blunder_rate_pct", ascending=True).iloc[0]
        phase_pt = {"opening": "Abertura", "middlegame": "Meio-jogo", "endgame": "Final"}
        worst_name = phase_pt.get(str(worst_phase["game_phase"]), str(worst_phase["game_phase"]))
        best_name = phase_pt.get(str(best_phase["game_phase"]), str(best_phase["game_phase"]))

        tags.append((f"Sólido em: {best_name}", "good"))
        tags.append((f"Gargalo em: {worst_name}", "warn"))
        advice.append(
            f"**Prioridade #1 — {worst_name}:** sua taxa de blunders chega a "
            f"**{worst_phase['blunder_rate_pct']}%** (perda média de {worst_phase['avg_cp_loss']} cp). "
            f"Foque exercícios táticos e revisão dessa fase."
        )

    if not tilt_df.empty and "2+ derrotas seguidas (Tilt)" in set(tilt_df["previous_state"]):
        tilt_row = tilt_df[tilt_df["previous_state"] == "2+ derrotas seguidas (Tilt)"].iloc[0]
        if int(tilt_row["games"]) >= 3 and float(tilt_row["winrate_pct"]) < winrate - 10:
            tags.append(("Propenso a Tilt", "warn"))
            advice.append(
                f"**Prioridade de Sessão — Controle de Tilt:** seu winrate cai para "
                f"**{tilt_row['winrate_pct']}%** após 2+ derrotas seguidas. "
                f"Faça uma pausa curta depois de perder 2 seguidas."
            )

    tt_wr = time_stats.get("winrate_in_time_trouble")
    no_tt_wr = time_stats.get("winrate_without_time_trouble")
    if tt_wr is not None and no_tt_wr is not None and (no_tt_wr - tt_wr) >= 12:
        tags.append(("Sofre no Apuro de Tempo", "warn"))
        advice.append(
            f"**Gestão de Relógio:** seu winrate cai de **{no_tt_wr}%** para **{tt_wr}%** "
            f"quando o relógio baixa de 30s. Pratique decisões mais rápidas na abertura."
        )
    elif time_stats.get("avg_seconds_per_move", 0) > 0:
        tags.append(("Boa Gestão de Relógio", "good"))

    if ml_result.get("status") == "ok" and not ml_result["shap_importance"].empty:
        top_factor = ml_result["shap_importance"].iloc[0]["label"]
        advice.append(
            f"**Insight do Modelo (SHAP):** o fator que mais influencia seus blunders "
            f"é **{top_factor}** (ROC-AUC do modelo: {ml_result['roc_auc']})."
        )

    return tags[:5], advice[:3]
