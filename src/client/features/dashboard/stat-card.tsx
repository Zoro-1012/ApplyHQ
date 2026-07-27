import { motion } from "framer-motion"
import {
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  Handshake,
  Target,
  XCircle,
} from "lucide-react"

import {
  PremiumCard,
  PremiumCardContent,
} from "@client/components/ui/premium-card"

type Stat = {
  label: string
  value: string
  change: string
  description: string
  tone: "blue" | "violet" | "emerald" | "rose"
}

const icons = {
  blue: Briefcase,
  violet: Target,
  emerald: Handshake,
  rose: XCircle,
}

const accents = {
  blue: "from-[#471eff]/20 to-[#4514f8]/5",
  violet: "from-[#4514f8]/20 to-[#c50eff]/10",
  emerald: "from-[#00d084]/15 to-[#4514f8]/5",
  rose: "from-[#ff5a6a]/15 to-[#c50eff]/5",
}

const glow = {
  blue: "group-hover:shadow-[0_0_0_1px_rgba(71,30,255,0.25),0_16px_40px_-12px_rgba(71,30,255,0.35)]",
  violet:
    "group-hover:shadow-[0_0_0_1px_rgba(197,14,255,0.25),0_16px_40px_-12px_rgba(197,14,255,0.35)]",
  emerald:
    "group-hover:shadow-[0_0_0_1px_rgba(0,208,132,0.25),0_16px_40px_-12px_rgba(0,208,132,0.35)]",
  rose: "group-hover:shadow-[0_0_0_1px_rgba(255,90,106,0.25),0_16px_40px_-12px_rgba(255,90,106,0.35)]",
}

export function StatCard({ stat, index }: { stat: Stat; index: number }) {
  const positive = !stat.change.startsWith("-")
  const Icon = icons[stat.tone]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.45, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
      className="group"
    >
      <PremiumCard className={`h-full transition-shadow duration-300 ${glow[stat.tone]}`}>
        <PremiumCardContent className="relative overflow-hidden">
          <div
            className={`pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-gradient-to-br ${accents[stat.tone]} opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100`}
          />
          <div className="relative flex items-start justify-between">
            <div
              className={`flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br ${accents[stat.tone]} border border-white/[0.08] transition-transform duration-300 group-hover:scale-105`}
            >
              <Icon className="size-5 text-white" />
            </div>
            <span
              className={`flex items-center gap-0.5 text-xs font-medium tabular-nums ${positive ? "text-[#00d084]" : "text-[#ff5a6a]"}`}
            >
              {positive ? (
                <ArrowUpRight className="size-3" />
              ) : (
                <ArrowDownRight className="size-3" />
              )}
              {stat.change}
            </span>
          </div>
          <p className="relative mt-6 text-3xl font-medium tracking-tight text-white tabular-nums">
            {stat.value}
          </p>
          <p className="relative mt-2 text-sm text-[#9fa5b5]">{stat.label}</p>
          <p className="relative mt-1 text-xs text-[#6e7386]">{stat.description}</p>
        </PremiumCardContent>
      </PremiumCard>
    </motion.div>
  )
}