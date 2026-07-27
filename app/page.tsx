import { auth } from "@/auth"
import { Dashboard } from "@/features/dashboard/dashboard"
import { LandingPage } from "@/features/landing/landing-page"

export default async function Home() {
  const session = await auth()

  if (!session?.user) {
    return <LandingPage />
  }

  return <Dashboard />
}
