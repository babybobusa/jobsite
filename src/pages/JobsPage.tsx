import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { EllipsisVertical, HardHat, MapPin, Plus, Search, X } from "lucide-react"
import { ActionSheet } from "@/components/ActionSheet"
import { BackupSheet } from "@/components/BackupSheet"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { Page, PageMain, TopBar } from "@/components/Page"
import { ProgressBar } from "@/components/ProgressBar"
import { StatusPill } from "@/components/StatusPill"
import { expenseOwed, expensePaid, expenseTotal, formatMoneyShort, jobCardSummary, plural, statusStripe } from "@/lib/format"
import { jobListProgress, jobProgress } from "@/lib/progress"
import { loadPrefs, savePrefs, type FilterKey, type Prefs, type SortKey } from "@/lib/storage"
import type { Job, JobStatus } from "@/lib/types"
import { cn } from "@/lib/utils"
import { useStore } from "@/store"

const FILTERS: { id: FilterKey; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "on_hold", label: "On hold" },
  { id: "done", label: "Done" },
]

const SORTS: { id: SortKey; label: string }[] = [
  { id: "updated", label: "Recently updated" },
  { id: "name", label: "Name (A–Z)" },
  { id: "nameDesc", label: "Name (Z–A)" },
  { id: "status", label: "Status" },
  { id: "open", label: "Most open items" },
]

const STATUS_ORDER: Record<JobStatus, number> = { active: 0, on_hold: 1, done: 2 }

