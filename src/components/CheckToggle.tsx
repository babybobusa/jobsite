import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

export function CheckToggle({
  checked,
  label,
  onToggle,
  className,
}: {
  checked: boolean
  label: string
  onToggle: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={cn("inline-flex size-14 shrink-0 items-center justify-center", className)}
    >
      <span
        className={cn(
          "flex size-7 items-center justify-center rounded-lg border-2",
          checked ? "border-ok bg-ok text-white" : "border-foreground/35 bg-card",
        )}
      >
        {checked ? <Check className="size-4" strokeWidth={3} /> : null}
      </span>
    </button>
  )
}
