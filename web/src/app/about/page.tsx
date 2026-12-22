import type { Metadata } from "next";
import Link from "next/link";
import { carPhotos } from "@/data/car-photos";
import { models } from "@/data/sample";
import styles from "./about.module.css";

/** Link to a Creative Commons licence from its short name ("CC BY-SA 3.0 de"). */
function licenseUrl(name: string): string | null {
  if (name.trim() === "CC0") return "https://creativecommons.org/publicdomain/zero/1.0/";
  const m = /^CC (BY(?:-SA)?) (\d\.\d)(?: (\w\w))?$/.exec(name.trim());
  if (!m) return null;
  return `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/${m[3] ? `${m[3]}/` : ""}`;
}

export const metadata: Metadata = { title: "À propos de Carma" };

const features = [
  {
    title: "Voitures neuves",
    who: "Acheteurs",
    href: "/",
    link: "Voir les modèles",
    text: "Les modèles vendus au Maroc, classés par catégorie, avec leur prix catalogue, leur motorisation, leur coffre et leur note de sécurité. Chaque modèle a sa fiche.",
  },
  {
    title: "La note Carma",
    who: "Acheteurs",
    href: "/",
    link: "Voir une fiche modèle",
    text: "Carma rassemble les notes des magazines auto, les convertit toutes sur 100 (un 16/20 devient 80) et en fait la moyenne. La fiche résume aussi ce qui revient en positif et en négatif chez les critiques, et le rang du modèle dans sa catégorie.",
  },
  {
    title: "Comparer",
    who: "Acheteurs",
    href: "/comparer",
    link: "Comparer des modèles",
    text: "Jusqu'à quatre modèles côte à côte : prix, note Carma, note de chaque magazine et caractéristiques. Le meilleur chiffre de chaque ligne est mis en avant.",
  },
  {
    title: "Voitures d'occasion",
    who: "Acheteurs",
    href: "/occasion",
    link: "Voir les annonces",
    text: "Les annonces d'occasion, filtrables par modèle, ville, année, kilométrage, boîte et prix. Chaque annonce porte un badge qui compare son prix à la cote : «\u00a0Bonne affaire\u00a0» à 8\u00a0% ou plus sous la cote, «\u00a0Au-dessus du marché\u00a0» à 8\u00a0% ou plus au-dessus.",
  },
  {
    title: "La cote Carma",
    who: "Acheteurs et vendeurs",
    href: "/cote",
    link: "Estimer une voiture",
    text: "Indiquez le modèle, l'année, le kilométrage et la boîte : Carma estime le prix de marché à partir des annonces du même modèle, avec une fourchette basse et haute. Il faut au moins 12 annonces comparables pour donner une cote. L'indice Carma suit l'évolution des prix de l'occasion mois par mois.",
  },
  {
    title: "Vendre ma voiture",
    who: "Vendeurs",
    href: "/vendre",
    link: "Déposer une annonce",
    text: "Le vendeur décrit sa voiture, voit tout de suite la cote Carma pour fixer son prix, puis envoie son annonce. L'équipe Carma la vérifie avant de la publier.",
  },
  {
    title: "Offres des concessionnaires",
    who: "Acheteurs et concessionnaires",
    href: "/",
    link: "Choisir un modèle",
    text: "Depuis une fiche modèle ou une annonce, l'acheteur demande une offre en laissant son nom et son téléphone. La demande arrive dans l'espace pro des concessionnaires partenaires. C'est le modèle économique de Carma : les concessionnaires paient pour ces contacts qualifiés.",
  },
  {
    title: "Réseaux sociaux",
    who: "Équipe Carma",
    href: null,
    link: null,
    text: "Carma prépare des publications pour les réseaux sociaux à partir de ses propres données : nouvelles bonnes affaires, évolution de la cote, comparatifs. Une intelligence artificielle rédige les brouillons, et rien ne part sans la validation d'une personne de l'équipe.",
  },
];

