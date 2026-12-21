import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { compareHref, formatMad, isSampleData, listModels, type ScoredModel } from "@/lib/catalog";
import { listFamilies, searchListings } from "@/lib/market";
import styles from "./home.module.css";
import { CarPhoto } from "@/components/CarPhoto";

export const dynamic = "force-dynamic";

const SEGMENTS: { id: ScoredModel["segment"]; title: string; compare: string }[] = [
  { id: "citadine", title: "Citadines neuves", compare: "Comparer les citadines" },
  { id: "berline", title: "Berlines neuves", compare: "Comparer les berlines" },
  { id: "suv", title: "SUV neufs", compare: "Comparer les SUV" },
];

const ENTRIES = [
  { href: "#neuf", title: "Neuf", text: "Les notes des magazines, ramenées sur 100, avec le prix marocain." },
  { href: "/occasion", title: "Occasion", text: "Des annonces comparées à la cote : bonne affaire ou trop cher." },
  { href: "/cote", title: "Cote Carma", text: "Le prix de marché de votre voiture en 30 secondes." },
  { href: "/vendre", title: "Vendre", text: "Une annonce gratuite, au bon prix, relue avant publication." },
];

export default async function Home() {
  const [models, sample, deals, families] = await Promise.all([
    listModels(), isSampleData(), searchListings({ dealsOnly: true, sort: "affaire" }), listFamilies(),
  ]);
  return (
    <>
      <section className={styles.intro}>
        {sample && <p className="sample-badge">Prototype : critiques, annonces et prix d&apos;exemple</p>}
        <h1>Choisir, acheter et vendre sa voiture au Maroc, au juste prix</h1>
        <p className={styles.lead}>Carma réunit l&apos;avis des critiques sur les voitures neuves et la cote réelle du marché de l&apos;occasion.</p>
        <ul className={styles.entries}>
          {ENTRIES.map((e) => (
            <li key={e.title}><Link href={e.href} className={styles.entry}><span className={styles.name}>{e.title}</span><span className={styles.meta}>{e.text}</span></Link></li>
          ))}
        </ul>
      </section>

      <form action="/cote" method="get" className={`panel ${styles.quick}`} aria-labelledby="quick-title">
        <h2 id="quick-title">Combien vaut ma voiture ?</h2>
        <div className={styles.quickRow}>
          <div className="field"><label htmlFor="q-modele">Modèle</label>
            <select id="q-modele" name="modele" required defaultValue="">
              <option value="" disabled>Choisir</option>
              {families.map((f) => <option key={f.family} value={f.family}>{f.make} {f.model}</option>)}
            </select></div>
          <div className="field"><label htmlFor="q-annee">Année</label><input id="q-annee" name="annee" inputMode="numeric" required placeholder="2021" /></div>
          <div className="field"><label htmlFor="q-km">Kilométrage</label><input id="q-km" name="km" inputMode="numeric" required placeholder="60000" /></div>
          <button className="btn btn-primary">Estimer</button>
        </div>
      </form>

      {deals.items.length > 0 && (
        <section className={styles.list} aria-labelledby="deals-title">
          <div className={styles.head}><h2 id="deals-title">Bonnes affaires du moment</h2><Link href="/occasion?affaires=1&tri=affaire">Tout voir</Link></div>
          <ul className="cards">{deals.items.slice(0, 4).map((l) => <li key={l.id}><ListingCard l={l} /></li>)}</ul>
        </section>
      )}

      <div id="neuf" className="stack" style={{ scrollMarginTop: 24 }}>
        {SEGMENTS.map(({ id, title, compare }) => {
          const list = models.filter((m) => m.segment === id);
          if (list.length === 0) return null;
          return (
            <section key={id} aria-labelledby={`seg-${id}`} className={styles.list}>
              <div className={styles.head}>
                <h2 id={`seg-${id}`}>{title}</h2>
                {list.length > 1 && <Link href={compareHref(list.map((m) => m.slug).slice(0, 4))}>{compare}</Link>}
              </div>
              <ul className={styles.grid}>
                {list.map((m) => (
                  <li key={m.slug}>
                    <Link href={`/neuf/${m.slug}`} className={styles.card}>
                      <CarPhoto slug={m.slug} label={`${m.make} ${m.name}`} sizes="(max-width: 640px) 100vw, 300px" />
                      <span className={styles.name}>{m.make} {m.name}</span>
                      <span className={styles.meta}>Note Carma <strong>{m.carmaScore ?? "–"}</strong> · {formatMad(m.specs.priceMad)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
