import { useEffect, useRef, useState, type FormEvent } from "react"
import { ChevronDown, Pencil, Trash2 } from "lucide-react"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { PaymentSheet } from "@/components/PaymentSheet"
import { expenseOwed, expensePaid, expenseTotal, formatMoney, parseMoneyAllowZero, parseMoneyToCents } from "@/lib/format"
import { loadPrefs, savePrefs } from "@/lib/storage"
import type { Expense, Job } from "@/lib/types"
import { cn } from "@/lib/utils"
import { useStore } from "@/store"

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })

function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2)
}

export function ExpensesCard({ job }: { job: Job }) {
  const { addExpense } = useStore()
  const [open, setOpen] = useState(() => loadPrefs().expensesOpen)
  const [amount, setAmount] = useState("")
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const amountRef = useRef<HTMLInputElement>(null)
  const total = expenseTotal(job)
  const paid = expensePaid(job)
  const owed = expenseOwed(job)
  const [payOpen, setPayOpen] = useState(false)
  const count = job.expenses.length

  useEffect(() => {
    savePrefs({ ...loadPrefs(), expensesOpen: open })
  }, [open])

  function submit(event: FormEvent) {
    event.preventDefault()
    const cents = parseMoneyToCents(amount)
    if (cents === null) {
      setError("Enter an amount, like 45.50")
      amountRef.current?.focus()
      return
    }
    addExpense(job.id, cents, reason)
    setAmount("")
    setReason("")
    setError(null)
    setOpen(true)
    amountRef.current?.focus()
  }

  return (
    <section className="mt-2 rounded-2xl bg-card px-2.5 py-2 ring-1 ring-foreground/10" aria-label="Expenses">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="flex min-w-0 shrink items-center gap-1 rounded-lg px-0.5 py-0.5 text-left active:bg-black/5"
        >
          <span className="text-sm font-semibold">Expenses</span>
          {count > 0 ? <span className="text-xs text-muted-foreground">({count})</span> : null}
          <ChevronDown className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>
        {count > 0 ? (
          <button
            type="button"
            onClick={() => setPayOpen(true)}
            className="mx-auto h-7 shrink-0 rounded-full bg-ok-soft px-3 text-xs font-semibold text-ok ring-1 ring-ok/25 active:bg-ok/20"
          >
            Paid
          </button>
        ) : (
          <span className="flex-1" />
        )}
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? "Hide expense list" : "Show expense list"}
          onClick={() => setOpen((value) => !value)}
          className="shrink-0 rounded-lg px-0.5 py-0.5 text-right active:bg-black/5"
        >
          <span className="block text-sm font-semibold tabular-nums">Total {formatMoney(total)}</span>
          {paid > 0 ? (
            <span className="block text-[11px] leading-tight tabular-nums text-muted-foreground">
              Paid {formatMoney(paid)} · Owed {formatMoney(owed)}
            </span>
          ) : null}
        </button>
      </div>
      <PaymentSheet open={payOpen} job={job} onOpenChange={setPayOpen} />
      <form onSubmit={submit} className="mt-1.5 flex items-center gap-1.5">
        <div className="relative w-24 shrink-0">
          <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">$</span>
          <input
            ref={amountRef}
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value)
              setError(null)
            }}
            inputMode="decimal"
            placeholder="0.00"
            aria-label="Expense amount"
            aria-invalid={error ? true : undefined}
            className="h-9 w-full rounded-lg border border-input bg-card pr-2 pl-5.5 text-base tabular-nums outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 aria-invalid:border-destructive"
          />
        </div>
        <input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Reason"
          aria-label="Expense reason"
          autoCapitalize="sentences"
          className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-card px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        />
        <button type="submit" className="h-9 shrink-0 rounded-lg bg-ink px-3 text-sm font-semibold text-cream active:bg-ink/90">
          Add
        </button>
      </form>
      {error ? (
        <p className="mt-1 text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {open ? (
        count === 0 ? (
          <p className="mt-1.5 px-0.5 text-xs text-muted-foreground">No expenses yet.</p>
        ) : (
          <ul className="mt-1.5 divide-y divide-border border-t border-border">
            {job.expenses
              .slice()
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .map((expense) => (
                <ExpenseRow key={expense.id} jobId={job.id} expense={expense} />
              ))}
          </ul>
        )
      ) : null}
    </section>
  )
}

