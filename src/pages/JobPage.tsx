import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ChevronDown, ChevronUp, EllipsisVertical } from "lucide-react"
import { ActionSheet } from "@/components/ActionSheet"
import { CheckToggle } from "@/components/CheckToggle"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { NotFound } from "@/components/NotFound"
import { Page, PageMain, TopBar } from "@/components/Page"
import { ProgressBar } from "@/components/ProgressBar"
import { StatusPill } from "@/components/StatusPill"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatDue, plural, PRIORITY_LABEL } from "@/lib/format"
import { findJob, jobProgress, listProgress } from "@/lib/progress"
import { loadPrefs, savePrefs } from "@/lib/storage"
import type { Priority, TodoItem, TodoList } from "@/lib/types"
import { cn } from "@/lib/utils"
import { useStore } from "@/store"

export function JobPage() {
  const { jobId = "" } = useParams()
  const { jobs } = useStore()
  const job = findJob(jobs, jobId)
  if (!job) {
    return (
      <NotFound
        title="This job isn't on this phone."
        body="It may have been deleted, or this link is from another browser."
        backTo="/"
        backLabel="Back to jobs"
      />
    )
  }
  return <JobDetail key={job.id} jobId={job.id} />
}

function JobDetail({ jobId }: { jobId: string }) {
  const navigate = useNavigate()
  const store = useStore()
  const job = findJob(store.jobs, jobId)
  const [reorder, setReorder] = useState(false)
  const [hideDone, setHideDone] = useState(() => loadPrefs().hideDone)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [listName, setListName] = useState("")

  useEffect(() => {
    const prefs = loadPrefs()
    savePrefs({ ...prefs, hideDone })
  }, [hideDone])

  if (!job) {
    return (
      <NotFound
        title="This job isn't on this phone."
        body="It may have been deleted, or this link is from another browser."
        backTo="/"
        backLabel="Back to jobs"
      />
    )
  }

  const progress = jobProgress(job)

  function onAddList(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = listName.trim()
    if (!name) return
    store.addList(jobId, name)
    setListName("")
  }

  return (
    <Page>
      <TopBar
        title={job.name}
        backTo="/"
        backLabel="Back to jobs"
        actions={
          <button
            type="button"
            aria-label="Job actions"
            className="inline-flex size-12 items-center justify-center rounded-2xl text-cream active:bg-white/10"
            onClick={() => setMenuOpen(true)}
          >
            <EllipsisVertical className="size-6" />
          </button>
        }
      />
      <PageMain>
        <section className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-base">{job.address || "No address yet"}</p>
              {job.client ? <p className="mt-1 text-base font-medium">{job.client}</p> : null}
              <p className="mt-1 text-sm text-muted-foreground">
                {plural(job.lists.length, "list")} · {plural(progress.open, "open item")}
              </p>
            </div>
            <StatusPill status={job.status} />
          </div>
          <div className="mt-3">
            <ProgressBar progress={progress} />
          </div>
          {progress.total > 0 || job.lists.length > 1 ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={hideDone}
              onClick={() => setHideDone((value) => !value)}
              className={cn(
                "h-12 rounded-xl px-3 text-base font-semibold",
                hideDone ? "bg-ink text-cream" : "bg-secondary text-foreground",
              )}
            >
              {hideDone ? "Done hidden" : "Hide done"}
            </button>
            <button
              type="button"
              aria-pressed={reorder}
              onClick={() => setReorder((value) => !value)}
              className={cn(
                "h-12 rounded-xl px-3 text-base font-semibold",
                reorder ? "bg-ink text-cream" : "bg-secondary text-foreground",
              )}
            >
              {reorder ? "Done moving" : "Reorder"}
            </button>
          </div>
        ) : null}
        </section>

        {job.lists.length === 0 ? (
          <p className="mt-6 text-center text-base text-pretty text-muted-foreground">
            No lists yet. Add one for each trade or phase — demo, electrical, punch.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {job.lists.map((list, index) => (
              <ListCard
                key={list.id}
                jobId={job.id}
                list={list}
                index={index}
                count={job.lists.length}
                reorder={reorder}
                hideDone={hideDone && !reorder}
              />
            ))}
          </div>
        )}

        <form onSubmit={onAddList} className="mt-4 rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
          <Label htmlFor="new-list" className="text-base">
            New list
          </Label>
          <div className="mt-2 flex gap-2">
            <Input
              id="new-list"
              value={listName}
              onChange={(event) => setListName(event.target.value)}
              placeholder="Demo, Electrical, Punch list"
              autoCapitalize="words"
            />
            <Button type="submit" className="h-12 rounded-xl px-4 text-base font-semibold">
              Add
            </Button>
          </div>
        </form>
      </PageMain>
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
        onConfirm={() => {
          store.deleteJob(job.id)
          navigate("/")
        }}
      />
    </Page>
  )
}

