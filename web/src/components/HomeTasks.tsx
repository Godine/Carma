"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { BUDGETS } from "@/lib/budgets";

type Family = { family: string; make: string; model: string };
const TABS = [
  { id: "acheter", label: "Acheter" },
  { id: "vendre", label: "Vendre" },
  { id: "estimer", label: "Estimer" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** The home page's one box: buy, sell or value a car. Each tab is a plain GET form. */
export function HomeTasks({ families }: { families: Family[] }) {
  const [tab, setTab] = useState<Tab>("acheter");
  const [kind, setKind] = useState<"neuf" | "occasion">("neuf");
  const id = useId();
  const thisYear = new Date().getFullYear();

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const next = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i + TABS.length - 1) % TABS.length : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next].id);
    document.getElementById(`${id}-tab-${TABS[next].id}`)?.focus();
  };

  const modelSelect = (name: string) => (
    <div className="field"><label htmlFor={`${id}-${name}-modele`}>Modèle</label>
      <select id={`${id}-${name}-modele`} name="modele" required defaultValue="">
        <option value="" disabled>Choisir</option>
        {families.map((f) => <option key={f.family} value={f.family}>{f.make} {f.model}</option>)}
      </select></div>
  );
  const yearKm = (name: string) => (
    <>
      <div className="field"><label htmlFor={`${id}-${name}-annee`}>Année</label>
        <input id={`${id}-${name}-annee`} name="annee" inputMode="numeric" required placeholder={String(thisYear - 4)} /></div>
      <div className="field"><label htmlFor={`${id}-${name}-km`}>Kilométrage</label>
        <input id={`${id}-${name}-km`} name="km" inputMode="numeric" required placeholder="60000" /></div>
    </>
  );

  return (
    <div className="tasks">
      <div role="tablist" aria-label="Que voulez-vous faire ?" className="tasks-tabs">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`${id}-tab-${t.id}`} aria-controls={`${id}-panel-${t.id}`}
            aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} onClick={() => setTab(t.id)} onKeyDown={onKey}>
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${id}-panel-acheter`} aria-labelledby={`${id}-tab-acheter`} hidden={tab !== "acheter"}>
        <form action={kind === "neuf" ? "/neuf" : "/occasion"} method="get" className="tasks-row">
          <div className="field tasks-kind"><span className="tasks-label" id={`${id}-kind`}>Je cherche</span>
            <div className="seg" role="group" aria-labelledby={`${id}-kind`}>
              {(["neuf", "occasion"] as const).map((k) => (
                <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                  {k === "neuf" ? "Neuf" : "Occasion"}
                </button>
              ))}
            </div>
          </div>
          {kind === "neuf" ? (
            <>
              <div className="field"><label htmlFor={`${id}-budget`}>Budget</label>
                <select id={`${id}-budget`} name="budget" defaultValue="">
                  <option value="">Tous les prix</option>
                  {BUDGETS.map((b, i) => <option key={b.label} value={i}>{b.label}</option>)}
                </select></div>
              <div className="field"><label htmlFor={`${id}-type`}>Carrosserie</label>
                <select id={`${id}-type`} name="type" defaultValue="">
                  <option value="">Toutes</option><option value="citadine">Citadine</option>
                  <option value="berline">Berline</option><option value="suv">SUV</option>
                </select></div>
            </>
          ) : (
            <>
              <div className="field"><label htmlFor={`${id}-prixMax`}>Prix max (MAD)</label>
                <input id={`${id}-prixMax`} name="prixMax" inputMode="numeric" placeholder="120000" /></div>
              <div className="field"><label htmlFor={`${id}-marque`}>Marque</label>
                <select id={`${id}-marque`} name="marque" defaultValue="">
                  <option value="">Toutes</option>
                  {[...new Set(families.map((f) => f.make))].map((mk) => <option key={mk}>{mk}</option>)}
                </select></div>
            </>
          )}
          <button className="btn btn-primary">Voir les voitures</button>
        </form>
      </div>

      <div role="tabpanel" id={`${id}-panel-vendre`} aria-labelledby={`${id}-tab-vendre`} hidden={tab !== "vendre"}>
        <form action="/vendre" method="get" className="tasks-row">
          {modelSelect("vendre")}{yearKm("vendre")}
          <button className="btn btn-primary">Vendre ma voiture</button>
        </form>
        <p className="small muted">Annonce gratuite, avec la cote Carma pour fixer votre prix. Relue par l&apos;équipe avant publication.</p>
      </div>

      <div role="tabpanel" id={`${id}-panel-estimer`} aria-labelledby={`${id}-tab-estimer`} hidden={tab !== "estimer"}>
        <form action="/cote" method="get" className="tasks-row">
          {modelSelect("estimer")}{yearKm("estimer")}
          <button className="btn btn-primary">Estimer</button>
        </form>
        <p className="small muted">Le prix de marché de votre voiture, calculé sur les annonces du même modèle.</p>
      </div>
    </div>
  );
}
