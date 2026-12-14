import { normalizeData } from "@/lib/normalize"
import type { AppData, JobStatus } from "@/lib/types"

export const DATA_KEY = "jobsite.v1"
const PREFS_KEY = "jobsite.prefs"

export type SortKey = "updated" | "name" | "nameDesc" | "status" | "open"
export type FilterKey = "all" | JobStatus

export interface Prefs {
  sort: SortKey
  filter: FilterKey
  hideDone: boolean
  lastListByJob: Record<string, string>
  expensesOpen: boolean
}

const DEFAULT_PREFS: Prefs = {
  sort: "updated",
  filter: "all",
  hideDone: false,
  lastListByJob: {},
  expensesOpen: false,
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(DATA_KEY)
    if (!raw) return { version: 1, jobs: [] }
    return normalizeData(JSON.parse(raw) as unknown) ?? { version: 1, jobs: [] }
  } catch {
    return { version: 1, jobs: [] }
  }
}

export function saveData(data: AppData): string | null {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data))
    return null
  } catch {
    return "Couldn't save on this phone. Export a backup before you continue."
  }
}


function readLastListByJob(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  const next: Record<string, string> = {}
  for (const [jobId, listId] of Object.entries(value as Record<string, unknown>)) {
    if (typeof listId === "string" && listId) next[jobId] = listId
  }
  return next
}

export function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_PREFS
    const parsed = JSON.parse(raw) as Partial<Prefs>
    const sort: SortKey =
      parsed.sort === "name" ||
      parsed.sort === "nameDesc" ||
      parsed.sort === "status" ||
      parsed.sort === "open" ||
      parsed.sort === "updated"
        ? parsed.sort
        : DEFAULT_PREFS.sort
    const filter: FilterKey =
      parsed.filter === "active" || parsed.filter === "on_hold" || parsed.filter === "done" || parsed.filter === "all"
        ? parsed.filter
        : DEFAULT_PREFS.filter
    return { sort, filter, hideDone: parsed.hideDone === true, lastListByJob: readLastListByJob(parsed.lastListByJob), expensesOpen: parsed.expensesOpen === true }
  } catch {
    return DEFAULT_PREFS
  }
}

export function savePrefs(prefs: Prefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Preferences are optional. Job data has its own save error.
  }
}
