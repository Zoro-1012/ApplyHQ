"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  BarChart3,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  X,
} from "lucide-react"

import { signOutAction } from "@/app/auth/actions"
import { Button } from "@client/components/ui/button"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@client/components/ui/command"
import { cn } from "@shared/utils"

export type SessionUser = {
  name?: string | null
  email?: string | null
  image?: string | null
}

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/" },
  { label: "Applications", icon: FileText, href: "/applications" },
  { label: "Import", icon: Download, href: "/import" },
  { label: "Settings", icon: Settings, href: "/settings" },
  { label: "Analytics", icon: BarChart3, href: "/#analytics" },
  { label: "Calendar", icon: CalendarDays, href: "/#calendar" },
]

/** Initials from a display name, falling back to the email local part. */
function userInitials(user?: SessionUser): string {
  const source = user?.name?.trim() || user?.email?.split("@")[0] || ""
  if (!source) return "?"

  return (
    source
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?"
  )
}

function Sidebar({
  collapsed,
  onToggle,
  onNavigate,
  user,
}: {
  collapsed?: boolean
  onToggle?: () => void
  onNavigate?: () => void
  user?: SessionUser
}) {
  const pathname = usePathname()

  return (
    <div className="flex h-full flex-col px-3 py-5">
      <div
        className={cn(
          "flex h-11 items-center",
          collapsed ? "justify-center" : "gap-3 px-2"
        )}
      >
        <div className="gradient-primary flex size-9 shrink-0 items-center justify-center rounded-xl glow-purple-sm">
          <Sparkles className="size-4 text-white" />
        </div>
        {!collapsed && (
          <span className="text-base font-medium tracking-tight text-white">
            ApplyHQ
          </span>
        )}
      </div>

      <nav className="mt-10 space-y-1" aria-label="Primary navigation">
        {navigation.map(({ label, icon: Icon, href }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : pathname === href || pathname.startsWith(`${href}/`)

          return (
            <Link
              key={label}
              href={href}
              title={collapsed ? label : undefined}
              onClick={onNavigate}
              className={cn(
                "relative flex h-11 items-center rounded-2xl text-sm font-medium transition-all duration-200",
                collapsed ? "justify-center" : "gap-3 px-3",
                active
                  ? "bg-white/[0.08] text-white"
                  : "text-[#9fa5b5] hover:bg-white/[0.05] hover:text-white"
              )}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active-indicator"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  className="absolute -left-3 h-5 w-[3px] rounded-full bg-gradient-to-b from-[#4514f8] to-[#c50eff]"
                />
              )}
              <Icon className="size-4 shrink-0" />
              {!collapsed && label}
            </Link>
          )
        })}
      </nav>

      <div className="mt-auto space-y-3 border-t border-white/[0.06] pt-4">
        {!collapsed && (
          <div className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3 transition-colors duration-200 hover:bg-white/[0.05]">
            <div className="gradient-primary flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-medium text-white">
              {userInitials(user)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">
                {user?.name || user?.email || "Signed in"}
              </p>
              <p className="truncate text-xs text-[#6e7386]">
                {user?.name && user?.email ? user.email : "Personal workspace"}
              </p>
            </div>
            <form action={signOutAction}>
              <button
                type="submit"
                aria-label="Sign out"
                title="Sign out"
                className="flex size-8 items-center justify-center rounded-lg text-[#6e7386] transition-colors duration-200 hover:bg-white/[0.06] hover:text-white"
              >
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        )}
        {onToggle && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggle}
            className={cn(
              "hidden w-full text-[#6e7386] hover:bg-white/[0.06] hover:text-white lg:flex",
              collapsed ? "justify-center" : "justify-start px-3"
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronsRight /> : <><ChevronsLeft />Collapse</>}
          </Button>
        )}
      </div>
    </div>
  )
}

export function AppShell({ user, children }: { user?: SessionUser; children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [workspaceOpen, setWorkspaceOpen] = useState(false)

  useEffect(() => {
    document.documentElement.classList.add("dark")
  }, [])

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setCommandOpen((current) => !current)
      }
    }
    document.addEventListener("keydown", listener)
    return () => document.removeEventListener("keydown", listener)
  }, [])

  return (
    <div className="premium-bg flex min-h-screen text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[#471eff]/15 blur-[120px]" />
        <div className="absolute top-1/3 -right-20 h-80 w-80 rounded-full bg-[#c50eff]/10 blur-[100px]" />
      </div>

      <motion.aside
        animate={{ width: collapsed ? 80 : 260 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="relative z-20 hidden shrink-0 p-4 lg:block"
      >
        <div className="glass-sidebar h-[calc(100vh-2rem)] rounded-[1.5rem]">
          <Sidebar
            collapsed={collapsed}
            onToggle={() => setCollapsed(!collapsed)}
            user={user}
          />
        </div>
      </motion.aside>

      <Button
        variant="glass"
        size="icon"
        className="fixed top-4 left-4 z-40 lg:hidden"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
      >
        <Menu />
      </Button>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", damping: 28, stiffness: 340 }}
              className="h-full w-72 p-4"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="glass-sidebar relative h-full rounded-[1.5rem]">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="absolute top-4 right-4 z-10 text-[#9fa5b5]"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                >
                  <X />
                </Button>
                <Sidebar onNavigate={() => setMobileOpen(false)} user={user} />
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="flex h-[4.5rem] shrink-0 items-center justify-between px-5 lg:px-8">
          <div className="ml-12 lg:ml-0">
            <button
              type="button"
              onClick={() => setWorkspaceOpen((current) => !current)}
              className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-white/[0.05]"
              aria-expanded={workspaceOpen}
            >
              Personal workspace
              <ChevronDown
                className={cn(
                  "size-4 text-[#6e7386] transition-transform duration-200",
                  workspaceOpen && "rotate-180"
                )}
              />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="glass"
              size="sm"
              onClick={() => setCommandOpen(true)}
              className="hidden h-10 gap-2 px-4 sm:flex"
            >
              <Search className="size-4" />
              Search
              <span className="ml-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] text-[#6e7386]">
                ⌘K
              </span>
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="relative text-[#9fa5b5]"
              aria-label="Notifications"
            >
              <Bell />
              <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-[#c50eff]" />
            </Button>
            <Button size="sm" className="hidden sm:flex">
              <Plus />
              Add application
            </Button>
          </div>
        </header>

        <main className="flex-1 px-5 pb-10 sm:px-8 lg:px-10">{children}</main>
      </div>

      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Search applications, pages, or actions..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Navigate">
            <CommandItem onSelect={() => setCommandOpen(false)}>
              <LayoutDashboard />
              Dashboard
            </CommandItem>
            <CommandItem onSelect={() => setCommandOpen(false)}>
              <FileText />
              Applications
            </CommandItem>
            <CommandItem onSelect={() => setCommandOpen(false)}>
              <Download />
              Import
            </CommandItem>
            <CommandItem onSelect={() => setCommandOpen(false)}>
              <CalendarDays />
              Calendar
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Actions">
            <CommandItem onSelect={() => setCommandOpen(false)}>
              <Plus />
              Add application
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  )
}