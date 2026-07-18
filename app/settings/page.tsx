import { auth } from "@/auth"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export default async function SettingsPage() {
  const session = await auth()
  if (!session?.user?.id) {
    return <div className="mx-auto max-w-5xl">Please sign in to manage integrations.</div>
  }

  const integrations = await prisma.integration.findMany({
    where: { userId: session.user.id },
    orderBy: { provider: "asc" },
  })

  const connectionStatus = (provider: string) => {
    const integration = integrations.find((item) => item.provider === provider)
    return integration?.connected ? "Connected" : "Not connected"
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="mb-2 text-sm text-zinc-500 dark:text-zinc-400">Connected tools</p>
        <h1 className="text-3xl font-semibold tracking-[-0.035em]">Settings</h1>
        <p className="mt-2 text-[15px] text-zinc-500 dark:text-zinc-400">Connect your email providers for future automations without enabling syncing yet.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-0 bg-white shadow-sm ring-zinc-900/6 dark:bg-zinc-900 dark:ring-white/8">
          <CardHeader>
            <CardTitle>Gmail</CardTitle>
            <CardDescription>Google account connection for future inbox integrations.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm font-medium">Status: {connectionStatus("google")}</p>
            <p className="text-sm text-zinc-500">OAuth is configured and ready for future use.</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-white shadow-sm ring-zinc-900/6 dark:bg-zinc-900 dark:ring-white/8">
          <CardHeader>
            <CardTitle>Outlook</CardTitle>
            <CardDescription>Microsoft account connection for future calendar and mail workflows.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm font-medium">Status: {connectionStatus("microsoft")}</p>
            <p className="text-sm text-zinc-500">OAuth is configured and ready for future use.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
