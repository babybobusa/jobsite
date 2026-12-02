import { useEffect, useRef, useState, type FormEvent } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { ChevronDown, ChevronUp, Trash } from "lucide-react"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { NotFound } from "@/components/NotFound"
import { Page, PageMain, TopBar } from "@/components/Page"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatNoteStamp } from "@/lib/format"
import { findItem, findJob, findList } from "@/lib/progress"
import type { Priority, TodoItem } from "@/lib/types"
import { cn } from "@/lib/utils"
import { useStore } from "@/store"

const PRIORITIES: { id: Priority | "none"; label: string }[] = [
  { id: "none", label: "None" },
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
]

export function ItemPage() {
  const { jobId = "", listId = "", itemId = "" } = useParams()
  const { jobs } = useStore()
  const job = findJob(jobs, jobId)
  const list = job ? findList(job, listId) : undefined
  const item = list ? findItem(list, itemId) : undefined
  if (!job || !list || !item) {
    return (
      <NotFound
        title="This item isn't on this phone."
        body="It may have been deleted, or this link is from another browser."
        backTo={job ? `/jobs/${job.id}` : "/"}
        backLabel={job ? `Back to ${job.name}` : "Back to jobs"}
      />
    )
  }
  return <ItemEditor key={item.id} jobId={job.id} jobName={job.name} listId={list.id} listName={list.name} item={item} />
}

