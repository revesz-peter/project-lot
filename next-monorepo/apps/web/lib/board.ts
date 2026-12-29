import { featuredIds, type Ad } from "./seller"
import { homes } from "./homes"
import { catalogHome } from "./rentals"
import { useEffect } from "react"
import { useStored, useAccount } from "./account-store"

export const lanes = ["Mentve", "Egyeztetés", "Bejárás"] as const
export type Stage = (typeof lanes)[number]
export type BoardState = {
  recent: string[]
  saved: string[]
  steps: Record<string, Stage>
}
const empty: BoardState = { recent: [], saved: [], steps: {} }
const unique = (ids: string[]) => [...new Set(ids)]
export function useBoard(id?: string) {
  const store = useAccount()
  const [state, save] = useStored<BoardState>("board", empty)
  useEffect(() => {
    const board = (store.values.get("board") as BoardState | undefined) ?? empty
    if (id && board.recent[0] !== id)
      save({ ...board, recent: unique([id, ...board.recent]) })
  }, [id, store, save])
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

export function useCatalog() {
  const [hidden, save] = useStored<string[]>("hidden", [])
  const [seller] = useStored<{ ads: Ad[]; office?: { plan: number } }>(
    "seller-v1",
    {
      ads: [],
    }
  )
  const featured = featuredIds(seller.ads, seller.office?.plan)
  const seeded = homes
    .filter((h) => !seller.ads.some((a) => a.id === h.id && a.lease))
    .map((h) => {
      const ad = seller.ads.find((a) => a.id === h.id && a.seed !== undefined)
      if (!ad) return h
      return { ...h, soon: !!ad.soon, featured: featured.has(h.id) }
    })
  const published = seller.ads
    .filter((a) => a.seed === undefined && !a.lease && a.id && a.photos.length)
    .map((a) => catalogHome({ ...a, featured: featured.has(a.id) }))
  const all = [...published, ...seeded]
  return {
    all,
    items: all.filter(
      (h) =>
        !hidden.includes(h.id) &&
        !seller.ads.some((a) => a.id === h.id && a.paused)
    ),
    hidden: hidden.flatMap((id) => all.filter((h) => h.id === id)),
    hide: (id: string) => save(unique([id, ...hidden])),
    restore: (id?: string) => save(id ? hidden.filter((x) => x !== id) : []),
  }
}
