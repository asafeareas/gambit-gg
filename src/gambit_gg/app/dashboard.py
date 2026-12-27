"""Streamlit entry point for the gambit.gg dashboard."""

import plotly.express as px
import streamlit as st

from gambit_gg.analysis.metrics import (
    get_opening_performance,
    get_tilt_analysis,
    get_time_trouble_summary,
)
from gambit_gg.config import DUCKDB_PATH
from gambit_gg.ingestion.pipeline import sync_player_games
from gambit_gg.ingestion.storage import GambitStore


def main() -> None:
    st.set_page_config(page_title="gambit.gg", page_icon="♟️", layout="wide")
    st.title("♟️ gambit.gg")
    st.caption("Análise inteligente de partidas do Chess.com — estilo OP.GG")

    col1, col2 = st.columns([3, 1])
    with col1:
        username = st.text_input("Usuário do Chess.com", placeholder="Ex: hikaru").strip()
    with col2:
        max_games = st.number_input(
            "Partidas para sincronizar", min_value=10, max_value=500, value=50, step=10
        )

    if st.button("Sincronizar partidas", type="primary", disabled=not username):
        with st.spinner(f"Buscando partidas de {username} no Chess.com..."):
            summary = sync_player_games(username=username, max_games=int(max_games))
        st.success(
            f"Sincronização concluída: {summary['newly_synced_games']} novas partidas "
            f"({summary['newly_synced_moves']} lances)."
        )

    if not username:
        return

    with GambitStore(DUCKDB_PATH) as store:
        summary = store.get_player_summary(username)
        if summary["total_games"] == 0:
            st.info("Nenhuma partida em cache ainda. Clique em **Sincronizar partidas** acima.")
            return

        openings_df = get_opening_performance(store.conn, username, min_games=2)
        tilt_df = get_tilt_analysis(store.conn, username)
        time_stats = get_time_trouble_summary(store.conn, username)

    m1, m2, m3, m4 = st.columns(4)
    m1.metric("Partidas em cache", summary["total_games"])
    m2.metric(
        "Vitórias / Empates / Derrotas",
        f"{summary['wins']} / {summary['draws']} / {summary['losses']}",
    )
    winrate = round(100 * summary["wins"] / summary["total_games"], 1)
    m3.metric("Winrate", f"{winrate}%")
    m4.metric("Rating médio", summary["avg_rating"])

    st.divider()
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

    st.subheader("Desempenho por Abertura")
    if not openings_df.empty:
        st.dataframe(openings_df, use_container_width=True, hide_index=True)
    else:
        st.info("Sincronize mais partidas para ver estatísticas agrupadas por abertura.")


if __name__ == "__main__":
    main()
