import { DEAL_LABELS, type DealRating } from "@/lib/valuation";

/** Text first, colour second: the label always says what the colour means. */
export function DealBadge({ deal }: { deal: { rating: DealRating; gapPct: number } | null }) {
  if (!deal) return <span className="deal deal-none">Cote indisponible</span>;
  const gap = deal.gapPct === 0 ? "" : ` (${deal.gapPct > 0 ? "+" : "−"}${Math.abs(deal.gapPct)} %)`;
  return <span className={`deal deal-${deal.rating}`}>{DEAL_LABELS[deal.rating]}{gap}</span>;
}
