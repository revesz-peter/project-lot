"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Menu, X } from "lucide-react"
import { LanguageSwitch, useCopy } from "./language"

export function Navigation({
  children,
  saved,
  account,
}: {
  children: ReactNode
  saved: ReactNode
  account: ReactNode
}) {
  const t = useCopy()
  const [expanded, setExpanded] = useState(false)
  const nav = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!expanded) return
    const close = () => setExpanded(false)
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Node && !nav.current?.contains(e.target)) close()
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close()
        toggle.current?.focus({ preventScroll: true })
      }
    }
    const screen = matchMedia("(max-width: 850px)")
    screen.addEventListener("change", close)
    window.addEventListener("popstate", close)
    document.addEventListener("pointerdown", outside)
    document.addEventListener("keydown", escape)
    return () => {
      screen.removeEventListener("change", close)
      window.removeEventListener("popstate", close)
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("keydown", escape)
    }
  }, [expanded])
  return (
    <nav
      ref={nav}
      aria-label={t("Főmenü", "Main navigation")}
      onBlur={(e) => {
        if (
          e.relatedTarget instanceof Node &&
          !e.currentTarget.contains(e.relatedTarget)
        )
          setExpanded(false)
      }}
      onClick={(e) => {
        if (e.target instanceof Element && e.target.closest(".navlink,.login"))
          setExpanded(false)
      }}
    >
      {saved}
      {account}
      <button
        className="nav-toggle"
        type="button"
        ref={toggle}
        aria-controls="nav-pages"
        aria-expanded={expanded}
        aria-label={
          expanded
            ? t("Menü bezárása", "Close menu")
            : t("Menü megnyitása", "Open menu")
        }
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <X size={21} /> : <Menu size={21} />}
      </button>
      <div className="nav-pages" id="nav-pages" data-open={expanded}>
        {children}
        <div className="nav-language">
          <span>{t("Nyelv", "Language")}</span>
          <LanguageSwitch />
        </div>
      </div>
    </nav>
  )
}
