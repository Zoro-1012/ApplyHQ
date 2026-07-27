"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import {
  ArrowUpRight,
  Download,
  FileText,
  Plus,
  Sparkles,
} from "lucide-react"

const actions = [
  {
    label: "Import from Gmail",
    description: "Sync and parse applications",
    icon: Download,
    href: "/import",
    accent: "from-[#4514f8]/20 to-[#c50eff]/10",
  },
  {
    label: "Add application",
    description: "Track manually",
    icon: Plus,
    href: "/applications",
    accent: "from-[#00d084]/15 to-[#4514f8]/10",
  },
  {
    label: "View pipeline",
    description: "All opportunities",
    icon: FileText,
    href: "/applications",
    accent: "from-[#ffb547]/15 to-[#c50eff]/10",
  },
  {
    label: "AI insights",
    description: "Analytics overview",
    icon: Sparkles,
    href: "#analytics",
    accent: "from-[#471eff]/20 to-[#4514f8]/10",
  },
]

export function QuickActions() {
  return (
    <section className="mt-8">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-medium tracking-tight text-white">
          Quick actions
        </h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {actions.map((action, index) => (
          <motion.div
            key={action.label}
            initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.4, delay: 0.1 + index * 0.06, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link href={action.href}>
              <div className="glass-panel glass-panel-hover card-lift group relative flex h-full items-start gap-4 overflow-hidden rounded-[1.375rem] p-5">
                <div
                  className={`pointer-events-none absolute -top-8 -right-8 size-28 rounded-full bg-gradient-to-br ${action.accent} opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100`}
                />
                <div
                  className={`relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${action.accent} border border-white/[0.08] transition-transform duration-300 group-hover:scale-105`}
                >
                  <action.icon className="size-5 text-white" />
                </div>
                <div className="relative min-w-0 flex-1">
                  <p className="font-medium text-white">{action.label}</p>
                  <p className="mt-1 text-sm text-[#9fa5b5]">
                    {action.description}
                  </p>
                </div>
                <ArrowUpRight className="relative size-4 shrink-0 text-[#6e7386] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#c50eff]" />
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  )
}