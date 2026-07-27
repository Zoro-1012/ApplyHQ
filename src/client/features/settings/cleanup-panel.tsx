"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@client/components/ui/button"
import {
  PremiumCard,
  PremiumCardContent,
  PremiumCardDescription,
  PremiumCardHeader,
  PremiumCardTitle,
} from "@client/components/ui/premium-card"
import { removeJunkApplications } from "@/app/import/actions"
import type { JunkApplication } from "@server/import/cleanup"

const REASON_LABEL: Record<JunkApplication["reason"], string> = {
  both: "No company or role",
  "placeholder-company": "No company",
  "placeholder-role": "No role",
}

/**
 * Lets the user clear out rows the old parser saved before it knew how to say
 * no. Nothing is deleted without an explicit click, and the server re-checks
 * every id against the junk set before removing anything.
 */
export function CleanupPanel({ junk }: { junk: JunkApplication[] }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [showAll, setShowAll] = useState(false)

  if (!junk.length) return null

  const visible = showAll ? junk : junk.slice(0, 8)

  const removeAll = () =>
    startTransition(async () => {
      try {
        const removed = await removeJunkApplications(junk.map((item) => item.id))
        toast.success(`Removed ${removed} unparsed application${removed === 1 ? "" : "s"}`)
        router.refresh()
      } catch (error) {
        console.error(error)
        toast.error("Could not remove them. Please try again.")
      }
    })

  const removeOne = (id: string) =>
    startTransition(async () => {
      try {
        await removeJunkApplications([id])
        router.refresh()
      } catch (error) {
        console.error(error)
        toast.error("Could not remove it. Please try again.")
      }
    })

  return (
    <PremiumCard id="cleanup" className="scroll-mt-24">
      <PremiumCardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <PremiumCardTitle>Unparsed applications</PremiumCardTitle>
          <PremiumCardDescription className="mt-1">
            {junk.length} row{junk.length === 1 ? "" : "s"} were saved without a company or role by
            an earlier version of the parser. They skew your dashboard and bury the real ones.
          </PremiumCardDescription>
        </div>
        <Button variant="destructive" size="sm" onClick={removeAll} disabled={isPending}>
          {isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
          Remove all {junk.length}
        </Button>
      </PremiumCardHeader>

      <PremiumCardContent className="space-y-2">
        {visible.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-[#9fa5b5]">
                {item.sourceSubject ?? `${item.company} — ${item.role}`}
              </p>
              <p className="mt-0.5 text-xs text-[#6e7386]">{REASON_LABEL[item.reason]}</p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => removeOne(item.id)}
              disabled={isPending}
              aria-label="Remove this application"
            >
              <Trash2 />
            </Button>
          </div>
        ))}

        {junk.length > 8 && (
          <Button variant="ghost" size="sm" onClick={() => setShowAll(!showAll)}>
            {showAll ? "Show less" : `Show all ${junk.length}`}
          </Button>
        )}
      </PremiumCardContent>
    </PremiumCard>
  )
}
