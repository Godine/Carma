# Phase 0: used-car price data test

The question is whether Moteur.ma's public listings hold enough priced ads to build a credible
used-car price index, before any website is built.

## Pass criterion

At least 15 of the 20 most-listed models need 30 or more priced comparables after cleaning,
and the estimator has to beat a per-model median price. The per-model median is a weak bar:
on test data it misses by about 60%. The report therefore also shows a per-model-and-year
median, and that harder bar is the one to judge the result by.

## How it collects

The collector reads only the listing pages, which show 30 ads per page, newest first. Each card
gives the city, a timestamp, price, year, gearbox, fuel and mileage, and the ad link gives make and
model. It never opens individual ads and never reads or stores seller names, phone numbers or
profiles. It sends one request at a time, 10 seconds apart by default, obeys robots.txt and stops
after three refusals in a row. Every page is kept gzipped in `data/raw/`, so `--reparse` rebuilds
the database without fetching again.

The probe on 19 December 2026 put the 90-day cutoff at about page 1,508, which is about 45,000 ads.
At 10 seconds per page that takes about 4.2 hours.

## Run

    pip install -r requirements.txt
    python3 collector.py --probe        # find the page where 90 days ends
    python3 collector.py --days 90      # collect into data/phase0.sqlite
    python3 analyze.py                  # writes RESULT.md
    python3 analyze.py --synthetic      # checks the analysis on fake data

## Known limits of the data

The timestamp is when an ad was last bumped, not when it was first posted, so "90 days" means ads
active in the last 90 days. Many ads in the used section are new imports at 0 km, mostly without a
price, and the analysis drops them along with ads whose model is "autre". Prices are asking prices,
not sale prices, so the index will sit above real transaction prices. About half of ads carry no
price. Moteur.ma's terms forbid unauthorised use of its databases, and a legal opinion is needed
before anything built on this data is made public.
