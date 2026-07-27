import { auth } from "@server/auth/config"
import { Dashboard } from "@client/features/dashboard/dashboard"
import { LandingPage } from "@client/features/landing/landing-page"
import { getDashboardData } from "@server/dashboard/queries"

export const dynamic = "force-dynamic"

export default async function Home() {
  const session = await auth()

  if (!session?.user?.id) {
    return <LandingPage />
  }

  const data = await getDashboardData(session.user.id, session.user.name)

  return <Dashboard data={data} />
}
