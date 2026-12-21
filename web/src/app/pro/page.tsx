import type { Metadata } from "next";
import Link from "next/link";
import { formatMad } from "@/lib/format";
import { listLeads, type Lead } from "@/lib/market";
import { changeLeadStatus } from "../admin/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Espace concessionnaire" };

const STATUS: Record<Lead["status"], string> = { nouveau: "Nouveau", contacte: "Contacté", clos: "Clos" };

export default async function Pro({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const { statut } = await searchParams;
  const filter = (["nouveau", "contacte", "clos"] as const).find((s) => s === statut);
  const rows = await listLeads(filter);
  return (
    <>
      <section className="stack">
        <h1>Demandes clients</h1>
        <p className="lead">Demandes d&apos;offre sur les voitures neuves et contacts sur les annonces. Chaque demande porte la date du consentement du client.</p>
      </section>
      <nav className="admin-nav" aria-label="Filtrer par statut">
        <Link className="pill" href="/pro" aria-current={!filter ? "page" : undefined}>Toutes</Link>
        {(Object.keys(STATUS) as Lead["status"][]).map((s) => (
          <Link key={s} className="pill" href={`/pro?statut=${s}`} aria-current={s === filter ? "page" : undefined}>{STATUS[s]}</Link>
        ))}
      </nav>
      {rows.length === 0 ? <p className="empty">Aucune demande.</p> : (
        <div className="table-wrap">
          <table className="t">
            <thead><tr><th>Reçue</th><th>Client</th><th>Demande</th><th>Message</th><th>Statut</th></tr></thead>
            <tbody>
              {rows.map(({ lead: l, model, listing }) => (
                <tr key={l.id}>
                  <td>{l.createdAt.toLocaleDateString("fr-FR")}<span className="sub">{l.createdAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span></td>
                  <td>{l.name}<span className="sub"><a href={`tel:${l.phone}`}>{l.phone}</a>{l.email ? ` · ${l.email}` : ""}{l.city ? ` · ${l.city}` : ""}</span></td>
                  <td>{l.kind === "offre_neuf"
                    ? <>Offre neuf<span className="sub">{model ? `${model.make} ${model.name}` : "Modèle retiré"}</span></>
                    : <>Annonce<span className="sub">{listing ? <Link href={`/occasion/${listing.id}`}>{listing.make} {listing.model} {listing.year} · {formatMad(listing.priceMad)}</Link> : "Annonce retirée"}</span></>}</td>
                  <td className="small">{l.message ?? "–"}</td>
                  <td>
                    <form action={changeLeadStatus} className="row" style={{ flexWrap: "nowrap" }}>
                      <input type="hidden" name="id" value={l.id} />
                      <select name="status" defaultValue={l.status} aria-label={`Statut de la demande de ${l.name}`} className="btn-sm" style={{ minHeight: 36 }}>
                        {(Object.keys(STATUS) as Lead["status"][]).map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}
                      </select>
                      <button className="btn btn-sm">OK</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
