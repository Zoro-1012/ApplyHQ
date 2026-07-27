"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import {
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
} from "@/components/ui/premium-card"
import {
  activityFeed,
  applicationVolume,
  interviewTimeline,
  platformDistribution,
  upcomingDeadlines,
} from "@/lib/mock-data"

const points = applicationVolume
  .map((value, index) => `${index * 34 + 4},${130 - value * 1.35}`)
  .join(" ")
const area = `4,130 ${points} 378,130`
const pointCoords = applicationVolume.map((value, index) => ({
  x: index * 34 + 4,
  y: 130 - value * 1.35,
  value,
}))

export function DashboardInsights() {
  const [hovered, setHovered] = useState<number | null>(null)
  const active = hovered !== null ? pointCoords[hovered] : null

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
                72
              </p>
              <p className="mt-1 flex items-center justify-end gap-1 text-xs font-medium text-[#00d084]">
                <ArrowUpRight className="size-3" />
                18% growth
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
                viewBox="0 0 380 140"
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
                    y2="130"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="1"
                  />
                )}
                {pointCoords.map((point, index) => (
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
                  cx={active ? active.x : 378}
                  cy={active ? active.y : 130 - applicationVolume[11] * 1.35}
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
                    left: `${(active.x / 380) * 100}%`,
                    top: `${(active.y / 140) * 100}%`,
                  }}
                >
                  {active.value} applications
                </div>
              )}
              <div className="absolute inset-x-4 bottom-0 flex justify-between text-[11px] text-[#6e7386]">
                <span>May 1</span>
                <span>May 15</span>
                <span>Jun 1</span>
                <span>Jun 15</span>
                <span>Jul 1</span>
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
              style={{
                background:
                  "conic-gradient(#4514f8 0 38%, #c50eff 38% 67%, #00d084 67% 88%, #ffb547 88% 100%)",
              }}
            >
              <div className="flex size-24 flex-col items-center justify-center rounded-full bg-[#121426]">
                <span className="text-2xl font-medium text-white tabular-nums">
                  24
                </span>
                <span className="text-[10px] text-[#6e7386]">total</span>
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              {platformDistribution.map((platform) => (
                <div
                  key={platform.name}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="flex items-center gap-2 text-[#9fa5b5]">
                    <span className={`size-2 rounded-full ${platform.color}`} />
                    {platform.name}
                  </span>
                  <span className="font-medium text-white tabular-nums">
                    {platform.value}%
                  </span>
                </div>
              ))}
            </div>
          </PremiumCardContent>
        </PremiumCard>
      </motion.div>
    </section>
  )
}

export function DashboardWorkstreams() {
  const icons = { calendar: CalendarClock, spark: Sparkles, send: Send }

  return (
    <section className="mt-6 grid gap-6 xl:grid-cols-3">
      <PremiumCard>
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
          {upcomingDeadlines.map((item) => (
            <div
              key={item.company}
              className="flex items-center gap-4 rounded-2xl p-3 transition-colors duration-200 hover:bg-white/[0.04]"
            >
              <span
                className={`flex size-10 items-center justify-center rounded-xl text-xs font-medium text-white ring-1 ring-white/[0.06] ${item.accent}`}
              >
                {item.logo}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-[#6e7386]">{item.company}</p>
              </div>
              <div className="text-right text-xs">
                <p className="font-medium text-white">{item.date}</p>
                <p className="mt-0.5 text-[#6e7386]">{item.time}</p>
              </div>
            </div>
          ))}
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
          {interviewTimeline.map((item, index) => (
            <div
              key={item.company}
              className="relative flex gap-4 pb-6 last:pb-0"
            >
              {index < interviewTimeline.length - 1 && (
                <span className="absolute top-5 left-2 h-[calc(100%-12px)] w-px bg-white/[0.08]" />
              )}
              <span
                className={`relative mt-1.5 flex size-4 shrink-0 rounded-full ring-4 ring-[#121426] ${item.color}`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">
                      {item.company}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#6e7386]">
                      {item.title}
                    </p>
                  </div>
                  <span className="whitespace-nowrap text-xs text-[#6e7386]">
                    {item.date}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#9fa5b5]">
                  {item.time} · {item.type}
                </p>
              </div>
            </div>
          ))}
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
          {activityFeed.map((item) => {
            const Icon = icons[item.icon]
            return (
              <div key={item.title} className="flex gap-4">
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
        </PremiumCardContent>
      </PremiumCard>
    </section>
  )
}