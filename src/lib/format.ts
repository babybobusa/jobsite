import { isListDone } from "@/lib/progress"
import type { Job, JobStatus, Priority } from "@/lib/types"

export function statusStripe(status: JobStatus): string {
  if (status === "active") return "border-l-safety"
  if (status === "on_hold") return "border-l-hold"
  return "border-l-ok"
}

export const STATUS_LABEL: Record<JobStatus, string> = {
  active: "Active",
  on_hold: "On hold",
  done: "Done",
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
}

export function todayISO(now = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function formatDue(isoDate: string, now = new Date()): { label: string; overdue: boolean } {
  const today = todayISO(now)
  const overdue = isoDate < today
  const [year, month, day] = isoDate.split("-").map(Number)
  const date = new Date(year, (month || 1) - 1, day || 1)
  const label = date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  })
  return { label: overdue ? `Overdue · ${label}` : `Due ${label}`, overdue }
}

export function formatNoteStamp(iso: string, now = new Date()): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
  const day = todayISO(date)
  const today = todayISO(now)
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (day === today) return `Today · ${time}`
  if (day === todayISO(yesterday)) return `Yesterday · ${time}`
  const dateLabel = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  })
  return `${dateLabel} · ${time}`
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export function jobCardSummary(job: Job): string {
  const lists = job.lists.length
  if (lists === 0) return "Nothing listed yet"
  const doneLists = job.lists.filter((list) => isListDone(list)).length
  const items = job.lists.reduce((sum, list) => sum + list.items.length, 0)
  const parts = [plural(lists, "list")]
  if (items > 0) parts.push(plural(items, "item"))
  parts.push(`${doneLists} of ${plural(lists, "list")} done`)
  return parts.join(" · ")
}

const MONEY = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
const MONEY_ROUND = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })

export function formatMoney(cents: number): string {
  return MONEY.format(cents / 100)
}

export function formatMoneyShort(cents: number): string {
  return cents % 100 === 0 ? MONEY_ROUND.format(cents / 100) : MONEY.format(cents / 100)
}

export function parseMoneyToCents(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "")
  if (!/^\d*(\.\d{0,2})?$/.test(cleaned) || cleaned === "" || cleaned === ".") return null
  const cents = Math.round(Number.parseFloat(cleaned) * 100)
  return Number.isFinite(cents) && cents > 0 ? cents : null
}

export function expenseTotal(job: Job): number {
  return job.expenses.reduce((sum, expense) => sum + expense.amountCents, 0)
}

/** Like parseMoneyToCents but allows zero (for clearing a paid amount). */
export function parseMoneyAllowZero(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "")
  if (cleaned === "") return 0
  if (!/^\d*(\.\d{0,2})?$/.test(cleaned)) return null
  if (cleaned === ".") return null
  const cents = Math.round(Number.parseFloat(cleaned) * 100)
  return Number.isFinite(cents) && cents >= 0 ? cents : null
}

export function expensePaid(job: Job): number {
  return job.expenses.reduce((sum, expense) => sum + Math.min(expense.paidCents, expense.amountCents), 0)
}

export function expenseOwed(job: Job): number {
  return Math.max(0, expenseTotal(job) - expensePaid(job))
}
