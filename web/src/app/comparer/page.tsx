import type { Metadata } from "next";
import Link from "next/link";
import { compareHref, formatMad, getModels, isSampleData, listModels, type ScoredModel } from "@/lib/catalog";
import { bestIndexes, ranks } from "@/lib/scores";
import { BackIcon, CloseIcon, PlusIcon } from "@/components/icons";
import { ComparisonTables } from "@/components/ComparisonTables";
import styles from "./compare.module.css";
import { CarPhoto } from "@/components/CarPhoto";

export const metadata: Metadata = { title: "Comparer" };

const MAX_MODELS = 4;

/** One line per car, built only from the data shown on the page. */
function verdicts(models: ScoredModel[]): string[] {
  const outletIds = Array.from(new Set(models.flatMap((m) => m.reviews.map((r) => r.outlet.id))));
  const wins = models.map(() => 0);
  for (const id of outletIds) {
    const vals = models.map((m) => m.reviews.find((r) => r.outlet.id === id)?.outOf100 ?? null);
    for (const i of bestIndexes(vals, { noBestIfAllEqual: true })) wins[i]++;
  }
  const r = ranks(models.map((m) => m.carmaScore));
  const boot = bestIndexes(models.map((m) => m.specs.bootLitres), { noBestIfAllEqual: true });
  const power = bestIndexes(models.map((m) => m.specs.powerHp), { noBestIfAllEqual: true });
  const ncap = models.map((m) => m.specs.euroNcapStars);
  const ncapBest = bestIndexes(ncap, { noBestIfAllEqual: true });

  return models.map((m, i) => {
    const parts: string[] = [];
    if (r[i] === 1) parts.push("Meilleure note Carma");
    else if (r[i] === models.length && models.length > 1) parts.push("Note Carma la plus basse");
    if (wins[i] > 0) parts.push(`en tête chez ${wins[i]} critique${wins[i] > 1 ? "s" : ""} sur ${outletIds.length}`);
    if (boot.has(i)) parts.push("plus grand coffre");
    if (power.has(i)) parts.push("plus puissante");
    if (ncapBest.has(i)) parts.push(`${ncap[i]} étoiles Euro NCAP`);
    else if (ncap[i] !== null && ncap[i]! <= 2) parts.push(`seulement ${ncap[i]} étoiles Euro NCAP`);
    if (parts.length === 0) return "Dans la moyenne du comparatif.";
    const text = parts.join(", ");
    return text.charAt(0).toUpperCase() + text.slice(1) + ".";
  });
}

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ modeles?: string | string[] }> }) {
  const raw = (await searchParams).modeles;
  const asked = (Array.isArray(raw) ? raw.join(",") : raw ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const fallback = asked.length ? [] : (await listModels()).filter((m) => m.segment === "citadine").map((m) => m.slug);
  const [found, sample] = await Promise.all([getModels(asked.length ? asked : fallback), isSampleData()]);
  const models = found.slice(0, MAX_MODELS);
  const r = ranks(models.map((m) => m.carmaScore));
  const lines = verdicts(models);
  const slugs = models.map((m) => m.slug);

  return (
    <>
      <section className={styles.head}>
        <div className={styles.titles}>
          <div className="title-row">
            <Link href="/" className="back" aria-label="Retour aux voitures neuves"><BackIcon /></Link>
            <h1>{models.length > 0 ? `Comparer ${models.length} modèle${models.length > 1 ? "s" : ""}` : "Comparer"}</h1>
          </div>
          <p className="crumbs">Voitures neuves › <strong>Comparatif</strong></p>
        </div>
      </section>

      {models.length === 0 ? (
        <section className="panel">
          <p>Aucun modèle reconnu dans ce lien. <Link href="/">Choisissez des modèles à comparer.</Link></p>
        </section>
      ) : (
        <>
          <section aria-label="Modèles comparés" className={styles.cards}>
            {models.map((m, i) => {
              const first = r[i] === 1;
              return (
                <article key={m.slug} className={`${styles.card} ${first ? styles.cardFirst : ""}`}>
                  <div className={styles.cardTop}>
                    <div>
                      <h2 className={styles.cardName}><Link href={`/neuf/${m.slug}`}>{m.make} {m.name}</Link></h2>
                      <p className={styles.muted}>{m.version}</p>
                    </div>
                    {models.length > 1 && (
                      <Link href={compareHref(slugs.filter((s) => s !== m.slug))} className={styles.remove}
                        aria-label={`Retirer la ${m.name} du comparatif`}><CloseIcon /></Link>
                    )}
                  </div>
                  <CarPhoto slug={m.slug} label={`${m.make} ${m.name}`} sizes="(max-width: 640px) 100vw, 320px" />
                  <div className={styles.figures}>
                    <div><p className={styles.small}>Prix catalogue</p><p className={styles.price}>{formatMad(m.specs.priceMad)}</p></div>
                    <div className={styles.right}>
                      <p className={`${styles.small} ${first ? styles.accentText : ""}`}>{first ? "1re · Note Carma" : "Note Carma"}</p>
                      <p className={`${styles.score} ${first ? styles.accentText : ""}`}>{m.carmaScore ?? "–"}</p>
                    </div>
                  </div>
                  <p className={`${styles.verdict} ${first ? styles.verdictFirst : ""}`}>{lines[i]}</p>
                  <Link href={`/neuf/${m.slug}#offre`} className={`btn ${first ? "btn-primary" : ""}`}>Demander une offre</Link>
                </article>
              );
            })}
            {models.length < MAX_MODELS && (
              <Link href="/" className={styles.add}><PlusIcon />Ajouter un modèle</Link>
            )}
          </section>

          <ComparisonTables models={models} isSample={sample} />
        </>
      )}
    </>
  );
}
