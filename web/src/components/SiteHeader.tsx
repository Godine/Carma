"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  { href: "/", label: "Neuf", match: (p: string) => p === "/" || p.startsWith("/neuf") },
  { href: "/comparer", label: "Comparer", match: (p: string) => p.startsWith("/comparer") },
];

export function SiteHeader() {
  const path = usePathname() ?? "/";
  return (
    <header className="site-header">
      <Link href="/" className="logo">carma</Link>
      <nav className="nav" aria-label="Principal">
        {sections.map((s) => (
          <Link key={s.href} href={s.href} className="pill" aria-current={s.match(path) ? "page" : undefined}>
            {s.label}
          </Link>
        ))}
        <span className="pill" aria-disabled="true" title="Bientôt">Occasion</span>
      </nav>
      <div className="header-actions">
        <span className="pill pill-outline" aria-disabled="true" title="Bientôt">Connexion</span>
        <span className="pill" aria-disabled="true" title="Bientôt">Vendre ma voiture</span>
      </div>
    </header>
  );
}
