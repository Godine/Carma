import { fuelLabel } from "@/lib/format";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { DealBadge } from "@/components/DealBadge";
import { EstimateRange } from "@/components/EstimateRange";
import { LeadForm } from "@/components/LeadForm";
import { ListingCard } from "@/components/ListingCard";
import { formatMad } from "@/lib/catalog";
import { getListing } from "@/lib/market";
import { CarPhoto } from "@/components/CarPhoto";

export const dynamic = "force-dynamic";

const load = cache((id: string) => getListing(Number(id)));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const got = await load((await params).id);
  return { title: got ? `${got.listing.make} ${got.listing.model} ${got.listing.year}` : "Annonce introuvable" };
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const got = await load((await params).id);
  if (!got) notFound();
  const { listing: l, similar } = got;
  return (
    <>
      <div className="title-row">
        <Link href="/occasion" className="back" aria-label="Retour aux annonces">←</Link>
        <div>
          <h1>{l.make} {l.model} {l.year}</h1>
          <p className="lead">{l.version ?? ""}{l.version ? " · " : ""}{l.city} · publiée le {l.postedAt.toLocaleDateString("fr-FR")}</p>
        </div>
      </div>
      {l.isSample && <p className="sample-badge">Annonce d&apos;exemple : cette voiture n&apos;existe pas</p>}

      <div className="split">
        <div className="stack">
          <CarPhoto slug={l.family} label={`${l.make} ${l.model}`} sizes="(max-width: 900px) 100vw, 860px" priority modelOnly />
          <section className="panel">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className="big-number">{formatMad(l.priceMad)}</span>
              <DealBadge deal={l.deal} />
            </div>
            <dl className="facts">
              <div><dt>Année</dt><dd>{l.year}</dd></div>
              <div><dt>Kilométrage</dt><dd>{l.mileageKm.toLocaleString("fr-FR")} km</dd></div>
              <div><dt>Boîte</dt><dd>{l.transmission}</dd></div>
              <div><dt>Carburant</dt><dd>{fuelLabel(l.fuel)}</dd></div>
              <div><dt>Ville</dt><dd>{l.city}</dd></div>
              <div><dt>Vendeur</dt><dd>{l.sellerType === "professionnel" ? "Professionnel" : "Particulier"}</dd></div>
            </dl>
            {l.description && <p>{l.description}</p>}
          </section>
          <section className="panel" aria-labelledby="cote">
            <h2 id="cote">Ce prix par rapport au marché</h2>
            {l.estimate
              ? <EstimateRange e={l.estimate} price={l.priceMad} />
              : <p className="muted">Pas encore assez d&apos;annonces de ce modèle pour calculer une cote.</p>}
            <p className="small muted">La cote compare cette voiture aux annonces du même modèle selon l&apos;âge, le kilométrage et la boîte. Elle ne voit ni l&apos;état ni l&apos;historique : faites inspecter la voiture.</p>
            <Link href={`/cote?modele=${l.family}&annee=${l.year}&km=${l.mileageKm}&boite=${l.transmission}`} className="small">Voir la cote détaillée de ce modèle</Link>
          </section>
        </div>
        <LeadForm kind="contact_annonce" listingId={l.id} title="Contacter le vendeur" submit="Envoyer au vendeur"
          consentText="J'accepte que Carma transmette mon nom et mon téléphone au vendeur de cette annonce." />
      </div>

      {similar.length > 0 && (
        <section className="stack" aria-labelledby="sim">
          <h2 id="sim">Annonces proches</h2>
          <ul className="cards">{similar.map((s) => <li key={s.id}><ListingCard l={s} /></li>)}</ul>
        </section>
      )}
    </>
  );
}
