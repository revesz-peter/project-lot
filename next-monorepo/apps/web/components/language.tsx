"use client"

import { useState, type ReactNode } from "react"
import { createInstance } from "i18next"
import { I18nextProvider, useTranslation } from "react-i18next"
import { english, translateUnits } from "@/lib/english"

const languages = { hu: "Magyar", en: "English" }
export type Language = keyof typeof languages

export function LanguageProvider({
  initial,
  children,
}: {
  initial: Language
  children: ReactNode
}) {
  // Isolate server renders and initialise synchronously from the locale cookie.
  const [instance] = useState(() => {
    const i18n = createInstance()
    void i18n.init({
      lng: initial,
      supportedLngs: Object.keys(languages),
      fallbackLng: false,
      resources: { hu: { translation: {} }, en: { translation: english } },
      initAsync: false,
      keySeparator: false,
      nsSeparator: false,
      interpolation: { escapeValue: false },
    })
    return i18n
  })
  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>
}

export function useCopy() {
  const { t, i18n } = useTranslation()
  return (hu: string, en?: string): string => {
    if (i18n.language === "hu") return hu
    if (en !== undefined) return en
    const key = hu.trim()
    return Object.hasOwn(english, key)
      ? hu.replace(key, () => t(key))
      : translateUnits(hu)
  }
}

export function LanguageSwitch() {
  const { i18n } = useTranslation()
  const lang = i18n.language
  function select(next: Language) {
    document.cookie =
      "lot-lang=" + next + "; Path=/; Max-Age=31536000; SameSite=Lax"
    document.documentElement.lang = next
    document.title =
      (location.pathname === "/pricing"
        ? next === "en"
          ? "Pricing"
          : "Árak"
        : next === "en"
          ? "Homes for sale and rent"
          : "Eladó és kiadó otthonok") + " · ingatlan1"
    void i18n.changeLanguage(next)
  }
  return (
    <div
      className="lang-pick"
      role="group"
      aria-label={lang === "hu" ? "Nyelv" : "Language"}
    >
      {(["hu", "en"] as const).map((code) => (
        <button
          type="button"
          lang={code}
          key={code}
          aria-pressed={lang === code}
          aria-label={code.toUpperCase() + " · " + languages[code]}
          title={languages[code]}
          onClick={() => select(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
