import type { Metadata } from "next";
import Link from "next/link";
import { SellForm } from "@/components/SellForm";
import { listModels } from "@/lib/catalog";
import { readEnum, readInt, readStr, TRANSMISSIONS } from "@/lib/forms";
import { listCities, listFamilies } from "@/lib/market";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vendre ma voiture" };

type SP = Record<string, string | string[] | undefined>;

export default async function Vendre({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [families, catalog, cities] = await Promise.all([listFamilies(), listModels(), listCities()]);
  // Models with a market first; catalogue models fill the gaps.
  const byFamily = new Map(families.map((f) => [f.family, `${f.make} ${f.model}`]));
  for (const m of catalog) if (!byFamily.has(m.slug)) byFamily.set(m.slug, `${m.make} ${m.name}`);
  const models = [...byFamily].map(([family, label]) => ({ family, label })).sort((a, b) => a.label.localeCompare(b.label, "fr"));
  return (
    <>
      <section className="stack">
        <h1>Vendre ma voiture</h1>
        <p className="lead">Gratuit pour les particuliers. Votre annonce affiche la cote Carma : un prix juste se vend plus vite. <Link href="/cote">Estimer d&apos;abord ma voiture</Link>.</p>
      </section>
      <SellForm models={models} cities={cities} initial={{
        family: readStr(sp.modele), year: readInt(sp.annee, 1990, 2100), km: readInt(sp.km, 0, 1_000_000),
        boite: readEnum(sp.boite, TRANSMISSIONS),
      }} />
    </>
  );
}
