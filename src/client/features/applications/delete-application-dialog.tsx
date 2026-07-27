"use client"

import { useState, useTransition } from "react"
import type { Application } from "@prisma/client"
import { Loader2, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { deleteApplication } from "@/app/applications/actions"
import { Button } from "@client/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@client/components/ui/dialog"

export function DeleteApplicationDialog({ application, onOptimisticDelete }: { application: Application; onOptimisticDelete: (application: Application) => void }) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const remove = () => startTransition(async () => {
    onOptimisticDelete(application)
    const result = await deleteApplication(application.id)
    if (result.error) { toast.error(result.error); router.refresh(); return }
    toast.success(`${application.company} was deleted`)
    setOpen(false)
    router.refresh()
  })
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger render={<Button variant="ghost" size="icon-sm" className="text-zinc-500 hover:bg-rose-50 hover:text-rose-600" aria-label={`Delete ${application.company}`}><Trash2 /></Button>} /><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Delete application?</DialogTitle><DialogDescription>Remove your {application.role} application at {application.company}. This action cannot be undone.</DialogDescription></DialogHeader><DialogFooter showCloseButton={!isPending}><Button variant="destructive" onClick={remove} disabled={isPending}>{isPending && <Loader2 className="animate-spin" />}Delete application</Button></DialogFooter></DialogContent></Dialog>
}
