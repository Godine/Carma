/**
 * Optional: let Claude rewrite a social draft. Off unless ANTHROPIC_API_KEY is
 * set (in the Vercel dashboard, never in the repo). The result is still a
 * draft: a person approves it in /admin/social before anything is posted.
 */
import Anthropic from "@anthropic-ai/sdk";

export const AI_MODEL = "claude-opus-5-5";

export function aiAvailable(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

const SYSTEM = `Tu rédiges les publications des réseaux sociaux de Carma, un site marocain qui compare les voitures neuves (notes des magazines) et cote les voitures d'occasion.
Réécris le brouillon fourni pour la plateforme indiquée, en français, ton direct et chaleureux, sans exagération commerciale.
Garde exactement tous les chiffres, prix, notes, noms de modèles et liens du brouillon ; n'ajoute aucun fait, aucune promesse et aucun chiffre qui n'y figure pas.
Instagram : 4 à 6 lignes courtes, un emoji au plus par ligne. Facebook : un paragraphe et le lien. TikTok : garde le format ACCROCHE / PLAN / FIN d'un script vidéo de 20 secondes.
Réponds uniquement avec le texte de la publication, sans hashtags (ils sont ajoutés à part) et sans commentaire.`;

export async function rewriteWithClaude(draft: string, platform: string): Promise<{ text: string; model: string }> {
  const client = new Anthropic();
  const res = await client.beta.messages.create({
    model: AI_MODEL,
    max_tokens: 2000,
    output_config: { effort: "low" },
    // A refused request is retried on a fallback model chosen by the API.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [{ role: "user", content: `Plateforme : ${platform}\n\nBrouillon :\n${draft}` }],
  });
  if (res.stop_reason === "refusal") throw new Error("Claude a refusé de réécrire ce brouillon.");
  const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
  if (text.length < 10) throw new Error("Réponse vide de Claude.");
  return { text: text.slice(0, 3000), model: res.model };
}
