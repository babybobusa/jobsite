import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"

export interface SheetAction {
  id: string
  label: string
  destructive?: boolean
  disabled?: boolean
  onSelect: () => void
}

export function ActionSheet({
  open,
  onOpenChange,
  title,
  actions,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  actions: SheetAction[]
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="mx-auto max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="px-0 text-left">
          <SheetTitle className="text-lg">{title}</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-2 pb-2">
          {actions.map((action) => (
            <Button
              key={action.id}
              type="button"
              variant={action.destructive ? "destructive" : "secondary"}
              disabled={action.disabled}
              className="h-12 justify-start rounded-xl px-4 text-base font-semibold"
              onClick={() => {
                onOpenChange(false)
                window.setTimeout(action.onSelect, 180)
              }}
            >
              {action.label}
            </Button>
          ))}
          <Button
            type="button"
            variant="outline"
            className="h-12 rounded-xl text-base font-semibold"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function IconMenuButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex size-12 items-center justify-center rounded-2xl text-foreground active:bg-black/5"
    >
      {children}
    </button>
  )
}
