import type { Reply } from "./threads"

export const reasons = ["scam", "false", "taken", "abuse", "other"] as const
export type Reason = (typeof reasons)[number]
export type Decision = "dismissed" | "removed" | "suspended"
export type Report = {
  id: string
  created: string
  reason: Reason
  note: string
  listing: string
  active: boolean
  title: string
  description: string | null
  own: boolean
  others: number
  before: number
  messages:
    | { accused: boolean; kind: Reply["kind"]; body: string; created: string }[]
    | null
}
export type Sanction = {
  id: string
  created: string
  reason: Reason
  account: boolean
  own: boolean
  title: string | null
}
export type Moderation = { reports: Report[]; sanctions: Sanction[] }
