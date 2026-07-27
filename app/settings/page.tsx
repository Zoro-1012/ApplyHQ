import { auth } from "@server/auth/config"
import { signInWithGoogle, signInWithMicrosoft } from "@/app/auth/actions"
import { Button } from "@client/components/ui/button"
import {
  PremiumCard,
  PremiumCardContent,
  PremiumCardDescription,
  PremiumCardHeader,
  PremiumCardTitle,
} from "@client/components/ui/premium-card"
import { prisma } from "@server/db/client"

export const dynamic = "force-dynamic"

type Connection = {
  label: string
  description: string
  connected: boolean
  detail: string
  action: () => Promise<void>
  cta: string
}

export default async function SettingsPage() {
  const session = await auth()
  if (!session?.user?.id) {
    return <div className="mx-auto max-w-5xl">Please sign in to manage integrations.</div>
  }

  // Read the OAuth accounts directly. The old page read the Integration table,
  // which nothing ever writes to, so both providers always showed as
  // disconnected even with a working Gmail import.
  const accounts = await prisma.account.findMany({
    where: { userId: session.user.id },
    select: { provider: true, scope: true, refresh_token: true },
  })

  const google = accounts.find((account) => account.provider === "google")
  const microsoft = accounts.find((account) => account.provider === "azure-ad")

  const connections: Connection[] = [
    {
      label: "Gmail",
      description: "Reads your inbox to find applications, assessments and interviews.",
      connected: Boolean(google?.scope?.includes("gmail.readonly")),
      detail: google
        ? google.scope?.includes("gmail.readonly")
          ? "Connected with read access."
          : "Signed in, but Gmail read access was not granted."
        : "Not connected.",
      action: signInWithGoogle,
      cta: google ? "Reconnect Google" : "Connect Google",
    },
    {
      label: "Outlook",
      description: "Reads your Microsoft mailbox through Graph for the same signals.",
      connected: Boolean(microsoft?.scope?.toLowerCase().includes("mail.read")),
      detail: microsoft
        ? microsoft.scope?.toLowerCase().includes("mail.read")
          ? "Connected with read access."
          : "Signed in, but mail read access was not granted."
        : "Not connected.",
      action: signInWithMicrosoft,
      cta: microsoft ? "Reconnect Microsoft" : "Connect Microsoft",
    },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="mb-4">
        <p className="text-sm text-[#6e7386]">Connected tools</p>
        <h1 className="mt-3 text-4xl font-medium tracking-[-0.03em] text-white sm:text-5xl">
          Settings
        </h1>
        <p className="mt-3 max-w-xl text-base text-[#9fa5b5]">
          Connect the mailboxes you apply from. ApplyHQ only ever reads mail.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {connections.map((connection) => (
          <PremiumCard key={connection.label}>
            <PremiumCardHeader className="flex flex-row items-start justify-between">
              <div>
                <PremiumCardTitle>{connection.label}</PremiumCardTitle>
                <PremiumCardDescription className="mt-1">
                  {connection.description}
                </PremiumCardDescription>
              </div>
              <span
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  connection.connected
                    ? "border-[#00d084]/20 bg-[#00d084]/10 text-[#00d084]"
                    : "border-white/[0.08] bg-white/[0.04] text-[#9fa5b5]"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${connection.connected ? "bg-[#00d084]" : "bg-[#6e7386]"}`}
                />
                {connection.connected ? "Connected" : "Not connected"}
              </span>
            </PremiumCardHeader>
            <PremiumCardContent className="space-y-4">
              <p className="text-sm text-[#9fa5b5]">{connection.detail}</p>
              <form action={connection.action}>
                <Button type="submit" variant={connection.connected ? "glass" : "default"} size="sm">
                  {connection.cta}
                </Button>
              </form>
            </PremiumCardContent>
          </PremiumCard>
        ))}
      </div>
    </div>
  )
}
