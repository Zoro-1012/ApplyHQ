import { auth } from "@/auth"
import { getGmailEmailsForUser } from "@/lib/import/import"
import { ImportManager } from "@/features/import/import-manager.client"

export const dynamic = "force-dynamic"

export default async function ImportPage() {
  const session = await auth()
  if (!session?.user?.id) {
    return <div className="mx-auto max-w-3xl py-24 text-center">Please sign in to import applications.</div>
  }

  const gmail = await getGmailEmailsForUser(session.user.id)
  return <ImportManager gmail={gmail} />
}
