import { useId, useRef, useState, useLayoutEffect } from "react"
import { ChevronDown, Search } from "lucide-react"
import { useCopy } from "./language"

function fold(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

export function MunicipalityPicker({
  names,
  value,
  labels,
  choose,
}: {
  names: string[]
  value: string
  labels: Map<string, string>
  choose: (name: string) => void
}) {
  const tr = useCopy()
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, filter] = useState("")
  const [active, highlight] = useState(0)
  const all = tr("Összes település", "All municipalities")
  const term = fold(query.trim())
  const options = term
    ? names.filter((n) => fold(n).includes(term))
    : ["", ...names]
  function close() {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }
  function select(name: string) {
    close()
    choose(name)
  }
  useLayoutEffect(() => {
    const box = list.current
    const row = box?.children[active] as HTMLElement | undefined
    if (!row || !box) return
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop
    if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight)
      box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight
  }, [active, open, query])
  return (
    <div
      className="town-picker"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="town-trigger"
        aria-expanded={open}
        aria-label={tr("Település", "Municipality") + " · " + (value || all)}
        onClick={() => {
          filter("")
          highlight(value ? names.indexOf(value) + 1 : 0)
          setOpen(!open)
        }}
      >
        <span>{value || all}</span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <div className="town-popup">
          <label>
            <Search size={16} />
            <input
              autoFocus
              role="combobox"
              autoComplete="off"
              aria-expanded="true"
              aria-controls={id}
              aria-autocomplete="list"
              aria-activedescendant={
                options[active] !== undefined ? id + "-" + active : undefined
              }
              aria-label={tr("Település keresése", "Find a municipality")}
              placeholder={tr("Település keresése", "Find a municipality")}
              value={query}
              onChange={(e) => {
                filter(e.target.value)
                highlight(0)
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return
                if (e.key === "Escape") {
                  e.stopPropagation()
                  close()
                } else if (e.key === "Enter" && options[active] !== undefined)
                  select(options[active]!)
                else if (e.key === "ArrowDown")
                  highlight(
                    Math.min(active + 1, Math.max(0, options.length - 1))
                  )
                else if (e.key === "ArrowUp") highlight(Math.max(0, active - 1))
                else if (e.key !== "Enter") return
                e.preventDefault()
              }}
            />
          </label>
          <div
            role="listbox"
            id={id}
            ref={list}
            aria-label={tr("Települések", "Municipalities")}
          >
            {options.map((n, i) => (
              <div
                id={id + "-" + i}
                key={n}
                role="option"
                aria-selected={value === n}
                data-active={active === i}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => select(n)}
              >
                <span>{n || all}</span>
                {labels.get(n) && <small>{labels.get(n)}</small>}
              </div>
            ))}
          </div>
          {!options.length && (
            <div role="status">
              {tr(
                "Nincs ilyen település ebben a vármegyében.",
                "No matching municipality in this county."
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
