"""Tests de _normalize_url, utilisée par find_duplicates pour regrouper les doublons."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from server import _normalize_url  # noqa: E402


def test_ignore_scheme_www_and_trailing_slash():
    assert _normalize_url("https://www.example.com/page/") == _normalize_url(
        "http://example.com/page"
    )


def test_host_is_case_insensitive():
    assert _normalize_url("https://Example.COM/a") == _normalize_url("https://example.com/a")


def test_different_ports_are_not_duplicates():
    assert _normalize_url("http://localhost:8000/") != _normalize_url(
        "http://localhost:9000/#/login"
    )


def test_same_port_is_duplicate():
    assert _normalize_url("http://localhost:8000/") == _normalize_url("http://localhost:8000")


def test_query_string_is_kept():
    assert _normalize_url("https://example.com/?a=1") != _normalize_url("https://example.com/?a=2")


def test_invalid_port_does_not_crash():
    assert _normalize_url("http://example.com:abc/x")


def test_non_web_url_is_returned_as_is():
    assert _normalize_url("  javascript:alert(1) ") == "javascript:alert(1)"
