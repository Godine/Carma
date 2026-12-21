import { NextResponse, type NextRequest } from "next/server";
import { checkBasicAuth } from "@/lib/auth";

export function middleware(req: NextRequest) {
  const result = checkBasicAuth(req.headers.get("authorization"));
  if (result === "ok") return NextResponse.next();
  if (result === "unconfigured") {
    return new NextResponse("Espace équipe fermé : ADMIN_PASSWORD n'est pas défini.", { status: 503 });
  }
  return new NextResponse("Mot de passe requis.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Carma equipe", charset="UTF-8"' },
  });
}

export const config = { matcher: ["/admin/:path*", "/pro/:path*"] };
