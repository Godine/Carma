import { fuelLabel } from "@/lib/format";
import Link from "next/link";
import { formatMad } from "@/lib/catalog";
import type { RatedListing } from "@/lib/market";
import { DealBadge } from "./DealBadge";
import { CarPhoto } from "./CarPhoto";

export function ListingCard({ l }: { l: RatedListing }) {
  return (
    <Link href={`/occasion/${l.id}`} className="lcard">
      <CarPhoto slug={l.family} label={`${l.make} ${l.model}`} sizes="(max-width: 640px) 100vw, 320px" modelOnly />
      <span className="name">{l.make} {l.model} {l.year}</span>
      <span className="meta">{l.mileageKm.toLocaleString("fr-FR")} km · {l.transmission} · {fuelLabel(l.fuel).toLowerCase()} · {l.city}</span>
      <span className="price">{formatMad(l.priceMad)}</span>
      <span className="row"><DealBadge deal={l.deal} />{l.sellerType === "professionnel" && <span className="tag">Pro</span>}</span>
    </Link>
  );
}
