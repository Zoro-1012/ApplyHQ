import { ApplicationsClient } from "@client/features/applications/applications-client"
import { requireUser } from "@server/auth/require-user"
import { prisma } from "@server/db/client"

export const dynamic = "force-dynamic"

export default async function ApplicationsPage() {
  const session = await requireUser()
  const applications = await prisma.application.findMany({
    where: { userId: session.user.id },
    orderBy: { appliedAt: "desc" },
  })

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-10">
        <p className="text-sm text-[#6e7386]">Job search pipeline</p>
        <h1 className="mt-3 text-4xl font-medium tracking-[-0.03em] text-white sm:text-5xl">
          Applications
        </h1>
        <p className="mt-3 max-w-xl text-base text-[#9fa5b5]">
          Manage every opportunity, deadline, and detail in one place.
        </p>
      </div>
      <ApplicationsClient applications={applications} />
    </div>
  )
}
