import { flushSync } from "react-dom"
import { useCopy } from "./language"

// Phones start with 12 results. Wider screens hide this button and show all.
export function ShowRest({ total, show }: { total: number; show: () => void }) {
  const tr = useCopy()
  return (
    <button
      type="button"
      className="chip show-rest"
      onClick={(e) => {
        const grid = e.currentTarget.parentElement
        flushSync(show)
        grid
          ?.querySelector<HTMLElement>(
            ".listing:nth-child(13) .price-line button"
          )
          ?.focus({ preventScroll: true })
      }}
    >
      {tr(`Mind a ${total} hirdetés`, `Show all ${total} homes`)}
    </button>
  )
}
