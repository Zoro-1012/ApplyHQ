"use client"

import { useEffect, useState, useTransition, type ReactElement, type ReactNode } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import type { Application } from "@prisma/client"
import { CalendarDays, Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import { createApplication, updateApplication } from "@/app/applications/actions"
import { applicationToValues } from "@client/features/applications/application-utils"
import { Button } from "@client/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@client/components/ui/dialog"
import { Input } from "@client/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@client/components/ui/select"
import { Textarea } from "@client/components/ui/textarea"
import { applicationPlatforms, applicationSchema, applicationStatuses, type ApplicationFormValues } from "@shared/application-schema"

// Sourced from the schema so the dropdowns can never drift from what
// validation accepts.
const statuses = applicationStatuses
const platforms = applicationPlatforms
const emptyValues: ApplicationFormValues = { company: "", role: "", platform: "LinkedIn", status: "Applied", appliedAt: new Date().toISOString().slice(0, 10), deadline: "", location: "", salary: "", jobUrl: "", resumeVersion: "", notes: "" }

export function ApplicationDialog({ application, trigger }: { application?: Application; trigger?: ReactElement }) {
  const [open, setOpen] = useState(false)
  const [serverError, setServerError] = useState("")
  const [isPending, startTransition] = useTransition()
  const form = useForm<ApplicationFormValues>({ resolver: zodResolver(applicationSchema), defaultValues: emptyValues })
  // applicationToValues coerces unknown platform/status values from older rows
  // onto the current enums, so the dropdowns always land on something valid.
  useEffect(() => { if (!open) return; form.reset(application ? applicationToValues(application) : emptyValues) }, [application, form, open])
  const submit = (values: ApplicationFormValues) => startTransition(async () => { const result = application ? await updateApplication(application.id, values) : await createApplication(values); if (result.error) { setServerError(result.error); toast.error(result.error); return }; toast.success(application ? "Application updated" : "Application created"); setOpen(false) })
  const fieldError = (name: keyof ApplicationFormValues) => form.formState.errors[name]?.message
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger render={trigger ?? <Button><Plus />Add application</Button>} /><DialogContent className="max-h-[calc(100vh-2rem)] max-w-2xl overflow-y-auto p-0" showCloseButton={!isPending}><DialogHeader className="border-b px-6 py-5"><DialogTitle>{application ? "Edit application" : "Add application"}</DialogTitle><DialogDescription>{application ? "Keep the details of this opportunity current." : "Add a new opportunity to your job search pipeline."}</DialogDescription></DialogHeader><form onSubmit={form.handleSubmit(submit)}><div className="grid gap-4 px-6 py-5 sm:grid-cols-2"><Field label="Company" error={fieldError("company")}><Input placeholder="e.g. Vercel" {...form.register("company")} /></Field><Field label="Role" error={fieldError("role")}><Input placeholder="e.g. Product Engineer" {...form.register("role")} /></Field><Field label="Platform" error={fieldError("platform")}><Select key={`${application?.id ?? "new"}-platform-${open}`} defaultValue={form.getValues("platform")} onValueChange={(value) => form.setValue("platform", value as ApplicationFormValues["platform"], { shouldValidate: true })}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{platforms.map((platform) => <SelectItem key={platform} value={platform}>{platform}</SelectItem>)}</SelectContent></Select></Field><Field label="Status" error={fieldError("status")}><Select key={`${application?.id ?? "new"}-${open}`} defaultValue={form.getValues("status")} onValueChange={(value) => form.setValue("status", value as ApplicationFormValues["status"], { shouldValidate: true })}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{statuses.map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent></Select></Field><Field label="Applied date" error={fieldError("appliedAt")}><Input type="date" {...form.register("appliedAt")} /></Field><Field label="Deadline" error={fieldError("deadline")}><div className="relative"><CalendarDays className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-zinc-400" /><Input type="date" className="pl-8" {...form.register("deadline")} /></div></Field><Field label="Location" error={fieldError("location")}><Input placeholder="e.g. Remote · San Francisco" {...form.register("location")} /></Field><Field label="Salary" error={fieldError("salary")}><Input placeholder="e.g. $140k – $180k" {...form.register("salary")} /></Field><Field label="Job URL" error={fieldError("jobUrl")}><Input type="url" placeholder="https://..." {...form.register("jobUrl")} /></Field><Field label="Resume version" error={fieldError("resumeVersion")}><Input placeholder="e.g. Frontend v3" {...form.register("resumeVersion")} /></Field><Field label="Notes" error={fieldError("notes")} className="sm:col-span-2"><Textarea placeholder="Interview prep, contact details, or anything else..." {...form.register("notes")} /></Field>{serverError && <p className="sm:col-span-2 text-sm text-destructive">{serverError}</p>}</div><DialogFooter className="px-6 py-4"><Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isPending}>Cancel</Button><Button type="submit" disabled={isPending}>{isPending && <Loader2 className="animate-spin" />}{application ? "Save changes" : "Add application"}</Button></DialogFooter></form></DialogContent></Dialog>
}

function Field({ label, error, className, children }: { label: string; error?: string; className?: string; children: ReactNode }) { return <label className={`grid gap-1.5 text-sm font-medium ${className ?? ""}`}><span>{label}</span>{children}{error && <span className="text-xs font-normal text-destructive">{error}</span>}</label> }
