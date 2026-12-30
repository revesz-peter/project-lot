import { useCopy } from "./language"
import { authClient } from "@/lib/auth-client"
import { useState } from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { useSearchParams } from "next/navigation"
import { Input } from "@workspace/ui/components/input"
import { ResetPassword } from "./reset-password"
import { AccountWelcome } from "./account-features"
import { Label } from "@workspace/ui/components/label"

type Props = {
  seller: boolean
  pending?: string
  back: () => void
}

export default function SignUp({ pending, seller, back }: Props) {
  const t = useCopy()
  const params = useSearchParams()
  const register = params.has("signup") || params.has("join")
  const failed = t(
    "Nem sikerült bejelentkezni. Próbáld újra.",
    "Could not sign in. Try again."
  )
  const [error, setError] = useState(params.has("autherror") ? failed : "")
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState("")
  // The typed address carries over to the reset form. Null while signing in.
  const [reset, setReset] = useState<string | null>(null)
  function destination() {
    const callback = new URL("/auth/callback", location.origin)
    for (const key of ["watch", "rent", "edit", "seller", "contact"]) {
      const value = params.get(key)
      if (value) callback.searchParams.set(key, value)
    }
    if (seller || params.get("join") === "seller")
      callback.searchParams.set("seller", "1")
    return callback.href
  }
  async function submit(form?: FormData) {
    if (busy) return
    setBusy(true)
    setError("")
    setNotice("")
    const callbackURL = destination()
    try {
      if (!form) {
        const { error, data } = await authClient.signIn.social({
          provider: "google",
          callbackURL,
          errorCallbackURL: location.origin + "/auth/error",
          disableRedirect: true,
        })
        if (error || !data?.url) throw Error()
        location.assign(data.url)
        return
      }
      const email = String(form.get("email")).trim().toLowerCase()
      const password = String(form.get("password"))
      const result = register
        ? await authClient.signUp.email({
            email,
            password,
            name: email.split("@")[0]!,
            callbackURL,
          })
        : await authClient.signIn.email({ email, password })
      if (result.error) {
        setError(
          result.error.status === 429
            ? t(
                "Túl sok próbálkozás. Próbáld újra később.",
                "Too many attempts. Try again later."
              )
            : register
              ? t(
                  "Sikertelen regisztráció. Ellenőrizd az adatokat, vagy jelentkezz be, ha van már fiókod.",
                  "Could not create an account. Check your details or sign in if you already have one."
                )
              : t(
                  "Ellenőrizd az e-mail-címet és a jelszót.",
                  "Check your email and password."
                )
        )
      } else if (register && !result.data?.token) {
        setNotice(
          t(
            "A folytatáshoz erősítsd meg az e-mail-címedet.",
            "Check your email to confirm your address."
          )
        )
      } else {
        location.replace(callbackURL)
        return
      }
    } catch {
      setError(failed)
    }
    setBusy(false)
  }
  function switchMode(signup: boolean) {
    if (signup === register) return
    setError("")
    setNotice("")
    document.getElementById("email")?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    const next = new URLSearchParams(params.toString())
    next.delete("join")
    next.delete("autherror")
    next.set("account", "1")
    if (signup) next.set("signup", "1")
    else next.delete("signup")
    history.replaceState(
      history.state?.market ? { market: true } : null,
      "",
      "?" + next
    )
  }
  if (reset !== null)
    return (
      <AccountWelcome seller={!pending && !params.has("contact")}>
        <ResetPassword
          initial={reset}
          back={() => setReset(null)}
          done={() => location.replace(destination())}
        />
      </AccountWelcome>
    )
  return (
    <AccountWelcome seller={!pending && !params.has("contact")}>
      <button type="button" className="auth-back" onClick={back}>
        <ArrowLeft size={16} />
        {t("Vissza", "Back")}
      </button>
      <h1>
        {register
          ? t("Fiók létrehozása", "Create account")
          : t("Bejelentkezés", "Sign in")}
      </h1>
      <p className="auth-intro">
        {pending
          ? t(
              "A figyelő beállításához jelentkezz be vagy regisztrálj.",
              "Sign in or create an account to set up your alert."
            )
          : seller
            ? t(
                "Nézd meg, hányan keresnek ilyen otthont, és küldd el nekik a hirdetésedet.",
                "See how many people want a home like yours and send it to them."
              )
            : register
              ? t(
                  "Ingyenes, akár otthont keresel, akár hirdetsz.",
                  "Free whether you’re searching or listing."
                )
              : t(
                  "Térj vissza a mentéseidhez és a figyelőidhez.",
                  "Access your saved homes and alerts."
                )}
      </p>
      {pending && <p className="auth-summary">{pending}</p>}
      <form
        className="access-form"
        onSubmit={(event) => {
          event.preventDefault()
          void submit(new FormData(event.currentTarget))
        }}
      >
        <div className="access-field">
          <Label htmlFor="email">{t("E-mail-cím")}</Label>
          <Input
            type="email"
            id="email"
            name="email"
            placeholder={t("pelda@example.com", "name@example.com")}
            autoComplete="email"
            required
          />
        </div>
        <div className="access-field">
          <div className="code-label">
            <Label htmlFor="password">{t("Jelszó", "Password")}</Label>
            {register ? (
              <span id="password-hint">
                {t("Legalább 8 karakter", "At least 8 characters")}
              </span>
            ) : (
              <button
                type="button"
                className="textlink"
                onClick={() => {
                  setError("")
                  setReset(
                    document.querySelector<HTMLInputElement>("#email")?.value ??
                      ""
                  )
                }}
              >
                {t("Elfelejtett jelszó?", "Forgot password?")}
              </button>
            )}
          </div>
          <Input
            type="password"
            id="password"
            name="password"
            minLength={register ? 8 : 1}
            maxLength={128}
            autoComplete={register ? "new-password" : "current-password"}
            aria-invalid={!!error}
            aria-describedby={
              error ? "password-error" : register ? "password-hint" : undefined
            }
            onChange={() => setError("")}
            required
          />
          {error && (
            <p role="alert" id="password-error">
              {error}
            </p>
          )}
          {notice && <p role="status">{notice}</p>}
        </div>
        <Button type="submit" disabled={busy} className="action">
          {register ? t("Tovább", "Continue") : t("Bejelentkezés")}{" "}
          <ArrowRight size={17} />
        </Button>
      </form>
      <div className="auth-divider">{t("vagy", "or")}</div>
      <Button
        type="button"
        variant="outline"
        className="auth-google"
        disabled={busy}
        onClick={() => submit()}
      >
        <svg
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          className="size-4"
          viewBox="0 0 256 262"
        >
          <path
            fill="currentColor"
            d="M255.878 133.451c0-10.734-.871-18.567-2.756-26.69H130.55v48.448h71.947c-1.45 12.04-9.283 30.172-26.69 42.356l-.244 1.622l38.755 30.023l2.685.268c24.659-22.774 38.875-56.282 38.875-96.027"
          ></path>
          <path
            fill="currentColor"
            d="M130.55 261.1c35.248 0 64.839-11.605 86.453-31.622l-41.196-31.913c-11.024 7.688-25.82 13.055-45.257 13.055c-34.523 0-63.824-22.773-74.269-54.25l-1.531.13l-40.298 31.187l-.527 1.465C35.393 231.798 79.49 261.1 130.55 261.1"
          ></path>
          <path
            fill="currentColor"
            d="M56.281 156.37c-2.756-8.123-4.351-16.827-4.351-25.82c0-8.994 1.595-17.697 4.206-25.82l-.073-1.73L15.26 71.312l-1.335.635C5.077 89.644 0 109.517 0 130.55s5.077 40.905 13.925 58.602z"
          ></path>
          <path
            fill="currentColor"
            d="M130.55 50.479c24.514 0 41.05 10.589 50.479 19.438l36.844-35.974C195.245 12.91 165.798 0 130.55 0C79.49 0 35.393 29.301 13.925 71.947l42.211 32.783c10.59-31.477 39.891-54.251 74.414-54.251"
          ></path>
        </svg>
        <span>Google</span>
      </Button>
      <p className="auth-switch">
        {register
          ? t("Van már fiókod?", "Already registered?")
          : t("Még nincs fiókod?", "New here?")}{" "}
        <button
          type="button"
          disabled={busy}
          onClick={() => switchMode(!register)}
        >
          {register
            ? t("Bejelentkezés", "Sign in")
            : t("Regisztráció", "Sign up")}
        </button>
      </p>
    </AccountWelcome>
  )
}
