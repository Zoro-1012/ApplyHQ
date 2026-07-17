import type { Metadata } from "next"
import { Geist } from "next/font/google"
import { AppShell } from "@/components/layout/app-shell"
import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })

export const metadata: Metadata = {
  title: "ApplyHQ — Job search, organized",
  description: "A calm command center for your job search.",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${geistSans.variable} h-full antialiased`}><body className="min-h-full"><AppShell>{children}</AppShell><Toaster richColors position="bottom-right" /></body></html>
}
