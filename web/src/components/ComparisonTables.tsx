"use client";

import { Fragment, useState } from "react";
import type { ScoredModel } from "@/lib/catalog";
import { bestIndexes, ranks } from "@/lib/scores";
import styles from "./ComparisonTables.module.css";

interface Props {
  models: ScoredModel[];
  /** Model highlighted in the column headers (the page's own model). */
  focusSlug?: string;
  isSample: boolean;
}

interface Row {
  key: string;
  label: React.ReactNode;
  cells: React.ReactNode[];
  /** Values used to decide whether the row differs between models. */
  compareValues: (string | number | null)[];
  best?: Set<number>;
}

const allEqual = (vals: (string | number | null)[]) => vals.every((v) => v === vals[0]);

export function ComparisonTables({ models, focusSlug, isSample }: Props) {
  const [onlyDiff, setOnlyDiff] = useState(false);
  // On phones only two columns fit; these are the two shown.
  const [shown, setShown] = useState<[number, number]>([0, Math.min(1, models.length - 1)]);

  if (models.length === 0) return null;

  const outlets = Array.from(
    new Map(models.flatMap((m) => m.reviews.map((r) => [r.outlet.id, r.outlet] as const))).values(),
  );

  const criticRows: Row[] = outlets.map((o) => {
    const found = models.map((m) => m.reviews.find((r) => r.outlet.id === o.id) ?? null);
    const values = found.map((r) => r?.outOf100 ?? null);
    return {
      key: o.id,
      label: <>{o.name}<span className="sub">{o.country} · {o.scaleLabel}</span></>,
      compareValues: values,
      best: bestIndexes(values, { noBestIfAllEqual: true }),
      cells: found.map((r, i) =>
        r ? <Fragment key={i}><span className="big">{r.outOf100}</span><span className="sub">{r.original}</span></Fragment>
          : <span key={i} className="sub">Pas d&apos;essai</span>,
      ),
    };
  });

  const carma = models.map((m) => m.carmaScore);
  const carmaRanks = ranks(carma);

  const ncap = models.map((m) => m.specs.euroNcapStars);
  const specRows: Row[] = [
    { key: "price", label: "Prix au Maroc", compareValues: models.map((m) => m.specs.priceMad),
      cells: models.map((m) => (m.specs.priceMad === null ? "Prix à venir" : `${m.specs.priceMad.toLocaleString("fr-FR")} MAD`)) },
    { key: "engine", label: "Moteur", compareValues: models.map((m) => m.specs.engine), cells: models.map((m) => m.specs.engine) },
    { key: "power", label: "Puissance", compareValues: models.map((m) => m.specs.powerHp),
      best: bestIndexes(models.map((m) => m.specs.powerHp), { noBestIfAllEqual: true }),
      cells: models.map((m) => `${m.specs.powerHp} ch`) },
    { key: "gearbox", label: "Boîte", compareValues: models.map((m) => m.specs.gearbox), cells: models.map((m) => m.specs.gearbox) },
    { key: "boot", label: "Coffre", compareValues: models.map((m) => m.specs.bootLitres),
      best: bestIndexes(models.map((m) => m.specs.bootLitres), { noBestIfAllEqual: true }),
      cells: models.map((m) => `${m.specs.bootLitres} L`) },
    { key: "ncap", label: "Euro NCAP", compareValues: ncap, best: bestIndexes(ncap, { noBestIfAllEqual: true }),
      cells: models.map((m) => (m.specs.euroNcapStars === null ? "Non testée"
        : `${m.specs.euroNcapStars} étoile${m.specs.euroNcapStars > 1 ? "s" : ""} (${m.specs.euroNcapYear})`)) },
    { key: "warranty", label: "Garantie au Maroc", compareValues: models.map((m) => m.specs.warranty),
      cells: models.map((m) => m.specs.warranty ?? "À venir") },
  ];

  const visible = (rows: Row[]) => (onlyDiff ? rows.filter((r) => !allEqual(r.compareValues)) : rows);
  const hiddenCount = onlyDiff
    ? criticRows.length + specRows.length - visible(criticRows).length - visible(specRows).length : 0;
  const colClass = (i: number) => (shown.includes(i) ? "" : styles.phoneHidden);
  const width = `${Math.floor(76 / models.length)}%`;

  const head = (first: string) => (
    <thead>
      <tr>
        <th scope="col" style={{ width: "24%" }}>{first}</th>
        {models.map((m, i) => (
          <th key={m.slug} scope="col" style={{ width }}
            className={`${m.slug === focusSlug ? "focus" : ""} ${colClass(i)}`}>{m.make} {m.name}</th>
        ))}
      </tr>
    </thead>
  );

  const body = (rows: Row[]) => (
    <tbody>
      {visible(rows).map((row) => (
        <tr key={row.key}>
          <th scope="row">{row.label}</th>
          {row.cells.map((c, i) => (
            <td key={i} className={`${row.best?.has(i) ? "best" : ""} ${colClass(i)}`}>{c}</td>
          ))}
        </tr>
      ))}
    </tbody>
  );

  const pickPhoneColumn = (slot: 0 | 1, index: number) => {
    const next: [number, number] = [...shown];
    next[slot] = index;
    if (next[0] === next[1]) next[1 - slot] = shown[slot];
    setShown(next);
  };

  return (
    <div className={styles.stack}>
      <div className={styles.toolbar}>
        {isSample && <p className="sample-badge">Prototype : critiques et notes d&apos;exemple</p>}
        <label className={styles.toggle}>
          <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} />
          Seulement les différences
        </label>
        {onlyDiff && hiddenCount > 0 && (
          <p className={styles.hint} role="status">{hiddenCount} ligne{hiddenCount > 1 ? "s" : ""} identique{hiddenCount > 1 ? "s" : ""} masquée{hiddenCount > 1 ? "s" : ""}</p>
        )}
      </div>

      {models.length > 2 && (
        <fieldset className={styles.phonePicker}>
          <legend>Modèles affichés</legend>
          {([0, 1] as const).map((slot) => (
            <label key={slot}>
              <span className={styles.visuallyHidden}>Colonne {slot + 1}</span>
              <select value={shown[slot]} onChange={(e) => pickPhoneColumn(slot, Number(e.target.value))}>
                {models.map((m, i) => <option key={m.slug} value={i}>{m.make} {m.name}</option>)}
              </select>
            </label>
          ))}
        </fieldset>
      )}

      <section className="panel" aria-labelledby="critics-title">
        <div>
          <h2 id="critics-title">Notes des critiques</h2>
          <p className="lead">Ramenées sur 100, la note d&apos;origine en petit. Fond orangé : la meilleure de la ligne.</p>
        </div>
        <div className="table-wrap">
          <table className="t">
            {head("Critique")}
            {body(criticRows)}
            <tfoot>
              <tr>
                <th scope="row">Note Carma</th>
                {models.map((m, i) => (
                  <td key={m.slug} className={colClass(i)}>
                    <span className="total" style={carmaRanks[i] === 1 ? { color: "var(--accent-strong)" } : undefined}>{m.carmaScore ?? "–"}</span>
                    {carmaRanks[i] === 1 && <span className="rank-badge">1re</span>}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="lead">La Note Carma est la moyenne des notes ramenées sur 100. Chaque essai a le même poids, quelle que soit sa date.</p>
      </section>

      <section className="panel" aria-labelledby="points-title">
        <div>
          <h2 id="points-title">Ce que retiennent les critiques</h2>
          <p className="lead">Les points cités par au moins deux essais.</p>
        </div>
        <div className="table-wrap">
          <table className="t">
            {head("Point")}
            <tbody>
              <tr>
                <th scope="row" style={{ color: "var(--positive)" }}>Points forts</th>
                {models.map((m, i) => <td key={m.slug} className={colClass(i)}>{m.pros.join(", ")}</td>)}
              </tr>
              <tr>
                <th scope="row" style={{ color: "var(--warn)" }}>Points faibles</th>
                {models.map((m, i) => <td key={m.slug} className={colClass(i)}>{m.cons.join(", ")}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" aria-labelledby="specs-title">
        <h2 id="specs-title">Fiche technique</h2>
        <div className="table-wrap">
          <table className="t">
            {head("Caractéristique")}
            {body(specRows)}
          </table>
        </div>
      </section>
    </div>
  );
}
