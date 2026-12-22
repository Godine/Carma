import Link from "next/link";
import { HomeTasks } from "@/components/HomeTasks";
import { ListingCard } from "@/components/ListingCard";
import { ModelCard } from "@/components/ModelCard";
import { CarPhoto } from "@/components/CarPhoto";
import { compareHref, formatMad, isSampleData, listModels, type ScoredModel } from "@/lib/catalog";
import { listCityCounts, listFamilies, searchListings } from "@/lib/market";
import { bestRated, BUDGETS } from "@/lib/new-cars";
import styles from "./home.module.css";

export const dynamic = "force-dynamic";

const SEGMENTS: { id: ScoredModel["segment"]; title: string; plural: string; compare: string }[] = [
  { id: "citadine", title: "Citadines neuves", plural: "citadines", compare: "Comparer les citadines" },
  { id: "berline", title: "Berlines neuves", plural: "berlines", compare: "Comparer les berlines" },
  { id: "suv", title: "SUV neufs", plural: "SUV", compare: "Comparer les SUV" },
];

const CRITERIA = [
  { href: "/neuf?boite=automatique", label: "Automatique" },
  { href: "/neuf?energie=hybride", label: "Hybride" },
  { href: "/neuf?energie=hybride_rechargeable", label: "Hybride rechargeable" },
  { href: "/neuf?type=suv", label: "SUV" },
  { href: "/neuf?coffre=450", label: "Grand coffre" },
  { href: "/occasion?prixMax=100000", label: "Occasion à moins de 100 000 MAD" },
];

const STEPS = [
  { title: "Choisir", text: "Comparez les modèles neufs sur leur note Carma et leur prix, ou parcourez les annonces d'occasion." },
  { title: "Vérifier le prix", text: "Chaque annonce est comparée à la cote Carma : vous voyez tout de suite si c'est une bonne affaire." },
  { title: "Passer à l'action", text: "Demandez une offre à un concessionnaire, contactez un vendeur ou vendez votre voiture." },
];

const FAQ = [
  { q: "Carma est-il gratuit ?", a: "Oui. Chercher, comparer, estimer sa voiture et déposer une annonce sont gratuits. Carma est payé par les concessionnaires partenaires pour les demandes d'offre qu'il leur transmet." },
  { q: "D'où vient la note Carma ?", a: "Des essais publiés par les magazines automobiles. Chaque note est ramenée sur 100 (un 16/20 devient 80), puis Carma fait la moyenne. La fiche de chaque modèle montre le détail par magazine." },
  { q: "Comment est calculée la cote ?", a: "À partir des annonces du même modèle au Maroc, en tenant compte de l'année, du kilométrage et de la boîte. Il faut au moins 12 annonces comparables pour donner une cote." },
  { q: "Qui vérifie les annonces ?", a: "L'équipe Carma relit chaque annonce avant de la publier." },
];

