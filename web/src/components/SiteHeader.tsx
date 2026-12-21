"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  { href: "/", label: "Neuf", match: (p: string) => p === "/" || p.startsWith("/neuf") },
  { href: "/occasion", label: "Occasion", match: (p: string) => p.startsWith("/occasion") },
  { href: "/cote", label: "Cote", match: (p: string) => p.startsWith("/cote") },
  { href: "/comparer", label: "Comparer", match: (p: string) => p.startsWith("/comparer") },
  { href: "/about", label: "About", match: (p: string) => p.startsWith("/about") },
];

export function SiteHeader() {
  const path = usePathname() ?? "/";
  return (
    <header className="site-header">
      <Link href="/" className="logo" aria-label="Carma, accueil">
        {/* Vector logo traced from the approved artwork; 1584 × 422 viewBox. */}
        <Image src="/carma-logo.svg" alt="Carma" width={150} height={40} priority unoptimized />
      </Link>
      <nav className="nav" aria-label="Principal">
        {sections.map((s) => (
          <Link key={s.href} href={s.href} className="pill" aria-current={s.match(path) ? "page" : undefined}>
            {s.label}
          </Link>
        ))}
      </nav>
      <div className="header-actions">
        <span className="pill pill-outline" aria-disabled="true" title="Bientôt">Connexion</span>
        <Link href="/vendre" className="pill pill-accent" aria-current={path.startsWith("/vendre") ? "page" : undefined}>Vendre ma voiture</Link>
      </div>
    </header>
  );
}
