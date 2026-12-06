import type { Job, TodoItem, TodoList } from "@/lib/types"

export interface Progress {
  done: number
  total: number
  open: number
}

export function itemListProgress(items: TodoItem[]): Progress {
  const total = items.length
  const done = items.reduce((sum, item) => sum + (item.done ? 1 : 0), 0)
  return { done, total, open: total - done }
}

export function listProgress(list: TodoList): Progress {
  return itemListProgress(list.items)
}

export function isListDone(list: TodoList): boolean {
  if (list.done) return true
  return list.items.length > 0 && list.items.every((item) => item.done)
}

export function jobProgress(job: Job): Progress {
  return itemListProgress(job.lists.flatMap((list) => list.items))
}

export function jobListProgress(job: Job): Progress {
  const total = job.lists.length
  const done = job.lists.filter((list) => isListDone(list)).length
  return { done, total, open: total - done }
}

export function findJob(jobs: Job[], jobId: string): Job | undefined {
  return jobs.find((job) => job.id === jobId)
}

export function findList(job: Job, listId: string): TodoList | undefined {
  return job.lists.find((list) => list.id === listId)
}

export function findItem(list: TodoList, itemId: string): TodoItem | undefined {
  return list.items.find((item) => item.id === itemId)
}