function ItemEditor({
  jobId,
  jobName,
  listId,
  listName,
  item,
}: {
  jobId: string
  jobName: string
  listId: string
  listName: string
  item: TodoItem
}) {
  const navigate = useNavigate()
  const { jobs, updateItem, deleteItem, moveItem, addNote, deleteNote } = useStore()
  const job = findJob(jobs, jobId)
  const list = job ? findList(job, listId) : undefined
  const current = list ? findItem(list, item.id) ?? item : item
  const [title, setTitle] = useState(item.title)
  const [assignee, setAssignee] = useState(item.assignee)
  const [note, setNote] = useState("")
  const [confirmItem, setConfirmItem] = useState(false)
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null)
  const titleRef = useRef(title)
  const assigneeRef = useRef(assignee)
  const savedTitle = useRef(item.title)
  const savedAssignee = useRef(item.assignee)
  const updateRef = useRef(updateItem)
  const persistRef = useRef<() => void>(() => {})

  function persist() {
    const nextTitle = titleRef.current.trim()
    if (nextTitle && nextTitle !== savedTitle.current) {
      updateRef.current(jobId, listId, item.id, { title: nextTitle })
      savedTitle.current = nextTitle
    }
    const nextAssignee = assigneeRef.current.trim()
    if (nextAssignee !== savedAssignee.current) {
      updateRef.current(jobId, listId, item.id, { assignee: nextAssignee })
      savedAssignee.current = nextAssignee
    }
  }

  function onBlurTitle() {
    if (!titleRef.current.trim()) setTitle(savedTitle.current)
    else persist()
  }

  useEffect(() => {
    titleRef.current = title
    assigneeRef.current = assignee
    updateRef.current = updateItem
    persistRef.current = persist
  })

  useEffect(() => {
    return () => persistRef.current()
  }, [])

  const index = list?.items.findIndex((entry) => entry.id === item.id) ?? -1
  const count = list?.items.length ?? 0

  function onAddNote(event: FormEvent) {
    event.preventDefault()
    const text = note.trim()
    if (!text) return
    persist()
    addNote(jobId, listId, item.id, text)
    setNote("")
  }

  return (
    <Page>
      <TopBar
        title={title.trim() || "Item"}
        subtitle={`${listName} · ${jobName}`}
        backTo={`/jobs/${jobId}`}
        backLabel={`Back to ${jobName}`}
      />
      <PageMain>
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="item-title" className="text-base">
              Item
            </Label>
            <Input
              id="item-title"
              value={title}
              onChange={(event) => {
                titleRef.current = event.target.value
                setTitle(event.target.value)
              }}
              onBlur={onBlurTitle}
              autoCapitalize="sentences"
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            className="h-12 w-full rounded-xl text-base font-semibold"
            onClick={() => {
              persist()
              updateItem(jobId, listId, item.id, { done: !current.done })
            }}
          >
            {current.done ? "Mark not done" : "Mark done"}
          </Button>
          <div className="space-y-2">
            <Label htmlFor="item-due" className="text-base">
              Due date
            </Label>
            <div className="flex gap-2">
              <Input
                id="item-due"
                type="date"
                value={current.dueDate ?? ""}
                onChange={(event) => updateItem(jobId, listId, item.id, { dueDate: event.target.value || null })}
              />
              {current.dueDate ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 rounded-xl px-4 text-base font-semibold"
                  onClick={() => updateItem(jobId, listId, item.id, { dueDate: null })}
                >
                  Clear
                </Button>
              ) : null}
            </div>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-base font-medium">Priority</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PRIORITIES.map((option) => {
                const selected = (current.priority ?? "none") === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() =>
                      updateItem(jobId, listId, item.id, { priority: option.id === "none" ? null : option.id })
                    }
                    className={cn(
                      "h-12 rounded-xl border text-base font-semibold",
                      selected ? "border-ink bg-ink text-cream" : "border-input bg-card",
                      !selected && option.id === "high" && "text-[#9f1239]",
                      !selected && option.id === "medium" && "text-hold",
                      !selected && option.id === "low" && "text-ok",
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </fieldset>
          <div className="space-y-2">
            <Label htmlFor="item-assignee" className="text-base">
              Assignee
            </Label>
            <Input
              id="item-assignee"
              value={assignee}
              onChange={(event) => {
                assigneeRef.current = event.target.value
                setAssignee(event.target.value)
              }}
              onBlur={persist}
              placeholder="Name"
              autoComplete="name"
              autoCapitalize="words"
            />
          </div>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Notes</h2>
            {current.notes.length === 0 ? (
              <p className="text-base text-pretty text-muted-foreground">
                No notes yet. Jot measurements, model numbers, or what the client said.
              </p>
            ) : (
              <ol className="space-y-3">
                {current.notes.map((entry) => (
                  <li key={entry.id} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
                    <div className="flex items-start justify-between gap-2">
                      <time dateTime={entry.createdAt} className="pt-2 text-sm font-semibold text-[#9a3412]">
                        {formatNoteStamp(entry.createdAt)}
                      </time>
                      <button
                        type="button"
                        aria-label="Delete note"
                        className="inline-flex size-12 items-center justify-center rounded-xl text-muted-foreground active:bg-black/5"
                        onClick={() => setNoteToDelete(entry.id)}
                      >
                        <Trash className="size-5" />
                      </button>
                    </div>
                    <p className="text-base leading-relaxed whitespace-pre-wrap">{entry.text}</p>
                  </li>
                ))}
              </ol>
            )}
            <form onSubmit={onAddNote} className="space-y-2">
              <Label htmlFor="new-note" className="text-base">
                Add a note
              </Label>
              <Textarea
                id="new-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="What did you find?"
                rows={4}
              />
              <Button type="submit" className="h-12 w-full rounded-xl text-base font-semibold">
                Save note
              </Button>
            </form>
          </section>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-12 rounded-xl text-base font-semibold"
              disabled={index <= 0}
              onClick={() => moveItem(jobId, listId, item.id, -1)}
            >
              <ChevronUp className="size-5" />
              Move up
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-12 rounded-xl text-base font-semibold"
              disabled={index < 0 || index >= count - 1}
              onClick={() => moveItem(jobId, listId, item.id, 1)}
            >
              <ChevronDown className="size-5" />
              Move down
            </Button>
          </div>
          <Button
            type="button"
            variant="destructive"
            className="h-12 w-full rounded-xl text-base font-semibold"
            onClick={() => setConfirmItem(true)}
          >
            Delete item
          </Button>
        </div>
      </PageMain>
      <ConfirmDialog
        open={confirmItem}
        title="Delete this item?"
        body="Its notes will be removed from this phone."
        confirmLabel="Delete item"
        onOpenChange={setConfirmItem}
        onConfirm={() => {
          deleteItem(jobId, listId, item.id)
          navigate(`/jobs/${jobId}`)
        }}
      />
      <ConfirmDialog
        open={noteToDelete !== null}
        title="Delete this note?"
        body="This note will be removed from this phone."
        confirmLabel="Delete note"
        onOpenChange={(open) => {
          if (!open) setNoteToDelete(null)
        }}
        onConfirm={() => {
          if (noteToDelete) deleteNote(jobId, listId, item.id, noteToDelete)
          setNoteToDelete(null)
        }}
      />
    </Page>
  )
}
