/**
 * SAMPLE USED-CAR MARKET, NOT REAL LISTINGS.
 *
 * Generated listings for the 12 sample models, so that search, the valuation
 * and the market index have something to work on. The generator is seeded, so
 * every run produces the same listings. Prices follow a simple depreciation
 * rule with noise; they say nothing about the real Moroccan market.
 */
import { models } from "./sample";

/** Small deterministic generator (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () => {
    const u = Math.max(next(), 1e-12);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next());
  };
  const pick = <T,>(items: readonly T[], weights?: readonly number[]): T => {
    const w = weights ?? items.map(() => 1);
    let x = next() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < items.length; i++) if ((x -= w[i]) < 0) return items[i];
    return items[items.length - 1];
  };
  return { next, normal, pick };
}

export const CITIES = ["Casablanca", "Rabat", "Marrakech", "Tanger", "Fès", "Agadir", "Meknès", "Kénitra", "Oujda", "Tétouan"] as const;
const CITY_WEIGHTS = [30, 14, 11, 10, 8, 7, 5, 5, 5, 5];

export interface SampleListing {
  family: string; make: string; model: string; version: string;
  year: number; mileageKm: number;
  fuel: "essence" | "diesel" | "hybride" | "hybride_rechargeable" | "electrique";
  transmission: "manuelle" | "automatique";
  city: string; priceMad: number; sellerType: "particulier" | "professionnel";
  description: string; status: "published" | "pending"; postedAt: Date;
}

const DESCRIPTIONS = [
  "Première main, carnet d'entretien à jour.",
  "Véhicule dédouané, entretien chez le concessionnaire.",
  "Très bon état général, pneus récents.",
  "Visite technique OK, aucun frais à prévoir.",
  "Voiture de particulier non fumeur, factures disponibles.",
  "Garantie 6 mois offerte, reprise possible.",
];

/**
 * `now` is fixed by the caller so that a seed run and the tests agree. The
 * market drifts up about 0.4 % a month, so the index has a trend to show.
 */
export function generateListings(now: Date, perModel = 50, seed = 20261221): SampleListing[] {
  const r = rng(seed);
  const out: SampleListing[] = [];
  const thisYear = now.getUTCFullYear();
  // Plug-in hybrids are generated separately below, so adding them leaves the
  // other models' listings exactly as they were.
  for (const m of models.filter((x) => x.specs.fuel !== "hybride_rechargeable")) {
    const newPrice = m.specs.priceMad ?? 200000;
    const hybrid = /hybride/i.test(m.specs.engine);
    for (let i = 0; i < perModel; i++) {
      const age = Math.min(12, Math.max(0, Math.round(Math.abs(r.normal()) * 4.5 + r.next())));
      const year = thisYear - age;
      const mileageKm = Math.max(0, Math.round((age * 15000 + r.normal() * 12000 * Math.sqrt(age + 1)) / 1000) * 1000);
      const transmission = m.specs.gearbox === "Automatique" || r.next() < 0.25 ? "automatique" : "manuelle";
      const fuel = hybrid ? "hybride" : r.pick(["diesel", "essence"] as const, [60, 40]);
      const daysAgo = Math.floor(r.next() * 120);
      const postedAt = new Date(now.getTime() - daysAgo * 86400000 - Math.floor(r.next() * 86400000));
      const drift = 1 - 0.004 * (daysAgo / 30);
      const price = newPrice
        * Math.exp(-0.105 * age)
        * (1 - 0.011 * (mileageKm / 10000))
        * (transmission === "automatique" && m.specs.gearbox !== "Automatique" ? 1.07 : 1)
        * (fuel === "diesel" ? 1.03 : 1)
        * drift
        * Math.exp(r.normal() * 0.07);
      out.push({
        family: m.slug, make: m.make, model: m.name, version: m.version,
        year, mileageKm, fuel, transmission,
        city: r.pick(CITIES, CITY_WEIGHTS),
        priceMad: Math.max(15000, Math.round(price / 500) * 500),
        sellerType: r.next() < 0.3 ? "professionnel" : "particulier",
        description: r.pick(DESCRIPTIONS),
        // A few recent ones wait for moderation, as if just submitted.
        status: daysAgo < 3 && r.next() < 0.5 ? "pending" : "published",
        postedAt,
      });
    }
  }

  // The Chinese plug-in hybrids arrived recently: a few young cars each, fewer
  // than the 12 comparables a cote needs, as on the real market.
  const rp = rng(seed + 1);
  for (const m of models.filter((x) => x.specs.fuel === "hybride_rechargeable")) {
    const newPrice = m.specs.priceMad ?? 300000;
    for (let i = 0; i < 6; i++) {
      const age = Math.min(2, Math.floor(rp.next() * 3));
      const mileageKm = Math.max(1000, Math.round((age * 15000 + rp.next() * 10000) / 1000) * 1000);
      const daysAgo = Math.floor(rp.next() * 90);
      const price = newPrice * Math.exp(-0.12 * age) * (1 - 0.011 * (mileageKm / 10000)) * Math.exp(rp.normal() * 0.05);
      out.push({
        family: m.slug, make: m.make, model: m.name, version: m.version,
        year: thisYear - age, mileageKm, fuel: "hybride_rechargeable", transmission: "automatique",
        city: rp.pick(CITIES, CITY_WEIGHTS),
        priceMad: Math.round(price / 500) * 500,
        sellerType: rp.next() < 0.5 ? "professionnel" : "particulier",
        description: rp.pick(DESCRIPTIONS),
        status: "published",
        postedAt: new Date(now.getTime() - daysAgo * 86400000 - Math.floor(rp.next() * 86400000)),
      });
    }
  }
  return out;
}

/** Invented buyers for the dealer dashboard. Obviously fake names and numbers. */
export const SAMPLE_LEAD_PEOPLE = [
  { name: "Client Exemple 1", phone: "0600000001", city: "Casablanca" },
  { name: "Client Exemple 2", phone: "0600000002", city: "Rabat" },
  { name: "Client Exemple 3", phone: "0600000003", city: "Marrakech" },
  { name: "Client Exemple 4", phone: "0600000004", city: "Tanger" },
  { name: "Client Exemple 5", phone: "0600000005", city: "Fès" },
  { name: "Client Exemple 6", phone: "0600000006", city: "Agadir" },
];
