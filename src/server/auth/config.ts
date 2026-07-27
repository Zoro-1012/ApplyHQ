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
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id
      }
      return session
    },
  },
})
