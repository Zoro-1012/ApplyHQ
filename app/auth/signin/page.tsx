import { signIn } from "@/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function SignInPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center px-4">
      <Card className="w-full border-0 bg-white shadow-sm ring-zinc-900/6 dark:bg-zinc-900 dark:ring-white/8">
        <CardHeader>
          <CardTitle>Sign in to ApplyHQ</CardTitle>
          <CardDescription>Use your Google or Microsoft account to continue.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <form action={async () => {
            "use server"
            await signIn("google")
          }}>
            <Button type="submit" className="w-full">Continue with Google</Button>
          </form>
          <form action={async () => {
            "use server"
            await signIn("azure-ad")
          }}>
            <Button type="submit" variant="outline" className="w-full">Continue with Microsoft</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
