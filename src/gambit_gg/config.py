"""Central configuration for gambit.gg."""

import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

ROOT_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT_DIR / "data"
RAW_DATA_DIR = DATA_DIR / "raw"
PROCESSED_DATA_DIR = DATA_DIR / "processed"

CHESS_COM_USERNAME = os.getenv("CHESS_COM_USERNAME", "")
CHESS_COM_USER_AGENT = os.getenv("CHESS_COM_USER_AGENT", "gambit.gg/0.1")
STOCKFISH_PATH = os.getenv("STOCKFISH_PATH", "")
DUCKDB_PATH = Path(os.getenv("DUCKDB_PATH", str(PROCESSED_DATA_DIR / "gambit_gg.duckdb")))
STOCKFISH_DEPTH = int(os.getenv("STOCKFISH_DEPTH", "12"))
