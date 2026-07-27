import { auth } from "@server/auth/config"
import { getConfigProblems } from "@server/config/health"
import { findJunkApplications } from "@server/import/cleanup"
import { importService } from "@server/import/service"
import { ImportManager } from "@client/features/import/import-manager.client"

export const dynamic = "force-dynamic"

export default async function ImportPage() {
  const session = await auth()
  if (!session?.user?.id) {
    return <div className="mx-auto max-w-3xl py-24 text-center">Please sign in to import applications.</div>
  }

  // Connection state only — no mailbox is touched until the user asks for a
  // scan, so this page loads instantly and burns no API quota.
  const [state, junk] = await Promise.all([
    importService.getConnectionState(session.user.id),
    findJunkApplications(session.user.id),
  ])

  return (
    <ImportManager
      initialState={state}
      configProblems={getConfigProblems()}
      junkCount={junk.length}
    />
  )
}
