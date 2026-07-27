"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Send,
  Sparkles,
} from "lucide-react"

import {
  PremiumCard,
  PremiumCardContent,
  PremiumCardDescription,
  PremiumCardHeader,
  PremiumCardTitle,
} from "@client/components/ui/premium-card"
import type {
  ActivityItem,
  DeadlineItem,
  InterviewItem,
  PlatformSlice,
} from "@server/dashboard/queries"
import { URGENCY_TEXT } from "@shared/reminders"

const CHART_WIDTH = 380
const CHART_HEIGHT = 140
const CHART_FLOOR = 130
const CHART_TOP = 8

type Volume = { values: number[]; labels: string[]; total: number; growth: number }

/**
 * Scales the series to the chart box.
 *
 * The previous version multiplied hardcoded values by a fixed 1.35, which only
 * happened to fit the mock numbers; a real week with more applications than
 * that would have drawn straight off the top of the SVG.
 */
function buildChart(values: number[]) {
  const peak = Math.max(...values, 1)
  const step = values.length > 1 ? (CHART_WIDTH - 8) / (values.length - 1) : 0

  const coords = values.map((value, index) => ({
    x: index * step + 4,
    y: CHART_FLOOR - (value / peak) * (CHART_FLOOR - CHART_TOP),
    value,
  }))

  const points = coords.map((point) => `${point.x},${point.y}`).join(" ")

  return {
    coords,
    points,
    area: `4,${CHART_FLOOR} ${points} ${CHART_WIDTH - 4},${CHART_FLOOR}`,
  }
}

