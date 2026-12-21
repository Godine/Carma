/**
 * Two small server-rendered SVG charts. Single series each, so no legend: the
 * title says what is drawn. Every mark carries a <title> for the hover tooltip,
 * and each chart has its numbers in a table underneath.
 */
const W = 640, H = 260, PAD = { l: 64, r: 12, t: 16, b: 32 };

function niceTicks(min: number, max: number, count = 4): number[] {
  const step0 = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0)!;
  const out = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}
const k = (v: number) => v >= 1000 ? `${Math.round(v / 1000).toLocaleString("fr-FR")} k` : v.toLocaleString("fr-FR");

/** Median asking price by model year; the user's year stands out. */
export function PriceByYear({ data, highlight }: { data: { year: number; median: number; count: number }[]; highlight?: number }) {
  if (data.length === 0) return null;
  const max = Math.max(...data.map((d) => d.median));
  const ticks = niceTicks(0, max * 1.05);
  const top = ticks.at(-1)!;
  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const bw = iw / data.length;
  const y = (v: number) => PAD.t + ih - (v / top) * ih;
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Prix médian demandé selon l'année du modèle">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.l - 8} y={y(t)} className="axis" textAnchor="end" dominantBaseline="middle">{k(t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = PAD.l + i * bw + 1, w = Math.max(2, bw - 2), h = ih - (y(d.median) - PAD.t);
          const r = Math.min(4, w / 2, h);
          // Rounded top, square base anchored to the axis.
          const path = `M${x},${PAD.t + ih} V${y(d.median) + r} Q${x},${y(d.median)} ${x + r},${y(d.median)} H${x + w - r} Q${x + w},${y(d.median)} ${x + w},${y(d.median) + r} V${PAD.t + ih} Z`;
          return (
            <g key={d.year} className="hit">
              <rect x={PAD.l + i * bw} y={PAD.t} width={bw} height={ih} fill="transparent" />
              <path d={path} className={d.year === highlight ? "bar bar-hi" : "bar"} />
              <title>{`${d.year} : ${d.median.toLocaleString("fr-FR")} MAD (médiane de ${d.count} annonces)`}</title>
              {(data.length <= 10 || i % 2 === 0 || d.year === highlight) && (
                <text x={PAD.l + i * bw + bw / 2} y={H - 10} className={d.year === highlight ? "axis axis-hi" : "axis"} textAnchor="middle">{d.year}</text>
              )}
            </g>
          );
        })}
        <line x1={PAD.l} x2={W - PAD.r} y1={PAD.t + ih} y2={PAD.t + ih} className="baseline" />
      </svg>
      <details className="small">
        <summary>Voir les chiffres</summary>
        <table className="t" style={{ minWidth: 0 }}>
          <thead><tr><th>Année</th><th>Prix médian</th><th>Annonces</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.year}><td>{d.year}</td><td>{d.median.toLocaleString("fr-FR")} MAD</td><td>{d.count}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

function monthLabel(ym: string, long = false) {
  return new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("fr-FR", { month: long ? "long" : "short", year: long ? "numeric" : undefined, timeZone: "UTC" });
}

/** Carma market index by month (100 = asking prices in line with the valuation). */
export function IndexTrend({ data }: { data: { month: string; index: number; listings: number }[] }) {
  if (data.length < 2) return null;
  const vals = data.map((d) => d.index);
  const lo = Math.min(...vals, 100) - 1, hi = Math.max(...vals, 100) + 1;
  const ticks = niceTicks(lo, hi, 4);
  const [t0, t1] = [Math.min(ticks[0], lo), Math.max(ticks.at(-1)!, hi)];
  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (i / (data.length - 1)) * iw;
  const y = (v: number) => PAD.t + ih - ((v - t0) / (t1 - t0)) * ih;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.index)}`).join(" ");
  const last = data.at(-1)!;
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Indice Carma par mois, dernier mois ${last.index}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className={t === 100 ? "ref" : "grid"} />
            <text x={PAD.l - 8} y={y(t)} className="axis" textAnchor="end" dominantBaseline="middle">{t.toLocaleString("fr-FR")}</text>
          </g>
        ))}
        <path d={line} className="line" />
        {data.map((d, i) => (
          <g key={d.month} className="hit">
            <rect x={x(i) - iw / (data.length - 1) / 2} y={PAD.t} width={iw / (data.length - 1)} height={ih} fill="transparent" />
            <circle cx={x(i)} cy={y(d.index)} r={i === data.length - 1 ? 5 : 4} className="dot" />
            <title>{`${monthLabel(d.month, true)} : indice ${d.index.toLocaleString("fr-FR")} (${d.listings} annonces)`}</title>
            <text x={x(i)} y={H - 10} className="axis" textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}>{monthLabel(d.month)}</text>
          </g>
        ))}
        <text x={x(data.length - 1) - 8} y={y(last.index) - 12} className="label" textAnchor="end">{last.index.toLocaleString("fr-FR")}</text>
      </svg>
      <details className="small">
        <summary>Voir les chiffres</summary>
        <table className="t" style={{ minWidth: 0 }}>
          <thead><tr><th>Mois</th><th>Indice</th><th>Annonces</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.month}><td>{monthLabel(d.month, true)}</td><td>{d.index.toLocaleString("fr-FR")}</td><td>{d.listings}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