const roadmap = [
  {
    title: "Les vraies données",
    text: "Aujourd'hui, le site tourne sur des données d'exemple : les annonces, les prix et les magazines (A à E) sont fictifs. Ensuite, les modèles, les prix catalogue, les critiques et les annonces viendront de vraies sources, mises à jour régulièrement. La cote et l'indice deviendront alors un vrai baromètre du marché marocain.",
  },
  {
    title: "Les comptes",
    text: "Le bouton Connexion n'est pas encore actif. Il permettra à chacun de retrouver ses annonces, ses demandes d'offre et ses comparatifs.",
  },
  {
    title: "L'espace concessionnaires",
    text: "Chaque concessionnaire aura son propre accès, ne verra que les demandes qui le concernent et pourra y répondre. La facturation des contacts viendra avec.",
  },
  {
    title: "La publication automatique",
    text: "Les publications validées par l'équipe partiront directement sur les comptes Carma des réseaux sociaux, au lieu d'être copiées à la main.",
  },
  {
    title: "Les photos",
    text: "Une photo officielle pour chaque modèle, et des photos de la voiture elle-même dans les annonces d'occasion.",
  },
];

export default function About() {
  const credited = models.filter((m) => carPhotos[m.slug]?.source);
  return (
    <>
      <section className={styles.intro}>
        <h1>À propos de Carma</h1>
        <p>
          Carma aide à acheter et vendre une voiture au Maroc en sachant ce qu&apos;elle vaut. Pour le neuf, le site
          rassemble l&apos;avis des critiques et les prix au même endroit. Pour l&apos;occasion, il calcule une cote à
          partir des annonces du marché et dit si un prix est une bonne affaire.
        </p>
        <p className="small muted">
          Ce site est un prototype : toutes les fonctions ci-dessous marchent, mais sur des données d&apos;exemple.
        </p>
      </section>

      <section className="panel" aria-labelledby="how">
        <h2 id="how">Comment ça marche</h2>
        <ol className={styles.steps}>
          <li className={styles.step}><b>1</b><strong>Choisir</strong><span className="small muted">Parcourir les modèles neufs et les annonces d&apos;occasion, avec leurs notes et leurs prix.</span></li>
          <li className={styles.step}><b>2</b><strong>Comparer</strong><span className="small muted">Mettre les modèles côte à côte et vérifier chaque prix d&apos;occasion contre la cote Carma.</span></li>
          <li className={styles.step}><b>3</b><strong>Passer à l&apos;action</strong><span className="small muted">Demander une offre à un concessionnaire, contacter un vendeur ou vendre sa propre voiture.</span></li>
        </ol>
      </section>

      <section className="stack" aria-labelledby="features">
        <h2 id="features">Les fonctions</h2>
        <ul className={styles.features}>
          {features.map((f) => (
            <li key={f.title} className={styles.feature}>
              <span className={styles.who}>{f.who}</span>
              <h3>{f.title}</h3>
              <p className="small">{f.text}</p>
              {f.href && f.link && <Link href={f.href}>{f.link} →</Link>}
            </li>
          ))}
        </ul>
      </section>

      <section className="panel" aria-labelledby="next">
        <h2 id="next">Ce qui arrive ensuite</h2>
        <ul className={styles.roadmap}>
          {roadmap.map((r) => (
            <li key={r.title}>
              <h3>{r.title}</h3>
              <p className="small">{r.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {credited.length > 0 && (
        <section className="panel" aria-labelledby="credits">
          <h2 id="credits">Crédits photos</h2>
          <p className="small muted">
            Photos issues de Wikimedia Commons, recadrées par la mise en page, réduites et converties pour le web.
          </p>
          <ul className={styles.credits}>
            {credited.map((m) => {
              const p = carPhotos[m.slug];
              const lic = p.license ? licenseUrl(p.license) : null;
              return (
                <li key={m.slug} className="small">
                  <a href={p.source} rel="noopener">{m.make} {m.name}</a> : photo de {p.author}, sous licence{" "}
                  {lic ? <a href={lic} rel="noopener license">{p.license}</a> : p.license}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