export default async function Home() {
  const [models, sample, deals, families, cities] = await Promise.all([
    listModels(), isSampleData(), searchListings({ dealsOnly: true, sort: "affaire" }), listFamilies(), listCityCounts(),
  ]);
  const phevs = models.filter((m) => m.specs.fuel === "hybride_rechargeable").sort((a, b) => (b.carmaScore ?? 0) - (a.carmaScore ?? 0));
  const tops = [
    ...SEGMENTS.map((s) => ({ group: models.filter((m) => m.segment === s.id), label: s.plural })),
    { group: phevs, label: "hybrides rechargeables" },
  ].flatMap(({ group, label }) => {
    const best = bestRated(group);
    return best ? [{ m: best, label, count: group.length }] : [];
  });
  const brands = [...families.reduce((acc, f) => acc.set(f.make, (acc.get(f.make) ?? 0) + f.listings), new Map<string, number>())]
    .sort((a, b) => b[1] - a[1]);

  return (
    <>
      <section className={styles.intro}>
        {sample && <p className="sample-badge">Prototype : critiques, annonces et prix d&apos;exemple</p>}
        <h1>Choisir, acheter et vendre sa voiture au Maroc, au juste prix</h1>
        <p className={styles.lead}>L&apos;avis des critiques sur les voitures neuves et la cote réelle du marché de l&apos;occasion.</p>
        <HomeTasks families={families} />
      </section>

      <section className={`panel ${styles.shortcuts}`} aria-labelledby="budget-title">
        <div>
          <h2 id="budget-title" className={styles.small}>Votre budget</h2>
          <ul className="chips">
            {BUDGETS.map((b, i) => <li key={b.label}><Link className="chip-link" href={`/neuf?budget=${i}`}>{b.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <h2 className={styles.small}>Vos critères</h2>
          <ul className="chips">
            {CRITERIA.map((c) => <li key={c.href}><Link className="chip-link" href={c.href}>{c.label}</Link></li>)}
          </ul>
        </div>
      </section>

      {phevs.length > 0 && (
        <section className={styles.phev} aria-labelledby="phev-title">
          <div className={styles.phevHead}>
            <div>
              <p className={styles.kicker}>Hybrides rechargeables</p>
              <h2 id="phev-title">La vague chinoise arrive au Maroc</h2>
              <p className={styles.phevLead}>
                {[...new Set(phevs.map((m) => m.make))].join(", ")} : des SUV qui roulent jusqu&apos;à{" "}
                {Math.max(...phevs.map((m) => m.specs.electricRangeKm ?? 0))} km en électrique pour les trajets
                du quotidien, avec un moteur essence pour les longs voyages. Rechargés à la maison, sans borne spéciale.
              </p>
            </div>
            <div className="row">
              {phevs.length > 1 && <Link className="btn btn-primary btn-sm" href={compareHref(phevs.slice(0, 4).map((m) => m.slug))}>Les comparer</Link>}
              <Link className="btn btn-sm" href="/neuf?energie=hybride_rechargeable">Tout voir</Link>
            </div>
          </div>
          <ul className="mgrid">{phevs.slice(0, 4).map((m) => <li key={m.slug}><ModelCard m={m} /></li>)}</ul>
        </section>
      )}

      {tops.length > 0 && (
        <section className={styles.list} aria-labelledby="top-title">
          <div className={styles.head}><h2 id="top-title">Les mieux notés</h2><Link href="/neuf">Tous les modèles</Link></div>
          <ul className={styles.tops}>
            {tops.map(({ m, label, count }) => (
              <li key={label}>
                <Link href={`/neuf/${m.slug}`} className={styles.top}>
                  <CarPhoto slug={m.slug} label={`${m.make} ${m.name}`} ratio="4 / 3" sizes="(max-width: 640px) 40vw, 160px" className={styles.topPhoto} />
                  <span className={styles.topBody}>
                    <span className={styles.topScore}>{m.carmaScore}<small>/100</small></span>
                    <span className={styles.name}>{m.make} {m.name}</span>
                    <span className={styles.meta}>1re des {count} {label} · {formatMad(m.specs.priceMad)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {deals.items.length > 0 && (
        <section className={styles.list} aria-labelledby="deals-title">
          <div className={styles.head}><h2 id="deals-title">Bonnes affaires du moment</h2><Link href="/occasion?affaires=1&tri=affaire">Tout voir</Link></div>
          <ul className="cards">{deals.items.slice(0, 4).map((l) => <li key={l.id}><ListingCard l={l} /></li>)}</ul>
        </section>
      )}

      <div id="neuf" className="stack" style={{ scrollMarginTop: 24 }}>
        {SEGMENTS.map(({ id, title, compare }) => {
          const list = models.filter((m) => m.segment === id && m.specs.fuel !== "hybride_rechargeable");
          if (list.length === 0) return null;
          return (
            <section key={id} aria-labelledby={`seg-${id}`} className={styles.list}>
              <div className={styles.head}>
                <h2 id={`seg-${id}`}>{title}</h2>
                {list.length > 1 && <Link href={compareHref(list.map((m) => m.slug).slice(0, 4))}>{compare}</Link>}
              </div>
              <ul className="mgrid">{list.map((m) => <li key={m.slug}><ModelCard m={m} /></li>)}</ul>
            </section>
          );
        })}
      </div>

      {(cities.length > 0 || brands.length > 0) && (
        <section className={`panel ${styles.shortcuts}`} aria-labelledby="used-title">
          <h2 id="used-title">Voitures d&apos;occasion</h2>
          <div>
            <h3 className={styles.small}>Par ville</h3>
            <ul className="chips">
              {cities.slice(0, 10).map((c) => (
                <li key={c.city}><Link className="chip-link" href={`/occasion?ville=${encodeURIComponent(c.city)}`}>{c.city} <span className="muted">({c.listings})</span></Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className={styles.small}>Par marque</h3>
            <ul className="chips">
              {brands.map(([make, n]) => (
                <li key={make}><Link className="chip-link" href={`/occasion?marque=${encodeURIComponent(make)}`}>{make} <span className="muted">({n})</span></Link></li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="panel" aria-labelledby="how-title">
        <h2 id="how-title">Comment ça marche</h2>
        <ol className={styles.steps}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={styles.step}><b>{i + 1}</b><strong>{s.title}</strong><span className="small muted">{s.text}</span></li>
          ))}
        </ol>
        <h3 className={styles.faqTitle}>Questions fréquentes</h3>
        <div className={styles.faq}>
          {FAQ.map((f) => (
            <details key={f.q}><summary>{f.q}</summary><p className="small">{f.a}</p></details>
          ))}
        </div>
        <p className="small"><Link href="/about">En savoir plus sur Carma</Link></p>
      </section>
    </>
  );
}
