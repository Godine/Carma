import type { CsvRow } from "./csv";

export const OUTLET_COLUMNS = {
  required: ["id", "name", "country", "scale_max", "scale_label", "website"],
  optional: [],
};
export const MODEL_COLUMNS = {
  required: ["slug", "make", "name", "version", "segment", "engine", "power_hp", "gearbox", "boot_litres"],
  optional: ["euro_ncap_stars", "euro_ncap_year", "price_mad", "price_checked_on", "warranty", "pros", "cons"],
};
export const REVIEW_COLUMNS = {
  required: ["outlet_id", "model_slug", "score", "url", "published_on"],
  optional: [],
};

const SEGMENTS = ["citadine", "berline", "suv"] as const;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export interface OutletInput { id: string; name: string; country: string; scaleMax: number; scaleLabel: string; website: string }
export interface ModelInput {
  slug: string; make: string; name: string; version: string; segment: (typeof SEGMENTS)[number];
  engine: string; powerHp: number; gearbox: string; bootLitres: number;
  euroNcapStars: number | null; euroNcapYear: number | null; priceMad: number | null; priceCheckedOn: string | null;
  warranty: string | null; pros: string[]; cons: string[];
}
export interface ReviewInput { outletId: string; modelSlug: string; score: number; url: string; publishedOn: string }

export class RowErrors {
  readonly list: string[] = [];
  constructor(private file: string) {}
  add(line: number, message: string) { this.list.push(`${this.file} line ${line}: ${message}`); }
}

/** Reads one row's cells, recording every problem rather than stopping at the first. */
class Cells {
  ok = true;
  constructor(private row: CsvRow, private errors: RowErrors, private today: string) {}

  private fail(message: string): null {
    this.ok = false;
    this.errors.add(this.row.line, message);
    return null;
  }

  raw(col: string): string { return this.row.values[col] ?? ""; }

  text(col: string): string {
    const v = this.raw(col);
    return v === "" ? (this.fail(`${col} is empty`), "") : v;
  }

  optText(col: string): string | null { return this.raw(col) || null; }

  slug(col: string): string {
    const v = this.text(col);
    if (v && !SLUG.test(v)) this.fail(`${col} "${v}" must be lowercase letters, digits and single hyphens`);
    return v;
  }

  /** Whole number; spaces (also the narrow ones French Excel puts in 129 900) are ignored. */
  optInt(col: string, min: number, max: number): number | null {
    const v = this.raw(col).replace(/[\s\u00A0\u202F]/g, "");
    if (v === "") return null;
    if (!/^\d+$/.test(v)) return this.fail(`${col} "${this.raw(col)}" is not a whole number`);
    const n = Number(v);
    return n < min || n > max ? this.fail(`${col} ${n} is outside ${min}–${max}`) : n;
  }

  int(col: string, min: number, max: number): number {
    if (this.raw(col) === "") return this.fail(`${col} is empty`) ?? 0;
    return this.optInt(col, min, max) ?? 0;
  }

  /** Decimal with "." or "," and at most two decimals (the column is numeric(5,2)). */
  decimal(col: string): number {
    const v = this.raw(col).replace(",", ".");
    if (v === "") return this.fail(`${col} is empty`) ?? 0;
    if (!/^\d+(\.\d{1,2})?$/.test(v)) return this.fail(`${col} "${this.raw(col)}" is not a number with at most 2 decimals`) ?? 0;
    return Number(v);
  }

  /** YYYY-MM-DD or DD/MM/YYYY, a real calendar date, not in the future. */
  optDate(col: string): string | null {
    const v = this.raw(col);
    if (v === "") return null;
    const fr = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : fr ? `${fr[3]}-${fr[2]}-${fr[1]}` : null;
    if (!iso) return this.fail(`${col} "${v}" must be YYYY-MM-DD or DD/MM/YYYY`);
    const date = new Date(`${iso}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) return this.fail(`${col} "${v}" is not a real date`);
    if (iso > this.today) return this.fail(`${col} ${iso} is in the future`);
    return iso;
  }

  date(col: string): string {
    if (this.raw(col) === "") return this.fail(`${col} is empty`) ?? "";
    return this.optDate(col) ?? "";
  }

  url(col: string): string {
    const v = this.text(col);
    if (!v) return v;
    try {
      const u = new URL(v);
      if (u.protocol !== "https:" && u.protocol !== "http:") this.fail(`${col} must start with https://`);
    } catch {
      this.fail(`${col} "${v}" is not a web address`);
    }
    return v;
  }

