import type { NextAuthOptions, Session } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

// Permite uno o varios admins: ADMIN_EMAIL="tu@correo.com,socio@correo.com"
const adminEmails = (process.env.ADMIN_EMAIL || "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

function resolveRole(email?: string | null): "ADMIN" | "USER" {
  if (!email) return "USER";
  return adminEmails.includes(email.trim().toLowerCase()) ? "ADMIN" : "USER";
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 días
  },
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async jwt({ token, user }) {
      // Se recalcula en cada request: si cambias ADMIN_EMAIL, aplica sin re-login
      const email = user?.email ?? token.email;
      token.role = resolveRole(email);
      return token;
    },
    async session({ session, token }) {
      if (session?.user) {
        (session.user as { role?: string }).role =
          typeof token.role === "string" ? token.role : "USER";
      }
      return session;
    },
  },
};

export function getSessionRole(session: Session | null): string | undefined {
  return (session?.user as { role?: string } | undefined)?.role;
}

export function isAdminSession(session: Session | null): boolean {
  return getSessionRole(session) === "ADMIN";
}