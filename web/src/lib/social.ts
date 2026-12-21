/**
 * Social media drafts written from the site's own data. Nothing here posts
 * anywhere: every draft waits in /admin/social for a person to approve it, and
 * an approved post is copied by hand to the account. Wording comes from fixed
 * templates; when ANTHROPIC_API_KEY is set, ai.ts can rewrite a draft (still a
 * draft).
 */
import { desc, eq } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import * as t from "@/db/schema";
import { compareHref, formatMad, listModels, type ScoredModel } from "./catalog";
import { marketTrend, searchListings } from "./market";

export type Platform = "instagram" | "facebook" | "tiktok";
export const PLATFORMS: Platform[] = ["instagram", "facebook", "tiktok"];

export type PostKind = "comparatif" | "bonne-affaire" | "cote-du-mois" | "critique";
export const KIND_LABELS: Record<PostKind, string> = {
  "comparatif": "Comparatif",
  "bonne-affaire": "Bonne affaire",
  "cote-du-mois": "Cote du mois",
  "critique": "Avis des critiques",
};

export interface Draft {
  kind: PostKind;
  platform: Platform;
  title: string;
  body: string;
  hashtags: string[];
  link: string | null;
}

/** The facts one post is built from, independent of the platform. */
interface Story {
  kind: PostKind;
  title: string;
  /** Opening line: the hook on TikTok, the first line elsewhere. */
  hook: string;
  /** Two to four short factual lines. */
  facts: string[];
  link: string;
  tags: string[];
}

const SEGMENT_LABEL = { citadine: "citadines", berline: "berlines", suv: "SUV" } as const;
const tag = (s: string) => "#" + s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]/g, "");

function comparatif(models: ScoredModel[]): Story | null {
  // The closest pair at the top of the most crowded segment makes the best duel.
  const bySegment = Object.groupBy(models.filter((m) => m.carmaScore !== null), (m) => m.segment);
  const seg = Object.values(bySegment).filter((l) => l && l.length >= 2).sort((a, b) => b!.length - a!.length)[0];
  if (!seg) return null;
  const [a, b] = [...seg].sort((x, y) => y.carmaScore! - x.carmaScore!);
  return {
    kind: "comparatif",
    title: `${a.make} ${a.name} ou ${b.make} ${b.name} ?`,
    hook: `${a.name} contre ${b.name} : les critiques ont tranché.`,
    facts: [
      `${a.make} ${a.name} : ${a.carmaScore}/100 (${a.reviews.length} essais), ${formatMad(a.specs.priceMad)}`,
      `${b.make} ${b.name} : ${b.carmaScore}/100 (${b.reviews.length} essais), ${formatMad(b.specs.priceMad)}`,
      a.pros[0] ? `Le plus de la ${a.name} : ${a.pros[0].toLowerCase()}.` : "",
    ].filter(Boolean),
    link: compareHref([a.slug, b.slug]),
    tags: [tag(a.make), tag(b.make), tag(SEGMENT_LABEL[a.segment])],
  };
}

function critique(models: ScoredModel[]): Story | null {
  const best = models.filter((m) => m.carmaScore !== null).sort((x, y) => y.carmaScore! - x.carmaScore!)[0];
  if (!best) return null;
  const top = [...best.reviews].sort((x, y) => y.outOf100 - x.outOf100)[0];
  return {
    kind: "critique",
    title: `La mieux notée du moment : ${best.make} ${best.name}`,
    hook: `${best.reviews.length} magazines l'ont essayée. Verdict : ${best.carmaScore}/100.`,
    facts: [
      top ? `Meilleure note : ${top.original} chez ${top.outlet.name}.` : "",
      best.pros.length ? `Points forts : ${best.pros.slice(0, 2).join(", ").toLowerCase()}.` : "",
      best.cons.length ? `À savoir : ${best.cons[0].toLowerCase()}.` : "",
      `Prix au Maroc : ${formatMad(best.specs.priceMad)}.`,
    ].filter(Boolean),
    link: `/neuf/${best.slug}`,
    tags: [tag(best.make), tag(best.name), "#essai"],
  };
}

async function bonneAffaire(db: Db): Promise<Story | null> {
  const { items } = await searchListings({ dealsOnly: true, sort: "affaire" }, db);
  const l = items[0];
  if (!l?.estimate || !l.deal) return null;
  return {
    kind: "bonne-affaire",
    title: `${l.make} ${l.model} ${l.year} sous la cote`,
    hook: `${Math.abs(l.deal.gapPct)} % sous la cote Carma.`,
    facts: [
      `${l.make} ${l.model} ${l.year}, ${l.mileageKm.toLocaleString("fr-FR")} km, ${l.transmission}, ${l.city}.`,
      `Prix demandé : ${formatMad(l.priceMad)}.`,
      `Cote Carma : ${formatMad(l.estimate.estimate)} (fourchette ${formatMad(l.estimate.low)} – ${formatMad(l.estimate.high)}).`,
    ],
    link: `/occasion/${l.id}`,
    tags: [tag(l.make), tag(l.model), tag(l.city), "#occasion"],
  };
}

