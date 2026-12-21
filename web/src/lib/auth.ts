/**
 * One shared password for the team screens (/admin and /pro), sent with HTTP
 * Basic auth. Enough for a validation prototype; real accounts per dealer come
 * with the "Connexion" feature.
 *
 * - ADMIN_PASSWORD set: required, any user name.
 * - Unset in development: open, so local work needs no setup.
 * - Unset in production: closed.
 */
export type AuthResult = "ok" | "missing" | "wrong" | "unconfigured";

function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export function checkBasicAuth(header: string | null, password = process.env.ADMIN_PASSWORD, env = process.env.NODE_ENV): AuthResult {
  if (!password) return env === "production" ? "unconfigured" : "ok";
  if (!header?.startsWith("Basic ")) return "missing";
  let decoded: string;
  try { decoded = atob(header.slice(6)); } catch { return "wrong"; }
  const sep = decoded.indexOf(":");
  return sep >= 0 && safeEqual(decoded.slice(sep + 1), password) ? "ok" : "wrong";
}
