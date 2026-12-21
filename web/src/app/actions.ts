"use server";

import { getModel } from "@/lib/catalog";
import { parseLead, parseListing, type FieldErrors } from "@/lib/forms";
import { createLead, createListing, listFamilies, valuate } from "@/lib/market";
import type { Estimate } from "@/lib/valuation";

export type FormState =
  | { status: "idle" }
  | { status: "error"; errors: FieldErrors; values: Record<string, string> }
  | { status: "sent"; estimate?: Estimate | null; priceMad?: number };

const echo = (f: FormData) => Object.fromEntries([...f.entries()].filter(([k, v]) => typeof v === "string" && k !== "consent")) as Record<string, string>;

export async function sendLead(_: FormState, f: FormData): Promise<FormState> {
  const p = parseLead(f);
  if (!p.ok) {
    // A bot gets the same answer as a person, and nothing is stored.
    if ("bot" in p) return { status: "sent" };
    return { status: "error", errors: p.errors, values: echo(f) };
  }
  if (p.value.modelSlug && !(await getModel(p.value.modelSlug))) {
    return { status: "error", errors: { modelSlug: "Modèle inconnu." }, values: echo(f) };
  }
  try {
    await createLead(p.value);
  } catch {
    // The listing may have been removed since the page loaded (foreign key).
    return { status: "error", errors: { form: "Demande non envoyée. Réessayez dans un instant." }, values: echo(f) };
  }
  return { status: "sent" };
}

export async function sendListing(_: FormState, f: FormData): Promise<FormState> {
  const p = parseListing(f);
  if (!p.ok) {
    if ("bot" in p) return { status: "sent" };
    return { status: "error", errors: p.errors, values: echo(f) };
  }
  const v = p.value;
  const fam = (await listFamilies()).find((x) => x.family === v.family);
  const model = fam ? null : await getModel(v.family);
  if (!fam && !model) return { status: "error", errors: { family: "Choisissez un modèle de la liste." }, values: echo(f) };
  await createListing({
    family: v.family, make: fam?.make ?? model!.make, model: fam?.model ?? model!.name,
    version: v.version, year: v.year, mileageKm: v.mileageKm, fuel: v.fuel, transmission: v.transmission,
    city: v.city, priceMad: v.priceMad, description: v.description,
    sellerName: v.sellerName, sellerPhone: v.sellerPhone, sellerEmail: v.sellerEmail,
  });
  const val = await valuate(v.family, v);
  return { status: "sent", estimate: val?.estimate ?? null, priceMad: v.priceMad };
}
