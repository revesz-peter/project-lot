import type { ComponentProps } from "react"

// A real link that stays inside the app on a plain click. New-tab clicks and
// search engines follow the address.
export function Go({
  go,
  ...props
}: ComponentProps<"a"> & { href: string; go: () => void }) {
  return (
    <a
      {...props}
      onClick={(e) => {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        go()
      }}
    />
  )
}
