"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Mail,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react"

import { Button } from "@client/components/ui/button"
import {
  PremiumCard,
  PremiumCardContent,
  PremiumCardHeader,
  PremiumCardTitle,
} from "@client/components/ui/premium-card"

const companies = [
  "Vercel",
  "Linear",
  "Notion",
  "Figma",
  "Stripe",
  "Raycast",
  "Cursor",
  "Ramp",
]

const features = [
  {
    icon: Mail,
    title: "Gmail sync",
    description:
      "Connect your inbox and let ApplyHQ surface every job-related email automatically.",
  },
  {
    icon: Bot,
    title: "AI parsing",
    description:
      "Gemini classifies messages and extracts company, role, status, and dates with confidence scoring.",
  },
  {
    icon: TrendingUp,
    title: "Pipeline analytics",
    description:
      "Track momentum, conversion rates, and platform distribution in a single command center.",
  },
  {
    icon: Zap,
    title: "Instant import",
    description:
      "Review parsed applications, edit details, and import to your tracker in seconds.",
  },
]

const stats = [
  { value: "10x", label: "Faster tracking" },
  { value: "94%", label: "Parse accuracy" },
  { value: "2min", label: "Setup time" },
  { value: "24/7", label: "Pipeline visibility" },
]

const workflowSteps = [
  { label: "Email", icon: Mail },
  { label: "Gemini", icon: Bot },
  { label: "Parsing", icon: Sparkles },
  { label: "Applications", icon: CheckCircle2 },
  { label: "Import", icon: Zap },
]

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
}

function DashboardPreview() {
  return (
    <div className="relative mx-auto max-w-5xl">
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.2 }}
        className="glass-panel overflow-hidden rounded-[1.75rem] p-1"
      >
        <div className="rounded-[1.5rem] bg-[#0f1020]/90 p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-xs text-[#6e7386]">Dashboard</p>
              <p className="mt-1 text-lg font-medium text-white">
                Good afternoon, Nipurn
              </p>
            </div>
            <div className="gradient-primary rounded-full px-4 py-2 text-xs font-medium text-white">
              24 active
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { label: "Applications", value: "24", change: "+12%" },
              { label: "Interviews", value: "6", change: "+20%" },
              { label: "Offers", value: "2", change: "+100%" },
              { label: "Response rate", value: "38%", change: "+5%" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4"
              >
                <p className="text-xs text-[#6e7386]">{stat.label}</p>
                <p className="mt-2 text-2xl font-medium text-white">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-[#00d084]">{stat.change}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 h-32 rounded-2xl border border-white/[0.06] bg-gradient-to-r from-[#4514f8]/20 to-[#c50eff]/10" />
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5 }}
        className="animate-float absolute -left-4 top-8 hidden rounded-2xl border border-white/[0.08] bg-[#121426]/95 p-4 backdrop-blur-xl lg:block"
      >
        <p className="text-xs text-[#6e7386]">New interview</p>
        <p className="mt-1 text-sm font-medium text-white">Vercel · Frontend</p>
        <p className="mt-1 text-xs text-[#00d084]">Tomorrow 10:30 AM</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.6 }}
        className="animate-float-delayed absolute -right-4 bottom-8 hidden rounded-2xl border border-white/[0.08] bg-[#121426]/95 p-4 backdrop-blur-xl lg:block"
      >
        <p className="text-xs text-[#6e7386]">AI parsed</p>
        <p className="mt-1 text-sm font-medium text-white">Linear · Product Engineer</p>
        <p className="mt-1 text-xs text-[#c50eff]">98% confidence</p>
      </motion.div>
    </div>
  )
}

