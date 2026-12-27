"""Streamlit entry point for the gambit.gg OP.GG-style Chess.com dashboard."""

import plotly.express as px
import streamlit as st

from gambit_gg.analysis.metrics import (
    get_blunder_anatomy,
    get_opening_performance,
    get_phase_error_summary,
    get_tilt_analysis,
    get_time_trouble_summary,
    get_worst_blunders,
)
from gambit_gg.analysis.stockfish_eval import evaluate_player_games
from gambit_gg.config import CHESS_COM_USERNAME, DUCKDB_PATH, STOCKFISH_DEPTH
from gambit_gg.ingestion.pipeline import sync_player_games
from gambit_gg.ingestion.storage import GambitStore
from gambit_gg.ml.models import (
    build_move_feature_dataset,
    cluster_error_patterns,
    generate_profile_tags_and_advice,
    train_blunder_predictor,
)


def _render_badges(tags: list[tuple[str, str]]) -> None:
    if not tags:
        return
    pills = []
    for label, tone in tags:
        bg = "#14532d" if tone == "good" else "#78350f"
        fg = "#bbf7d0" if tone == "good" else "#fde68a"
        pills.append(
            f"<span style='display:inline-block;padding:4px 10px;margin:0 6px 6px 0;"
            f"border-radius:999px;background:{bg};color:{fg};font-size:0.85rem;font-weight:600;'>"
            f"{label}</span>"
        )
    st.markdown("".join(pills), unsafe_allow_html=True)


