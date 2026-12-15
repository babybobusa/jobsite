import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { missingExamples } from "@/lib/examples"
import {
  addExpense,
  applyPayment,
  addItem,
  addJob,
  addList,
  addNote,
  deleteExpense,
  deleteItem,
  deleteJob,
  deleteList,
  deleteNote,
  moveItem,
  moveList,
  renameList,
  replaceAll,
  setExpensePaid,
  setListDone,
  updateExpense,
  updateItem,
  updateJob,
} from "@/lib/mutate"
import { DATA_KEY, loadData, saveData } from "@/lib/storage"
import type { AppData, ItemPatch, JobInput } from "@/lib/types"
import type { PaymentAllocation } from "@/lib/mutate"
import { normalizeData } from "@/lib/normalize"

interface StoreValue {
  jobs: AppData["jobs"]
  saveError: string | null
  clearSaveError: () => void
  addJob: (input: JobInput) => string
  updateJob: (jobId: string, input: JobInput) => void
  deleteJob: (jobId: string) => void
  addList: (jobId: string, name: string) => void
  renameList: (jobId: string, listId: string, name: string) => void
  deleteList: (jobId: string, listId: string) => void
  moveList: (jobId: string, listId: string, direction: -1 | 1) => void
  setListDone: (jobId: string, listId: string, done: boolean) => void
  addItem: (jobId: string, listId: string, title: string) => void
  updateItem: (jobId: string, listId: string, itemId: string, patch: ItemPatch) => void
  deleteItem: (jobId: string, listId: string, itemId: string) => void
  moveItem: (jobId: string, listId: string, itemId: string, direction: -1 | 1) => void
  addNote: (jobId: string, listId: string, itemId: string, text: string) => void
  deleteNote: (jobId: string, listId: string, itemId: string, noteId: string) => void
  replaceAll: (data: AppData) => void
  addExpense: (jobId: string, amountCents: number, reason: string) => void
  updateExpense: (jobId: string, expenseId: string, amountCents: number, reason: string) => void
  deleteExpense: (jobId: string, expenseId: string) => void
  setExpensePaid: (jobId: string, expenseId: string, paidCents: number) => void
  applyPayment: (jobId: string, allocations: PaymentAllocation[]) => void
  addExamples: () => number
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData())
  const [saveError, setSaveError] = useState<string | null>(null)
  const dataRef = useRef(data)

  const commit = useCallback((next: AppData) => {
    dataRef.current = next
    setSaveError(saveData(next))
    setData(next)
  }, [])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== DATA_KEY || !event.newValue) return
      try {
        const next = normalizeData(JSON.parse(event.newValue) as unknown)
        if (next) {
          dataRef.current = next
          setData(next)
        }
      } catch {
        // Ignore a bad write from another tab.
      }
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const value = useMemo<StoreValue>(
    () => ({
      jobs: data.jobs,
      saveError,
      clearSaveError: () => setSaveError(null),
      addJob: (input) => {
        const result = addJob(dataRef.current, input)
        commit(result.data)
        return result.id
      },
      updateJob: (jobId, input) => commit(updateJob(dataRef.current, jobId, input)),
      deleteJob: (jobId) => commit(deleteJob(dataRef.current, jobId)),
      addList: (jobId, name) => commit(addList(dataRef.current, jobId, name)),
      renameList: (jobId, listId, name) => commit(renameList(dataRef.current, jobId, listId, name)),
      deleteList: (jobId, listId) => commit(deleteList(dataRef.current, jobId, listId)),
      moveList: (jobId, listId, direction) => commit(moveList(dataRef.current, jobId, listId, direction)),
      setListDone: (jobId, listId, done) => commit(setListDone(dataRef.current, jobId, listId, done)),
      addItem: (jobId, listId, title) => commit(addItem(dataRef.current, jobId, listId, title)),
      updateItem: (jobId, listId, itemId, patch) => commit(updateItem(dataRef.current, jobId, listId, itemId, patch)),
      deleteItem: (jobId, listId, itemId) => commit(deleteItem(dataRef.current, jobId, listId, itemId)),
      moveItem: (jobId, listId, itemId, direction) => commit(moveItem(dataRef.current, jobId, listId, itemId, direction)),
      addNote: (jobId, listId, itemId, text) => commit(addNote(dataRef.current, jobId, listId, itemId, text)),
      deleteNote: (jobId, listId, itemId, noteId) => commit(deleteNote(dataRef.current, jobId, listId, itemId, noteId)),
      replaceAll: (next) => commit(replaceAll(next)),
      addExpense: (jobId, amountCents, reason) => commit(addExpense(dataRef.current, jobId, amountCents, reason)),
      updateExpense: (jobId, expenseId, amountCents, reason) =>
        commit(updateExpense(dataRef.current, jobId, expenseId, amountCents, reason)),
      deleteExpense: (jobId, expenseId) => commit(deleteExpense(dataRef.current, jobId, expenseId)),
      setExpensePaid: (jobId, expenseId, paidCents) => commit(setExpensePaid(dataRef.current, jobId, expenseId, paidCents)),
      applyPayment: (jobId, allocations) => commit(applyPayment(dataRef.current, jobId, allocations)),
      addExamples: () => {
        const fresh = missingExamples(dataRef.current.jobs)
        if (fresh.length === 0) return 0
        commit({ ...dataRef.current, jobs: [...fresh, ...dataRef.current.jobs] })
        return fresh.length
      },
    }),
    [commit, data.jobs, saveError],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext)
  if (!value) throw new Error("useStore must be used within StoreProvider")
  return value
}
