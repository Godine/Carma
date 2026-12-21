import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: { default: "Espace équipe", template: "%s · Équipe Carma" } };
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <nav className="admin-nav" aria-label="Espace équipe">
        <Link className="pill" href="/admin">Tableau de bord</Link>
        <Link className="pill" href="/admin/annonces">Annonces à valider</Link>
        <Link className="pill" href="/admin/social">Réseaux sociaux</Link>
        <Link className="pill" href="/pro">Demandes clients</Link>
      </nav>
      {children}
    </>
  );
}
