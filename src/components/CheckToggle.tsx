import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

export function CheckToggle({
  checked,
  label,
  onToggle,
  className,
  caption,
}: {
  checked: boolean
  label: string
  onToggle: () => void
  className?: string
  caption?: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        caption ? "min-h-11 w-14 flex-col gap-0.5 px-1" : "size-10",
        className,
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-md border-2",
          caption ? "size-7" : "size-6",
          checked ? "border-ok bg-ok text-white" : "border-foreground/40 bg-card",
        )}
      >
        {checked ? <Check className={caption ? "size-4" : "size-3.5"} strokeWidth={3} /> : null}
      </span>
      {caption ? (
        <span className={cn("text-[10px] font-semibold leading-none", checked ? "text-ok" : "text-muted-foreground")}>
          {caption}
        </span>
      ) : null}
    </button>
  )
}
