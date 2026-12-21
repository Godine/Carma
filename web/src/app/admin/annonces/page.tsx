import { formatMad } from "@/lib/format";
import { pendingListings } from "@/lib/market";
import { moderate } from "../actions";

export const metadata = { title: "Annonces à valider" };

export default async function Moderation() {
  const items = await pendingListings();
  return (
    <>
      <h1>Annonces à valider</h1>
      <p className="lead">Une annonce n&apos;apparaît sur le site qu&apos;après validation. Les coordonnées du vendeur ne sont jamais affichées.</p>
      {items.length === 0 ? <p className="empty">Rien à valider.</p> : (
        <ul className="cards" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))" }}>
          {items.map((l) => (
            <li key={l.id} className="lcard">
              <span className="name">{l.make} {l.model} {l.year}{l.version ? ` · ${l.version}` : ""}</span>
              <span className="meta">{l.mileageKm.toLocaleString("fr-FR")} km · {l.transmission} · {l.fuel} · {l.city}</span>
              <span className="price">{formatMad(l.priceMad)}</span>
              {l.description && <p className="small">{l.description}</p>}
              <span className="small muted">{l.sellerName} · {l.sellerPhone}{l.sellerEmail ? ` · ${l.sellerEmail}` : ""} · reçue le {l.postedAt.toLocaleDateString("fr-FR")}{l.isSample ? " · exemple" : ""}</span>
              <div className="row">
                <form action={moderate} className="inline-form"><input type="hidden" name="id" value={l.id} /><input type="hidden" name="decision" value="published" /><button className="btn btn-primary btn-sm">Publier</button></form>
                <form action={moderate} className="inline-form"><input type="hidden" name="id" value={l.id} /><input type="hidden" name="decision" value="rejected" /><button className="btn btn-sm">Refuser</button></form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