function ListCard({
  jobId,
  list,
  index,
  count,
  reorder,
  hideDone,
}: {
  jobId: string
  list: TodoList
  index: number
  count: number
  reorder: boolean
  hideDone: boolean
}) {
  const { addItem, renameList, deleteList, moveList, updateItem, moveItem } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(list.name)
  const [draft, setDraft] = useState("")
  const renameRef = useRef<HTMLInputElement>(null)
  const progress = listProgress(list)
  const visibleItems = hideDone ? list.items.filter((item) => !item.done) : list.items

  useEffect(() => {
    if (renaming) renameRef.current?.focus()
  }, [renaming])

  function saveName(event?: FormEvent) {
    event?.preventDefault()
    const next = name.trim()
    if (!next) {
      setName(list.name)
      setRenaming(false)
      return
    }
    renameList(jobId, list.id, next)
    setRenaming(false)
  }

  return (
    <section className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10">
      <header className="flex items-center gap-1 px-2 py-2">
        {renaming ? (
          <form onSubmit={saveName} className="flex min-w-0 flex-1 gap-2 px-2">
            <input
              ref={renameRef}
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setName(list.name)
                  setRenaming(false)
                }
              }}
              aria-label="List name"
              className="h-12 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-base font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <Button type="submit" className="h-12 rounded-xl px-4 text-base font-semibold">
              Save
            </Button>
          </form>
        ) : (
          <>
            <h2 className="min-w-0 flex-1 truncate px-2 text-lg font-semibold">{list.name}</h2>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-muted-foreground">
              {progress.done}/{progress.total}
            </span>
          </>
        )}
        {reorder ? (
          <div className="flex shrink-0">
            <MoveButton label={`Move ${list.name} up`} disabled={index === 0} onClick={() => moveList(jobId, list.id, -1)}>
              <ChevronUp className="size-5" />
            </MoveButton>
            <MoveButton
              label={`Move ${list.name} down`}
              disabled={index === count - 1}
              onClick={() => moveList(jobId, list.id, 1)}
            >
              <ChevronDown className="size-5" />
            </MoveButton>
          </div>
        ) : (
          <button
            type="button"
            aria-label={`Actions for ${list.name}`}
            className="inline-flex size-12 items-center justify-center rounded-2xl active:bg-black/5"
            onClick={() => setMenuOpen(true)}
          >
            <EllipsisVertical className="size-5" />
          </button>
        )}
      </header>
      {visibleItems.length === 0 ? (
        <p className="border-t border-border px-4 py-4 text-base text-muted-foreground">
          {list.items.length === 0 ? "No items yet." : "Done items are hidden."}
        </p>
      ) : (
        <ul>
          {visibleItems.map((item) => {
            const realIndex = list.items.findIndex((entry) => entry.id === item.id)
            return (
              <li key={item.id} className="flex items-stretch border-t border-border">
                <CheckToggle
                  checked={item.done}
                  label={item.done ? `Mark not done: ${item.title}` : `Mark done: ${item.title}`}
                  onToggle={() => updateItem(jobId, list.id, item.id, { done: !item.done })}
                />
                <Link to={`/jobs/${jobId}/items/${list.id}/${item.id}`} className="flex min-w-0 flex-1 flex-col justify-center py-3 pr-3">
                  <span className={cn("text-base leading-snug font-medium", item.done && "text-muted-foreground line-through")}>
                    {item.title}
                  </span>
                  <ItemMeta item={item} />
                </Link>
                {reorder ? (
                  <div className="flex shrink-0 border-l border-border">
                    <MoveButton
                      label={`Move ${item.title} up`}
                      disabled={realIndex <= 0}
                      onClick={() => moveItem(jobId, list.id, item.id, -1)}
                    >
                      <ChevronUp className="size-5" />
                    </MoveButton>
                    <MoveButton
                      label={`Move ${item.title} down`}
                      disabled={realIndex === list.items.length - 1}
                      onClick={() => moveItem(jobId, list.id, item.id, 1)}
                    >
                      <ChevronDown className="size-5" />
                    </MoveButton>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
      <form
        className="flex gap-2 border-t border-border p-3"
        onSubmit={(event) => {
          event.preventDefault()
          const title = draft.trim()
          if (!title) return
          addItem(jobId, list.id, title)
          setDraft("")
        }}
      >
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Add an item"
          aria-label={`Add an item to ${list.name}`}
          autoCapitalize="sentences"
        />
        <Button type="submit" className="h-12 rounded-xl px-4 text-base font-semibold">
          Add
        </Button>
      </form>
      <ActionSheet
        open={menuOpen}
        onOpenChange={setMenuOpen}
        title={list.name}
        actions={[
          { id: "rename", label: "Rename list", onSelect: () => { setName(list.name); setRenaming(true) } },
          { id: "up", label: "Move up", disabled: index === 0, onSelect: () => moveList(jobId, list.id, -1) },
          { id: "down", label: "Move down", disabled: index === count - 1, onSelect: () => moveList(jobId, list.id, 1) },
          { id: "delete", label: "Delete list", destructive: true, onSelect: () => setConfirmDelete(true) },
        ]}
      />
      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${list.name}?`}
        body="Items and notes in this list will be removed from this phone."
        confirmLabel="Delete list"
        onOpenChange={setConfirmDelete}
        onConfirm={() => deleteList(jobId, list.id)}
      />
    </section>
  )
}

function ItemMeta({ item }: { item: TodoItem }) {
  const bits: { key: string; text: string; className?: string }[] = []
  if (item.dueDate) {
    const due = formatDue(item.dueDate)
    bits.push({
      key: "due",
      text: due.label,
      className: due.overdue && !item.done ? "font-semibold text-[#9f1239]" : undefined,
    })
  }
  if (item.priority) {
    bits.push({ key: "priority", text: PRIORITY_LABEL[item.priority], className: priorityClass(item.priority) })
  }
  if (item.assignee) bits.push({ key: "assignee", text: item.assignee })
  if (item.notes.length > 0) bits.push({ key: "notes", text: plural(item.notes.length, "note") })
  if (bits.length === 0) return null
  return (
    <p className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-sm text-muted-foreground">
      {bits.map((bit) => (
        <span key={bit.key} className={bit.className}>
          {bit.text}
        </span>
      ))}
    </p>
  )
}

function priorityClass(priority: Priority): string {
  if (priority === "high") return "font-semibold text-[#9f1239]"
  if (priority === "medium") return "font-semibold text-hold"
  return "font-semibold text-ok"
}

function MoveButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-12 items-center justify-center rounded-xl text-foreground disabled:text-foreground/35"
    >
      {children}
    </button>
  )
}
