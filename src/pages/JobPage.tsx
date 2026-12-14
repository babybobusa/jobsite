import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ChevronDown, ChevronUp, EllipsisVertical, Plus } from "lucide-react"
import { ActionSheet } from "@/components/ActionSheet"
import { CheckToggle } from "@/components/CheckToggle"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { ExpensesCard } from "@/components/ExpensesCard"
import { NotFound } from "@/components/NotFound"
import { Page, PageMain, TopBar } from "@/components/Page"
import { StatusPill } from "@/components/StatusPill"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { formatDue, plural, PRIORITY_LABEL } from "@/lib/format"
import { findJob, isListDone, jobProgress, listProgress } from "@/lib/progress"
import { loadPrefs, savePrefs } from "@/lib/storage"
import type { Job, Priority, TodoItem, TodoList } from "@/lib/types"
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
  const [addOpen, setAddOpen] = useState(false)
  const [addListId, setAddListId] = useState<string | null>(null)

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
  const showReorder = progress.total > 0 || job.lists.length > 1

  function preferredListId(requested?: string | null): string | null {
    const lists = findJob(store.jobs, jobId)?.lists ?? []
    if (requested && lists.some((list) => list.id === requested)) return requested
    const last = loadPrefs().lastListByJob[jobId]
    if (last && lists.some((list) => list.id === last)) return last
    return lists[0]?.id ?? null
  }

  function openAdd(listId?: string) {
    setAddListId(preferredListId(listId))
    setAddOpen(true)
  }

  function rememberList(listId: string) {
    const prefs = loadPrefs()
    savePrefs({ ...prefs, lastListByJob: { ...prefs.lastListByJob, [jobId]: listId } })
  }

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
      <PageMain className="pt-2">
        <section className="rounded-2xl bg-card px-2.5 py-2 ring-1 ring-foreground/10">
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-sm leading-tight font-medium">{job.address || "No address yet"}</p>
            <StatusPill status={job.status} />
            {progress.total > 0 || job.lists.length > 0 ? (
              <button
                type="button"
                aria-pressed={hideDone}
                onClick={() => setHideDone((value) => !value)}
                className={cn(
                  "inline-flex h-7 shrink-0 items-center rounded-full px-2.5 text-xs font-semibold",
                  hideDone ? "bg-ink text-cream" : "bg-secondary text-foreground ring-1 ring-foreground/10",
                )}
              >
                {hideDone ? "Done hidden" : "Hide done"}
              </button>
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-xs leading-tight text-muted-foreground">
            {[job.client, plural(job.lists.length, "list"), plural(progress.open, "open item")].filter(Boolean).join(" · ")}
          </p>
          {progress.total > 0 ? (
            <div className="mt-1.5 flex items-center gap-2 text-[11px] font-semibold tabular-nums">
              <span className="shrink-0">
                {progress.done}/{progress.total} done
              </span>
              <div
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10"
                role="progressbar"
                aria-valuenow={progress.done}
                aria-valuemin={0}
                aria-valuemax={progress.total}
                aria-label={`${progress.done} of ${progress.total} done`}
              >
                <div
                  className={cn("h-full rounded-full", progress.open === 0 ? "bg-ok" : "bg-safety")}
                  style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
                />
              </div>
              <span className="shrink-0 text-muted-foreground">{progress.open === 0 ? "All done" : `${progress.open} open`}</span>
            </div>
          ) : null}
          {job.lists.length > 0 ? (
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {showReorder ? (
                <button
                  type="button"
                  aria-pressed={reorder}
                  onClick={() => setReorder((value) => !value)}
                  className={cn(
                    "col-span-1 h-9 rounded-xl px-2 text-sm font-semibold",
                    reorder ? "bg-ink text-cream" : "bg-secondary text-foreground",
                  )}
                >
                  {reorder ? "Done moving" : "Reorder"}
                </button>
              ) : (
                <span className="col-span-1" />
              )}
              <button
                type="button"
                onClick={() => openAdd()}
                className="col-span-2 h-9 rounded-xl bg-ink px-3 text-sm font-semibold text-cream active:bg-ink/90"
              >
                Add item
              </button>
            </div>
          ) : null}
        </section>

        <ExpensesCard job={job} />

        {job.lists.length === 0 ? (
          <p className="mt-4 text-center text-sm text-pretty text-muted-foreground">
            No lists yet. Add one for each trade or phase — demo, electrical, punch.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {job.lists
              .map((list, index) => ({ list, index }))
              .filter(({ list }) => !(hideDone && !reorder && isListDone(list)))
              .map(({ list, index }) => (
                <ListCard
                  key={list.id}
                  jobId={job.id}
                  list={list}
                  index={index}
                  count={job.lists.length}
                  reorder={reorder}
                  hideDone={hideDone && !reorder}
                  onAddItem={() => openAdd(list.id)}
                />
              ))}
            {hideDone && !reorder && job.lists.every((list) => isListDone(list)) ? (
              <p className="text-center text-sm text-muted-foreground">Done lists are hidden.</p>
            ) : null}
          </div>
        )}

        <form onSubmit={onAddList} className="mt-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/10">
          <Label htmlFor="new-list" className="text-sm">
            New list
          </Label>
          <div className="mt-1.5 flex gap-2">
            <Input
              id="new-list"
              value={listName}
              onChange={(event) => setListName(event.target.value)}
              placeholder="Demo, Electrical, Punch list"
              autoCapitalize="words"
              className="h-11"
            />
            <Button type="submit" className="h-11 rounded-xl px-4 text-sm font-semibold">
              Add
            </Button>
          </div>
        </form>
      </PageMain>
      <AddItemSheet
        open={addOpen}
        job={job}
        listId={addListId}
        onOpenChange={setAddOpen}
        onListChange={setAddListId}
        onAdd={(listId, title) => {
          store.addItem(jobId, listId, title)
          rememberList(listId)
        }}
      />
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

function AddItemSheet({
  open,
  job,
  listId,
  onOpenChange,
  onListChange,
  onAdd,
}: {
  open: boolean
  job: Job
  listId: string | null
  onOpenChange: (open: boolean) => void
  onListChange: (listId: string) => void
  onAdd: (listId: string, title: string) => void
}) {
  const [title, setTitle] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const selected = listId && job.lists.some((list) => list.id === listId) ? listId : job.lists[0]?.id ?? ""

  useEffect(() => {
    if (!open) return
    setTitle("")
    const focus = window.setTimeout(() => inputRef.current?.focus(), 40)
    return () => window.clearTimeout(focus)
  }, [open, selected])

  function submit(event: FormEvent) {
    event.preventDefault()
    const next = title.trim()
    if (!next || !selected) return
    onAdd(selected, next)
    setTitle("")
    inputRef.current?.focus()
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="mx-auto w-full max-w-lg gap-0 rounded-t-3xl px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="px-0 pb-2 text-left">
          <SheetTitle className="text-lg">Add an item</SheetTitle>
          <SheetDescription className="text-sm">
            Add several in a row. The list stays open until you close it.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="flex flex-col gap-2 pb-2">
          {job.lists.length > 1 ? (
            <>
              <Label htmlFor="add-item-list" className="text-sm">
                List
              </Label>
              <select
                id="add-item-list"
                value={selected}
                onChange={(event) => onListChange(event.target.value)}
                className="h-11 w-full rounded-xl border border-input bg-card px-3 text-base font-semibold"
              >
                {job.lists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))}
              </select>
            </>
          ) : job.lists[0] ? (
            <p className="text-sm font-medium text-muted-foreground">Adding to {job.lists[0].name}</p>
          ) : (
            <p className="text-sm text-muted-foreground">Add a list first.</p>
          )}
          <Label htmlFor="add-item-title" className="text-sm">
            Item
          </Label>
          <Input
            ref={inputRef}
            id="add-item-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What needs doing?"
            autoCapitalize="sentences"
            enterKeyHint="done"
            className="h-11"
          />
          <div className="mt-1 flex gap-2">
            <Button type="submit" className="h-11 flex-1 rounded-xl text-base font-semibold" disabled={!selected}>
              Add
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-xl px-4 text-base font-semibold"
              onClick={() => onOpenChange(false)}
            >
              Done
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}

function ListCard({
  jobId,
  list,
  index,
  count,
  reorder,
  hideDone,
  onAddItem,
}: {
  jobId: string
  list: TodoList
  index: number
  count: number
  reorder: boolean
  hideDone: boolean
  onAddItem: () => void
}) {
  const { renameList, deleteList, moveList, setListDone, updateItem, moveItem } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(list.name)
  const renameRef = useRef<HTMLInputElement>(null)
  const progress = listProgress(list)
  const listDone = isListDone(list)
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
    <section className={cn("overflow-hidden rounded-xl ring-1 ring-foreground/10", listDone ? "bg-[#d8f3e4]" : "bg-card")}>
      <header className="flex min-w-0 items-center gap-0.5 px-1 py-0.5">
        {renaming ? (
          <form onSubmit={saveName} className="flex min-w-0 flex-1 gap-2 px-1 py-1">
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
              className="h-10 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <Button type="submit" className="h-10 rounded-xl px-3 text-sm font-semibold">
              Save
            </Button>
          </form>
        ) : (
          <>
            <h2 className={cn("min-w-0 flex-1 truncate px-1 text-sm font-semibold", listDone && "text-[#145c3e]")}>
              {list.name}
            </h2>
            <span className={cn("shrink-0 text-xs font-semibold tabular-nums", listDone ? "text-[#3b6b54]" : "text-muted-foreground")}>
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
        ) : renaming ? null : (
          <>
            <button
              type="button"
              aria-label={`Add an item to ${list.name}`}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg active:bg-black/5"
              onClick={onAddItem}
            >
              <Plus className="size-4" strokeWidth={2.5} />
            </button>
            <button
              type="button"
              aria-label={`Actions for ${list.name}`}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg active:bg-black/5"
              onClick={() => setMenuOpen(true)}
            >
              <EllipsisVertical className="size-4" />
            </button>
          </>
        )}
        {renaming ? null : (
          <CheckToggle
            checked={listDone}
            label={listDone ? `Mark ${list.name} not done` : `Mark ${list.name} done`}
            onToggle={() => setListDone(jobId, list.id, !listDone)}
            className="size-8 shrink-0"
          />
        )}
      </header>
      {visibleItems.length === 0 ? (
        <p className="border-t border-border px-3 py-2 text-sm text-muted-foreground">
          {list.items.length === 0 ? "No items yet." : "Done items are hidden."}
        </p>
      ) : (
        <ul>
          {visibleItems.map((item) => {
            const realIndex = list.items.findIndex((entry) => entry.id === item.id)
            return (
              <li
                key={item.id}
                className={cn(
                  "flex items-stretch border-t border-border",
                  item.done ? "bg-[#d8f3e4]" : "bg-card",
                )}
              >
                <CheckToggle
                  checked={item.done}
                  label={item.done ? `Mark not done: ${item.title}` : `Mark done: ${item.title}`}
                  onToggle={() => updateItem(jobId, list.id, item.id, { done: !item.done })}
                />
                <Link
                  to={`/jobs/${jobId}/items/${list.id}/${item.id}`}
                  className="flex min-w-0 flex-1 flex-col justify-center py-1.5 pr-2"
                >
                  <span className={cn("text-sm leading-snug font-medium", item.done && "text-[#145c3e]")}>
                    {item.title}
                  </span>
                  <ItemMeta item={item} done={item.done} />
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
      <ActionSheet
        open={menuOpen}
        onOpenChange={setMenuOpen}
        title={list.name}
        actions={[
          { id: "add", label: "Add item", onSelect: onAddItem },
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

function ItemMeta({ item, done = false }: { item: TodoItem; done?: boolean }) {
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
    <p className={cn("mt-0 flex flex-wrap gap-x-2 gap-y-0 text-[11px] leading-tight", done ? "text-[#3b6b54]" : "text-muted-foreground")}>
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
      className="inline-flex size-10 items-center justify-center rounded-xl text-foreground disabled:text-foreground/35"
    >
      {children}
    </button>
  )
}
