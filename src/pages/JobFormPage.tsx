import { useState, type FormEvent } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { NotFound } from "@/components/NotFound"
import { Page, PageMain, TopBar } from "@/components/Page"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { STATUS_LABEL } from "@/lib/format"
import { findJob } from "@/lib/progress"
import type { Job, JobStatus } from "@/lib/types"
import { cn } from "@/lib/utils"
import { useStore } from "@/store"

const STATUSES: JobStatus[] = ["active", "on_hold", "done"]

export function JobFormPage() {
  const { jobId } = useParams()
  const { jobs } = useStore()
  const job = jobId ? findJob(jobs, jobId) : undefined
  if (jobId && !job) {
    return (
      <NotFound
        title="This job isn't on this phone."
        body="It may have been deleted, or this link is from another browser."
        backTo="/"
        backLabel="Back to jobs"
      />
    )
  }
  return <JobForm key={job?.id ?? "new"} job={job} />
}

function JobForm({ job }: { job?: Job }) {
  const navigate = useNavigate()
  const { addJob, updateJob } = useStore()
  const [name, setName] = useState(job?.name ?? "")
  const [address, setAddress] = useState(job?.address ?? "")
  const [client, setClient] = useState(job?.client ?? "")
  const [status, setStatus] = useState<JobStatus>(job?.status ?? "active")
  const [error, setError] = useState<string | null>(null)
  const editing = Boolean(job)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextName = name.trim() || address.trim()
    if (!nextName) {
      setError("Give the job a name or an address.")
      return
    }
    const input = { name: name.trim(), address: address.trim(), client: client.trim(), status }
    if (job) {
      updateJob(job.id, input)
      navigate(`/jobs/${job.id}`)
      return
    }
    const id = addJob(input)
    navigate(`/jobs/${id}`, { replace: true })
  }

  return (
    <Page>
      <TopBar
        title={editing ? "Edit job" : "New job"}
        backTo={job ? `/jobs/${job.id}` : "/"}
        backLabel={job ? `Back to ${job.name}` : "Back to jobs"}
      />
      <PageMain>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="job-name" className="text-base">
              Job name
            </Label>
            <Input
              id="job-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Kitchen remodel"
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="next"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="job-address" className="text-base">
              Address
            </Label>
            <Input
              id="job-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="1842 Maple Street"
              autoComplete="street-address"
              autoCapitalize="words"
              enterKeyHint="next"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <Label htmlFor="job-client" className="text-base">
                Client or contact
              </Label>
              <span className="text-sm text-muted-foreground">Optional</span>
            </div>
            <Input
              id="job-client"
              value={client}
              onChange={(event) => setClient(event.target.value)}
              placeholder="Name or phone"
              autoComplete="name"
              autoCapitalize="words"
            />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-base font-medium">Status</legend>
            <div className="grid grid-cols-3 gap-2">
              {STATUSES.map((option) => {
                const selected = status === option
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setStatus(option)}
                    className={cn(
                      "h-12 rounded-xl border text-base font-semibold",
                      selected ? "border-ink bg-ink text-cream" : "border-input bg-card",
                    )}
                  >
                    {STATUS_LABEL[option]}
                  </button>
                )
              })}
            </div>
          </fieldset>
          {error ? (
            <p className="text-base font-medium text-[#9f1239]" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="h-12 w-full rounded-xl text-base font-semibold">
            {editing ? "Save job" : "Create job"}
          </Button>
        </form>
      </PageMain>
    </Page>
  )
}
