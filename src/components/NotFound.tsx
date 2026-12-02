import { Page, PageMain, TopBar } from "@/components/Page"
import { Link } from "react-router-dom"

export function NotFound({
  title,
  body,
  backTo,
  backLabel,
}: {
  title: string
  body: string
  backTo: string
  backLabel: string
}) {
  return (
    <Page>
      <TopBar title="Jobsite" backTo={backTo} backLabel={backLabel} />
      <PageMain>
        <div className="rounded-2xl bg-card px-5 py-8 ring-1 ring-foreground/10">
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="mt-2 text-base text-muted-foreground">{body}</p>
          <Link
            to={backTo}
            className="mt-5 inline-flex h-12 items-center justify-center rounded-xl bg-ink px-4 text-base font-semibold text-cream"
          >
            {backLabel}
          </Link>
        </div>
      </PageMain>
    </Page>
  )
}
