import Link from "next/link";
import { formatMad } from "@/lib/catalog";
import type { RatedListing } from "@/lib/market";
import { DealBadge } from "./DealBadge";

export function ListingCard({ l }: { l: RatedListing }) {
  return (
    <Link href={`/occasion/${l.id}`} className="lcard">
      <div className="photo" style={{ aspectRatio: "16 / 9" }}>{l.make} {l.model}</div>
      <span className="name">{l.make} {l.model} {l.year}</span>
      <span className="meta">{l.mileageKm.toLocaleString("fr-FR")} km · {l.transmission} · {l.fuel} · {l.city}</span>
      <span className="price">{formatMad(l.priceMad)}</span>
      <span className="row"><DealBadge deal={l.deal} />{l.sellerType === "professionnel" && <span className="tag">Pro</span>}</span>
    </Link>
  );
}
