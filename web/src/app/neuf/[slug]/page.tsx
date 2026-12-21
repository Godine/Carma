import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  compareHref, formatMad, getModel, isSampleData, segmentRank, similarModels,
} from "@/lib/catalog";
import { BackIcon, CheckIcon, PlusIcon } from "@/components/icons";
import { ComparisonTables } from "@/components/ComparisonTables";
import styles from "./model.module.css";

type Params = { slug: string };

// Rendered per request from the database; the build needs no database.
export const dynamic = "force-dynamic";

// generateMetadata and the page share one lookup per request.
const loadModel = cache((slug: string) => getModel(slug));

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const model = await loadModel((await params).slug);
  return { title: model ? `${model.make} ${model.name} : avis des critiques` : "Modèle introuvable" };
}

export default async function ModelPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const model = await loadModel(slug);
  if (!model) notFound();

  const [rank, similar, sample] = await Promise.all([segmentRank(slug), similarModels(slug), isSampleData()]);
  const compared = [model, ...similar].slice(0, 4);
  const fullName = `${model.make} ${model.name}`;
  const average = (outletId: string) => {
    const vals = compared.flatMap((m) => m.reviews.filter((r) => r.outlet.id === outletId).map((r) => r.outOf100));
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  };

  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroMain}>
          <div className="title-row">
            <Link href="/" className="back" aria-label="Retour aux voitures neuves"><BackIcon /></Link>
            <h1>{fullName}</h1>
          </div>
          <p className="crumbs">Voitures neuves › Citadines › <strong>{fullName}</strong></p>
          <div className={`photo ${styles.heroPhoto}`}>Photo de la {model.name}, de profil, fond détouré</div>
          <ul className={styles.chips}>
            <li>{model.specs.engine}</li>
            <li>Boîte {model.specs.gearbox.toLowerCase()}</li>
            <li>Coffre {model.specs.bootLitres} L</li>
            {model.specs.euroNcapStars !== null && <li>Euro NCAP {model.specs.euroNcapStars} étoiles</li>}
          </ul>
        </div>

        <aside className={`panel floating ${styles.summary}`} aria-label="Résumé">
          <div>
            <p className={styles.summaryName}>{fullName}</p>
            <p className={styles.muted}>{model.version}</p>
          </div>
          <p className={styles.price}>{formatMad(model.specs.priceMad)} <span>prix catalogue au Maroc</span></p>
          <div className={styles.score}>
            <span className={styles.scoreValue}>{model.carmaScore ?? "–"}</span>
            <div>
              <p className={styles.scoreLabel}>Note Carma sur 100</p>
              {rank && <p className={styles.muted}>{rank.rank === 1 ? "1re" : `${rank.rank}e`} des {rank.of} citadines comparées</p>}
            </div>
          </div>
          <div className={styles.critics}>
            <h2 className={styles.panelTitle}>Ce qu&apos;en disent les critiques</h2>
            <ul className={styles.criticList}>
              {model.reviews.map((r) => (
                <li key={r.outlet.id}>
                  <CheckIcon />
                  <span className={styles.grow}>{r.url ? <a href={r.url} rel="noopener">{r.outlet.name}</a> : r.outlet.name}</span>
                  <strong>{r.original}</strong>
                </li>
              ))}
            </ul>
            <p className={styles.proscons}>
              <strong className={styles.pos}>Revient en positif :</strong> {model.pros.join(", ").toLowerCase()}.{" "}
              <strong className={styles.neg}>En négatif :</strong> {model.cons.join(", ").toLowerCase()}.
            </p>
          </div>
          <Link href={compareHref(compared.map((m) => m.slug))} className="btn btn-primary">Voir le comparatif complet</Link>
          <span className="btn" aria-disabled="true" title="Bientôt">Demander une offre à un concessionnaire</span>
        </aside>
      </section>

      <div className={styles.lower}>
        <section className={styles.similar}>
          <h2 className={styles.sectionTitle}>Comparée à</h2>
          <div className={styles.similarGrid}>
            {similar.map((m) => (
              <Link key={m.slug} href={`/neuf/${m.slug}`} className={styles.similarCard}>
                <div className="photo" style={{ aspectRatio: "16 / 9" }}>{m.name}</div>
                <span className={styles.similarName}>{m.make} {m.name}</span>
                <span className={styles.muted}>Note <strong>{m.carmaScore ?? "–"}</strong> · {formatMad(m.specs.priceMad)}</span>
              </Link>
            ))}
            <Link href="/" className={styles.addCard}><PlusIcon />Ajouter un modèle</Link>
          </div>
        </section>

        <section className={`panel ${styles.chart}`} aria-labelledby="chart-title">
          <div className={styles.chartHead}><h2 id="chart-title" className={styles.panelTitle}>Note par critique</h2><span className={styles.muted}>sur 100</span></div>
          <p className={styles.legend}><span className={styles.keyOwn} />{model.name} <span className={styles.keyAvg} />Moyenne des {compared.length}</p>
          <ul className={styles.bars}>
            {model.reviews.map((r) => (
              <li key={r.outlet.id}>
                <span>{r.outlet.name.replace("Magazine ", "")}</span>
                <div className={styles.barPair} aria-hidden="true">
                  <div className={styles.barOwn} style={{ width: `${r.outOf100}%` }} />
                  <div className={styles.barAvg} style={{ width: `${average(r.outlet.id)}%` }} />
                </div>
                <strong>{r.outOf100}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <ComparisonTables models={compared} focusSlug={model.slug} isSample={sample} />
    </>
  );
}
