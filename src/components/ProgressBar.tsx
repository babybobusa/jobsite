import { cn } from "@/lib/utils"
import type { Progress } from "@/lib/progress"

export function ProgressBar({ progress }: { progress: Progress }) {
  if (progress.total === 0) {
    return <p className="text-sm font-medium text-muted-foreground">No items yet</p>
  }
  const pct = Math.round((progress.done / progress.total) * 100)
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-semibold">
        <span>
          {progress.done}/{progress.total} done
        </span>
        <span className="text-muted-foreground">{progress.open === 0 ? "All done" : `${progress.open} open`}</span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-black/10"
        role="progressbar"
        aria-valuenow={progress.done}
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-label={`${progress.done} of ${progress.total} done`}
      >
        <div className={cn("h-full rounded-full", pct === 100 ? "bg-ok" : "bg-safety")} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
