"""Phase 0 pass/fail test.

Pass criterion (from REQUIREMENTS.md):
  1. At least 15 of the 20 most-listed models have >= 30 priced comparables
     (after cleaning), and
  2. the estimator beats a simple per-model median price.

Estimator: gradient-boosted trees on make, model, age, mileage, fuel, gearbox.
Baselines: per-model median (the stated bar) and per-model-and-year median
(a harder, more honest bar; reported, not part of the pass rule).
Metric: median absolute percentage error (MdAPE) under 5-fold cross-validation.
"""
from __future__ import annotations

import argparse
import sqlite3
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.model_selection import KFold

from common import DB_PATH, ROOT

MIN_COMPARABLES = 30
TOP_N = 20
MIN_MODELS_PASSING = 15


def load(db_path: Path) -> pd.DataFrame:
    con = sqlite3.connect(db_path)
    df = pd.read_sql("SELECT * FROM ads WHERE parsed_ok = 1", con)
    con.close()
    return df


def clean(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    stats = {"raw": len(df)}
    df = df.dropna(subset=["make", "model"])
    stats["with_make_model"] = len(df)
    df = df[df.price_mad.notna()]
    stats["with_price"] = len(df)
    this_year = date.today().year
    df = df[df.price_mad.between(10_000, 3_000_000)
            & df.year.between(1990, this_year + 1)
            & df.mileage_km.between(0, 600_000)]
    stats["plausible"] = len(df)
    # New imports listed in the used section (current or last year, under 1,000 km) are not used cars.
    df = df[~((df.year >= this_year - 1) & (df.mileage_km < 1000))]
    stats["excluding_new_imports"] = len(df)
    df = df[df.model.str.strip().str.lower() != "autre"]
    stats["excluding_model_other"] = len(df)
    # Same car re-posted: identical make/model/year/mileage/price/city.
    df = df.drop_duplicates(subset=["make", "model", "year", "mileage_km", "price_mad", "city"])
    stats["deduplicated"] = len(df)
    df = df.copy()
    df["make_model"] = df.make.str.lower().str.strip() + " " + df.model.str.lower().str.strip()
    df["age"] = this_year - df.year
    return df, stats


def mdape(y_true, y_pred) -> float:
    return float(np.median(np.abs(y_pred - y_true) / y_true) * 100)


def evaluate(df: pd.DataFrame, seed: int = 0) -> pd.DataFrame:
    feats = ["make_model", "age", "mileage_km", "fuel", "gearbox"]
    X = df[feats].copy()
    for c in ("make_model", "fuel", "gearbox"):
        X[c] = X[c].fillna("unknown").astype("category")
    y = np.log(df.price_mad.to_numpy(dtype=float))
    pred_gbm = np.empty(len(df)); pred_med = np.empty(len(df)); pred_med_y = np.empty(len(df))
    for tr, te in KFold(5, shuffle=True, random_state=seed).split(X):
        m = HistGradientBoostingRegressor(categorical_features="from_dtype",
                                          max_iter=400, learning_rate=0.05,
                                          random_state=seed)
        m.fit(X.iloc[tr], y[tr])
        pred_gbm[te] = np.exp(m.predict(X.iloc[te]))
        train = df.iloc[tr]
        overall = train.price_mad.median()
        by_model = train.groupby("make_model").price_mad.median()
        by_model_year = train.groupby(["make_model", "year"]).price_mad.median()
        test = df.iloc[te]
        pred_med[te] = test.make_model.map(by_model).fillna(overall).to_numpy()
        key = list(zip(test.make_model, test.year))
        pred_med_y[te] = [by_model_year.get(k, by_model.get(k[0], overall)) for k in key]
    out = df[["make_model", "price_mad"]].copy()
    out["gbm"], out["median_model"], out["median_model_year"] = pred_gbm, pred_med, pred_med_y
    return out


def report(df: pd.DataFrame, stats: dict) -> tuple[str, bool]:
    counts = df.make_model.value_counts()
    top = counts.head(TOP_N)
    n_ok = int((top >= MIN_COMPARABLES).sum())
    lines = ["# Phase 0 result", "", "## Data funnel", ""]
    lines += [f"| Step | Ads |", "|---|---|"] + [f"| {k} | {v} |" for k, v in stats.items()]
    lines += ["", f"## Coverage: {n_ok} of the top {len(top)} models have "
              f"{MIN_COMPARABLES}+ priced comparables (need {MIN_MODELS_PASSING})", "",
              "| Model | Priced comparables |", "|---|---|"]
    lines += [f"| {k} | {v} |" for k, v in top.items()]
    coverage_pass = n_ok >= MIN_MODELS_PASSING

    ev = evaluate(df)
    t = ev.price_mad
    overall = {name: mdape(t, ev[name]) for name in ("gbm", "median_model", "median_model_year")}
    accuracy_pass = overall["gbm"] < overall["median_model"]
    lines += ["", "## Accuracy (median absolute % error, 5-fold CV, lower is better)", "",
              "| Method | All ads | Top-20 models |", "|---|---|---|"]
    in_top = ev.make_model.isin(top.index)
    for name, label in (("gbm", "Estimator"), ("median_model", "Per-model median (pass bar)"),
                        ("median_model_year", "Per-model-and-year median (harder bar)")):
        lines.append(f"| {label} | {overall[name]:.1f}% | {mdape(t[in_top], ev[name][in_top]):.1f}% |")

    per = (ev[in_top].groupby("make_model")
           .apply(lambda g: pd.Series({"n": len(g),
                                       "estimator": mdape(g.price_mad, g.gbm),
                                       "med": mdape(g.price_mad, g.median_model)}),
                  include_groups=False)
           .sort_values("n", ascending=False))
    lines += ["", "## Per model", "", "| Model | n | Estimator | Median |", "|---|---|---|---|"]
    lines += [f"| {k} | {int(r.n)} | {r.estimator:.1f}% | {r.med:.1f}% |" for k, r in per.iterrows()]

    passed = coverage_pass and accuracy_pass
    lines += ["", "## Verdict", "",
              f"Coverage: {'PASS' if coverage_pass else 'FAIL'}. "
              f"Beats per-model median: {'PASS' if accuracy_pass else 'FAIL'}. "
              f"Overall: **{'PASS' if passed else 'FAIL'}**.",
              "", "Caveat: these are asking prices, not sale prices. The index estimates what "
              "sellers ask, which is usually above what cars sell for."]
    return "\n".join(lines) + "\n", passed


def synthetic(n: int = 6000, seed: int = 1) -> pd.DataFrame:
    """Fake but realistic-shaped data, only to check this script runs end to end."""
    rng = np.random.default_rng(seed)
    models = [("dacia", "logan", 120e3), ("dacia", "sandero", 130e3), ("renault", "clio", 150e3),
              ("peugeot", "208", 170e3), ("hyundai", "accent", 150e3), ("volkswagen", "golf", 220e3),
              ("toyota", "yaris", 160e3), ("fiat", "tipo", 160e3), ("kia", "picanto", 110e3),
              ("ford", "fiesta", 130e3), ("peugeot", "301", 150e3), ("renault", "megane", 200e3),
              ("citroen", "c3", 150e3), ("seat", "ibiza", 150e3), ("skoda", "octavia", 230e3),
              ("mercedes", "classe c", 450e3), ("bmw", "serie 3", 420e3), ("audi", "a3", 330e3),
              ("nissan", "qashqai", 280e3), ("toyota", "corolla", 230e3), ("opel", "corsa", 130e3)]
    w = np.linspace(3, 1, len(models)); w /= w.sum()
    idx = rng.choice(len(models), n, p=w)
    year = rng.integers(2005, 2026, n)
    age = date.today().year - year
    km = np.clip(age * rng.normal(17000, 5000, n), 0, 500000).astype(int)
    fuel = rng.choice(["diesel", "essence"], n, p=[0.75, 0.25])
    base = np.array([models[i][2] for i in idx])
    price = base * 0.88 ** age * np.exp(-km / 900000) * np.where(fuel == "diesel", 1.05, 1) \
        * rng.lognormal(0, 0.12, n)
    price = np.where(rng.random(n) < 0.5, np.nan, price.round(-3))  # half unpriced, as observed
    return pd.DataFrame({"make": [models[i][0] for i in idx], "model": [models[i][1] for i in idx],
                         "year": year, "mileage_km": km, "fuel": fuel, "gearbox": "manuelle",
                         "price_mad": price, "city": rng.choice(["casablanca", "rabat", "fes"], n)})


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--synthetic", action="store_true", help="self-test on fake data")
    args = ap.parse_args()
    raw = synthetic() if args.synthetic else load(DB_PATH)
    cleaned, stats = clean(raw)
    text, passed = report(cleaned, stats)
    out = ROOT / ("RESULT_synthetic.md" if args.synthetic else "RESULT.md")
    out.write_text(text)
    print(text)
    print(f"Written to {out}")
