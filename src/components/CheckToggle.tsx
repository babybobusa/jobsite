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
        caption ? "min-h-9 w-11 flex-col gap-0.5 px-0.5" : "size-8",
        className,
      )}
    >
      <span
        className={cn(
          "flex size-5 items-center justify-center rounded-[5px] border-2",
          checked ? "border-ok bg-ok text-white" : "border-foreground/40 bg-card",
        )}
      >
        {checked ? <Check className="size-3" strokeWidth={3} /> : null}
      </span>
      {caption ? (
        <span className={cn("text-[9px] font-semibold leading-none", checked ? "text-ok" : "text-muted-foreground")}>
          {caption}
        </span>
      ) : null}
    </button>
  )
}
