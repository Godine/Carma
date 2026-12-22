import type { Metadata } from "next";
import Link from "next/link";
import { ModelCard } from "@/components/ModelCard";
import { isSampleData, listModels } from "@/lib/catalog";
import { FUEL_LABELS } from "@/lib/format";
import { FUELS, readEnum, readInt } from "@/lib/forms";
import { BUDGETS, filterModels, SEGMENT_LABELS, type NewCarFilters } from "@/lib/new-cars";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Voitures neuves au Maroc : prix et notes" };

type SP = Record<string, string | string[] | undefined>;
const SEGMENTS = ["citadine", "berline", "suv"] as const;
const SORTS = ["note", "prix-asc", "prix-desc"] as const;
const SORT_LABELS: Record<(typeof SORTS)[number], string> = { note: "Meilleure note", "prix-asc": "Prix croissant", "prix-desc": "Prix décroissant" };

export default async function NewCars({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const bandIndex = readInt(sp.budget, 0, BUDGETS.length - 1);
  const band = bandIndex === undefined ? undefined : BUDGETS[bandIndex];
  const f: NewCarFilters = {
    priceMin: readInt(sp.prixMin, 1, 10_000_000) ?? band?.min, priceMax: readInt(sp.prixMax, 1, 10_000_000) ?? band?.max,
    segment: readEnum(sp.type, SEGMENTS), fuel: readEnum(sp.energie, FUELS),
    automatic: sp.boite === "automatique", bootMin: readInt(sp.coffre, 1, 5000), sort: readEnum(sp.tri, SORTS),
  };
  const [models, sample] = await Promise.all([listModels(), isSampleData()]);
  const found = filterModels(models, f);
  const budgetValue = bandIndex ?? BUDGETS.findIndex((b) => b.min === f.priceMin && b.max === f.priceMax);
  const fuels = FUELS.filter((x) => models.some((m) => m.specs.fuel === x));

  return (
    <>
      <section className="stack">
        {sample && <p className="sample-badge">Prototype : critiques et prix d&apos;exemple</p>}
        <h1>Voitures neuves</h1>
        <p className="lead">Les modèles vendus au Maroc, avec leur prix catalogue et la note Carma des critiques.</p>
      </section>

      <form className="panel" method="get" role="search" aria-label="Filtrer les voitures neuves">
        <div className="grid-2 filters">
          <div className="field"><label htmlFor="budget">Budget</label>
            <select id="budget" name="budget" defaultValue={budgetValue >= 0 ? String(budgetValue) : ""}>
              <option value="">Tous les prix</option>
              {BUDGETS.map((b, i) => <option key={b.label} value={i}>{b.label}</option>)}
            </select></div>
          <div className="field"><label htmlFor="type">Carrosserie</label>
            <select id="type" name="type" defaultValue={f.segment ?? ""}>
              <option value="">Toutes</option>
              {SEGMENTS.map((s) => <option key={s} value={s}>{SEGMENT_LABELS[s]}</option>)}
            </select></div>
          <div className="field"><label htmlFor="energie">Énergie</label>
            <select id="energie" name="energie" defaultValue={f.fuel ?? ""}>
              <option value="">Toutes</option>
              {fuels.map((x) => <option key={x} value={x}>{FUEL_LABELS[x]}</option>)}
            </select></div>
          <div className="field"><label htmlFor="boite">Boîte</label>
            <select id="boite" name="boite" defaultValue={f.automatic ? "automatique" : ""}>
              <option value="">Toutes</option><option value="automatique">Automatique</option>
            </select></div>
          <div className="field"><label htmlFor="coffre">Coffre min (litres)</label>
            <input id="coffre" name="coffre" inputMode="numeric" defaultValue={f.bootMin ?? ""} placeholder="450" /></div>
          <div className="field"><label htmlFor="tri">Trier par</label>
            <select id="tri" name="tri" defaultValue={f.sort ?? "note"}>
              {SORTS.map((s) => <option key={s} value={s}>{SORT_LABELS[s]}</option>)}
            </select></div>
        </div>
        <div className="row">
          <button className="btn btn-primary">Filtrer</button>
          <Link href="/neuf" className="btn">Effacer</Link>
          <span className="small muted">{found.length} modèle{found.length > 1 ? "s" : ""}</span>
        </div>
      </form>

      {found.length > 0
        ? <ul className="mgrid">{found.map((m) => <li key={m.slug}><ModelCard m={m} /></li>)}</ul>
        : <p className="empty">Aucun modèle ne correspond. Élargissez le budget ou retirez un critère.</p>}
    </>
  );
}
