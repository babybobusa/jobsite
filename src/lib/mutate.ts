import type { AppData, Expense, ExpensePayment, ItemPatch, Job, JobInput, TodoItem, TodoList } from "@/lib/types"

function stamp(now?: string): string {
  return now ?? new Date().toISOString()
}

function touch(job: Job, now: string): Job {
  return { ...job, updatedAt: now }
}

function moveItemInArray<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction
  if (index < 0 || target < 0 || target >= items.length) return items
  const copy = items.slice()
  const [item] = copy.splice(index, 1)
  copy.splice(target, 0, item as T)
  return copy
}

function withJob(data: AppData, jobId: string, update: (job: Job) => Job): AppData {
  let changed = false
  const jobs = data.jobs.map((job) => {
    if (job.id !== jobId) return job
    const next = update(job)
    if (next !== job) changed = true
    return next
  })
  return changed ? { ...data, jobs } : data
}

function withList(job: Job, listId: string, update: (list: TodoList) => TodoList): Job {
  let changed = false
  const lists = job.lists.map((list) => {
    if (list.id !== listId) return list
    const next = update(list)
    if (next !== list) changed = true
    return next
  })
  return changed ? { ...job, lists } : job
}

export function addJob(data: AppData, input: JobInput, now = stamp()): { data: AppData; id: string } {
  const name = input.name.trim() || input.address.trim()
  const id = crypto.randomUUID()
  const job: Job = {
    id,
    name,
    address: input.address.trim(),
    client: input.client.trim(),
    status: input.status,
    lists: [],
    expenses: [],
    createdAt: now,
    updatedAt: now,
  }
  return { data: { ...data, jobs: [job, ...data.jobs] }, id }
}

export function updateJob(data: AppData, jobId: string, input: JobInput, now = stamp()): AppData {
  const name = input.name.trim() || input.address.trim()
  if (!name) return data
  return withJob(data, jobId, (job) =>
    touch(
      {
        ...job,
        name,
        address: input.address.trim(),
        client: input.client.trim(),
        status: input.status,
      },
      now,
    ),
  )
}

export function deleteJob(data: AppData, jobId: string): AppData {
  const jobs = data.jobs.filter((job) => job.id !== jobId)
  return jobs.length === data.jobs.length ? data : { ...data, jobs }
}

export function addList(data: AppData, jobId: string, name: string, now = stamp()): AppData {
  const trimmed = name.trim()
  if (!trimmed) return data
  return withJob(data, jobId, (job) =>
    touch(
      {
        ...job,
        lists: [...job.lists, { id: crypto.randomUUID(), name: trimmed, items: [], done: false }],
      },
      now,
    ),
  )
}

export function renameList(data: AppData, jobId: string, listId: string, name: string, now = stamp()): AppData {
  const trimmed = name.trim()
  if (!trimmed) return data
  return withJob(data, jobId, (job) =>
    touch(
      withList(job, listId, (list) => (list.name === trimmed ? list : { ...list, name: trimmed })),
      now,
    ),
  )
}

export function deleteList(data: AppData, jobId: string, listId: string, now = stamp()): AppData {
  return withJob(data, jobId, (job) => {
    const lists = job.lists.filter((list) => list.id !== listId)
    return lists.length === job.lists.length ? job : touch({ ...job, lists }, now)
  })
}

export function moveList(data: AppData, jobId: string, listId: string, direction: -1 | 1, now = stamp()): AppData {
  return withJob(data, jobId, (job) => {
    const index = job.lists.findIndex((list) => list.id === listId)
    const lists = moveItemInArray(job.lists, index, direction)
    return lists === job.lists ? job : touch({ ...job, lists }, now)
  })
}

export function setListDone(data: AppData, jobId: string, listId: string, done: boolean, now = stamp()): AppData {
  return withJob(data, jobId, (job) =>
    touch(
      withList(job, listId, (list) => ({
        ...list,
        done,
        items: list.items.map((item) => (item.done === done ? item : { ...item, done, updatedAt: now })),
      })),
      now,
    ),
  )
}

export function addItem(data: AppData, jobId: string, listId: string, title: string, now = stamp()): AppData {
  const trimmed = title.trim()
  if (!trimmed) return data
  const item: TodoItem = {
    id: crypto.randomUUID(),
    title: trimmed,
    done: false,
    notes: [],
    dueDate: null,
    priority: null,
    assignee: "",
    createdAt: now,
    updatedAt: now,
  }
  return withJob(data, jobId, (job) =>
    touch(
      withList(job, listId, (list) => ({ ...list, done: false, items: [...list.items, item] })),
      now,
    ),
  )
}

export function updateItem(
  data: AppData,
  jobId: string,
  listId: string,
  itemId: string,
  patch: ItemPatch,
  now = stamp(),
): AppData {
  return withJob(data, jobId, (job) =>
    touch(
      withList(job, listId, (list) => {
        const items = list.items.map((item) => {
          if (item.id !== itemId) return item
          const title = patch.title === undefined ? item.title : patch.title.trim()
          if (!title) return item
          return {
            ...item,
            title,
            done: patch.done ?? item.done,
            dueDate: patch.dueDate === undefined ? item.dueDate : patch.dueDate,
            priority: patch.priority === undefined ? item.priority : patch.priority,
            assignee: patch.assignee === undefined ? item.assignee : patch.assignee.trim(),
            updatedAt: now,
          }
        })
        return {
          ...list,
          items,
          done: patch.done === false ? false : list.done,
        }
      }),
      now,
    ),
  )
}

