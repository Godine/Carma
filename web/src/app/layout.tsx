import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: { default: "Carma", template: "%s · Carma" },
  description: "Les notes des grands magazines automobiles, comparées avec les prix au Maroc.",
  // Sample data only: keep the site out of search engines until real data is in.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <div className="shell">
          <div className="frame">
            <SiteHeader />
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
