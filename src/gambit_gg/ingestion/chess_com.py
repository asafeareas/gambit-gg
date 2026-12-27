"""Client for fetching player archives and games from the Chess.com Public API."""

from typing import Any
import requests

from gambit_gg.config import CHESS_COM_USER_AGENT

BASE_URL = "https://api.chess.com/pub"


def get_player_archives(username: str, timeout: int = 15) -> list[str]:
    """Return the list of monthly archive URLs for a Chess.com player."""
    url = f"{BASE_URL}/player/{username.lower()}/games/archives"
    headers = {"User-Agent": CHESS_COM_USER_AGENT}
    response = requests.get(url, headers=headers, timeout=timeout)
    response.raise_for_status()
    return response.json().get("archives", [])


def fetch_archive_games(archive_url: str, timeout: int = 20) -> list[dict[str, Any]]:
    """Fetch all games from a single monthly archive URL."""
    headers = {"User-Agent": CHESS_COM_USER_AGENT}
    response = requests.get(archive_url, headers=headers, timeout=timeout)
    response.raise_for_status()
    return response.json().get("games", [])