function ExpenseRow({ jobId, expense }: { jobId: string; expense: Expense }) {
  const { updateExpense, deleteExpense, setExpensePaid } = useStore()
  const [editing, setEditing] = useState(false)
  const [amount, setAmount] = useState(centsToInput(expense.amountCents))
  const [reason, setReason] = useState(expense.reason)
  const [paidInput, setPaidInput] = useState("")
  const [confirmDelete, setConfirmDelete] = useState(false)
  const paidCents = Math.min(expense.paidCents ?? 0, expense.amountCents)
  const left = expense.amountCents - paidCents

  function startEdit() {
    setAmount(centsToInput(expense.amountCents))
    setReason(expense.reason)
    setPaidInput(paidCents > 0 ? centsToInput(paidCents) : "")
    setEditing(true)
  }

  function save(event: FormEvent) {
    event.preventDefault()
    const cents = parseMoneyToCents(amount)
    const paidNext = parseMoneyAllowZero(paidInput)
    if (cents === null || paidNext === null) return
    updateExpense(jobId, expense.id, cents, reason)
    setExpensePaid(jobId, expense.id, Math.min(paidNext, cents))
    setEditing(false)
  }

  if (editing) {
    return (
      <li className="py-1.5">
        <form onSubmit={save} className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="decimal"
              aria-label="Edit amount"
              className="h-9 w-20 shrink-0 rounded-lg border border-input bg-card px-2 text-base tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              aria-label="Edit reason"
              className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-card px-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label className="flex min-w-0 flex-1 items-center gap-1.5 text-xs font-medium text-muted-foreground">
              Paid
              <input
                value={paidInput}
                onChange={(event) => setPaidInput(event.target.value)}
                inputMode="decimal"
                placeholder="0.00"
                aria-label="Amount paid on this expense"
                className="h-9 w-20 min-w-0 rounded-lg border border-input bg-card px-2 text-base tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              />
            </label>
            {paidCents > 0 || paidInput ? (
              <button
                type="button"
                className="h-9 rounded-lg px-1.5 text-xs font-semibold text-hold"
                onClick={() => setPaidInput("")}
              >
                Clear paid
              </button>
            ) : null}
            <button type="submit" className="h-9 rounded-lg bg-ink px-2.5 text-sm font-semibold text-cream">
              Save
            </button>
            <button
              type="button"
              className="h-9 rounded-lg px-1.5 text-sm font-semibold text-muted-foreground"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      </li>
    )
  }

  return (
    <li className="flex items-center gap-1 py-1">
      <div className="min-w-0 flex-1 px-0.5">
        <p className="truncate text-sm leading-tight">{expense.reason || "No reason"}</p>
        <p className="flex flex-wrap items-center gap-x-1.5 text-[11px] leading-tight text-muted-foreground">
          <span>{DATE.format(new Date(expense.createdAt))}</span>
          {paidCents >= expense.amountCents ? (
            <span className="rounded-full bg-ok-soft px-1.5 py-px text-[10px] font-semibold text-ok">Paid</span>
          ) : paidCents > 0 ? (
            <span className="rounded-full bg-hold-soft px-1.5 py-px text-[10px] font-semibold text-hold">
              Partially paid · {formatMoney(paidCents)} of {formatMoney(expense.amountCents)} paid · {formatMoney(left)} left
            </span>
          ) : null}
        </p>
      </div>
      <span className="shrink-0 text-sm font-semibold tabular-nums">{formatMoney(expense.amountCents)}</span>
      <button
        type="button"
        aria-label={`Edit expense ${expense.reason}`}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground active:bg-black/5"
        onClick={startEdit}
      >
        <Pencil className="size-3.5" />
      </button>
      <button
        type="button"
        aria-label={`Delete expense ${expense.reason}`}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground active:bg-black/5"
        onClick={() => setConfirmDelete(true)}
      >
        <Trash2 className="size-3.5" />
      </button>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete this expense?"
        body={`${formatMoney(expense.amountCents)}${expense.reason ? ` for ${expense.reason}` : ""} will be removed from this job.`}
        confirmLabel="Delete expense"
        onOpenChange={setConfirmDelete}
        onConfirm={() => deleteExpense(jobId, expense.id)}
      />
    </li>
  )
}
