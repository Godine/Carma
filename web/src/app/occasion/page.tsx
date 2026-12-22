import type { Metadata } from "next";
import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { isSampleData } from "@/lib/catalog";
import { fuelLabel } from "@/lib/format";
import { FUELS, readEnum, readInt, readStr, TRANSMISSIONS } from "@/lib/forms";
import { listCities, listFamilies, searchListings, type SearchFilters } from "@/lib/market";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Voitures d'occasion" };

const SORTS = ["recent", "prix-asc", "prix-desc", "affaire"] as const;
const SORT_LABELS: Record<(typeof SORTS)[number], string> = {
  "recent": "Plus récentes", "prix-asc": "Prix croissant", "prix-desc": "Prix décroissant", "affaire": "Meilleures affaires",
};

type SP = Record<string, string | string[] | undefined>;

export default async function Occasion({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const thisYear = new Date().getUTCFullYear();
  const f: SearchFilters = {
    family: readStr(sp.modele), make: readStr(sp.marque), city: readStr(sp.ville),
    priceMax: readInt(sp.prixMax, 1, 10_000_000), yearMin: readInt(sp.anneeMin, 1980, thisYear), kmMax: readInt(sp.kmMax, 0, 2_000_000),
    transmission: readEnum(sp.boite, TRANSMISSIONS), fuel: readEnum(sp.carburant, FUELS),
    dealsOnly: sp.affaires === "1", sort: readEnum(sp.tri, SORTS), page: readInt(sp.page, 1, 10_000),
  };
  const [res, families, cities, sample] = await Promise.all([searchListings(f), listFamilies(), listCities(), isSampleData()]);

  const pageHref = (page: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v && k !== "page") q.set(k, v);
    if (page > 1) q.set("page", String(page));
    return `/occasion${q.size ? `?${q}` : ""}`;
  };

  return (
    <>
      <section className="stack">
        {sample && <p className="sample-badge">Prototype : annonces d&apos;exemple, prix inventés</p>}
        <h1>Voitures d&apos;occasion</h1>
        <p className="lead">Chaque annonce est comparée à la cote Carma, calculée sur les annonces du même modèle.</p>
      </section>

      <form className="panel" method="get" role="search" aria-label="Filtrer les annonces">
        <div className="grid-2 filters">
          <div className="field"><label htmlFor="modele">Modèle</label>
            <select id="modele" name="modele" defaultValue={f.family ?? ""}>
              <option value="">Tous</option>
              {families.map((m) => <option key={m.family} value={m.family}>{m.make} {m.model} ({m.listings})</option>)}
            </select></div>
          <div className="field"><label htmlFor="marque">Marque</label>
            <select id="marque" name="marque" defaultValue={f.make ?? ""}>
              <option value="">Toutes</option>
              {[...new Set(families.map((m) => m.make))].map((mk) => <option key={mk}>{mk}</option>)}
            </select></div>
          <div className="field"><label htmlFor="prixMax">Prix max (MAD)</label>
            <input id="prixMax" name="prixMax" inputMode="numeric" defaultValue={f.priceMax ?? ""} placeholder="150000" /></div>
          <div className="field"><label htmlFor="anneeMin">Année min</label>
            <input id="anneeMin" name="anneeMin" inputMode="numeric" defaultValue={f.yearMin ?? ""} placeholder={String(thisYear - 6)} /></div>
          <div className="field"><label htmlFor="kmMax">Kilométrage max</label>
            <input id="kmMax" name="kmMax" inputMode="numeric" defaultValue={f.kmMax ?? ""} placeholder="100000" /></div>
          <div className="field"><label htmlFor="ville">Ville</label>
            <select id="ville" name="ville" defaultValue={f.city ?? ""}>
              <option value="">Toutes</option>
              {cities.map((c) => <option key={c}>{c}</option>)}
            </select></div>
          <div className="field"><label htmlFor="boite">Boîte</label>
            <select id="boite" name="boite" defaultValue={f.transmission ?? ""}>
              <option value="">Toutes</option><option value="manuelle">Manuelle</option><option value="automatique">Automatique</option>
            </select></div>
          <div className="field"><label htmlFor="carburant">Carburant</label>
            <select id="carburant" name="carburant" defaultValue={f.fuel ?? ""}>
              <option value="">Tous</option>{FUELS.map((x) => <option key={x} value={x}>{fuelLabel(x)}</option>)}
            </select></div>
          <div className="field"><label htmlFor="tri">Trier par</label>
            <select id="tri" name="tri" defaultValue={f.sort ?? "recent"}>
              {SORTS.map((s) => <option key={s} value={s}>{SORT_LABELS[s]}</option>)}
            </select></div>
        </div>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div className="field"><label className="check"><input type="checkbox" name="affaires" value="1" defaultChecked={f.dealsOnly} /><span>Bonnes affaires seulement (8 % ou plus sous la cote)</span></label></div>
          <div className="row">
            <Link href="/occasion" className="btn btn-sm">Effacer</Link>
            <button className="btn btn-primary btn-sm">Rechercher</button>
          </div>
        </div>
      </form>

      <section className="stack" aria-labelledby="res">
        <h2 id="res">{res.total.toLocaleString("fr-FR")} annonce{res.total > 1 ? "s" : ""}</h2>
        {res.items.length === 0
          ? <p className="empty">Aucune annonce ne correspond. Élargissez les filtres.</p>
          : <ul className="cards">{res.items.map((l) => <li key={l.id}><ListingCard l={l} /></li>)}</ul>}
        {res.pages > 1 && (
          <nav className="pager" aria-label="Pages">
            {res.page > 1 && <Link className="btn btn-sm" href={pageHref(res.page - 1)}>Précédente</Link>}
            <span className="small muted">Page {res.page} sur {res.pages}</span>
            {res.page < res.pages && <Link className="btn btn-sm" href={pageHref(res.page + 1)}>Suivante</Link>}
          </nav>
        )}
      </section>
    </>
  );
}
