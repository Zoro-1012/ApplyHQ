import { signInWithGoogle, signInWithMicrosoft } from "@/app/auth/actions"
import { Button } from "@client/components/ui/button"
import {
  PremiumCard,
  PremiumCardContent,
  PremiumCardDescription,
  PremiumCardHeader,
  PremiumCardTitle,
} from "@client/components/ui/premium-card"

export default function SignInPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center px-4">
      <PremiumCard className="w-full">
        <PremiumCardHeader>
          <PremiumCardTitle>Sign in to ApplyHQ</PremiumCardTitle>
          <PremiumCardDescription className="mt-1">
            Connect the mailbox you apply from and your applications track
            themselves.
          </PremiumCardDescription>
        </PremiumCardHeader>
        <PremiumCardContent className="space-y-3">
          <form action={signInWithGoogle}>
            <Button type="submit" className="w-full">
              Continue with Google
            </Button>
          </form>
          <form action={signInWithMicrosoft}>
            <Button type="submit" variant="glass" className="w-full">
              Continue with Microsoft
            </Button>
          </form>
          <p className="pt-1 text-xs text-[#6e7386]">
            ApplyHQ reads your mail to find job applications. It never sends
            mail on your behalf.
          </p>
        </PremiumCardContent>
      </PremiumCard>
    </div>
  )
}
