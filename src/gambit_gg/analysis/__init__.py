"""Game analytics, opening stats, tilt detection, and Stockfish evaluation."""

from gambit_gg.analysis.metrics import (
    get_activity_heatmap,
    get_blunder_anatomy,
    get_game_error_details,
    get_game_replay,
    get_opening_performance,
    get_phase_error_summary,
    get_rating_by_time_class,
    get_recent_matches,
    get_tilt_analysis,
    get_time_trouble_summary,
    get_worst_blunders,
)

__all__ = [
    "get_activity_heatmap",
    "get_blunder_anatomy",
    "get_game_error_details",
    "get_game_replay",
    "get_opening_performance",
    "get_phase_error_summary",
    "get_rating_by_time_class",
    "get_recent_matches",
    "get_tilt_analysis",
    "get_time_trouble_summary",
    "get_worst_blunders",
]
