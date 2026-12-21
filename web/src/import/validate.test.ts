import { describe, expect, it } from "vitest";
import { readCsv } from "./csv";
import { MODEL_COLUMNS, OUTLET_COLUMNS, REVIEW_COLUMNS, RowErrors, validateModels, validateOutlets, validateReviews } from "./validate";

const enc = (s: string) => new TextEncoder().encode(s);
const TODAY = "2026-12-21";

describe("readCsv", () => {
  it("reads French Excel output: BOM, semicolons, decimal commas, blank lines", () => {
    const rows = readCsv(enc("\uFEFFOutlet_ID;model_slug;score;url;published_on\r\nx;y;4,5;https://e.x;01/02/2025\r\n;;;;\r\n"), REVIEW_COLUMNS);
    expect(rows).toEqual([{ line: 2, values: { outlet_id: "x", model_slug: "y", score: "4,5", url: "https://e.x", published_on: "01/02/2025" } }]);
  });

  it("reads comma-separated files with quoted decimals", () => {
    const rows = readCsv(enc('outlet_id,model_slug,score,url,published_on\nx,y,"4,5",https://e.x,2025-02-01\n'), REVIEW_COLUMNS);
    expect(rows[0].values.score).toBe("4,5");
  });

  it("rejects files that are not UTF-8, with the Excel fix", () => {
    const latin1 = new Uint8Array([...enc("id;name;country;scale_max;scale_label;website\nx;Soci"), 0xe9, ...enc("t;FR;5;s;https://e.x\n")]);
    expect(() => readCsv(latin1, OUTLET_COLUMNS)).toThrow(/CSV UTF-8/);
  });

  it("rejects unknown and missing columns", () => {
    expect(() => readCsv(enc("outlet_id;model_slug;scroe;url;published_on\n"), REVIEW_COLUMNS)).toThrow(/Unknown column\(s\): scroe/);
    expect(() => readCsv(enc("outlet_id;model_slug;url;published_on\n"), REVIEW_COLUMNS)).toThrow(/Missing column\(s\): score/);
  });
});

const row = (line: number, values: Record<string, string>) => ({ line, values });
const model = {
  slug: "renault-clio", make: "Renault", name: "Clio", version: "TCe 90", segment: "citadine", engine: "1.0 turbo",
  power_hp: "90", gearbox: "Manuelle", boot_litres: "391", euro_ncap_stars: "", euro_ncap_year: "",
  price_mad: "", price_checked_on: "", warranty: "", pros: "Confort | Coffre", cons: "",
};

describe("validation", () => {
  it("accepts a good model, with spaced prices and French dates", () => {
    const errors = new RowErrors("models.csv");
    const got = validateModels([row(2, { ...model, price_mad: "129\u202F900", price_checked_on: "15/11/2026" })], errors, TODAY);
    expect(errors.list).toEqual([]);
    expect(got[0]).toMatchObject({ priceMad: 129900, priceCheckedOn: "2026-11-15", pros: ["Confort", "Coffre"], euroNcapStars: null });
  });

  it("reports every problem with its file and line", () => {
    const errors = new RowErrors("models.csv");
    const got = validateModels([
      row(2, { ...model, slug: "Renault Clio", power_hp: "90,5", segment: "coupé" }),
      row(3, { ...model, price_mad: "129900" }),
      row(4, { ...model, slug: "clio-b", euro_ncap_stars: "5" }),
      row(5, { ...model }),
      row(6, { ...model, slug: "clio-c", price_mad: "1", price_checked_on: "31/02/2026" }),
    ], errors, TODAY);
    expect(got.map((m) => m.slug)).toEqual(["renault-clio"]); // only line 5 survives
    expect(errors.list.join("\n")).toMatchInlineSnapshot(`
      "models.csv line 5: model renault-clio already appears on line 3
      models.csv line 2: slug "Renault Clio" must be lowercase letters, digits and single hyphens
      models.csv line 2: segment "coupé" must be one of citadine, berline, suv
      models.csv line 2: power_hp "90,5" is not a whole number
      models.csv line 3: price_mad needs price_checked_on, the day the price was read
      models.csv line 4: euro_ncap_stars and euro_ncap_year go together: fill both or neither
      models.csv line 6: price_mad 1 is outside 10000–20000000
      models.csv line 6: price_checked_on "31/02/2026" is not a real date"
    `);
  });

  it("checks outlets' websites and scales", () => {
    const errors = new RowErrors("outlets.csv");
    validateOutlets([row(2, { id: "test-mag", name: "Test", country: "FR", scale_max: "0", scale_label: "sur 0", website: "ftp://x.y" })], errors, TODAY);
    expect(errors.list).toEqual([
      "outlets.csv line 2: scale_max 0 is outside 1–100",
      "outlets.csv line 2: website must start with https://",
    ]);
  });

  it("checks reviews against the outlet's scale, known models and dates", () => {
    const errors = new RowErrors("reviews.csv");
    const scale = new Map([["test-mag", 5]]);
    const known = new Set(["renault-clio"]);
    const base = { outlet_id: "test-mag", model_slug: "renault-clio", url: "https://example.com/t", published_on: "2026-01-10" };
    const got = validateReviews([
      row(2, { ...base, score: "4,5" }),
      row(3, { ...base, model_slug: "dacia-sandero", score: "4" }),
      row(4, { ...base, outlet_id: "other", score: "5,5" }),
      row(5, { ...base, outlet_id: "other", model_slug: "x", score: "3" }),
    ], errors, scale, known, TODAY);
    const errors2 = new RowErrors("reviews.csv");
    validateReviews([
      row(2, { ...base, score: "5,5" }),
      row(3, { ...base, model_slug: "x", score: "4.123", published_on: "2027-01-01", url: "" }),
    ], errors2, scale, new Set(["renault-clio", "x"]), TODAY);

    expect(got).toEqual([{ outletId: "test-mag", modelSlug: "renault-clio", score: 4.5, url: base.url, publishedOn: "2026-01-10" }]);
    expect(errors.list).toEqual([
      "reviews.csv line 3: unknown model dacia-sandero: add it to models.csv first",
      "reviews.csv line 4: unknown outlet other: add it to outlets.csv first",
      "reviews.csv line 5: unknown outlet other: add it to outlets.csv first",
      "reviews.csv line 5: unknown model x: add it to models.csv first",
    ]);
    expect(errors2.list).toEqual([
      "reviews.csv line 2: score 5.5 is above test-mag's scale of 5",
      'reviews.csv line 3: score "4.123" is not a number with at most 2 decimals',
      "reviews.csv line 3: url is empty",
      "reviews.csv line 3: published_on 2027-01-01 is in the future",
    ]);

    const errors3 = new RowErrors("reviews.csv");
    validateReviews([row(2, { ...base, score: "9", published_on: "2030-01-01" })], errors3, scale, known, TODAY);
    expect(errors3.list).toEqual([
      "reviews.csv line 2: published_on 2030-01-01 is in the future",
      "reviews.csv line 2: score 9 is above test-mag's scale of 5",
    ]);
  });
});
