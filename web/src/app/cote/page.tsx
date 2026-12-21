import type { Metadata } from "next";
import Link from "next/link";
import { IndexTrend, PriceByYear } from "@/components/Charts";
import { EstimateRange } from "@/components/EstimateRange";
import { isSampleData } from "@/lib/catalog";
import { readEnum, readInt, readStr, TRANSMISSIONS } from "@/lib/forms";
import { listFamilies, marketTrend, valuate } from "@/lib/market";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Cote auto : estimez votre voiture" };

type SP = Record<string, string | string[] | undefined>;

export default async function Cote({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const thisYear = new Date().getUTCFullYear();
  const family = readStr(sp.modele);
  const year = readInt(sp.annee, 1990, thisYear);
  const km = readInt(sp.km, 0, 1_000_000);
  const boite = readEnum(sp.boite, TRANSMISSIONS) ?? "manuelle";
  const asked = family && year !== undefined && km !== undefined;

  const [families, trend, sample, val] = await Promise.all([
    listFamilies(), marketTrend(), isSampleData(),
    asked ? valuate(family, { year, mileageKm: km, transmission: boite }) : null,
  ]);

  return (
    <>
      <section className="stack">
        {sample && <p className="sample-badge">Prototype : cote calculée sur des annonces d&apos;exemple</p>}
        <h1>La cote Carma</h1>
        <p className="lead">Le prix de marché d&apos;une voiture d&apos;occasion, calculé sur les annonces du même modèle au Maroc.</p>
      </section>

      <div className="split">
        <div className="stack">
          {val?.estimate && (
            <section className="panel" aria-labelledby="res">
              <h2 id="res">{val.family.make} {val.family.model} {year}, {km!.toLocaleString("fr-FR")} km, boîte {boite}</h2>
              <EstimateRange e={val.estimate} />
              <div className="row">
                <Link className="btn btn-primary btn-sm" href={`/vendre?modele=${family}&annee=${year}&km=${km}&boite=${boite}`}>Vendre à ce prix</Link>
                <Link className="btn btn-sm" href={`/occasion?modele=${family}&anneeMin=${Math.max(1990, year! - 1)}`}>Voir les annonces</Link>
              </div>
            </section>
          )}
          {asked && !val && <p className="empty">Modèle inconnu. Choisissez-le dans la liste.</p>}
          {val && !val.estimate && <p className="empty">Pas encore assez d&apos;annonces de ce modèle pour une cote fiable.</p>}

          {val && val.byYear.length > 0 && (
            <section className="panel" aria-labelledby="by-year">
              <h2 id="by-year">Prix médian demandé selon l&apos;année : {val.family.make} {val.family.model}</h2>
              <PriceByYear data={val.byYear} highlight={year} />
            </section>
          )}

          <section className="panel" aria-labelledby="idx">
            <h2 id="idx">Indice Carma de l&apos;occasion</h2>
            <p className="small muted">Prix demandés comparés à la cote, tous modèles confondus. 100 : prix conformes à la cote ; au-dessus, le marché est plus cher.</p>
            <IndexTrend data={trend} />
          </section>
        </div>

        <form className="panel form" method="get" aria-labelledby="est">
          <h2 id="est">Estimer une voiture</h2>
          <div className="field"><label htmlFor="modele">Modèle</label>
            <select id="modele" name="modele" required defaultValue={family ?? ""}>
              <option value="" disabled>Choisir</option>
              {families.map((m) => <option key={m.family} value={m.family}>{m.make} {m.model}</option>)}
            </select></div>
          <div className="field"><label htmlFor="annee">Année</label>
            <input id="annee" name="annee" inputMode="numeric" required defaultValue={year ?? ""} placeholder={String(thisYear - 4)} /></div>
          <div className="field"><label htmlFor="km">Kilométrage</label>
            <input id="km" name="km" inputMode="numeric" required defaultValue={km ?? ""} placeholder="60000" /></div>
          <div className="field"><label htmlFor="boite">Boîte</label>
            <select id="boite" name="boite" defaultValue={boite}>
              <option value="manuelle">Manuelle</option><option value="automatique">Automatique</option>
            </select></div>
          <button className="btn btn-primary">Estimer</button>
          <p className="small muted">La cote tient compte de l&apos;âge, du kilométrage et de la boîte. Elle ne voit pas l&apos;état de la voiture.</p>
        </form>
      </div>
    </>
  );
}
