import { auth } from "@server/auth/config"
import { importService } from "@server/import/service"
import { ImportManager } from "@client/features/import/import-manager.client"

export const dynamic = "force-dynamic"

export default async function ImportPage() {
  const session = await auth()
  if (!session?.user?.id) {
    return <div className="mx-auto max-w-3xl py-24 text-center">Please sign in to import applications.</div>
  }

  const preview = await importService.getImportPreview(session.user.id)
  return <ImportManager preview={preview} />
}
