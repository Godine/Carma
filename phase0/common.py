"""Shared pieces for the phase 0 data test: database, polite fetcher, raw page cache.

Personal data rule for phase 0: no seller names, phone numbers, e-mails or
profile links are stored. Only the seller TYPE (professional / private) is kept,
because the price test does not need anything more.
"""
from __future__ import annotations

import gzip
import hashlib
import sqlite3
import time
import urllib.robotparser
from datetime import datetime, timezone
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
CACHE = DATA / "raw"          # gzipped HTML, one file per URL
DB_PATH = DATA / "phase0.sqlite"

BASE = "https://www.moteur.ma"
USER_AGENT = "Mozilla/5.0 (compatible; phase0-price-study/0.1)"
DELAY_SECONDS = 3.0           # one request every 3 s, never in parallel

SCHEMA = """
CREATE TABLE IF NOT EXISTS ads (
    ad_id        TEXT PRIMARY KEY,
    url          TEXT NOT NULL,
    make         TEXT,
    model        TEXT,
    year         INTEGER,
    mileage_km   INTEGER,
    fuel         TEXT,
    gearbox      TEXT,
    power_cv     INTEGER,
    price_mad    INTEGER,
    city         TEXT,
    seller_type  TEXT,          -- 'pro' / 'private' / NULL; no identity
    posted_at    TEXT,          -- ISO 8601
    first_seen   TEXT NOT NULL,
    parsed_ok    INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS listing_pages (
    page        INTEGER PRIMARY KEY,
    fetched_at  TEXT NOT NULL,
    n_links     INTEGER,
    newest      TEXT,
    oldest      TEXT
);
"""


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def db() -> sqlite3.Connection:
    DATA.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB_PATH)
    con.executescript(SCHEMA)
    return con


class PoliteFetcher:
    """Single-threaded fetcher: obeys robots.txt, waits between requests,
    caches every page on disk, backs off and stops on refusals."""

    def __init__(self, delay: float = DELAY_SECONDS):
        self.delay = delay
        self.last = 0.0
        self.session = requests.Session()
        self.session.headers.update({"User-Agent": USER_AGENT,
                                     "Accept-Language": "fr-FR,fr;q=0.9"})
        self.robots = urllib.robotparser.RobotFileParser()
        r = self._get(BASE + "/robots.txt")
        self.robots.parse(r.text.splitlines() if r.ok else [])
        self.refusals = 0

    @staticmethod
    def cache_path(url: str) -> Path:
        return CACHE / (hashlib.sha1(url.encode()).hexdigest() + ".html.gz")

    def _get(self, url: str) -> requests.Response:
        wait = self.delay - (time.monotonic() - self.last)
        if wait > 0:
            time.sleep(wait)
        self.last = time.monotonic()
        return self.session.get(url, timeout=30)

    def fetch(self, url: str, use_cache: bool = True) -> str | None:
        path = self.cache_path(url)
        if use_cache and path.exists():
            return gzip.decompress(path.read_bytes()).decode("utf-8", "replace")
        if not self.robots.can_fetch(USER_AGENT, url):
            raise PermissionError(f"robots.txt disallows {url}")
        r = self._get(url)
        if r.status_code in (403, 429, 503):
            # Refused or rate limited: back off hard, stop after 3 in a row.
            self.refusals += 1
            if self.refusals >= 3:
                raise RuntimeError(f"Site refused {self.refusals} requests in a row; stopping.")
            time.sleep(60 * self.refusals)
            return None
        self.refusals = 0
        if r.status_code == 404:
            return None
        r.raise_for_status()
        CACHE.mkdir(parents=True, exist_ok=True)
        path.write_bytes(gzip.compress(r.content))
        return r.text
