import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import { useStore } from "@/store"

export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-cream focus:px-4 focus:py-3 focus:text-base focus:font-semibold focus:text-ink"
      >
        Skip to content
      </a>
      {children}
    </div>
  )
}

export function TopBar({
  title,
  eyebrow,
  subtitle,
  backTo,
  backLabel = "Back",
  actions,
  wide = false,
  sticky = true,
}: {
  title: string
  eyebrow?: string
  subtitle?: string
  backTo?: string
  backLabel?: string
  actions?: ReactNode
  wide?: boolean
  sticky?: boolean
}) {
  return (
    <header className={cn("bg-ink pt-[env(safe-area-inset-top)] text-cream", sticky && "sticky top-0 z-30")}>
      <div className={cn("mx-auto flex min-h-16 w-full items-center gap-1 px-2 py-2", wide ? "max-w-5xl" : "max-w-3xl")}>
        {backTo ? (
          <Link
            to={backTo}
            aria-label={backLabel}
            className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl active:bg-white/10"
          >
            <ArrowLeft className="size-6" />
          </Link>
        ) : null}
        <div className={cn("min-w-0 flex-1", backTo ? "" : "px-2")}>
          {eyebrow ? (
            <p className="text-[11px] font-semibold tracking-[0.18em] text-safety uppercase">{eyebrow}</p>
          ) : null}
          <h1 className={cn("truncate font-semibold tracking-tight", eyebrow ? "text-[1.65rem] leading-none" : "text-lg leading-tight")}>
            {title}
          </h1>
          {subtitle ? <p className="truncate text-sm text-cream/75">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
      </div>
    </header>
  )
}

export function PageMain({ children, wide = false, className }: { children: ReactNode; wide?: boolean; className?: string }) {
  return (
    <main
      id="content"
      className={cn(
        "mx-auto w-full px-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]",
        wide ? "max-w-5xl" : "max-w-3xl",
        className,
      )}
    >
      <SaveBanner />
      {children}
    </main>
  )
}

function SaveBanner() {
  const { saveError, clearSaveError } = useStore()
  if (!saveError) return null
  return (
    <div className="mb-4 rounded-2xl bg-[#fde8ee] px-4 py-3 text-base text-[#9f1239]" role="alert">
      <p>{saveError}</p>
      <button type="button" className="mt-2 font-semibold underline" onClick={clearSaveError}>
        Dismiss
      </button>
    </div>
  )
}
