import Link from "next/link";
import { CarPhoto } from "@/components/CarPhoto";
import type { ScoredModel } from "@/lib/catalog";
import { formatMad } from "@/lib/format";

/** A new model in a grid: photo, name, Carma score and price; plug-in hybrids show their electric range. */
export function ModelCard({ m }: { m: ScoredModel }) {
  return (
    <Link href={`/neuf/${m.slug}`} className="mcard">
      <CarPhoto slug={m.slug} label={`${m.make} ${m.name}`} sizes="(max-width: 640px) 100vw, 300px" />
      <span className="mcard-name">{m.make} {m.name}</span>
      <span className="mcard-meta">Note Carma <strong>{m.carmaScore ?? "–"}</strong> · {formatMad(m.specs.priceMad)}</span>
      {m.specs.fuel === "hybride_rechargeable" && m.specs.electricRangeKm !== null && (
        <span className="mcard-tag">{m.specs.electricRangeKm} km en électrique</span>
      )}
    </Link>
  );
}
