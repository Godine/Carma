import { eq } from "drizzle-orm";
import { models as sampleModels, outlets as sampleOutlets, reviews as sampleReviews } from "@/data/sample";
import { generateListings, SAMPLE_LEAD_PEOPLE } from "@/data/sample-market";
import { generateDrafts, saveDrafts } from "@/lib/social";
import { toHundred } from "@/lib/scores";
import type { Db } from "./client";
import { leads, listings, models, outlets, reviews, socialPosts } from "./schema";

/**
 * Replace the sample rows (is_sample = true) with the current contents of
 * src/data/sample.ts. Refuses to run once any real row exists: invented
 * reviews must never sit next to real ones.
 */
export async function seedSample(db: Db, now = new Date()): Promise<void> {
  const real = await Promise.all([
    db.select({ x: outlets.id }).from(outlets).where(eq(outlets.isSample, false)).limit(1),
    db.select({ x: models.slug }).from(models).where(eq(models.isSample, false)).limit(1),
    db.select({ x: reviews.outletId }).from(reviews).where(eq(reviews.isSample, false)).limit(1),
    db.select({ x: listings.id }).from(listings).where(eq(listings.isSample, false)).limit(1),
  ]);
  if (real.some((r) => r.length > 0)) {
    throw new Error("The database holds real data; sample data cannot be added to it.");
  }

  const scaleOf = new Map(sampleOutlets.map((o) => [o.id, o.scaleMax]));
  for (const r of sampleReviews) {
    const max = scaleOf.get(r.outletId);
    if (max === undefined) throw new Error(`Review for unknown outlet ${r.outletId}`);
    toHundred(r.score, max); // throws when the score does not fit the scale
  }

  const market = generateListings(now);

  await db.transaction(async (tx) => {
    await tx.delete(socialPosts).where(eq(socialPosts.isSample, true));
    await tx.delete(leads).where(eq(leads.isSample, true));
    await tx.delete(listings).where(eq(listings.isSample, true));
    await tx.delete(reviews).where(eq(reviews.isSample, true));
    await tx.delete(models).where(eq(models.isSample, true));
    await tx.delete(outlets).where(eq(outlets.isSample, true));

    await tx.insert(outlets).values(sampleOutlets.map((o) => ({ ...o, isSample: true })));
    await tx.insert(models).values(sampleModels.map((m) => ({
      slug: m.slug, make: m.make, name: m.name, version: m.version, segment: m.segment,
      ...m.specs, priceCheckedOn: m.specs.priceMad === null ? null : now.toISOString().slice(0, 10),
      pros: m.pros, cons: m.cons, isSample: true,
    })));
    await tx.insert(reviews).values(sampleReviews.map((r) => ({ ...r, isSample: true })));

    // Sample sellers are pros or "Vendeur Exemple": no real person's details.
    const inserted = await tx.insert(listings).values(market.map((l, i) => ({
      ...l, isSample: true,
      sellerName: l.sellerType === "professionnel" ? `Garage Exemple ${(i % 7) + 1}` : `Vendeur Exemple ${i + 1}`,
      sellerPhone: `06000${String(10000 + i).slice(-5)}`,
      sellerEmail: null,
    }))).returning({ id: listings.id, status: listings.status });

    const published = inserted.filter((l) => l.status === "published");
    const day = 86400000;
    await tx.insert(leads).values(SAMPLE_LEAD_PEOPLE.flatMap((p, i) => [
      {
        kind: "offre_neuf" as const, modelSlug: sampleModels[(i * 5) % sampleModels.length].slug, listingId: null,
        name: p.name, phone: p.phone, email: null, city: p.city,
        message: "Bonjour, je souhaite une offre et un essai.",
        consentAt: new Date(now.getTime() - i * day), createdAt: new Date(now.getTime() - i * day),
        status: (["nouveau", "nouveau", "contacte", "nouveau", "clos", "contacte"] as const)[i], isSample: true,
      },
      {
        kind: "contact_annonce" as const, modelSlug: null, listingId: published[(i * 37) % published.length].id,
        name: p.name, phone: p.phone, email: null, city: p.city,
        message: "La voiture est-elle toujours disponible ?",
        consentAt: new Date(now.getTime() - i * day - day / 2), createdAt: new Date(now.getTime() - i * day - day / 2),
        status: "nouveau" as const, isSample: true,
      },
    ]));
  });

  await saveDrafts(await generateDrafts("https://carma.example", db), "modele", db, true);
}
