import type { AppData, Expense, ExpensePayment, Job, JobStatus, Note, Priority, TodoItem, TodoList } from "@/lib/types"

const STATUSES = new Set<JobStatus>(["active", "on_hold", "done"])
const PRIORITIES = new Set<Priority>(["low", "medium", "high"])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function stamp(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? fallback : parsed.toISOString()
}

function takeId(value: unknown, seen: Set<string>): string {
  let id = text(value) || crypto.randomUUID()
  while (seen.has(id)) id = crypto.randomUUID()
  seen.add(id)
  return id
}

function normalizeNote(value: unknown, seen: Set<string>, fallback: string): Note | null {
  if (!isRecord(value)) return null
  const body = text(value.text)
  if (!body) return null
  return {
    id: takeId(value.id, seen),
    text: body,
    createdAt: stamp(value.createdAt, fallback),
  }
}

function normalizeItem(value: unknown, seen: Set<string>, fallback: string): TodoItem | null {
  if (!isRecord(value)) return null
  const title = text(value.title)
  if (!title) return null
  const createdAt = stamp(value.createdAt, fallback)
  const priority = PRIORITIES.has(value.priority as Priority) ? (value.priority as Priority) : null
  const dueDate = typeof value.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.dueDate) ? value.dueDate : null
  const notes = Array.isArray(value.notes)
    ? value.notes
        .map((note) => normalizeNote(note, seen, fallback))
        .filter((note): note is Note => note !== null)
    : []
  return {
    id: takeId(value.id, seen),
    title,
    done: value.done === true,
    notes,
    dueDate,
    priority,
    assignee: text(value.assignee),
    createdAt,
    updatedAt: stamp(value.updatedAt, createdAt),
  }
}

function normalizeList(value: unknown, seen: Set<string>, fallback: string): TodoList | null {
  if (!isRecord(value)) return null
  const name = text(value.name)
  if (!name) return null
  const items = Array.isArray(value.items)
    ? value.items
        .map((item) => normalizeItem(item, seen, fallback))
        .filter((item): item is TodoItem => item !== null)
    : []
  return { id: takeId(value.id, seen), name, items, done: value.done === true }
}

function normalizeExpense(value: unknown, seen: Set<string>, fallback: string): Expense | null {
  if (!isRecord(value)) return null
  let cents: number | null = null
  if (typeof value.amountCents === "number" && Number.isFinite(value.amountCents)) cents = Math.round(value.amountCents)
  else if (typeof value.amount === "number" && Number.isFinite(value.amount)) cents = Math.round(value.amount * 100)
  if (cents === null || cents <= 0) return null
  const rawPaid =
    typeof value.paidCents === "number" && Number.isFinite(value.paidCents) ? Math.round(value.paidCents) : 0
  const payments: ExpensePayment[] = Array.isArray(value.payments)
    ? value.payments.flatMap((payment) => {
        if (!isRecord(payment)) return []
        const paid =
          typeof payment.amountCents === "number" && Number.isFinite(payment.amountCents)
            ? Math.round(payment.amountCents)
            : null
        if (paid === null || paid <= 0) return []
        return [{ id: takeId(payment.id, seen), amountCents: paid, createdAt: stamp(payment.createdAt, fallback) }]
      })
    : []
  return {
    id: takeId(value.id, seen),
    amountCents: cents,
    reason: text(value.reason),
    createdAt: stamp(value.createdAt, fallback),
    paidCents: Math.min(cents, Math.max(0, rawPaid)),
    payments,
  }
}

function normalizeJob(value: unknown, seen: Set<string>, fallback: string): Job | null {
  if (!isRecord(value)) return null
  const address = text(value.address)
  const name = text(value.name) || address
  if (!name) return null
  const createdAt = stamp(value.createdAt, fallback)
  const status = STATUSES.has(value.status as JobStatus) ? (value.status as JobStatus) : "active"
  const lists = Array.isArray(value.lists)
    ? value.lists
        .map((list) => normalizeList(list, seen, fallback))
        .filter((list): list is TodoList => list !== null)
    : []
  return {
    id: takeId(value.id, seen),
    name,
    address,
    client: text(value.client),
    status,
    lists,
    expenses: Array.isArray(value.expenses)
      ? value.expenses
          .map((expense) => normalizeExpense(expense, seen, fallback))
          .filter((expense): expense is Expense => expense !== null)
      : [],
    createdAt,
    updatedAt: stamp(value.updatedAt, createdAt),
  }
}

export function normalizeData(input: unknown): AppData | null {
  const jobsRaw = Array.isArray(input)
    ? input
    : isRecord(input) && Array.isArray(input.jobs)
      ? input.jobs
      : null
  if (!jobsRaw) return null
  const seen = new Set<string>()
  const fallback = new Date().toISOString()
  const jobs = jobsRaw
    .map((job) => normalizeJob(job, seen, fallback))
    .filter((job): job is Job => job !== null)
  return { version: 1, jobs }
}
