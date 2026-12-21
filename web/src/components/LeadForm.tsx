"use client";

import { useActionState } from "react";
import { sendLead, type FormState } from "@/app/actions";
import { Consent, ctl, Field, Honeypot } from "./Field";

/** "Demander une offre" (new car) or "Contacter le vendeur" (used car). */
export function LeadForm({ kind, modelSlug, listingId, title, submit, consentText }: {
  kind: "offre_neuf" | "contact_annonce";
  modelSlug?: string; listingId?: number;
  title: string; submit: string; consentText: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendLead, { status: "idle" });
  if (state.status === "sent") {
    return (
      <div className="panel form-done" role="status">
        <h2>Demande envoyée</h2>
        <p>{kind === "offre_neuf"
          ? "Un concessionnaire vous rappelle, en général sous 48 heures."
          : "Le vendeur reçoit vos coordonnées et vous rappelle."}</p>
      </div>
    );
  }
  const errors = state.status === "error" ? state.errors : undefined;
  const v = state.status === "error" ? state.values : {};
  return (
    <form action={action} className="panel form" noValidate>
      <h2>{title}</h2>
      <input type="hidden" name="kind" value={kind} />
      {modelSlug && <input type="hidden" name="modelSlug" value={modelSlug} />}
      {listingId && <input type="hidden" name="listingId" value={listingId} />}
      <Honeypot />
      <Field name="name" label="Nom" error={errors?.name}>
        <input {...ctl("name", errors)} autoComplete="name" required defaultValue={v.name} />
      </Field>
      <Field name="phone" label="Téléphone" error={errors?.phone}>
        <input {...ctl("phone", errors)} type="tel" autoComplete="tel" inputMode="tel" required placeholder="06 12 34 56 78" defaultValue={v.phone} />
      </Field>
      <Field name="email" label="E-mail (facultatif)" error={errors?.email}>
        <input {...ctl("email", errors)} type="email" autoComplete="email" defaultValue={v.email} />
      </Field>
      <Field name="city" label="Ville (facultatif)" error={errors?.city}>
        <input {...ctl("city", errors)} autoComplete="address-level2" defaultValue={v.city} />
      </Field>
      <Field name="message" label="Message (facultatif)" error={errors?.message}>
        <textarea {...ctl("message", errors)} rows={3} defaultValue={v.message} />
      </Field>
      <Consent error={errors?.consent} text={consentText} />
      {errors?.form && <p className="field-error" role="alert">{errors.form}</p>}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Envoi…" : submit}</button>
    </form>
  );
}
