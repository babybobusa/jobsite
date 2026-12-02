import type { AppData } from "@/lib/types"

export function downloadBackup(data: AppData): void {
  const exportedAt = new Date().toISOString()
  const payload = {
    app: "jobsite",
    version: 1,
    exportedAt,
    jobs: data.jobs,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `jobsite-backup-${exportedAt.slice(0, 10)}.json`
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
