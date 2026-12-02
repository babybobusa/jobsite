import { useRef, useState, type ChangeEvent } from "react"
import { Download, EllipsisVertical, Upload } from "lucide-react"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { downloadBackup } from "@/lib/backup"
import { normalizeData } from "@/lib/normalize"
import type { AppData } from "@/lib/types"
import { plural } from "@/lib/format"
import { useStore } from "@/store"

export function BackupSheet({ onMessage }: { onMessage: (message: string) => void }) {
  const { jobs, replaceAll, addExamples } = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<AppData | null>(null)
  const [confirmExamples, setConfirmExamples] = useState(false)

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (file.size > 5_000_000) {
      setError("That backup is larger than 5 MB.")
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(await file.text()) as unknown
    } catch {
      setError("That file isn't valid JSON.")
      return
    }
    const data = normalizeData(parsed)
    if (!data) {
      setError("That file doesn't look like a Jobsite backup.")
      return
    }
    setError(null)
    if (jobs.length > 0) {
      setPending(data)
      return
    }
    replaceAll(data)
    onMessage(`Imported ${plural(data.jobs.length, "job")}.`)
    setOpen(false)
  }

  function loadExamples() {
    const added = addExamples()
    onMessage(added === 0 ? "Example jobs are already on this phone." : `Added ${plural(added, "example job")}.`)
    setOpen(false)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            aria-label="Backup and settings"
            className="inline-flex size-12 items-center justify-center rounded-2xl text-cream active:bg-white/10"
          >
            <EllipsisVertical className="size-6" />
          </button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="mx-auto max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <SheetHeader className="px-0 text-left">
            <SheetTitle className="text-lg">Backup</SheetTitle>
            <SheetDescription className="text-base text-pretty">
              Jobsite keeps everything in this browser. It is not synced to an account. Export a file before you switch
              phones or clear the browser.
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-2 pb-2">
            {error ? (
              <p className="rounded-xl bg-[#fde8ee] px-3 py-2 text-base text-[#9f1239]" role="alert">
                {error}
              </p>
            ) : null}
            <Button
              type="button"
              className="h-12 justify-start rounded-xl px-4 text-base font-semibold"
              onClick={() => {
                downloadBackup({ version: 1, jobs })
                onMessage("Backup downloaded.")
              }}
            >
              <Download className="size-5" />
              Export backup
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="h-12 justify-start rounded-xl px-4 text-base font-semibold"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="size-5" />
              Import backup
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-12 justify-start rounded-xl px-4 text-base font-semibold"
              onClick={() => {
                if (jobs.length > 0) setConfirmExamples(true)
                else loadExamples()
              }}
            >
              Load example jobs
            </Button>
            <p className="px-1 pt-2 text-sm leading-relaxed text-muted-foreground">
              On Android, open the Chrome menu and choose Install app or Add to Home screen. Jobsite then opens from
              the home screen and keeps working offline.
            </p>
            <Button
              type="button"
              variant="outline"
              className="h-12 rounded-xl text-base font-semibold"
              onClick={() => setOpen(false)}
            >
              Close
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => void onFile(event)}
          />
        </SheetContent>
      </Sheet>
      <ConfirmDialog
        open={pending !== null}
        title="Replace everything on this phone?"
        body="Importing this backup replaces the jobs stored in this browser. Export the current data first if you want to keep it."
        confirmLabel="Replace jobs"
        onOpenChange={(next) => {
          if (!next) setPending(null)
        }}
        onConfirm={() => {
          if (!pending) return
          replaceAll(pending)
          onMessage(`Imported ${plural(pending.jobs.length, "job")}.`)
          setPending(null)
          setOpen(false)
        }}
      />
      <ConfirmDialog
        open={confirmExamples}
        title="Add example jobs?"
        body="Three sample job sites will be added next to the jobs already on this phone."
        confirmLabel="Add examples"
        tone="default"
        onOpenChange={setConfirmExamples}
        onConfirm={loadExamples}
      />
    </>
  )
}
