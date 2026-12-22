"use client";

import { useActionState } from "react";
import Link from "next/link";
import { sendListing, type FormState } from "@/app/actions";
import { EstimateRange } from "./EstimateRange";
import { Consent, ctl, Field, Honeypot } from "./Field";

export function SellForm({ models, cities, initial }: {
  models: { family: string; label: string }[];
  cities: string[];
  initial: { family?: string; year?: number; km?: number; boite?: string };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendListing, { status: "idle" });
  if (state.status === "sent") {
    return (
      <div className="stack">
        <div className="panel form-done" role="status">
          <h2>Annonce reçue</h2>
          <p>Elle est relue par l&apos;équipe Carma avant publication, en général dans la journée.</p>
        </div>
        {state.estimate && state.priceMad !== undefined && (
          <section className="panel"><h2>Votre prix face au marché</h2><EstimateRange e={state.estimate} price={state.priceMad} /></section>
        )}
        <Link href="/occasion" className="btn">Voir les annonces</Link>
      </div>
    );
  }
  const errors = state.status === "error" ? state.errors : undefined;
  const v = state.status === "error" ? state.values : {};
  const thisYear = new Date().getFullYear();
  return (
    <form action={action} className="panel form" noValidate>
      <Honeypot />
      <h2>La voiture</h2>
      <div className="grid-2">
        <Field name="family" label="Modèle" error={errors?.family}>
          <select {...ctl("family", errors)} required defaultValue={v.family ?? initial.family ?? ""}>
            <option value="" disabled>Choisir</option>
            {models.map((m) => <option key={m.family} value={m.family}>{m.label}</option>)}
          </select>
        </Field>
        <Field name="version" label="Version (facultatif)" error={errors?.version}>
          <input {...ctl("version", errors)} defaultValue={v.version} placeholder="dCi 90 Stepway" />
        </Field>
        <Field name="year" label="Année" error={errors?.year}>
          <input {...ctl("year", errors)} inputMode="numeric" required defaultValue={v.year ?? initial.year} placeholder={String(thisYear - 4)} />
        </Field>
        <Field name="mileageKm" label="Kilométrage" error={errors?.mileageKm}>
          <input {...ctl("mileageKm", errors)} inputMode="numeric" required defaultValue={v.mileageKm ?? initial.km} placeholder="60000" />
        </Field>
        <Field name="transmission" label="Boîte" error={errors?.transmission}>
          <select {...ctl("transmission", errors)} defaultValue={v.transmission ?? initial.boite ?? "manuelle"}>
            <option value="manuelle">Manuelle</option><option value="automatique">Automatique</option>
          </select>
        </Field>
        <Field name="fuel" label="Carburant" error={errors?.fuel}>
          <select {...ctl("fuel", errors)} defaultValue={v.fuel ?? "diesel"}>
            <option value="diesel">Diesel</option><option value="essence">Essence</option>
            <option value="hybride">Hybride</option><option value="hybride_rechargeable">Hybride rechargeable</option><option value="electrique">Électrique</option>
          </select>
        </Field>
        <Field name="city" label="Ville" error={errors?.city}>
          <input {...ctl("city", errors)} list="cities" required defaultValue={v.city} autoComplete="address-level2" />
        </Field>
        <Field name="priceMad" label="Prix demandé (MAD)" error={errors?.priceMad} hint="Consultez la cote pour fixer un prix juste.">
          <input {...ctl("priceMad", errors)} inputMode="numeric" required defaultValue={v.priceMad} placeholder="110000" />
        </Field>
      </div>
      <datalist id="cities">{cities.map((c) => <option key={c} value={c} />)}</datalist>
      <Field name="description" label="Description (facultatif)" error={errors?.description}>
        <textarea {...ctl("description", errors)} rows={4} defaultValue={v.description} placeholder="Entretien, première main, options…" />
      </Field>

      <h2>Vos coordonnées</h2>
      <p className="small muted">Elles ne sont jamais affichées sur le site : les acheteurs vous écrivent via Carma.</p>
      <div className="grid-2">
        <Field name="name" label="Nom" error={errors?.name}>
          <input {...ctl("name", errors)} autoComplete="name" required defaultValue={v.name} />
        </Field>
        <Field name="phone" label="Téléphone" error={errors?.phone}>
          <input {...ctl("phone", errors)} type="tel" inputMode="tel" autoComplete="tel" required defaultValue={v.phone} placeholder="06 12 34 56 78" />
        </Field>
        <Field name="email" label="E-mail (facultatif)" error={errors?.email}>
          <input {...ctl("email", errors)} type="email" autoComplete="email" defaultValue={v.email} />
        </Field>
      </div>
      <Consent error={errors?.consent} text="J'accepte que Carma publie cette annonce après relecture et transmette mes coordonnées aux acheteurs qui me contactent." />
      <button className="btn btn-primary" disabled={pending}>{pending ? "Envoi…" : "Envoyer mon annonce"}</button>
    </form>
  );
}
