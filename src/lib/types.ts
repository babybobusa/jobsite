export type JobStatus = "active" | "on_hold" | "done"
export type Priority = "low" | "medium" | "high"

export interface Note {
  id: string
  text: string
  createdAt: string
}

export interface TodoItem {
  id: string
  title: string
  done: boolean
  notes: Note[]
  dueDate: string | null
  priority: Priority | null
  assignee: string
  createdAt: string
  updatedAt: string
}

export interface TodoList {
  id: string
  name: string
  items: TodoItem[]
  done: boolean
}

export interface ExpensePayment {
  id: string
  amountCents: number
  createdAt: string
}

export interface Expense {
  id: string
  amountCents: number
  reason: string
  createdAt: string
  /** Amount paid toward this expense, in cents. Never more than amountCents. */
  paidCents: number
  payments: ExpensePayment[]
}

export interface Job {
  id: string
  name: string
  address: string
  client: string
  status: JobStatus
  lists: TodoList[]
  expenses: Expense[]
  createdAt: string
  updatedAt: string
}

export interface AppData {
  version: 1
  jobs: Job[]
}

export interface JobInput {
  name: string
  address: string
  client: string
  status: JobStatus
}

export interface ItemPatch {
  title?: string
  done?: boolean
  dueDate?: string | null
  priority?: Priority | null
  assignee?: string
}
