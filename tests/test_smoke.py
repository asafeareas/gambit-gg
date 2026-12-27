"""Basic smoke tests for gambit.gg."""

import gambit_gg


def test_version() -> None:
    assert gambit_gg.__version__ == "0.1.0"