export function DashboardInsights({
  volume,
  platforms,
  platformGradient,
  totalApplications,
}: {
  volume: Volume
  platforms: PlatformSlice[]
  platformGradient: string
  totalApplications: number
}) {
  const [hovered, setHovered] = useState<number | null>(null)
  const { coords, points, area } = buildChart(volume.values)
  const active = hovered !== null ? coords[hovered] : null
  const last = coords[coords.length - 1]
  const growthUp = volume.growth >= 0

  return (
    <section className="mt-8 grid gap-6 xl:grid-cols-3" id="analytics">
      <motion.div
        initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
        whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.4, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        className="xl:col-span-2"
      >
        <PremiumCard className="h-full">
          <PremiumCardHeader className="flex flex-row items-start justify-between">
            <div>
              <PremiumCardTitle>Application momentum</PremiumCardTitle>
              <PremiumCardDescription className="mt-1">
                Applications submitted over the last 12 weeks.
              </PremiumCardDescription>
            </div>
            <div className="text-right">
              <p className="text-2xl font-medium tracking-tight text-white tabular-nums">
                {volume.total}
              </p>
              <p
                className={`mt-1 flex items-center justify-end gap-1 text-xs font-medium ${growthUp ? "text-[#00d084]" : "text-[#ff5a6a]"}`}
              >
                {growthUp ? (
                  <ArrowUpRight className="size-3" />
                ) : (
                  <ArrowDownRight className="size-3" />
                )}
                {Math.abs(volume.growth)}% {growthUp ? "growth" : "decline"}
              </p>
            </div>
          </PremiumCardHeader>
          <PremiumCardContent className="pt-2">
            <div className="relative h-48">
              <div className="pointer-events-none absolute inset-x-2 top-5 bottom-8 flex flex-col justify-between">
                <span className="border-t border-dashed border-white/[0.06]" />
                <span className="border-t border-dashed border-white/[0.06]" />
                <span className="border-t border-dashed border-white/[0.06]" />
              </div>
              <svg
                viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                preserveAspectRatio="none"
                className="relative h-full w-full overflow-visible"
                aria-label="Application volume chart"
                onMouseLeave={() => setHovered(null)}
              >
                <defs>
                  <linearGradient id="volume-fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#c50eff" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#4514f8" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="line-gradient" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0%" stopColor="#4514f8" />
                    <stop offset="100%" stopColor="#c50eff" />
                  </linearGradient>
                </defs>
                <polygon points={area} fill="url(#volume-fill)" />
                <polyline
                  points={points}
                  fill="none"
                  stroke="url(#line-gradient)"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                />
                {active && (
                  <line
                    x1={active.x}
                    x2={active.x}
                    y1="4"
                    y2={CHART_FLOOR}
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="1"
                  />
                )}
                {coords.map((point, index) => (
                  <circle
                    key={index}
                    cx={point.x}
                    cy={point.y}
                    r={hovered === index ? 6 : 10}
                    fill="transparent"
                    stroke="none"
                    onMouseEnter={() => setHovered(index)}
                    style={{ cursor: "pointer" }}
                  />
                ))}
                <circle
                  cx={active ? active.x : last.x}
                  cy={active ? active.y : last.y}
                  r="5"
                  fill="#09090f"
                  stroke="#c50eff"
                  strokeWidth="3"
                  className="transition-all duration-150"
                />
              </svg>
              {active && (
                <div
                  className="glass-panel pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-xl px-3 py-1.5 text-xs font-medium text-white shadow-[0_12px_32px_rgba(0,0,0,0.4)]"
                  style={{
                    left: `${(active.x / CHART_WIDTH) * 100}%`,
                    top: `${(active.y / CHART_HEIGHT) * 100}%`,
                  }}
                >
                  {active.value} application{active.value === 1 ? "" : "s"}
                </div>
              )}
              <div className="absolute inset-x-4 bottom-0 flex justify-between text-[11px] text-[#6e7386]">
                {volume.labels
                  .filter((_, index) => index % 3 === 0)
                  .map((label, index) => (
                    <span key={`${label}-${index}`}>{label}</span>
                  ))}
                <span>Today</span>
              </div>
            </div>
          </PremiumCardContent>
        </PremiumCard>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
        whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      >
        <PremiumCard className="h-full">
          <PremiumCardHeader>
            <PremiumCardTitle>Platform distribution</PremiumCardTitle>
            <PremiumCardDescription className="mt-1">
              Where your opportunities come from.
            </PremiumCardDescription>
          </PremiumCardHeader>
          <PremiumCardContent className="flex items-center gap-6">
            <div
              className="relative flex size-32 shrink-0 items-center justify-center rounded-full transition-transform duration-500 hover:scale-[1.03]"
              style={{ background: platformGradient }}
            >
              <div className="flex size-24 flex-col items-center justify-center rounded-full bg-[#121426]">
                <span className="text-2xl font-medium text-white tabular-nums">
                  {totalApplications}
                </span>
                <span className="text-[10px] text-[#6e7386]">total</span>
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              {platforms.map((platform) => (
                <div
                  key={platform.name}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2 text-[#9fa5b5]">
                    <span className={`size-2 shrink-0 rounded-full ${platform.color}`} />
                    <span className="truncate">{platform.name}</span>
                  </span>
                  <span className="font-medium text-white tabular-nums">
                    {platform.value}%
                  </span>
                </div>
              ))}
              {platforms.length === 0 && (
                <p className="text-sm text-[#6e7386]">
                  No applications yet. Import from Gmail to see where your
                  opportunities come from.
                </p>
              )}
            </div>
          </PremiumCardContent>
        </PremiumCard>
      </motion.div>
    </section>
  )
}

function PanelEmpty({ message }: { message: string }) {
  return <p className="px-3 py-6 text-sm text-[#6e7386]">{message}</p>
}

export function DashboardWorkstreams({
  deadlines,
  interviews,
  activity,
}: {
  deadlines: DeadlineItem[]
  interviews: InterviewItem[]
  activity: ActivityItem[]
}) {
  const icons = { calendar: CalendarClock, spark: Sparkles, send: Send }

  return (
    <section className="mt-6 grid gap-6 xl:grid-cols-3" id="deadlines">
      <PremiumCard className="scroll-mt-24">
        <PremiumCardHeader className="flex flex-row items-center justify-between">
          <div>
            <PremiumCardTitle>Upcoming deadlines</PremiumCardTitle>
            <PremiumCardDescription className="mt-1">
              Keep your search moving.
            </PremiumCardDescription>
          </div>
          <Clock3 className="size-5 text-[#6e7386]" />
        </PremiumCardHeader>
        <PremiumCardContent className="space-y-1 pt-0">
          {deadlines.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-4 rounded-2xl p-3 transition-colors duration-200 hover:bg-white/[0.04]"
            >
              <span
                className={`flex size-10 items-center justify-center rounded-xl text-xs font-medium text-white ring-1 ring-white/[0.06] ${item.accent}`}
              >
                {item.initial}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {item.title}
                </p>
                <p className="mt-0.5 truncate text-xs text-[#6e7386]">
                  {item.company} · {item.role}
                </p>
              </div>
              <div className="text-right text-xs">
                <p className={`font-medium ${URGENCY_TEXT[item.urgency]}`}>
                  {item.label}
                </p>
              </div>
            </div>
          ))}
          {deadlines.length === 0 && (
            <PanelEmpty message="No deadlines coming up. Applications with a due date will appear here." />
          )}
        </PremiumCardContent>
      </PremiumCard>

      <PremiumCard>
        <PremiumCardHeader>
          <PremiumCardTitle>Interview timeline</PremiumCardTitle>
          <PremiumCardDescription className="mt-1">
            Your next conversations.
          </PremiumCardDescription>
        </PremiumCardHeader>
        <PremiumCardContent className="pt-2">
          {interviews.map((item, index) => (
            <div key={item.id} className="relative flex gap-4 pb-6 last:pb-0">
              {index < interviews.length - 1 && (
                <span className="absolute top-5 left-2 h-[calc(100%-12px)] w-px bg-white/[0.08]" />
              )}
              <span
                className={`relative mt-1.5 flex size-4 shrink-0 rounded-full ring-4 ring-[#121426] ${item.accent}`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {item.company}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#6e7386]">
                      {item.title}
                    </p>
                  </div>
                  <span className="whitespace-nowrap text-xs text-[#6e7386]">
                    {item.label}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#9fa5b5]">{item.stage}</p>
              </div>
            </div>
          ))}
          {interviews.length === 0 && (
            <PanelEmpty message="No interviews scheduled. Parsed interview dates land here automatically." />
          )}
        </PremiumCardContent>
      </PremiumCard>

      <PremiumCard>
        <PremiumCardHeader className="flex flex-row items-center justify-between">
          <div>
            <PremiumCardTitle>Activity</PremiumCardTitle>
            <PremiumCardDescription className="mt-1">
              Your job search, at a glance.
            </PremiumCardDescription>
          </div>
          <CheckCircle2 className="size-5 text-[#00d084]" />
        </PremiumCardHeader>
        <PremiumCardContent className="space-y-5 pt-0">
          {activity.map((item) => {
            const Icon = icons[item.icon]
            return (
              <div key={item.id} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04]">
                  <Icon className="size-4 text-[#c50eff]" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <p className="mt-0.5 truncate text-xs text-[#9fa5b5]">
                    {item.detail}
                  </p>
                  <p className="mt-1 text-[11px] text-[#6e7386]">{item.time}</p>
                </div>
              </div>
            )
          })}
          {activity.length === 0 && (
            <PanelEmpty message="Nothing yet. Your recent application updates will show up here." />
          )}
        </PremiumCardContent>
      </PremiumCard>
    </section>
  )
}
