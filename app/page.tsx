import { auth } from "@/auth"
import { Dashboard } from "@/features/dashboard/dashboard"
import { LandingPage } from "@/features/landing/landing-page"
import { getDashboardData } from "@/lib/dashboard/queries"

export const dynamic = "force-dynamic"

export default async function Home() {
  const session = await auth()

  if (!session?.user?.id) {
    return <LandingPage />
  }

  const data = await getDashboardData(session.user.id, session.user.name)

  return <Dashboard data={data} />
}
