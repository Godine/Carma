import { formatMad } from "@/lib/format";
import type { Estimate } from "@/lib/valuation";

const CONF_TEXT = {
  "élevée": "Beaucoup d'annonces comparables et des prix serrés.",
  "moyenne": "Assez d'annonces, mais des prix dispersés.",
  "faible": "Peu d'annonces comparables ou voiture atypique : à prendre comme un ordre de grandeur.",
} as const;

/** The estimate as a band from low to high, with the asked price on it when there is one. */
export function EstimateRange({ e, price }: { e: Estimate; price?: number }) {
  const lo = Math.min(e.low, price ?? e.low) * 0.92;
  const hi = Math.max(e.high, price ?? e.high) * 1.08;
  const pos = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="small muted">Cote Carma</span>
      <span className="big-number">{formatMad(e.estimate)}</span>
      <span className="small">Fourchette du marché : {formatMad(e.low)} – {formatMad(e.high)}</span>
      <div className="range" role="img" aria-label={`Fourchette de ${formatMad(e.low)} à ${formatMad(e.high)}${price ? `, prix demandé ${formatMad(price)}` : ""}`}>
        <div className="band" style={{ left: pos(e.low), width: `calc(${pos(e.high)} - ${pos(e.low)})` }} />
        {price !== undefined && <div className="mark" style={{ left: pos(price) }}><span>Prix demandé</span></div>}
      </div>
      <span className="small muted">Fiabilité {e.confidence} ({e.comparables} annonces) : {CONF_TEXT[e.confidence]}</span>
    </div>
  );
}
