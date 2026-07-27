import type { Metadata } from "next"
import { Geist } from "next/font/google"

import { auth } from "@server/auth/config"
import { getAttentionCount } from "@server/dashboard/queries"
import { ConditionalAppShell } from "@client/components/layout/conditional-app-shell"
import { Toaster } from "@client/components/ui/sonner"
import "./globals.css"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })

export const metadata: Metadata = {
  title: "ApplyHQ — AI-powered job search command center",
  description: "Track applications, automate imports, and stay ahead of every opportunity.",
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth()

  // Drives the header indicator. Cheap indexed query, and only for signed-in
  // requests.
  const attentionCount = session?.user?.id ? await getAttentionCount(session.user.id) : 0

  return (
    <html lang="en" className={`${geistSans.variable} dark h-full antialiased`}>
      <body className="min-h-full">
        <ConditionalAppShell
          authenticated={!!session?.user}
          attentionCount={attentionCount}
          user={
            session?.user
              ? {
                  name: session.user.name,
                  email: session.user.email,
                  image: session.user.image,
                }
              : undefined
          }
        >
          {children}
        </ConditionalAppShell>
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  )
}
