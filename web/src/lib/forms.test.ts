import { describe, expect, it } from "vitest";
import { normalizePhone, parseLead, parseListing, readInt } from "./forms";

const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };

describe("public forms", () => {
  it("accepts Moroccan phone numbers in their usual spellings", () => {
    expect(normalizePhone("06 12 34 56 78")).toBe("0612345678");
    expect(normalizePhone("+212 6-12-34-56-78")).toBe("0612345678");
    expect(normalizePhone("0522.12.34.56")).toBe("0522123456");
    expect(normalizePhone("0812345678")).toBeNull();
    expect(normalizePhone("061234567")).toBeNull();
  });

  it("requires consent, a name and a valid phone for a lead", () => {
    const bad = parseLead(fd({ kind: "offre_neuf", modelSlug: "renault-clio", name: "A", phone: "123" }));
    expect(bad.ok).toBe(false);
    expect(Object.keys((bad as { errors: object }).errors).sort()).toEqual(["consent", "name", "phone"]);
    const good = parseLead(fd({ kind: "offre_neuf", modelSlug: "renault-clio", name: "Amine", phone: "0612345678", consent: "on", email: "A@B.ma" }));
    expect(good).toEqual({ ok: true, value: expect.objectContaining({ email: "a@b.ma", listingId: null, city: null }) });
  });

  it("drops bots that fill the hidden field", () => {
    expect(parseLead(fd({ website: "x", kind: "offre_neuf" }))).toEqual({ ok: false, bot: true });
  });

  it("checks a listing's year, mileage and price", () => {
    const r = parseListing(fd({ family: "dacia-sandero", year: "2031", mileageKm: "-4", priceMad: "12 0000", fuel: "diesel", transmission: "manuelle", city: "Rabat", name: "Sara", phone: "0661000000", consent: "on" }), 2026);
    expect(r.ok).toBe(false);
    expect(Object.keys((r as { errors: object }).errors).sort()).toEqual(["mileageKm", "year"]);
  });

  it("reads query numbers and ignores junk", () => {
    expect(readInt("150 000", 0, 1e7)).toBe(150000);
    expect(readInt("abc", 0, 10)).toBeUndefined();
    expect(readInt(["5", "6"], 0, 10)).toBe(5);
  });
});
