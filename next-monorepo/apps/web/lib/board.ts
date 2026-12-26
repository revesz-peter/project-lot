import { useEffect } from "react"
import { readLocal, storeLocal, useLocal } from "./local"

export const lanes = ["Mentve", "Egyeztetés", "Bejárás"] as const
export type Stage = (typeof lanes)[number]
export type BoardState = {
  recent: string[]
  saved: string[]
  steps: Record<string, Stage>
}
const empty: BoardState = { recent: [], saved: [], steps: {} }
const key = (email: string) => "board:" + email
const unique = (ids: string[]) => [...new Set(ids)]

function readBoard(email: string) {
  return readLocal(
    key(email),
    email ? empty : { ...empty, saved: readLocal<string[]>("favorites", []) }
  )
}
export function adoptGuest(email: string) {
  const guest = readBoard("")
  const personal = readBoard(email)
  if (guest.saved.length || guest.recent.length) {
    const saved = unique([...guest.saved, ...personal.saved])
    if (
      storeLocal(key(email), {
        ...personal,
        saved,
        recent: unique([...guest.recent, ...personal.recent]),
      })
    )
      storeLocal(key(""), empty)
  }
  for (const name of ["criteria", "priority"]) {
    const value = readLocal(name, null)
    if (value !== null && storeLocal(name + ":" + email, value))
      localStorage.removeItem("ingatlan1:" + name)
  }
}

export function useBoard(email: string, id?: string) {
  const [legacy] = useLocal<string[]>("favorites", [])
  const [state, save] = useLocal<BoardState>(
    key(email),
    email ? empty : { ...empty, saved: legacy }
  )
  useEffect(() => {
    if (!id) return
    const board = readBoard(email)
    if (board.recent[0] !== id)
      storeLocal(key(email), {
        ...board,
        recent: unique([id, ...board.recent]),
      })
  }, [email, id])
  function move(id: string, stage: Stage) {
    return save({
      ...state,
      saved: unique([id, ...state.saved]),
      steps: { ...state.steps, [id]: stage },
    })
  }
  function toggle(id: string) {
    if (!state.saved.includes(id)) return move(id, "Mentve")
    const steps = { ...state.steps }
    delete steps[id]
    return save({ ...state, saved: state.saved.filter((x) => x !== id), steps })
  }
  return { state, move, toggle, save }
}
