"""Streamlit entry point for the gambit.gg dashboard."""

import streamlit as st


def main() -> None:
    st.set_page_config(page_title="gambit.gg", page_icon="♟️", layout="wide")
    st.title("♟️ gambit.gg")
    st.caption("Análise inteligente de partidas do Chess.com — estilo OP.GG")

    username = st.text_input("Usuário do Chess.com", placeholder="Ex: hikaru")
    if username:
        st.info(f"Pronto para integrar a ingestão e análise das partidas de **{username}**.")


if __name__ == "__main__":
    main()
