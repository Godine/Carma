import { headers } from "next/headers";
import { checkBasicAuth } from "./auth";

/**
 * Server actions can be called from any URL, so the middleware's path check is
 * not enough for them: every team action calls this first.
 */
export async function requireTeam(): Promise<void> {
  if (checkBasicAuth((await headers()).get("authorization")) !== "ok") throw new Error("Accès refusé.");
}
