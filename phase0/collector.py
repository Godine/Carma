"""Phase 0 collector for Moteur.ma used-car listings.

Reads only the listing pages (30 ads per page, newest first); it never opens
individual ads. Each card gives city, timestamp, price, year, gearbox, fuel and
mileage, and the ad link gives make and model. No seller identity is read or stored.

Usage:
  python3 collector.py --probe            # find how many pages cover the last 90 days
  python3 collector.py --days 90          # collect
  python3 collector.py --reparse          # rebuild the database from cached pages only
"""
from __future__ import annotations

import argparse
import gzip
import re
from datetime import datetime, timedelta

from bs4 import BeautifulSoup

from common import CACHE, PoliteFetcher, db, now_iso

LIST_URL = "https://www.moteur.ma/fr/voiture/achat-voiture-occasion"
AD_RE = re.compile(r"/detail-annonce/(\d+)/([a-z0-9-]+)\.html")

# Makes whose slug has more than one word; everything else is "first word = make".
MULTIWORD_MAKES = ["mercedes-benz", "land-rover", "alfa-romeo", "aston-martin",
                   "rolls-royce", "great-wall", "lynk-co", "ds-automobiles"]


def page_url(n: int) -> str:
    return LIST_URL + "/" if n == 1 else f"{LIST_URL}?page={n}"


def split_slug(slug: str) -> tuple[str, str]:
    for m in MULTIWORD_MAKES:
        if slug.startswith(m + "-"):
            return m, slug[len(m) + 1:].replace("-", " ")
    make, _, model = slug.partition("-")
    return make, model.replace("-", " ")


def to_int(text: str) -> int | None:
    digits = re.sub(r"[^\d]", "", text or "")
    return int(digits) if digits else None


def parse_listing(html: str) -> list[dict]:
    s = BeautifulSoup(html, "lxml")
    ads = []
    for row in s.select("div.ad-row"):
        link = row.find("a", href=AD_RE)
        if not link:
            continue
        m = AD_RE.search(link["href"])
        make, model = split_slug(m.group(2))
        t = row.select_one("span.timeago")
        city = row.select_one(".item-card9-desc a")
        price_txt = (row.select_one(".ad-price-grid") or s.new_tag("x")).get_text(" ", strip=True)
        meta = {}
        for span in row.select(".ad-meta span"):
            icon = span.find("i")
            cls = " ".join(icon.get("class", [])) if icon else ""
            meta[cls] = span.get_text(" ", strip=True)
        get = lambda key: next((v for k, v in meta.items() if key in k), None)
        ads.append({
            "ad_id": m.group(1),
            "url": link["href"],
            "make": make,
            "model": model,
            "year": to_int(get("fa-calendar")),
            "gearbox": (get("fa-cog") or "").lower() or None,
            "fuel": (get("fa-tachometer") or "").lower() or None,
            "mileage_km": to_int(get("fa-road")),
            "price_mad": to_int(price_txt) if "MAD" in price_txt else None,
            "city": city.get_text(" ", strip=True) if city else None,
            "posted_at": t["data-time"] if t and t.has_attr("data-time") else None,
        })
    return ads


def store(con, page: int, ads: list[dict]) -> None:
    for a in ads:
        con.execute("""INSERT INTO ads (ad_id,url,make,model,year,mileage_km,fuel,gearbox,
                       price_mad,city,posted_at,first_seen,parsed_ok)
                       VALUES (:ad_id,:url,:make,:model,:year,:mileage_km,:fuel,:gearbox,
                       :price_mad,:city,:posted_at,:first_seen,1)
                       ON CONFLICT(ad_id) DO UPDATE SET price_mad=excluded.price_mad,
                       mileage_km=excluded.mileage_km, posted_at=excluded.posted_at""",
                    {**a, "first_seen": now_iso()})
    times = sorted(a["posted_at"] for a in ads if a["posted_at"])
    con.execute("INSERT OR REPLACE INTO listing_pages VALUES (?,?,?,?,?)",
                (page, now_iso(), len(ads), times[-1] if times else None, times[0] if times else None))
    con.commit()


def oldest(ads: list[dict]) -> datetime | None:
    times = [a["posted_at"] for a in ads if a["posted_at"]]
    return datetime.fromisoformat(min(times)) if times else None


def probe(f: PoliteFetcher, days: int) -> int:
    """Binary search for the last page whose newest-first ads are still within `days`."""
    cutoff = datetime.now() - timedelta(days=days)
    lo, hi = 1, 8000
    while lo < hi:
        mid = (lo + hi + 1) // 2
        ads = parse_listing(f.fetch(page_url(mid)) or "")
        o = oldest(ads)
        print(f"page {mid}: {len(ads)} ads, oldest {o}")
        if ads and o and o >= cutoff:
            lo = mid
        else:
            hi = mid - 1
    print(f"Last page within {days} days: about {lo} (~{lo * 30} ads)")
    return lo


def collect(f: PoliteFetcher, days: int, max_pages: int) -> None:
    con = db()
    cutoff = datetime.now() - timedelta(days=days)
    for n in range(1, max_pages + 1):
        html = f.fetch(page_url(n), use_cache=False)
        if html is None:
            print(f"page {n}: no content, skipping"); continue
        ads = parse_listing(html)
        if not ads:
            print(f"page {n}: no ads, stopping"); break
        store(con, n, ads)
        o = oldest(ads)
        print(f"page {n}: {len(ads)} ads, {sum(a['price_mad'] is not None for a in ads)} priced, oldest {o}")
        if o and o < cutoff:
            print("Reached the cutoff."); break


def reparse() -> None:
    con = db()
    files = sorted(CACHE.glob("*.html.gz"))
    n = 0
    for i, p in enumerate(files):
        ads = parse_listing(gzip.decompress(p.read_bytes()).decode("utf-8", "replace"))
        if ads:
            store(con, -(i + 1), ads)  # page number unknown from cache; negative marks a reparse
            n += len(ads)
    print(f"Reparsed {len(files)} cached pages, {n} ad rows.")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=90)
    ap.add_argument("--max-pages", type=int, default=6000)
    ap.add_argument("--delay", type=float, default=10.0)
    ap.add_argument("--probe", action="store_true")
    ap.add_argument("--reparse", action="store_true")
    a = ap.parse_args()
    if a.reparse:
        reparse()
    else:
        f = PoliteFetcher(delay=a.delay)
        probe(f, a.days) if a.probe else collect(f, a.days, a.max_pages)
