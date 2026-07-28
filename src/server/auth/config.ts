import NextAuth, { type DefaultSession } from "next-auth"
import Google from "next-auth/providers/google"
import AzureAD from "next-auth/providers/azure-ad"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@server/db/client"

declare module "next-auth" {
  interface Session extends DefaultSession {
    user: DefaultSession["user"] & {
      id: string
    }
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "database" },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID ?? "",
      clientSecret: process.env.AUTH_GOOGLE_SECRET ?? "",
      authorization: {
        params: {
          scope: "openid email profile https://www.googleapis.com/auth/gmail.readonly",
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
    AzureAD({
      clientId: process.env.AUTH_MICROSOFT_ID ?? "",
      clientSecret: process.env.AUTH_MICROSOFT_SECRET ?? "",
      tenantId: process.env.AUTH_MICROSOFT_TENANT_ID || "common",
      authorization: {
        params: {
          // Mail.Read is what lets the import pipeline read the mailbox, and
          // offline_access is what makes the refresh token durable.
          scope: "openid profile email offline_access Mail.Read",
        },
      },
      // `tenantId` isn't recognized by the provider types; the cast keeps the
      // runtime behaviour without loosening anything else.
    } as unknown as Parameters<typeof AzureAD>[0]),
  ],
  pages: {
    signIn: "/auth/signin",
  },
  callbacks: {
    /**
     * Writes the freshly issued tokens back onto the Account row.
     *
     * PrismaAdapter only stores tokens through `linkAccount`, which runs the
     * first time an account is connected. Signing in again with an account
     * that is already linked leaves the old row untouched — so once a refresh
     * token was revoked, "Reconnect" appeared to succeed while the dead token
     * stayed in the database and every import kept failing with invalid_grant.
     */
    async signIn({ account }) {
      if (!account?.provider || !account.providerAccountId) return true

      try {
        await prisma.account.updateMany({
          where: {
            provider: account.provider,
            providerAccountId: account.providerAccountId,
          },
          data: {
            access_token: account.access_token,
            expires_at: account.expires_at,
            scope: account.scope,
            token_type: account.token_type,
            id_token: account.id_token,
            // Google only returns a refresh token when consent is re-prompted.
            // Never overwrite a working one with undefined.
            ...(account.refresh_token ? { refresh_token: account.refresh_token } : {}),
          },
        })
      } catch (error) {
        // A failure here must not block sign-in; the import will report the
        // stale connection on its own.
        console.error("[auth] could not refresh stored account tokens", error)
      }

      return true
    },
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id
      }
      return session
    },
  },
})