  /** Several values in one cell, separated by "|". */
  list(col: string): string[] {
    return this.raw(col).split("|").map((s) => s.trim()).filter(Boolean);
  }

  oneOf<T extends string>(col: string, allowed: readonly T[]): T {
    const v = this.text(col).toLowerCase();
    if (v && !allowed.includes(v as T)) this.fail(`${col} "${v}" must be one of ${allowed.join(", ")}`);
    return v as T;
  }
}

function duplicates(rows: CsvRow[], key: (r: CsvRow) => string, errors: RowErrors, what: string) {
  const first = new Map<string, number>();
  for (const r of rows) {
    const k = key(r);
    const seen = first.get(k);
    if (seen !== undefined) errors.add(r.line, `${what} ${k} already appears on line ${seen}`);
    else first.set(k, r.line);
  }
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export function validateOutlets(rows: CsvRow[], errors: RowErrors, today = todayIso()): OutletInput[] {
  duplicates(rows, (r) => r.values.id, errors, "outlet");
  return rows.flatMap((row) => {
    const c = new Cells(row, errors, today);
    const v: OutletInput = {
      id: c.slug("id"), name: c.text("name"), country: c.text("country"),
      scaleMax: c.int("scale_max", 1, 100), scaleLabel: c.text("scale_label"), website: c.url("website"),
    };
    return c.ok ? [v] : [];
  });
}

export function validateModels(rows: CsvRow[], errors: RowErrors, today = todayIso()): ModelInput[] {
  duplicates(rows, (r) => r.values.slug, errors, "model");
  const year = Number(today.slice(0, 4));
  return rows.flatMap((row) => {
    const c = new Cells(row, errors, today);
    const v: ModelInput = {
      slug: c.slug("slug"), make: c.text("make"), name: c.text("name"), version: c.text("version"),
      segment: c.oneOf("segment", SEGMENTS), engine: c.text("engine"),
      powerHp: c.int("power_hp", 30, 1500), gearbox: c.text("gearbox"), bootLitres: c.int("boot_litres", 50, 3000),
      euroNcapStars: c.optInt("euro_ncap_stars", 0, 5), euroNcapYear: c.optInt("euro_ncap_year", 2009, year),
      priceMad: c.optInt("price_mad", 10_000, 20_000_000), priceCheckedOn: c.optDate("price_checked_on"),
      warranty: c.optText("warranty"), pros: c.list("pros"), cons: c.list("cons"),
    };
    if ((v.euroNcapStars === null) !== (v.euroNcapYear === null) && c.ok) {
      c.ok = false;
      errors.add(row.line, "euro_ncap_stars and euro_ncap_year go together: fill both or neither");
    }
    if (v.priceMad !== null && v.priceCheckedOn === null && c.ok) {
      c.ok = false;
      errors.add(row.line, "price_mad needs price_checked_on, the day the price was read");
    }
    return c.ok ? [v] : [];
  });
}

/**
 * `scaleOf` and `knownModels` cover both the database and the files of this
 * import, so a review may refer to an outlet or model added in the same run.
 */
export function validateReviews(
  rows: CsvRow[], errors: RowErrors, scaleOf: Map<string, number>, knownModels: Set<string>, today = todayIso(),
): ReviewInput[] {
  duplicates(rows, (r) => `${r.values.outlet_id}/${r.values.model_slug}`, errors, "review");
  return rows.flatMap((row) => {
    const c = new Cells(row, errors, today);
    const v: ReviewInput = {
      outletId: c.slug("outlet_id"), modelSlug: c.slug("model_slug"), score: c.decimal("score"),
      url: c.url("url"), publishedOn: c.date("published_on"),
    };
    // Checked even when another cell failed, so one pass shows every problem in the row.
    let fits = true;
    const max = scaleOf.get(v.outletId);
    if (v.outletId && max === undefined) {
      fits = false;
      errors.add(row.line, `unknown outlet ${v.outletId}: add it to outlets.csv first`);
    } else if (max !== undefined && v.score > max) {
      fits = false;
      errors.add(row.line, `score ${v.score} is above ${v.outletId}'s scale of ${max}`);
    }
    if (v.modelSlug && !knownModels.has(v.modelSlug)) {
      fits = false;
      errors.add(row.line, `unknown model ${v.modelSlug}: add it to models.csv first`);
    }
    return c.ok && fits ? [v] : [];
  });
}