async function coteDuMois(db: Db): Promise<Story | null> {
  const trend = await marketTrend(db);
  if (trend.length < 2) return null;
  const last = trend.at(-1)!;
  const first = trend[Math.max(0, trend.length - 4)];
  const change = Math.round((last.index - first.index) * 10) / 10;
  const dir = change > 0.5 ? "en hausse" : change < -0.5 ? "en baisse" : "stable";
  return {
    kind: "cote-du-mois",
    title: `Marché de l'occasion : ${dir}`,
    hook: `Les prix de l'occasion sont ${dir} ${change ? `(${change > 0 ? "+" : ""}${change.toLocaleString("fr-FR")} points)` : ""} depuis trois mois.`.replace(/ +/g, " "),
    facts: [
      `Indice Carma : ${last.index.toLocaleString("fr-FR")} en ${monthName(last.month)}, sur ${last.listings} annonces.`,
      "L'indice compare chaque prix demandé à la cote de la voiture : 100 = prix conforme à la cote.",
      "Estimez votre voiture en 30 secondes sur Carma.",
    ],
    link: "/cote",
    tags: ["#occasion", "#coteauto", "#maroc"],
  };
}

function monthName(ym: string): string {
  return new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Lay one story out for one platform. */
export function format(story: Story, platform: Platform, siteUrl: string): Draft {
  const url = siteUrl.replace(/\/$/, "") + story.link;
  const base = ["#carma", "#voituremaroc", ...story.tags];
  if (platform === "tiktok") {
    return {
      kind: story.kind, platform, title: story.title,
      body: [
        `ACCROCHE (0–3 s) : ${story.hook}`,
        ...story.facts.map((f, i) => `PLAN ${i + 1} : ${f}`),
        "FIN : Lien en bio, toutes les notes et les cotes sur Carma.",
      ].join("\n"),
      hashtags: [...base.slice(0, 4), "#pourtoi"],
      link: url,
    };
  }
  if (platform === "facebook") {
    return {
      kind: story.kind, platform, title: story.title,
      body: [story.hook, "", ...story.facts, "", `Le détail : ${url}`].join("\n"),
      hashtags: base.slice(0, 3),
      link: url,
    };
  }
  return {
    kind: story.kind, platform, title: story.title,
    body: [story.hook, "", ...story.facts.map((f) => `• ${f}`), "", "Lien en bio."].join("\n"),
    hashtags: base,
    link: url,
  };
}

/** One draft per kind and platform, from what the database holds now. */
export async function generateDrafts(siteUrl: string, db?: Db, kinds?: PostKind[]): Promise<Draft[]> {
  db ??= await getDb();
  const models = await listModels(db);
  const all: Record<PostKind, () => Promise<Story | null> | Story | null> = {
    "comparatif": () => comparatif(models),
    "critique": () => critique(models),
    "bonne-affaire": () => bonneAffaire(db),
    "cote-du-mois": () => coteDuMois(db),
  };
  const stories = (await Promise.all((kinds ?? (Object.keys(all) as PostKind[])).map((k) => all[k]())))
    .filter((s): s is Story => s !== null);
  return stories.flatMap((s) => PLATFORMS.map((p) => format(s, p, siteUrl)));
}

export async function saveDrafts(drafts: Draft[], generator: string, db?: Db, isSample = false) {
  if (!drafts.length) return;
  db ??= await getDb();
  await db.insert(t.socialPosts).values(drafts.map((d) => ({ ...d, generator, isSample })));
}

export type SocialPost = typeof t.socialPosts.$inferSelect;

export async function listPosts(status?: SocialPost["status"], db?: Db): Promise<SocialPost[]> {
  db ??= await getDb();
  return db.select().from(t.socialPosts)
    .where(status ? eq(t.socialPosts.status, status) : undefined)
    .orderBy(desc(t.socialPosts.createdAt), desc(t.socialPosts.id)).limit(100);
}

export async function decidePost(id: number, status: "approuve" | "rejete" | "publie", db?: Db) {
  db ??= await getDb();
  await db.update(t.socialPosts).set({ status, decidedAt: new Date() }).where(eq(t.socialPosts.id, id));
}

export async function updatePostBody(id: number, body: string, generator: string, db?: Db) {
  db ??= await getDb();
  await db.update(t.socialPosts).set({ body, generator }).where(eq(t.socialPosts.id, id));
}
