import Link from "next/link";
import { compareHref, formatMad, isSampleData, listModels } from "@/lib/catalog";
import styles from "./home.module.css";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [models, sample] = await Promise.all([listModels(), isSampleData()]);
  return (
    <>
      <section className={styles.intro}>
        {sample && <p className="sample-badge">Prototype : critiques et notes d&apos;exemple</p>}
        <h1>Voitures neuves : l&apos;avis des critiques, au prix marocain</h1>
        <p className={styles.lead}>Carma rassemble les notes des essais publiés par les magazines automobiles, les ramène sur 100 et les compare côte à côte.</p>
        <Link href={compareHref(models.map((m) => m.slug).slice(0, 4))} className={`btn btn-primary ${styles.cta}`}>Comparer les citadines</Link>
      </section>
      <section aria-labelledby="models-title" className={styles.list}>
        <h2 id="models-title">Citadines</h2>
        <ul className={styles.grid}>
          {models.map((m) => (
            <li key={m.slug}>
              <Link href={`/neuf/${m.slug}`} className={styles.card}>
                <div className="photo" style={{ aspectRatio: "16 / 9" }}>{m.make} {m.name}</div>
                <span className={styles.name}>{m.make} {m.name}</span>
                <span className={styles.meta}>Note Carma <strong>{m.carmaScore ?? "–"}</strong> · {formatMad(m.specs.priceMad)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