export function deleteItem(data: AppData, jobId: string, listId: string, itemId: string, now = stamp()): AppData {
  return withJob(data, jobId, (job) =>
    touch(
      withList(job, listId, (list) => ({
        ...list,
        items: list.items.filter((item) => item.id !== itemId),
      })),
      now,
    ),
  )
}

export function moveItem(
  data: AppData,
  jobId: string,
  listId: string,
  itemId: string,
  direction: -1 | 1,
  now = stamp(),
): AppData {
  return withJob(data, jobId, (job) => {
    const list = job.lists.find((entry) => entry.id === listId)
    if (!list) return job
    const index = list.items.findIndex((item) => item.id === itemId)
    const items = moveItemInArray(list.items, index, direction)
    if (items === list.items) return job
    return touch(
      withList(job, listId, (current) => ({ ...current, items })),
      now,
    )
  })
}

export function addNote(
  data: AppData,
  jobId: string,
  listId: string,
  itemId: string,
  text: string,
  now = stamp(),
): AppData {
  const trimmed = text.trim()
  if (!trimmed) return data
  return withJob(data, jobId, (job) =>
    touch(
      withList(job, listId, (list) => ({
        ...list,
        items: list.items.map((item) => {
          if (item.id !== itemId) return item
          return {
            ...item,
            updatedAt: now,
            notes: [...item.notes, { id: crypto.randomUUID(), text: trimmed, createdAt: now }],
          }
        }),
      })),
      now,
    ),
  )
}

export function deleteNote(
  data: AppData,
  jobId: string,
  listId: string,
  itemId: string,
  noteId: string,
  now = stamp(),
): AppData {
  return withJob(data, jobId, (job) =>
    touch(
      withList(job, listId, (list) => ({
        ...list,
        items: list.items.map((item) => {
          if (item.id !== itemId) return item
          return {
            ...item,
            updatedAt: now,
            notes: item.notes.filter((note) => note.id !== noteId),
          }
        }),
      })),
      now,
    ),
  )
}

export function replaceAll(data: AppData): AppData {
  return { version: 1, jobs: data.jobs }
}

export function addExpense(data: AppData, jobId: string, amountCents: number, reason: string, now = stamp()): AppData {
  if (!Number.isFinite(amountCents) || amountCents <= 0) return data
  const expense: Expense = { id: crypto.randomUUID(), amountCents: Math.round(amountCents), reason: reason.trim(), createdAt: now, paidCents: 0, payments: [] }
  return withJob(data, jobId, (job) => touch({ ...job, expenses: [...job.expenses, expense] }, now))
}

export function updateExpense(
  data: AppData,
  jobId: string,
  expenseId: string,
  amountCents: number,
  reason: string,
  now = stamp(),
): AppData {
  if (!Number.isFinite(amountCents) || amountCents <= 0) return data
  return withJob(data, jobId, (job) =>
    touch(
      {
        ...job,
        expenses: job.expenses.map((expense) =>
          expense.id === expenseId
              ? {
                  ...expense,
                  amountCents: Math.round(amountCents),
                  reason: reason.trim(),
                  // A smaller amount can't have more paid on it than it costs.
                  paidCents: Math.min(expense.paidCents, Math.round(amountCents)),
                }
              : expense,
        ),
      },
      now,
    ),
  )
}

export function deleteExpense(data: AppData, jobId: string, expenseId: string, now = stamp()): AppData {
  return withJob(data, jobId, (job) => {
    const expenses = job.expenses.filter((expense) => expense.id !== expenseId)
    return expenses.length === job.expenses.length ? job : touch({ ...job, expenses }, now)
  })
}

function clampPaid(cents: number, amountCents: number): number {
  return Math.min(amountCents, Math.max(0, Math.round(cents)))
}

/** Set how much has been paid on one expense. Raising it records a payment; lowering or clearing it records an adjustment. */
export function setExpensePaid(data: AppData, jobId: string, expenseId: string, paidCents: number, now = stamp()): AppData {
  if (!Number.isFinite(paidCents)) return data
  return withJob(data, jobId, (job) =>
    touch(
      {
        ...job,
        expenses: job.expenses.map((expense) => {
          if (expense.id !== expenseId) return expense
          const next = clampPaid(paidCents, expense.amountCents)
          if (next === expense.paidCents) return expense
          const entry: ExpensePayment = { id: crypto.randomUUID(), amountCents: next - expense.paidCents, createdAt: now }
          return { ...expense, paidCents: next, payments: [...expense.payments, entry] }
        }),
      },
      now,
    ),
  )
}

export interface PaymentAllocation {
  expenseId: string
  amountCents: number
}

/** Apply a payment to the given expenses, oldest first, paying each off before moving on. */
export function applyPayment(data: AppData, jobId: string, allocations: PaymentAllocation[], now = stamp()): AppData {
  const byId = new Map(allocations.filter((a) => a.amountCents > 0).map((a) => [a.expenseId, a.amountCents]))
  if (byId.size === 0) return data
  return withJob(data, jobId, (job) =>
    touch(
      {
        ...job,
        expenses: job.expenses.map((expense) => {
          const pay = byId.get(expense.id)
          if (!pay) return expense
          const next = clampPaid(expense.paidCents + pay, expense.amountCents)
          const applied = next - expense.paidCents
          if (applied <= 0) return expense
          const entry: ExpensePayment = { id: crypto.randomUUID(), amountCents: applied, createdAt: now }
          return { ...expense, paidCents: next, payments: [...expense.payments, entry] }
        }),
      },
      now,
    ),
  )
}
