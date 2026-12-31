"use client"

import { Logo } from "@/components/brand"
import { useCopy } from "@/components/language"

export default function Loading() {
  const tr = useCopy()
  return (
    <main className="page-loading">
      <div role="status">
        <Logo />
        <span className="loading-line" aria-hidden="true" />
        <span className="sr-only">{tr("Betöltés…")}</span>
      </div>
    </main>
  )
}
