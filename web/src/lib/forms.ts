/**
 * Server-side checks for the public forms. The browser checks are a courtesy;
 * these are the ones that count. Each parser returns the clean value or a map
 * of French messages by field name.
 */
export type FieldErrors = Record<string, string>;
export type Parsed<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };

/** Moroccan numbers: 06/07 mobiles and 05 landlines, with or without +212. */
export function normalizePhone(raw: string): string | null {
  const s = raw.replace(/[\s.\-()]/g, "");
  const m = /^(?:\+212|00212|0)([5-7]\d{8})$/.exec(s);
  return m ? "0" + m[1] : null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class Reader {
  errors: FieldErrors = {};
  constructor(private f: FormData) {}
  str(name: string): string { const v = this.f.get(name); return typeof v === "string" ? v.trim() : ""; }
  text(name: string, label: string, min: number, max: number, required = true): string | null {
    const v = this.str(name);
    if (!v) { if (required) this.errors[name] = `${label} : champ obligatoire.`; return null; }
    if (v.length < min || v.length > max) { this.errors[name] = `${label} : entre ${min} et ${max} caractères.`; return null; }
    return v;
  }
  int(name: string, label: string, min: number, max: number): number {
    const raw = this.str(name).replace(/[\s\u202f.]/g, "");
    const n = Number(raw);
    if (!raw || !Number.isInteger(n) || n < min || n > max) {
      this.errors[name] = `${label} : un nombre entre ${min.toLocaleString("fr-FR")} et ${max.toLocaleString("fr-FR")}.`;
      return 0;
    }
    return n;
  }
  phone(name = "phone"): string {
    const p = normalizePhone(this.str(name));
    if (!p) this.errors[name] = "Téléphone : un numéro marocain, par exemple 06 12 34 56 78.";
    return p ?? "";
  }
  email(name = "email"): string | null {
    const v = this.str(name);
    if (!v) return null;
    if (v.length > 200 || !EMAIL.test(v)) { this.errors[name] = "E-mail : adresse non valide."; return null; }
    return v.toLowerCase();
  }
  oneOf<T extends string>(name: string, label: string, options: readonly T[]): T {
    const v = this.str(name);
    if (!options.includes(v as T)) { this.errors[name] = `${label} : choisissez une option.`; return options[0]; }
    return v as T;
  }
  consent(name = "consent") {
    if (this.f.get(name) !== "on") this.errors[name] = "Cochez la case pour que nous puissions transmettre votre demande.";
  }
  /** The honeypot: a field hidden from people that bots fill in. */
  isBot(): boolean { return this.str("website") !== ""; }
  done<T>(value: T): Parsed<T> { return Object.keys(this.errors).length ? { ok: false, errors: this.errors } : { ok: true, value }; }
}

export interface LeadInput {
  kind: "offre_neuf" | "contact_annonce";
  modelSlug: string | null; listingId: number | null;
  name: string; phone: string; email: string | null; city: string | null; message: string | null;
}

export function parseLead(f: FormData): Parsed<LeadInput> | { ok: false; bot: true } {
  const r = new Reader(f);
  if (r.isBot()) return { ok: false, bot: true };
  const kind = r.oneOf("kind", "Type", ["offre_neuf", "contact_annonce"] as const);
  const modelSlug = kind === "offre_neuf" ? r.text("modelSlug", "Modèle", 1, 80) : null;
  const listingId = kind === "contact_annonce" ? r.int("listingId", "Annonce", 1, 2_000_000_000) : null;
  const value = {
    kind, modelSlug, listingId,
    name: r.text("name", "Nom", 2, 80) ?? "",
    phone: r.phone(),
    email: r.email(),
    city: r.text("city", "Ville", 2, 60, false),
    message: r.text("message", "Message", 2, 1000, false),
  };
  r.consent();
  return r.done(value);
}

export const FUELS = ["essence", "diesel", "hybride", "hybride_rechargeable", "electrique"] as const;
export const TRANSMISSIONS = ["manuelle", "automatique"] as const;

export interface ListingInput {
  family: string; year: number; mileageKm: number;
  fuel: (typeof FUELS)[number]; transmission: (typeof TRANSMISSIONS)[number];
  version: string | null; city: string; priceMad: number; description: string | null;
  sellerName: string; sellerPhone: string; sellerEmail: string | null;
}

export function parseListing(f: FormData, thisYear = new Date().getUTCFullYear()): Parsed<ListingInput> | { ok: false; bot: true } {
  const r = new Reader(f);
  if (r.isBot()) return { ok: false, bot: true };
  const value = {
    family: r.text("family", "Modèle", 1, 80) ?? "",
    year: r.int("year", "Année", 1990, thisYear),
    mileageKm: r.int("mileageKm", "Kilométrage", 0, 1_000_000),
    fuel: r.oneOf("fuel", "Carburant", FUELS),
    transmission: r.oneOf("transmission", "Boîte", TRANSMISSIONS),
    version: r.text("version", "Version", 2, 80, false),
    city: r.text("city", "Ville", 2, 60) ?? "",
    priceMad: r.int("priceMad", "Prix", 5_000, 5_000_000),
    description: r.text("description", "Description", 10, 2000, false),
    sellerName: r.text("name", "Nom", 2, 80) ?? "",
    sellerPhone: r.phone(),
    sellerEmail: r.email(),
  };
  r.consent();
  return r.done(value);
}

/** Read the search form's query string into filters, dropping anything malformed. */
export function readInt(v: string | string[] | undefined, min: number, max: number): number | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  if (!s) return undefined;
  const n = Number(s.replace(/[\s\u202f]/g, ""));
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
}
export function readStr(v: string | string[] | undefined, max = 80): string | undefined {
  const s = (Array.isArray(v) ? v[0] : v)?.trim();
  return s && s.length <= max ? s : undefined;
}
export function readEnum<T extends string>(v: string | string[] | undefined, options: readonly T[]): T | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return options.includes(s as T) ? (s as T) : undefined;
}
