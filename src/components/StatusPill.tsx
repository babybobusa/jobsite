import { STATUS_LABEL } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { JobStatus } from "@/lib/types"

const STYLES: Record<JobStatus, string> = {
  active: "bg-[#fde7d8] text-[#9a3412]",
  on_hold: "bg-hold-soft text-hold",
  done: "bg-ok-soft text-ok",
}

export function StatusPill({ status }: { status: JobStatus }) {
  return (
    <span className={cn("inline-flex h-7 items-center rounded-full px-2.5 text-sm font-semibold", STYLES[status])}>
      {STATUS_LABEL[status]}
    </span>
  )
}
