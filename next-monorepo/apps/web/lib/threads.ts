export type Reply = {
  kind: "reply" | "propose" | "confirm" | "cancel" | "close"
  body: string
  visit?: string
  mine: boolean
  created: string
}
export type Thread = {
  id: string
  listing: string | null
  title: string | null
  email: string | null
  active: boolean
  blocked?: "mine" | "theirs"
  // The other person deleted their account.
  gone?: boolean
  messages: Reply[]
}
export function appointment(messages: Reply[]) {
  const events = messages.filter((m) => m.kind !== "reply")
  const last = events.at(-1)
  const proposal = last?.kind === "confirm" ? events.at(-2) : last
  return {
    visit: proposal?.visit,
    confirmed: last?.kind === "confirm",
    canConfirm: last?.kind === "propose" && !last.mine,
    closed: last?.kind === "close",
  }
}
