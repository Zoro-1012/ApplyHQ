"use client"

import { AlertCircle, RefreshCw } from "lucide-react"
import { Button } from "@client/components/ui/button"

export default function ApplicationsError({ reset }: { reset: () => void }) {
  return <div className="mx-auto flex min-h-96 max-w-7xl flex-col items-center justify-center text-center"><span className="flex size-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15"><AlertCircle className="size-5" /></span><h1 className="mt-4 text-lg font-semibold">Couldn&apos;t load applications</h1><p className="mt-2 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">Please check your connection and try loading this page again.</p><Button className="mt-5" onClick={reset}><RefreshCw />Try again</Button></div>
}
