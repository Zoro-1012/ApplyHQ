import { TriangleAlert } from "lucide-react"

import { signInWithGoogle, signInWithMicrosoft } from "@/app/auth/actions"
import { auth } from "@server/auth/config"
import { getConfigChecks } from "@server/config/health"
import { prisma } from "@server/db/client"
import { findJunkApplications } from "@server/import/cleanup"
import { Button } from "@client/components/ui/button"
import {
  PremiumCard,
  PremiumCardContent,
  PremiumCardDescription,
  PremiumCardHeader,
  PremiumCardTitle,
} from "@client/components/ui/premium-card"
import { CleanupPanel } from "@client/features/settings/cleanup-panel"

export const dynamic = "force-dynamic"

export default async function SettingsPage() {
  const session = await auth()
  if (!session?.user?.id) {
    return <div className="mx-auto max-w-5xl">Please sign in to manage integrations.</div>
  }

  // Read the OAuth accounts directly. The old page read the Integration table,
  // which nothing ever writes to, so both providers always showed as
  // disconnected even with a working Gmail import.
  const [accounts, junk] = await Promise.all([
    prisma.account.findMany({
      where: { userId: session.user.id },
      select: { provider: true, scope: true, refresh_token: true },
    }),
    findJunkApplications(session.user.id),
  ])

  const checks = getConfigChecks()
  const problems = checks.filter((check) => !check.configured)
  const configuredFor = (key: string) => checks.find((check) => check.key === key)?.configured ?? false

  const google = accounts.find((account) => account.provider === "google")
  const microsoft = accounts.find((account) => account.provider === "azure-ad")

  const connections = [
    {
      label: "Gmail",
      provider: "Google",
      description: "Reads your inbox to find applications, assessments and interviews.",
      // Credentials must exist before a connection is even possible.
      available: configuredFor("google"),
      connected: Boolean(google?.scope?.includes("gmail.readonly")),
      detail: !configuredFor("google")
        ? "Google OAuth credentials are missing from your environment."
        : google
          ? google.scope?.includes("gmail.readonly")
            ? "Connected with read access. If imports fail, the grant may have expired — reconnect."
            : "Signed in, but Gmail read access was not granted."
          : "Not connected.",
      action: signInWithGoogle,
    },
    {
      label: "Outlook",
      provider: "Microsoft",
      description: "Reads your Microsoft mailbox through Graph for the same signals.",
      available: configuredFor("microsoft"),
      connected: Boolean(microsoft?.scope?.toLowerCase().includes("mail.read")),
      detail: !configuredFor("microsoft")
        ? "Microsoft OAuth credentials are missing, so sign-in would fail before it started."
        : microsoft
          ? microsoft.scope?.toLowerCase().includes("mail.read")
            ? "Connected with read access."
            : "Signed in, but mail read access was not granted."
          : "Not connected.",
      action: signInWithMicrosoft,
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

      {/* Surfaced here because each of these used to fail silently. */}
      {problems.length > 0 && (
        <PremiumCard>
          <PremiumCardHeader>
            <PremiumCardTitle>Setup needed</PremiumCardTitle>
            <PremiumCardDescription className="mt-1">
              These are read from your environment file at startup.
            </PremiumCardDescription>
          </PremiumCardHeader>
          <PremiumCardContent className="space-y-3">
            {problems.map((problem) => (
              <div
                key={problem.key}
                className="flex items-start gap-3 rounded-xl border border-[#ffb547]/20 bg-[#ffb547]/[0.06] p-4"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[#ffb547]" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white">{problem.label}</p>
                  <p className="mt-1 text-sm text-[#9fa5b5]">{problem.impact}</p>
                  <p className="mt-1 text-xs text-[#6e7386]">{problem.remedy}</p>
                </div>
              </div>
            ))}
          </PremiumCardContent>
        </PremiumCard>
      )}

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
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  connection.connected
                    ? "border-[#00d084]/20 bg-[#00d084]/10 text-[#00d084]"
                    : !connection.available
                      ? "border-[#ff5a6a]/20 bg-[#ff5a6a]/10 text-[#ff5a6a]"
                      : "border-white/[0.08] bg-white/[0.04] text-[#9fa5b5]"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    connection.connected
                      ? "bg-[#00d084]"
                      : !connection.available
                        ? "bg-[#ff5a6a]"
                        : "bg-[#6e7386]"
                  }`}
                />
                {connection.connected ? "Connected" : !connection.available ? "Not set up" : "Not connected"}
              </span>
            </PremiumCardHeader>
            <PremiumCardContent className="space-y-4">
              <p className="text-sm text-[#9fa5b5]">{connection.detail}</p>
              {/* Never offer a sign-in that cannot work: without a client id
                  the provider rejects the request before showing a prompt. */}
              {connection.available ? (
                <form action={connection.action}>
                  <Button type="submit" variant={connection.connected ? "glass" : "default"} size="sm">
                    {connection.connected ? `Reconnect ${connection.provider}` : `Connect ${connection.provider}`}
                  </Button>
                </form>
              ) : (
                <Button size="sm" disabled>
                  Connect {connection.provider}
                </Button>
              )}
            </PremiumCardContent>
          </PremiumCard>
        ))}
      </div>

      <CleanupPanel junk={junk} />
    </div>
  )
}
