"use client"

import { useRef, useState, useLayoutEffect, type ReactNode } from "react"
import { FeatureGallery, groups } from "./pricing-features"
import { SearchLandscape } from "./search-landscape"
import { useCopy } from "./language"

export function AccountWelcome({
  seller,
  children,
}: {
  seller: boolean
  children: ReactNode
}) {
  return (
    <main className="auth-page">
      <SearchLandscape />
      <div className="auth-layout shell">
        <section className="auth-panel">{children}</section>
        <AccountFeatures key={String(seller)} seller={seller} />
      </div>
    </main>
  )
}

// Shuffle each set without repeating a colour on adjacent cards or across
// audiences at the same position. Keep the order when switching back.
function makePalettes() {
  const tones = ["lilac", "ice", "peach", "mint", "rose", "lemon"]
  function shuffle(count: number, other: string[] = []) {
    const order: string[] = []
    let bag = [...tones]
    for (let i = 0; i < count; i++) {
      const allowed = (tone: string) =>
        tone !== other[i] && tone !== order.at(-1)
      if (!bag.some(allowed)) bag = [...tones]
      const choices = bag.filter(allowed)
      const tone = choices[Math.floor(Math.random() * choices.length)]!
      order.push(tone)
      bag = bag.filter((value) => value !== tone)
    }
    return order
  }
  const sellers = shuffle(groups.landlord.length)
  return [sellers, shuffle(groups.seeker.length, sellers)] as const
}

function AccountFeatures({ seller }: { seller: boolean }) {
  const [selling, setSelling] = useState(seller)
  const t = useCopy()
  const gallery = useRef<HTMLElement>(null)
  const palettes = useRef<ReturnType<typeof makePalettes> | null>(null)
  useLayoutEffect(() => {
    palettes.current ??= makePalettes()
    const colors = palettes.current[selling ? 0 : 1]
    gallery.current
      ?.querySelectorAll<HTMLElement>(".feature-slide")
      .forEach((card, index) => {
        card.dataset.tone = colors[index]
      })
  }, [selling])
  function switchAudience(next: boolean) {
    if (next === selling) return
    const node = gallery.current
    if (node) {
      const offset = parseFloat(getComputedStyle(node).scrollMarginTop) || 0
      if (node.getBoundingClientRect().top < offset)
        node.scrollIntoView({ block: "start", behavior: "instant" })
    }
    setSelling(next)
  }
  return (
    <aside
      ref={gallery}
      className="auth-gallery"
      aria-labelledby="gallery-title"
    >
      <div className="auth-gallery-head">
        <div
          className="auth-tabs"
          role="group"
          aria-label={t("Nézőpont", "View as")}
        >
          {[
            t("Hirdetőknek", "Advertisers"),
            t("Keresőknek", "Home seekers"),
          ].map((label, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={selling === (i === 0)}
              onClick={() => switchAudience(i === 0)}
            >
              {label}
            </button>
          ))}
          <span>{t("Mintaadatok", "Sample data")}</span>
        </div>
      </div>
      <div className="auth-pitch">
        <h2 id="gallery-title">
          {selling
            ? t(
                "Lásd, hányan keresnek olyan otthont, mint a tiéd.",
                "See how many people want a home like yours."
              )
            : t(
                "A hozzád illő otthonok megtalálnak.",
                "Let the right homes find you."
              )}
        </h2>
        <p>
          {selling
            ? t(
                "Tedd közzé ingyen, és egy gombbal küldd el azoknak, akiknek a keretéhez és igényeihez illik.",
                "List for free, then send it in one tap to people whose budget and needs it fits."
              )
            : t(
                "Ha kéred, a hirdetők elküldik, ami illik az igényeidhez és a keretedhez. A nevedet nem látják. A kiszemelteket a pároddal együtt értékelheted.",
                "If you ask, advertisers send homes that fit your needs and budget, without seeing your name. Rate your shortlist together with your partner."
              )}
        </p>
      </div>
      <FeatureGallery
        key={String(selling)}
        group={selling ? "landlord" : "seeker"}
      />
    </aside>
  )
}