export function JobsPage() {
  const { jobs } = useStore()
  const [prefs, setPrefs] = useState<Prefs>(() => loadPrefs())
  const [query, setQuery] = useState("")
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    savePrefs(prefs)
  }, [prefs])

  useEffect(() => {
    if (!message) return
    const timeout = window.setTimeout(() => setMessage(null), 3500)
    return () => window.clearTimeout(timeout)
  }, [message])

  const counts = useMemo(() => {
    const tally: Record<FilterKey, number> = { all: jobs.length, active: 0, on_hold: 0, done: 0 }
    for (const job of jobs) tally[job.status] += 1
    return tally
  }, [jobs])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = jobs.filter((job) => {
      if (prefs.filter !== "all" && job.status !== prefs.filter) return false
      if (!needle) return true
      return `${job.name} ${job.address} ${job.client}`.toLowerCase().includes(needle)
    })
    const ranked = filtered.slice()
    ranked.sort((a, b) => compareJobs(a, b, prefs.sort))
    return ranked
  }, [jobs, prefs.filter, prefs.sort, query])

  const openItems = jobs.reduce((sum, job) => sum + jobProgress(job).open, 0)
  const filtering = prefs.filter !== "all" || query.trim().length > 0

  return (
    <Page>
      <div className="sticky top-0 z-30">
      <TopBar
        wide
        sticky={false}
        eyebrow="Jobsite"
        title="Jobs"
        actions={
          <>
            <Link
              to="/jobs/new"
              className="inline-flex h-12 items-center gap-1 rounded-2xl bg-cream px-3 text-base font-semibold text-ink"
            >
              <Plus className="size-5" />
              Add
            </Link>
            <BackupSheet onMessage={setMessage} />
          </>
        }
      />
      <div className="border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto w-full max-w-5xl space-y-2 px-3 py-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, address, or client"
              aria-label="Search jobs"
              className="h-11 w-full rounded-xl border border-input bg-card pr-11 pl-11 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                className="absolute top-0 right-0 inline-flex size-12 items-center justify-center text-muted-foreground"
                onClick={() => setQuery("")}
              >
                <X className="size-5" />
              </button>
            ) : null}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="scroll-row flex min-w-0 flex-1 gap-2 overflow-x-auto">
              {FILTERS.map((filter) => {
                const selected = prefs.filter === filter.id
                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPrefs((current) => ({ ...current, filter: filter.id }))}
                    className={cn(
                      "h-9 shrink-0 rounded-full px-3 text-sm font-semibold",
                      selected ? "bg-ink text-cream" : "bg-card text-foreground ring-1 ring-foreground/10",
                    )}
                  >
                    {filter.label}
                    <span className={cn("ml-1.5 tabular-nums", selected ? "text-cream/70" : "text-muted-foreground")}>
                      {counts[filter.id]}
                    </span>
                  </button>
                )
              })}
            </div>
            <label className="sr-only" htmlFor="job-sort">
              Sort jobs
            </label>
            <select
              id="job-sort"
              value={prefs.sort}
              onChange={(event) => setPrefs((current) => ({ ...current, sort: event.target.value as SortKey }))}
              className="h-9 w-full shrink-0 rounded-xl border border-input bg-card px-3 text-sm font-semibold sm:w-auto"
            >
              {SORTS.map((sort) => (
                <option key={sort.id} value={sort.id}>
                  {sort.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      </div>
      <PageMain wide className="pt-2">
        {message ? (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-2xl bg-ok-soft px-4 py-3 text-base text-ok" role="status">
            <p>{message}</p>
            <button type="button" className="font-semibold underline" onClick={() => setMessage(null)}>
              Dismiss
            </button>
          </div>
        ) : null}
        <InstallHint />
        <p className="mb-2 text-sm font-semibold text-muted-foreground">
          {filtering
            ? `Showing ${plural(visible.length, "job")}`
            : `${plural(jobs.length, "job")} · ${plural(openItems, "open item")}`}
        </p>
        {jobs.length === 0 ? (
          <EmptyJobs onMessage={setMessage} />
        ) : visible.length === 0 ? (
          <div className="rounded-2xl bg-card px-5 py-10 text-center ring-1 ring-foreground/10">
            <p className="text-lg font-semibold">No jobs match that search</p>
            <p className="mt-1 text-base text-muted-foreground">Try a street, a client name, or another status.</p>
            <button
              type="button"
              className="mt-4 h-12 rounded-xl bg-ink px-4 text-base font-semibold text-cream"
              onClick={() => {
                setQuery("")
                setPrefs((current) => ({ ...current, filter: "all" }))
              }}
            >
              Clear search and filter
            </button>
          </div>
        ) : (
          <ul className="grid gap-2 lg:grid-cols-2">
            {visible.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </ul>
        )}
      </PageMain>
    </Page>
  )
}

function compareJobs(a: Job, b: Job, sort: SortKey): number {
  if (sort === "name") return a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
  if (sort === "nameDesc") return b.name.localeCompare(a.name, undefined, { sensitivity: "base" })
  if (sort === "status") {
    const byStatus = STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
    return byStatus || a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
  }
  if (sort === "open") {
    const byOpen = jobProgress(b).open - jobProgress(a).open
    return byOpen || b.updatedAt.localeCompare(a.updatedAt)
  }
  return b.updatedAt.localeCompare(a.updatedAt)
}

function JobCard({ job }: { job: Job }) {
  const { deleteJob } = useStore()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const listProgress = jobListProgress(job)
  const summary = jobCardSummary(job)
  const spent = expenseTotal(job)
  const paidOnJob = expensePaid(job)
  const owedOnJob = expenseOwed(job)

  return (
    <li
      className={cn(
        "relative overflow-hidden rounded-2xl border-l-[6px] bg-card shadow-[0_1px_2px_rgba(26,24,20,0.04),0_10px_28px_rgba(26,24,20,0.05)] ring-1 ring-foreground/10",
        statusStripe(job.status),
      )}
    >
      <Link to={`/jobs/${job.id}`} className="block px-3 py-2.5 active:bg-black/5">
        <div className="flex items-start justify-between gap-2 pr-9">
          <h2 className="text-lg leading-tight font-semibold tracking-tight">{job.name}</h2>
          <StatusPill status={job.status} />
        </div>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
          <MapPin className="mt-0.5 size-3.5 shrink-0" />
          <span>{job.address || "No address yet"}</span>
        </p>
        {job.client ? (
          <p className="mt-0.5 flex items-start gap-1.5 text-sm">
            <span className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{job.client}</span>
          </p>
        ) : null}
        <div className="mt-1.5">
          <div className="flex items-baseline gap-2">
            <p className="min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground">{summary}</p>
            {spent > 0 ? (
              <span
                className="shrink-0 text-xs font-semibold tabular-nums"
                aria-label={`Expenses ${formatMoneyShort(spent)}${paidOnJob > 0 ? `, owed ${formatMoneyShort(owedOnJob)}` : ""}`}
              >
                {formatMoneyShort(spent)}
                {paidOnJob > 0 ? <span className="font-medium text-muted-foreground"> · owed {formatMoneyShort(owedOnJob)}</span> : null}
              </span>
            ) : null}
          </div>
          {listProgress.total > 0 ? (
            <div className="mt-1">
              <ProgressBar progress={listProgress} />
            </div>
          ) : null}
        </div>
      </Link>
      <button
        type="button"
        aria-label={`Actions for ${job.name}`}
        className="absolute top-0.5 right-0.5 inline-flex size-10 items-center justify-center rounded-xl active:bg-black/5"
        onClick={() => setMenuOpen(true)}
      >
        <EllipsisVertical className="size-5" />
      </button>
      <ActionSheet
        open={menuOpen}
        onOpenChange={setMenuOpen}
        title={job.name}
        actions={[
          { id: "edit", label: "Edit job", onSelect: () => navigate(`/jobs/${job.id}/edit`) },
          { id: "delete", label: "Delete job", destructive: true, onSelect: () => setConfirmDelete(true) },
        ]}
      />
      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${job.name}?`}
        body="The lists, items, and notes on this job will be removed from this phone. Export a backup first if you might need them."
        confirmLabel="Delete job"
        onOpenChange={setConfirmDelete}
        onConfirm={() => deleteJob(job.id)}
      />
    </li>
  )
}

function EmptyJobs({ onMessage }: { onMessage: (message: string) => void }) {
  const { addExamples } = useStore()
  return (
    <div className="rounded-3xl bg-card px-5 py-10 text-center ring-1 ring-foreground/10">
      <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-ink text-cream">
        <HardHat className="size-8" />
      </div>
      <h2 className="mt-4 text-2xl font-semibold tracking-tight">No jobs yet</h2>
      <p className="mx-auto mt-2 max-w-sm text-base text-pretty text-muted-foreground">
        Each job is a site. Add the address, then split the work into lists — demo, electrical, punch.
      </p>
      <div className="mt-6 flex flex-col gap-2">
        <Link to="/jobs/new" className="inline-flex h-12 items-center justify-center rounded-xl bg-ink px-4 text-base font-semibold text-cream">
          Add a job
        </Link>
        <button
          type="button"
          className="inline-flex h-12 items-center justify-center rounded-xl bg-secondary px-4 text-base font-semibold"
          onClick={() => {
            const added = addExamples()
            onMessage(added === 0 ? "Example jobs are already on this phone." : `Added ${plural(added, "example job")}.`)
          }}
        >
          Load example jobs
        </button>
      </div>
    </div>
  )
}

function InstallHint() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(() => localStorage.getItem("jobsite.installDismissed") === "1")

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as BeforeInstallPromptEvent)
    }
    window.addEventListener("beforeinstallprompt", onPrompt)
    return () => window.removeEventListener("beforeinstallprompt", onPrompt)
  }, [])

  if (dismissed || !promptEvent || isStandalone()) return null

  return (
    <div className="mb-3 rounded-2xl bg-ink px-3 py-3 text-cream">
      <p className="text-base font-semibold">Install Jobsite</p>
      <p className="mt-1 text-sm leading-relaxed text-cream/75">
        Add it to your home screen so it opens like an app and keeps working offline.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          className="h-12 flex-1 rounded-xl bg-safety text-base font-semibold text-white"
          onClick={() => {
            void promptEvent.prompt()
            void promptEvent.userChoice.then(() => setPromptEvent(null))
          }}
        >
          Install
        </button>
        <button
          type="button"
          className="h-12 rounded-xl px-4 text-base font-semibold text-cream"
          onClick={() => {
            localStorage.setItem("jobsite.installDismissed", "1")
            setDismissed(true)
          }}
        >
          Not now
        </button>
      </div>
    </div>
  )
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true
}