export function LandingPage() {
  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 left-1/2 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-[#471eff]/20 blur-[140px]" />
        <div className="absolute top-1/2 right-0 h-[400px] w-[400px] rounded-full bg-[#c50eff]/15 blur-[120px]" />
      </div>

      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <div className="flex items-center gap-3">
          <div className="gradient-primary flex size-10 items-center justify-center rounded-xl">
            <Sparkles className="size-5 text-white" />
          </div>
          <span className="text-lg font-medium text-white">ApplyHQ</span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" render={<Link href="/auth/signin" />}>
            Sign in
          </Button>
          <Button size="sm" render={<Link href="/auth/signin" />}>
            Get started
            <ArrowRight />
          </Button>
        </div>
      </nav>

      <section className="relative z-10 mx-auto max-w-7xl px-6 pt-16 pb-24 lg:px-10 lg:pt-24">
        <motion.div
          {...fadeUp}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-4xl text-center"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.04] px-4 py-2 text-sm text-[#9fa5b5]">
            <Sparkles className="size-4 text-[#c50eff]" />
            AI-powered job search automation
          </div>
          <h1 className="text-5xl font-medium tracking-[-0.03em] text-white sm:text-6xl lg:text-7xl">
            Your job search,{" "}
            <span className="gradient-text">intelligently organized</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-[#9fa5b5]">
            ApplyHQ reads your inbox, parses applications with AI, and gives you
            a premium command center to track every opportunity.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" render={<Link href="/auth/signin" />}>
              Start for free
              <ArrowRight />
            </Button>
            <Button variant="glass" size="lg" render={<Link href="#preview" />}>
              View product
            </Button>
          </div>
        </motion.div>

        <div className="mt-20">
          <DashboardPreview />
        </div>
      </section>

      <section className="relative z-10 border-y border-white/[0.06] py-8">
        <div className="overflow-hidden">
          <div className="animate-marquee flex w-max gap-16 px-8">
            {[...companies, ...companies].map((company, index) => (
              <span
                key={`${company}-${index}`}
                className="text-lg font-medium tracking-wide text-[#6e7386]"
              >
                {company}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-6 py-24 lg:px-10">
        <motion.div {...fadeUp} className="mx-auto max-w-2xl text-center">
          <h2 className="text-4xl font-medium tracking-tight text-white lg:text-5xl">
            Everything you need to stay ahead
          </h2>
          <p className="mt-4 text-lg text-[#9fa5b5]">
            Built for speed, trust, and automation — the way modern job seekers
            work.
          </p>
        </motion.div>
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
            >
              <PremiumCard className="h-full">
                <PremiumCardHeader>
                  <div className="mb-4 flex size-11 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#4514f8]/10">
                    <feature.icon className="size-5 text-[#c50eff]" />
                  </div>
                  <PremiumCardTitle>{feature.title}</PremiumCardTitle>
                  <p className="mt-2 text-sm text-[#9fa5b5]">
                    {feature.description}
                  </p>
                </PremiumCardHeader>
              </PremiumCard>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-6 py-24 lg:px-10">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <motion.div {...fadeUp}>
            <h2 className="text-4xl font-medium tracking-tight text-white lg:text-5xl">
              Watch AI transform your inbox
            </h2>
            <p className="mt-4 text-lg text-[#9fa5b5]">
              From raw email to structured application — fully automated with
              confidence scoring at every step.
            </p>
          </motion.div>
          <PremiumCard>
            <PremiumCardContent className="py-8">
              <div className="flex flex-wrap items-center justify-center gap-3">
                {workflowSteps.map((step, index) => (
                  <div key={step.label} className="flex items-center gap-3">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.15 }}
                      className="flex flex-col items-center gap-2"
                    >
                      <div className="flex size-14 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04]">
                        <step.icon className="size-5 text-[#c50eff]" />
                      </div>
                      <span className="text-xs text-[#9fa5b5]">{step.label}</span>
                    </motion.div>
                    {index < workflowSteps.length - 1 && (
                      <ArrowRight className="size-4 text-[#6e7386]" />
                    )}
                  </div>
                ))}
              </div>
            </PremiumCardContent>
          </PremiumCard>
        </div>
      </section>

      <section id="preview" className="relative z-10 mx-auto max-w-7xl px-6 py-24 lg:px-10">
        <motion.div {...fadeUp} className="text-center">
          <h2 className="text-4xl font-medium tracking-tight text-white lg:text-5xl">
            A dashboard you&apos;ll want to open
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-[#9fa5b5]">
            Statistics, deadlines, activity feed, and recent applications — all
            in one beautiful view.
          </p>
        </motion.div>
        <div className="mt-16">
          <DashboardPreview />
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-6 py-24 lg:px-10">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
            >
              <PremiumCard className="text-center">
                <PremiumCardContent>
                  <p className="text-4xl font-medium gradient-text">{stat.value}</p>
                  <p className="mt-2 text-sm text-[#9fa5b5]">{stat.label}</p>
                </PremiumCardContent>
              </PremiumCard>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-6 py-24 lg:px-10">
        <PremiumCard className="overflow-hidden">
          <PremiumCardContent className="relative py-16 text-center">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#4514f8]/10 to-[#c50eff]/5" />
            <div className="relative">
              <p className="text-sm text-[#6e7386]">Testimonials coming soon</p>
              <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-medium text-white lg:text-4xl">
                &ldquo;ApplyHQ turned my chaotic inbox into a clear pipeline in
                under an hour.&rdquo;
              </h2>
              <p className="mt-4 text-sm text-[#9fa5b5]">
                — Placeholder for early user feedback
              </p>
            </div>
          </PremiumCardContent>
        </PremiumCard>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-6 py-24 lg:px-10">
        <PremiumCard className="text-center">
          <PremiumCardContent className="py-16">
            <h2 className="text-4xl font-medium tracking-tight text-white lg:text-5xl">
              Ready to automate your job search?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-[#9fa5b5]">
              Connect Gmail, import applications, and take control of your
              pipeline today.
            </p>
            <Button size="lg" className="mt-8" render={<Link href="/auth/signin" />}>
              Get started free
              <ArrowRight />
            </Button>
          </PremiumCardContent>
        </PremiumCard>
      </section>

      <footer className="relative z-10 border-t border-white/[0.06] px-6 py-12 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-3">
            <div className="gradient-primary flex size-8 items-center justify-center rounded-lg">
              <Sparkles className="size-4 text-white" />
            </div>
            <span className="text-sm font-medium text-white">ApplyHQ</span>
          </div>
          <p className="text-sm text-[#6e7386]">
            © {new Date().getFullYear()} ApplyHQ. Built for modern job seekers.
          </p>
        </div>
      </footer>
    </div>
  )
}
