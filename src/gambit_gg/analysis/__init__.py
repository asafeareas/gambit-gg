"""Game analytics, opening stats, tilt detection, and Stockfish evaluation."""

from gambit_gg.analysis.metrics import (
    get_blunder_anatomy,
    get_opening_performance,
    get_phase_error_summary,
    get_tilt_analysis,
    get_time_trouble_summary,
    get_worst_blunders,
)

__all__ = [
    "get_blunder_anatomy",
    "get_opening_performance",
    "get_phase_error_summary",
    "get_tilt_analysis",
    "get_time_trouble_summary",
    "get_worst_blunders",
]
