import { todayISO } from "@/lib/format"
import type { Job } from "@/lib/types"

function daysFromToday(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return todayISO(date)
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
}

export function exampleJobs(): Job[] {
  const recent = hoursAgo(2)
  const yesterday = hoursAgo(26)
  const older = hoursAgo(80)
  const week = hoursAgo(24 * 9)

  return [
    {
      id: "example-chen-kitchen",
      name: "Chen kitchen",
      address: "1842 Maple Street, Oakland, CA",
      client: "Maya Chen",
      status: "active",
      createdAt: older,
      updatedAt: recent,
      expenses: [
        { id: "example-chen-exp-1", amountCents: 48250, reason: "Cabinet hardware and hinges", createdAt: yesterday, paidCents: 0, payments: [] },
        { id: "example-chen-exp-2", amountCents: 12999, reason: "Dumpster rental", createdAt: older, paidCents: 0, payments: [] },
        { id: "example-chen-exp-3", amountCents: 6475, reason: "12/2 wire and boxes", createdAt: recent, paidCents: 0, payments: [] },
      ],
      lists: [
        {
          id: "example-chen-demo",
          name: "Demo",
          done: false,
          items: [
            {
              id: "example-chen-protect",
              title: "Protect hardwood with ram board",
              done: true,
              dueDate: null,
              priority: null,
              assignee: "Luis",
              createdAt: older,
              updatedAt: yesterday,
              notes: [
                {
                  id: "example-chen-protect-note",
                  text: "Hall and dining only. The kitchen floor is already coming out.",
                  createdAt: yesterday,
                },
              ],
            },
            {
              id: "example-chen-uppers",
              title: "Tear out upper cabinets",
              done: false,
              dueDate: daysFromToday(1),
              priority: "high",
              assignee: "Luis",
              createdAt: older,
              updatedAt: recent,
              notes: [],
            },
            {
              id: "example-chen-haul",
              title: "Haul demo debris",
              done: false,
              dueDate: daysFromToday(-1),
              priority: "medium",
              assignee: "",
              createdAt: older,
              updatedAt: older,
              notes: [
                {
                  id: "example-chen-haul-note",
                  text: "Dumpster is in the driveway until Thursday. Do not block the neighbor's gate.",
                  createdAt: older,
                },
              ],
            },
          ],
        },
        {
          id: "example-chen-electrical",
          name: "Electrical",
          done: false,
          items: [
            {
              id: "example-chen-island",
              title: "Relocate the island circuit",
              done: false,
              dueDate: daysFromToday(3),
              priority: "high",
              assignee: "Shaul",
              createdAt: yesterday,
              updatedAt: recent,
              notes: [
                {
                  id: "example-chen-island-1",
                  text: "Panel is Federal Pacific, 200A. Do not add a tandem in the existing spaces. Homeowner is open to a panel change if the inspector flags it.",
                  createdAt: yesterday,
                },
                {
                  id: "example-chen-island-2",
                  text: "Island lands on circuit 12. New home run should be 12/2 from the panel, not a junction in the attic.",
                  createdAt: recent,
                },
              ],
            },
            {
              id: "example-chen-lights",
              title: "Install under-cabinet lighting",
              done: false,
              dueDate: null,
              priority: "medium",
              assignee: "",
              createdAt: yesterday,
              updatedAt: yesterday,
              notes: [],
            },
            {
              id: "example-chen-panel",
              title: "Label the panel schedule",
              done: true,
              dueDate: null,
              priority: "low",
              assignee: "Shaul",
              createdAt: older,
              updatedAt: yesterday,
              notes: [],
            },
          ],
        },
        {
          id: "example-chen-punch",
          name: "Punch list",
          done: false,
          items: [
            {
              id: "example-chen-paint",
              title: "Touch up cabinet paint",
              done: false,
              dueDate: null,
              priority: "low",
              assignee: "",
              createdAt: recent,
              updatedAt: recent,
              notes: [],
            },
            {
              id: "example-chen-hinges",
              title: "Adjust soft-close hinges",
              done: false,
              dueDate: null,
              priority: null,
              assignee: "",
              createdAt: recent,
              updatedAt: recent,
              notes: [],
            },
          ],
        },
      ],
    },
    {
      id: "example-riverside-bath",
      name: "Riverside bath",
      address: "88 Riverside Avenue, Unit 4, Alameda, CA",
      client: "Ortiz property",
      status: "on_hold",
      createdAt: week,
      updatedAt: hoursAgo(20),
      expenses: [],
      lists: [
        {
          id: "example-riverside-tile",
          name: "Tile",
          done: false,
          items: [
            {
              id: "example-riverside-mosaic",
              title: "Confirm hex mosaic for the niche",
              done: false,
              dueDate: null,
              priority: "medium",
              assignee: "",
              createdAt: week,
              updatedAt: hoursAgo(20),
              notes: [
                {
                  id: "example-riverside-mosaic-note",
                  text: "Sample board is in the shop truck, driver door pocket. Client liked the warm white, not the gray.",
                  createdAt: hoursAgo(20),
                },
              ],
            },
          ],
        },
        {
          id: "example-riverside-plumbing",
          name: "Plumbing",
          done: false,
          items: [
            {
              id: "example-riverside-valve",
              title: "Set the shower valve rough-in",
              done: false,
              dueDate: null,
              priority: "high",
              assignee: "",
              createdAt: week,
              updatedAt: hoursAgo(30),
              notes: [
                {
                  id: "example-riverside-valve-note",
                  text: "Waiting on the homeowner's faucet. Do not close the wall.",
                  createdAt: hoursAgo(30),
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "example-harbor-office",
      name: "Harbor office touch-up",
      address: "410 Harbor Drive, Suite 200, Oakland, CA",
      client: "Northline",
      status: "done",
      createdAt: week,
      updatedAt: hoursAgo(50),
      expenses: [],
      lists: [
        {
          id: "example-harbor-punch",
          name: "Punch list",
          done: false,
          items: [
            {
              id: "example-harbor-shade",
              title: "Replace the cracked window shade",
              done: true,
              dueDate: null,
              priority: null,
              assignee: "",
              createdAt: week,
              updatedAt: hoursAgo(50),
              notes: [],
            },
            {
              id: "example-harbor-outlet",
              title: "Secure the loose outlet cover",
              done: true,
              dueDate: null,
              priority: null,
              assignee: "",
              createdAt: week,
              updatedAt: hoursAgo(50),
              notes: [],
            },
          ],
        },
      ],
    },
  ]
}

export function missingExamples(jobs: Job[]): Job[] {
  const ids = new Set(jobs.map((job) => job.id))
  return exampleJobs().filter((job) => !ids.has(job.id))
}
