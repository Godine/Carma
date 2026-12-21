import { aiAvailable } from "@/lib/ai";
import { KIND_LABELS, listPosts, type PostKind, type SocialPost } from "@/lib/social";
import { decide, editBody, generate, rewrite } from "../actions";

export const metadata = { title: "Réseaux sociaux" };

const STATUS_LABEL: Record<SocialPost["status"], string> = { brouillon: "En attente", approuve: "Approuvée", rejete: "Refusée", publie: "Publiée" };
const PLATFORM_LABEL = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok" } as const;

export default async function Social({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const { statut } = await searchParams;
  const filter = (["brouillon", "approuve", "rejete", "publie"] as const).find((s) => s === statut) ?? "brouillon";
  const posts = await listPosts(filter);
  const ai = aiAvailable();
  return (
    <>
      <section className="stack">
        <h1>Réseaux sociaux</h1>
        <p className="lead">Les publications sont écrites à partir des données du site. Rien n&apos;est publié automatiquement : approuvez, puis copiez le texte sur le compte.</p>
      </section>

      <form action={generate} className="panel">
        <div className="row" style={{ alignItems: "flex-end" }}>
        <div className="field" style={{ flex: "1 1 260px" }}><label htmlFor="gen-kind">Nouvelle série</label>
          <select id="gen-kind" name="kind" defaultValue="">
            <option value="">Les 4 types (12 publications)</option>
            {(Object.keys(KIND_LABELS) as PostKind[]).map((k) => <option key={k} value={k}>{KIND_LABELS[k]}</option>)}
          </select>
        </div>
        <button className="btn btn-primary">Générer des brouillons</button>
        </div>
        <span className="small muted">{ai ? "Réécriture par Claude disponible sur chaque brouillon." : "Réécriture par IA désactivée (ANTHROPIC_API_KEY non défini) : textes modèles."}</span>
      </form>

      <nav className="admin-nav" aria-label="Filtrer par statut">
        {(Object.keys(STATUS_LABEL) as SocialPost["status"][]).map((s) => (
          <a key={s} className="pill" href={`/admin/social?statut=${s}`} aria-current={s === filter ? "page" : undefined}>{STATUS_LABEL[s]}</a>
        ))}
      </nav>

      {posts.length === 0 ? <p className="empty">Aucune publication.</p> : (
        <ul className="cards" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))" }}>
          {posts.map((p) => (
            <li key={p.id} className="lcard">
              <span className="row"><span className="tag">{PLATFORM_LABEL[p.platform]}</span><span className="tag">{KIND_LABELS[p.kind as PostKind] ?? p.kind}</span><span className="status muted">{STATUS_LABEL[p.status]}</span></span>
              <span className="name">{p.title}</span>
              {p.status === "brouillon" ? (
                <form action={editBody} className="stack" style={{ gap: 8 }}>
                  <input type="hidden" name="id" value={p.id} />
                  <label className="field"><span className="small muted">Texte (modifiable)</span>
                    <textarea name="body" rows={8} defaultValue={p.body} /></label>
                  <button className="btn btn-sm">Enregistrer le texte</button>
                </form>
              ) : <pre className="post-body">{p.body}</pre>}
              <span className="small">{p.hashtags.join(" ")}</span>
              <span className="small muted">Rédaction : {p.generator}{p.isSample ? " · exemple" : ""}</span>
              {p.status === "brouillon" && (
                <div className="row">
                  <form action={decide} className="inline-form"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="approuve" /><button className="btn btn-primary btn-sm">Approuver</button></form>
                  <form action={decide} className="inline-form"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="rejete" /><button className="btn btn-sm">Refuser</button></form>
                  {ai && (
                    <form action={rewrite} className="inline-form">
                      <input type="hidden" name="id" value={p.id} /><input type="hidden" name="platform" value={p.platform} /><input type="hidden" name="body" value={p.body} />
                      <button className="btn btn-sm">Réécrire avec Claude</button>
                    </form>
                  )}
                </div>
              )}
              {p.status === "approuve" && (
                <form action={decide} className="inline-form"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="publie" /><button className="btn btn-sm">Marquer comme publiée</button></form>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
