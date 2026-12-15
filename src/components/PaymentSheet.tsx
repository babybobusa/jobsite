import { useEffect, useMemo, useState } from "react"
import { Check } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { expenseOwed, formatMoney, parseMoneyToCents } from "@/lib/format"
import type { Expense, Job } from "@/lib/types"
import { cn } from "@/lib/utils"
import { useStore } from "@/store"

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })

function remaining(expense: Expense): number {
  return Math.max(0, expense.amountCents - expense.paidCents)
}

function inputFromCents(cents: number): string {
  return (cents / 100).toFixed(2)
}

export function PaymentSheet({
  open,
  job,
  onOpenChange,
}: {
  open: boolean
  job: Job
  onOpenChange: (open: boolean) => void
}) {
  const { applyPayment } = useStore()
  // Oldest first, so a payment is applied in the order things were added.
  const unpaid = useMemo(
    () =>
      job.expenses
        .filter((expense) => remaining(expense) > 0)
        .slice()
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [job.expenses],
  )
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [amount, setAmount] = useState("")
  const [touched, setTouched] = useState(false)

  const selectedExpenses = unpaid.filter((expense) => selected.has(expense.id))
  const selectedTotal = selectedExpenses.reduce((sum, expense) => sum + remaining(expense), 0)
  const allSelected = unpaid.length > 0 && selectedExpenses.length === unpaid.length

  useEffect(() => {
    if (!open) return
    setSelected(new Set())
    setAmount("")
    setTouched(false)
  }, [open])

  useEffect(() => {
    if (!touched) setAmount(selectedTotal > 0 ? inputFromCents(selectedTotal) : "")
  }, [selectedTotal, touched])

  const parsed = parseMoneyToCents(amount)
  const over = parsed !== null && parsed > selectedTotal
  const canApply = selectedExpenses.length > 0 && parsed !== null && !over

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function apply() {
    if (!canApply || parsed === null) return
    let left = parsed
    const allocations: { expenseId: string; amountCents: number }[] = []
    for (const expense of selectedExpenses) {
      if (left <= 0) break
      const pay = Math.min(left, remaining(expense))
      allocations.push({ expenseId: expense.id, amountCents: pay })
      left -= pay
    }
    applyPayment(job.id, allocations)
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="mx-auto max-h-[88dvh] w-full max-w-lg gap-0 overflow-y-auto rounded-t-3xl px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="px-0 pb-2 text-left">
          <SheetTitle className="text-lg">Mark expenses paid</SheetTitle>
          <SheetDescription className="text-sm">
            Pick what was paid, then enter how much. It's applied oldest first. Owed now {formatMoney(expenseOwed(job))}.
          </SheetDescription>
        </SheetHeader>

        {unpaid.length === 0 ? (
          <p className="py-3 text-sm text-muted-foreground">Every expense on this job is paid.</p>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-border pb-1">
              <button
                type="button"
                role="checkbox"
                aria-checked={allSelected}
                onClick={() => setSelected(allSelected ? new Set() : new Set(unpaid.map((expense) => expense.id)))}
                className="flex items-center gap-2 rounded-lg py-1 pr-2 text-sm font-semibold active:bg-black/5"
              >
                <Box checked={allSelected} />
                Select all
              </button>
              <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                {selectedExpenses.length} selected · {formatMoney(selectedTotal)}
              </span>
            </div>
            <ul className="divide-y divide-border">
              {unpaid.map((expense) => {
                const checked = selected.has(expense.id)
                return (
                  <li key={expense.id}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggle(expense.id)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg py-1.5 text-left active:bg-black/5",
                        checked && "bg-secondary/60",
                      )}
                    >
                      <Box checked={checked} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm leading-tight">{expense.reason || "No reason"}</span>
                        <span className="block text-[11px] leading-tight text-muted-foreground">
                          {DATE.format(new Date(expense.createdAt))}
                          {expense.paidCents > 0 ? ` · ${formatMoney(expense.paidCents)} already paid` : ""}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-sm font-semibold tabular-nums">{formatMoney(remaining(expense))}</span>
                        <span className="block text-[10px] leading-tight text-muted-foreground">left</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>

            <div className="mt-2 border-t border-border pt-2">
              <label htmlFor="payment-amount" className="text-sm font-medium">
                Amount paid
              </label>
              <div className="mt-1 flex items-center gap-1.5">
                <div className="relative flex-1">
                  <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                  <input
                    id="payment-amount"
                    value={amount}
                    onChange={(event) => {
                      setTouched(true)
                      setAmount(event.target.value)
                    }}
                    inputMode="decimal"
                    placeholder="0.00"
                    aria-invalid={over || undefined}
                    className="h-10 w-full rounded-lg border border-input bg-card pr-2 pl-5.5 text-base tabular-nums outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 aria-invalid:border-destructive"
                  />
                </div>
                {touched && selectedTotal > 0 ? (
                  <button
                    type="button"
                    className="h-10 shrink-0 rounded-lg bg-secondary px-2.5 text-xs font-semibold"
                    onClick={() => {
                      setTouched(false)
                      setAmount(inputFromCents(selectedTotal))
                    }}
                  >
                    Use {formatMoney(selectedTotal)}
                  </button>
                ) : null}
              </div>
              {over ? (
                <p className="mt-1 text-xs font-medium text-destructive" role="alert">
                  That's more than the {formatMoney(selectedTotal)} left on the selected expenses.
                </p>
              ) : parsed !== null && parsed < selectedTotal ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatMoney(selectedTotal - parsed)} will stay owed, marked partially paid.
                </p>
              ) : null}
            </div>
          </>
        )}

        <div className="mt-3 flex gap-2">
          {unpaid.length > 0 ? (
            <button
              type="button"
              disabled={!canApply}
              onClick={apply}
              className="h-11 flex-1 rounded-xl bg-ink text-base font-semibold text-cream disabled:opacity-40"
            >
              Apply payment
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-11 rounded-xl border border-border px-4 text-base font-semibold"
          >
            {unpaid.length > 0 ? "Cancel" : "Close"}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function Box({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-[5px] border-2",
        checked ? "border-ok bg-ok text-white" : "border-foreground/40 bg-card",
      )}
    >
      {checked ? <Check className="size-3" strokeWidth={3} /> : null}
    </span>
  )
}
