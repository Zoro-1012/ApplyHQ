import { motion } from "framer-motion"
import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

type Stat = { label: string; value: string; change: string; description: string; tone: "blue" | "violet" | "emerald" | "rose" }
const tones = { blue: "bg-blue-500", violet: "bg-violet-500", emerald: "bg-emerald-500", rose: "bg-rose-500" }

export function StatCard({ stat, index }: { stat: Stat; index: number }) {
  const positive = !stat.change.startsWith("-")
  return <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: index * 0.06 }}><Card className="gap-4 border-0 bg-white py-5 shadow-sm ring-zinc-900/6 dark:bg-zinc-900 dark:ring-white/8"><CardContent className="px-5"><div className="flex items-center justify-between"><p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{stat.label}</p><span className={`size-2 rounded-full ${tones[stat.tone]}`} /></div><p className="mt-3 text-3xl font-semibold tracking-tight">{stat.value}</p><p className="mt-2 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400"><span className={positive ? "flex items-center font-medium text-emerald-600" : "flex items-center font-medium text-rose-600"}>{positive ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{stat.change}</span>{stat.description}</p></CardContent></Card></motion.div>
}
