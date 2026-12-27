"""Client for fetching player archives and games from the Chess.com Public API."""

from typing import Any

import requests

from gambit_gg.config import CHESS_COM_USER_AGENT

BASE_URL = "https://api.chess.com/pub"


def _headers() -> dict[str, str]:
    return {"User-Agent": CHESS_COM_USER_AGENT}


def get_player_profile(username: str, timeout: int = 15) -> dict[str, Any]:
    """Return public profile metadata for a Chess.com player."""
    url = f"{BASE_URL}/player/{username.lower()}"
    response = requests.get(url, headers=_headers(), timeout=timeout)
    response.raise_for_status()
    return response.json()


def get_player_archives(username: str, timeout: int = 15) -> list[str]:
    """Return the list of monthly archive URLs for a Chess.com player (oldest to newest)."""
    url = f"{BASE_URL}/player/{username.lower()}/games/archives"
    response = requests.get(url, headers=_headers(), timeout=timeout)
    response.raise_for_status()
    return response.json().get("archives", [])


def fetch_archive_games(archive_url: str, timeout: int = 20) -> list[dict[str, Any]]:
    """Fetch all games from a single monthly archive URL."""
    response = requests.get(archive_url, headers=_headers(), timeout=timeout)
    response.raise_for_status()
    return response.json().get("games", [])


def fetch_recent_games(
    username: str,
    max_games: int = 100,
    rules: str = "chess",
    existing_urls: set[str] | None = None,
) -> list[dict[str, Any]]:
    """Fetch the most recent standard games for a player, newest first.

    Stops early once `max_games` new games (excluding `existing_urls`) are collected.
    """
    existing = existing_urls or set()
    archives = get_player_archives(username)
    collected: list[dict[str, Any]] = []

    for archive_url in reversed(archives):
        games = fetch_archive_games(archive_url)
        for game in reversed(games):
            if game.get("rules") != rules:
                continue
            if not game.get("pgn"):
                continue
            url = game.get("url")
            if not url or url in existing:
                continue
            collected.append(game)
            if len(collected) >= max_games:
                return collected

    return collected
