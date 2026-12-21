import Link from "next/link";
import { dashboardCounts } from "@/lib/market";

export default async function Admin() {
  const c = await dashboardCounts();
  const tiles = [
    { n: c.pending, label: "annonces à valider", href: "/admin/annonces" },
    { n: c.newLeads, label: "nouvelles demandes clients", href: "/pro" },
    { n: c.draftPosts, label: "publications en attente", href: "/admin/social" },
    { n: c.published, label: "annonces en ligne", href: "/occasion" },
  ];
  return (
    <>
      <h1>Espace équipe</h1>
      <ul className="cards">
        {tiles.map((t) => (
          <li key={t.label}><Link href={t.href} className="lcard"><span className="big-number">{t.n.toLocaleString("fr-FR")}</span><span className="meta">{t.label}</span></Link></li>
        ))}
      </ul>
    </>
  );
}
