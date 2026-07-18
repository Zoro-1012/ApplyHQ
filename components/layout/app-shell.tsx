"use client"

import Link from "next/link"
import { useEffect, useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { BarChart3, Bell, CalendarDays, ChevronDown, ChevronsLeft, ChevronsRight, FileText, LayoutDashboard, Menu, Moon, Plus, Search, Settings, Sparkles, Sun, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command"
import { cn } from "@/lib/utils"

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/", active: true },
  { label: "Applications", icon: FileText, href: "/applications" },
  { label: "Settings", icon: Settings, href: "/settings" },
  { label: "Analytics", icon: BarChart3, href: "#analytics" },
  { label: "Calendar", icon: CalendarDays, href: "#calendar" },
  { label: "Resume", icon: FileText, href: "#resume" },
]

function Sidebar({ collapsed, onToggle, onNavigate }: { collapsed?: boolean; onToggle?: () => void; onNavigate?: () => void }) {
  return <div className="flex h-full flex-col bg-zinc-950 px-3 py-4 text-zinc-300">
    <div className={cn("flex h-10 items-center", collapsed ? "justify-center" : "gap-2 px-2")}>
      <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-zinc-950"><Sparkles className="size-3.5" /></div>
      {!collapsed && <span className="text-[15px] font-semibold tracking-tight text-white">ApplyHQ</span>}
    </div>
    <nav className="mt-8 space-y-1" aria-label="Primary navigation">
      {navigation.map(({ label, icon: Icon, href, active }) => <Link key={label} href={href} title={collapsed ? label : undefined} onClick={onNavigate} className={cn("flex h-9 items-center rounded-lg text-sm font-medium transition-colors", collapsed ? "justify-center" : "gap-3 px-2.5", active ? "bg-white/12 text-white" : "text-zinc-400 hover:bg-white/7 hover:text-zinc-100")}><Icon className="size-4 shrink-0" />{!collapsed && label}</Link>)}
    </nav>
    <div className="mt-auto space-y-2 border-t border-white/10 pt-3">
      <Link href="#settings" title={collapsed ? "Settings" : undefined} onClick={onNavigate} className={cn("flex h-9 items-center rounded-lg text-sm font-medium text-zinc-400 transition-colors hover:bg-white/7 hover:text-zinc-100", collapsed ? "justify-center" : "gap-3 px-2.5")}><Settings className="size-4 shrink-0" />{!collapsed && "Settings"}</Link>
      {!collapsed && <div className="flex items-center gap-2 rounded-lg bg-white/6 p-2.5"><div className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-indigo-400 to-violet-600 text-[10px] font-semibold text-white">NG</div><div><p className="text-xs font-medium text-white">Nipurn Goyal</p><p className="text-[11px] text-zinc-500">Free plan</p></div></div>}
      {onToggle && <Button variant="ghost" size="sm" onClick={onToggle} className={cn("hidden w-full text-zinc-500 hover:bg-white/7 hover:text-white lg:flex", collapsed ? "justify-center" : "justify-start px-2.5")} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <ChevronsRight /> : <><ChevronsLeft />Collapse</>}</Button>}
    </div>
  </div>
}

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [dark, setDark] = useState(false)
  useEffect(() => { document.documentElement.classList.toggle("dark", window.localStorage.getItem("applyhq-theme") === "dark") }, [])
  useEffect(() => { const listener = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setCommandOpen((current) => !current) } }; document.addEventListener("keydown", listener); return () => document.removeEventListener("keydown", listener) }, [])
  const toggleTheme = () => { const next = !dark; setDark(next); document.documentElement.classList.toggle("dark", next); window.localStorage.setItem("applyhq-theme", next ? "dark" : "light") }
  return <div className="flex min-h-screen bg-zinc-50 text-zinc-950 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
    <motion.aside animate={{ width: collapsed ? 76 : 240 }} transition={{ duration: 0.2 }} className="hidden shrink-0 lg:block"><Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} /></motion.aside>
    <Button variant="outline" size="icon" className="fixed left-3 top-3 z-40 bg-white shadow-sm lg:hidden dark:bg-zinc-900" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu /></Button>
    <AnimatePresence>{mobileOpen && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/45 lg:hidden" onClick={() => setMobileOpen(false)}><motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: "spring", damping: 28, stiffness: 340 }} className="h-full w-72 shadow-2xl" onClick={(event) => event.stopPropagation()}><Button variant="ghost" size="icon-sm" className="absolute right-3 top-4 z-10 text-zinc-400 hover:bg-white/10 hover:text-white" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X /></Button><Sidebar onNavigate={() => setMobileOpen(false)} /></motion.aside></motion.div>}</AnimatePresence>
    <div className="flex min-w-0 flex-1 flex-col"><header className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-200/80 bg-white px-5 dark:border-white/8 dark:bg-zinc-950 lg:px-8"><div className="ml-10 flex items-center gap-2 lg:ml-0"><span className="text-sm font-medium">Personal workspace</span><ChevronDown className="size-3.5 text-zinc-400" /></div><div className="flex items-center gap-1.5"><Button variant="ghost" size="sm" onClick={() => setCommandOpen(true)} className="hidden h-8 gap-2 border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-500 hover:bg-zinc-100 sm:flex dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"><Search className="size-3.5" />Search<span className="ml-3 rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] dark:border-white/10 dark:bg-white/5">⌘K</span></Button><Button variant="ghost" size="icon-sm" onClick={toggleTheme} className="text-zinc-500 dark:text-zinc-400" aria-label="Toggle dark mode">{dark ? <Sun /> : <Moon />}</Button><Button variant="ghost" size="icon-sm" className="text-zinc-500 dark:text-zinc-400" aria-label="Notifications"><Bell /></Button><Button size="sm" className="bg-zinc-950 px-3 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"><Plus />Add application</Button></div></header><main className="flex-1 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">{children}</main></div>
    <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}><CommandInput placeholder="Search applications, pages, or actions..." /><CommandList><CommandEmpty>No results found.</CommandEmpty><CommandGroup heading="Navigate"><CommandItem onSelect={() => setCommandOpen(false)}><LayoutDashboard />Dashboard</CommandItem><CommandItem onSelect={() => setCommandOpen(false)}><FileText />Applications</CommandItem><CommandItem onSelect={() => setCommandOpen(false)}><CalendarDays />Calendar</CommandItem></CommandGroup><CommandSeparator /><CommandGroup heading="Actions"><CommandItem onSelect={() => setCommandOpen(false)}><Plus />Add application</CommandItem><CommandItem onSelect={toggleTheme}>{dark ? <Sun /> : <Moon />}Toggle theme</CommandItem></CommandGroup></CommandList></CommandDialog>
  </div>
}