def main() -> None:
    st.set_page_config(page_title="gambit.gg", page_icon="♟️", layout="wide")
    st.title("♟️ gambit.gg")
    st.caption("O OP.GG para jogadores do Chess.com — Analytics, Stockfish & Machine Learning")

    with st.sidebar:
        st.header("Perfil & Pipeline")
        username = st.text_input(
            "Usuário do Chess.com",
            value=CHESS_COM_USERNAME,
            placeholder="Ex: asafeareas",
        ).strip()
        max_sync = st.number_input("Sincronizar novas partidas", 10, 500, 100, step=10)
        if st.button("1. Sincronizar Chess.com", type="primary", disabled=not username, use_container_width=True):
            with st.spinner(f"Buscando partidas de {username}..."):
                res = sync_player_games(username=username, max_games=int(max_sync))
            st.success(f"+{res['newly_synced_games']} partidas ({res['newly_synced_moves']} lances)")

        st.divider()
        max_eval = st.number_input("Partidas para avaliar (Stockfish)", 5, 100, 25, step=5)
        depth = st.slider("Profundidade Stockfish", 8, 16, int(STOCKFISH_DEPTH))
        if st.button("2. Rodar Análise Stockfish", disabled=not username, use_container_width=True):
            try:
                with st.spinner(f"Avaliando até {max_eval} partidas (depth={depth})..."):
                    evaluated = evaluate_player_games(
                        username=username,
                        depth=int(depth),
                        max_games=int(max_eval),
                    )
                st.success(f"Stockfish avaliou {evaluated} lances!")
            except FileNotFoundError as exc:
                st.error(str(exc))

    if not username:
        st.info("Digite seu usuário do Chess.com na barra lateral para começar.")
        return

    with GambitStore(DUCKDB_PATH) as store:
        summary = store.get_player_summary(username)
        if summary["total_games"] == 0:
            st.info("Nenhuma partida em cache ainda. Clique em **1. Sincronizar Chess.com** na barra lateral.")
            return

        openings_df = get_opening_performance(store.conn, username, min_games=2)
        tilt_df = get_tilt_analysis(store.conn, username)
        time_stats = get_time_trouble_summary(store.conn, username)
        phase_df = get_phase_error_summary(store.conn, username)
        anatomy_df = get_blunder_anatomy(store.conn, username)
        worst_df = get_worst_blunders(store.conn, username, limit=10)
        ml_df = build_move_feature_dataset(store.conn, username)

    ml_result = train_blunder_predictor(ml_df) if not ml_df.empty else {"status": "insufficient_data"}
    clusters_df = cluster_error_patterns(ml_df, n_clusters=3) if not ml_df.empty else ml_df
    tags, advice = generate_profile_tags_and_advice(summary, phase_df, tilt_df, time_stats, ml_result)

    # Top KPIs
    m1, m2, m3, m4, m5 = st.columns(5)
    m1.metric("Partidas em cache", summary["total_games"])
    m2.metric("V / E / D", f"{summary['wins']} / {summary['draws']} / {summary['losses']}")
    winrate = round(100 * summary["wins"] / summary["total_games"], 1)
    m3.metric("Winrate", f"{winrate}%")
    m4.metric("Rating médio", summary["avg_rating"])
    m5.metric("Lances avaliados (SF)", len(ml_df))

    _render_badges(tags)

    if advice:
        with st.container(border=True):
            st.subheader("🎯 O que estudar agora (Top Gargalos)")
            for item in advice:
                st.markdown(f"- {item}")

    tab_sf, tab_ml, tab_op = st.tabs(
        ["🎯 Raio-X de Erros (Stockfish)", "🤖 Machine Learning & SHAP", "📖 Aberturas, Tilt & Relógio"]
    )

    with tab_sf:
        if phase_df.empty:
            st.info("Rode **2. Rodar Análise Stockfish** na barra lateral para ver o Raio-X de erros.")
        else:
            c1, c2 = st.columns(2)
            with c1:
                st.subheader("Taxa de Blunders por Fase (%)")
                fig_phase = px.bar(
                    phase_df,
                    x="game_phase",
                    y="blunder_rate_pct",
                    text="blunder_rate_pct",
                    color="avg_cp_loss",
                    labels={
                        "game_phase": "Fase",
                        "blunder_rate_pct": "Taxa de Blunder (%)",
                        "avg_cp_loss": "Perda média (cp)",
                    },
                )
                st.plotly_chart(fig_phase, use_container_width=True)

            with c2:
                st.subheader("Anatomia dos seus Blunders")
                if not anatomy_df.empty:
                    fig_anat = px.bar(
                        anatomy_df,
                        x="blunder_category",
                        y="count",
                        text="count",
                        labels={"blunder_category": "Categoria", "count": "Quantidade"},
                    )
                    st.plotly_chart(fig_anat, use_container_width=True)

            st.subheader("Top 10 Piores Blunders para Revisar")
            st.dataframe(
                worst_df,
                use_container_width=True,
                hide_index=True,
                column_config={"game_url": st.column_config.LinkColumn("Partida")},
            )

    with tab_ml:
        if ml_result.get("status") != "ok":
            st.info(
                ml_result.get(
                    "message",
                    "Avalie partidas com o Stockfish para treinar o modelo LightGBM + SHAP.",
                )
            )
        else:
            k1, k2, k3 = st.columns(3)
            k1.metric("Amostras (lances)", ml_result["n_samples"])
            k2.metric("ROC-AUC (LightGBM)", ml_result["roc_auc"])
            k3.metric("Taxa de Blunder", f"{ml_result['blunder_rate_pct']}%")

            st.subheader("Fatores que mais causam seus Blunders (SHAP)")
            top_shap = ml_result["shap_importance"].head(8).iloc[::-1]
            fig_shap = px.bar(
                top_shap,
                x="mean_abs_shap",
                y="label",
                orientation="h",
                labels={"mean_abs_shap": "Impacto médio |SHAP|", "label": "Fator"},
            )
            st.plotly_chart(fig_shap, use_container_width=True)

            st.subheader("Perfis de Erro Recorrentes (Clustering KMeans)")
            if not clusters_df.empty:
                st.dataframe(
                    clusters_df[
                        [
                            "archetype",
                            "errors_count",
                            "avg_ply",
                            "avg_clock_sec",
                            "avg_eval_before",
                            "avg_cp_loss",
                        ]
                    ],
                    use_container_width=True,
                    hide_index=True,
                )

    with tab_op:
        left, right = st.columns(2)
        with left:
            st.subheader("Detector de Tilt")
            if not tilt_df.empty:
                fig_tilt = px.bar(
                    tilt_df,
                    x="previous_state",
                    y="winrate_pct",
                    text="winrate_pct",
                    labels={"previous_state": "Contexto anterior", "winrate_pct": "Winrate (%)"},
                )
                st.plotly_chart(fig_tilt, use_container_width=True)

        with right:
            st.subheader("Gestão de Tempo (< 30s no relógio)")
            t1, t2 = st.columns(2)
            t1.metric("Tempo médio por lance", f"{time_stats['avg_seconds_per_move']}s")
            t2.metric("Partidas em apuro de tempo", time_stats["time_trouble_games"])
            if time_stats["winrate_in_time_trouble"] is not None:
                st.write(
                    f"Winrate em apuro de tempo: **{time_stats['winrate_in_time_trouble']}%** "
                    f"vs. sem apuro: **{time_stats['winrate_without_time_trouble']}%**"
                )

        st.subheader("Desempenho por Abertura (Brancas vs. Pretas)")
        if not openings_df.empty:
            st.dataframe(openings_df, use_container_width=True, hide_index=True)
        else:
            st.info("Sincronize mais partidas para ver estatísticas agrupadas por abertura.")


if __name__ == "__main__":
    main()
