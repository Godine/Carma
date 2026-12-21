"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { moderateListing, setLeadStatus } from "@/lib/market";
import { requireTeam } from "@/lib/require-team";
import { decidePost, generateDrafts, saveDrafts, updatePostBody, KIND_LABELS, type PostKind } from "@/lib/social";
import { rewriteWithClaude, aiAvailable } from "@/lib/ai";

const id = (f: FormData) => {
  const n = Number(f.get("id"));
  if (!Number.isInteger(n) || n < 1) throw new Error("Identifiant non valide.");
  return n;
};

export async function moderate(f: FormData) {
  await requireTeam();
  const decision = f.get("decision");
  if (decision !== "published" && decision !== "rejected") throw new Error("Décision non valide.");
  await moderateListing(id(f), decision);
  revalidatePath("/admin", "layout");
}

export async function changeLeadStatus(f: FormData) {
  await requireTeam();
  const s = f.get("status");
  if (s !== "nouveau" && s !== "contacte" && s !== "clos") throw new Error("Statut non valide.");
  await setLeadStatus(id(f), s);
  revalidatePath("/pro");
}

async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function generate(f: FormData) {
  await requireTeam();
  const kind = f.get("kind");
  const kinds = typeof kind === "string" && kind in KIND_LABELS ? [kind as PostKind] : undefined;
  await saveDrafts(await generateDrafts(await siteUrl(), undefined, kinds), "modele");
  revalidatePath("/admin/social");
}

export async function decide(f: FormData) {
  await requireTeam();
  const s = f.get("status");
  if (s !== "approuve" && s !== "rejete" && s !== "publie") throw new Error("Statut non valide.");
  await decidePost(id(f), s);
  revalidatePath("/admin/social");
}

export async function editBody(f: FormData) {
  await requireTeam();
  const body = String(f.get("body") ?? "").trim();
  if (body.length < 10 || body.length > 3000) throw new Error("Texte entre 10 et 3000 caractères.");
  await updatePostBody(id(f), body, "modele (modifié)");
  revalidatePath("/admin/social");
}

export async function rewrite(f: FormData) {
  await requireTeam();
  if (!aiAvailable()) throw new Error("ANTHROPIC_API_KEY n'est pas défini.");
  const platform = String(f.get("platform"));
  const body = String(f.get("body") ?? "");
  const out = await rewriteWithClaude(body, platform);
  await updatePostBody(id(f), out.text, out.model);
  revalidatePath("/admin/social");
}
