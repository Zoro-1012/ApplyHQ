import type { Metadata } from "next"
import { Geist } from "next/font/google"

import { auth } from "@server/auth/config"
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

  return (
    <html lang="en" className={`${geistSans.variable} dark h-full antialiased`}>
      <body className="min-h-full">
        <ConditionalAppShell
          authenticated={!!session?.user}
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
