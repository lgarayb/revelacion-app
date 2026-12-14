import { withAuth, type NextRequestWithAuth } from "next-auth/middleware";
import { NextResponse, type NextFetchEvent } from "next/server";

/**
 * Protege /admin y /cuadrilla. El rol "ADMIN" lo calcula el callback jwt
 * de src/lib/auth.ts a partir de ADMIN_EMAIL (acepta varios correos).
 * Si ADMIN_EMAIL no está configurada, nadie entra (antes entraba cualquiera).
 */
const authProxy = withAuth(
  function onAuthorized() {
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => token?.role === "ADMIN",
    },
  }
);

export default function proxy(req: NextRequestWithAuth, event: NextFetchEvent) {
  return authProxy(req, event);
}

export const config = {
  matcher: ["/admin/:path*", "/cuadrilla/:path*"],
};