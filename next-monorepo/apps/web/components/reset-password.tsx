import { useState } from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { authClient } from "@/lib/auth-client"
import { useCopy } from "./language"

// The client may return an API error or throw it. Errors without a status, such
// as a lost connection, still throw.
async function failure(call: Promise<{ error: unknown }>) {
  const error = await call.then(
    (r) => r.error,
    (e: unknown) => e
  )
  if (!error) return 0
  const status = (error as { status?: unknown }).status
  if (typeof status !== "number") throw error
  return status
}

// Requests a code, then sets the new password. The first step never reveals
// whether an account exists for the address.
export function ResetPassword({
  initial,
  back,
  done,
}: {
  initial: string
  back: () => void
  done: () => void
}) {
  const t = useCopy()
  const [email, setEmail] = useState(initial)
  const [sent, setSent] = useState(false)
  const [busy, wait] = useState(false)
  const [error, warn] = useState("")
  async function run(work: () => Promise<string>) {
    if (busy) return
    wait(true)
    warn("")
    try {
      warn(await work())
    } catch {
      warn(
        t("Nem sikerült. Próbáld újra később.", "That failed. Try again later.")
      )
    }
    wait(false)
  }
  const busyMessage = t(
    "Túl sok próbálkozás. Próbáld újra később.",
    "Too many attempts. Try again later."
  )
  const address = email.trim().toLowerCase()
  const request = () =>
    run(async () => {
      const status = await failure(
        authClient.emailOtp.requestPasswordReset({ email: address })
      )
      if (status === 429) return busyMessage
      if (status) throw Error()
      setSent(true)
      return ""
    })
  const change = (form: FormData) =>
    run(async () => {
      const password = String(form.get("password"))
      const status = await failure(
        authClient.emailOtp.resetPassword({
          email: address,
          otp: String(form.get("code")).trim(),
          password,
        })
      )
      if (status === 429) return busyMessage
      if (status >= 500) throw Error()
      if (status)
        return t(
          "A kód hibás vagy lejárt. Ellenőrizd, vagy kérj újat.",
          "The code is wrong or has expired. Check it or request another."
        )
      // The password has changed, so a failed sign-in just returns to the form.
      if (await failure(authClient.signIn.email({ email: address, password })))
        back()
      else done()
      return ""
    })
  return (
    <>
      <button type="button" className="auth-back" onClick={back}>
        <ArrowLeft size={16} />
        {t("Vissza a bejelentkezéshez", "Back to sign in")}
      </button>
      <h1>{t("Új jelszó", "Reset password")}</h1>
      <p className="auth-intro" role={sent ? "status" : undefined}>
        {sent
          ? t(
              `Ha van fiók a(z) ${address} címmel, elküldtük a kódot. Nézd meg a spam mappát is.`,
              `If ${address} has an account, we’ve sent a code. Check your spam folder too.`
            )
          : t(
              "Add meg az e-mail-címedet, és küldünk egy kódot.",
              "Enter your email and we’ll send you a code."
            )}
      </p>
      <form
        key={String(sent)}
        className="access-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (sent) void change(new FormData(e.currentTarget))
          else void request()
        }}
      >
        {sent ? (
          <>
            <div className="access-field">
              <Label htmlFor="reset-code">
                {t("E-mailben kapott kód", "Code from your email")}
              </Label>
              <Input
                id="reset-code"
                name="code"
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={12}
                autoFocus
                required
              />
            </div>
            <div className="access-field">
              <div className="code-label">
                <Label htmlFor="new-password">
                  {t("Új jelszó", "New password")}
                </Label>
                <span id="new-password-hint">
                  {t("Legalább 8 karakter", "At least 8 characters")}
                </span>
              </div>
              <Input
                id="new-password"
                name="password"
                type="password"
                autoComplete="new-password"
                aria-describedby="new-password-hint"
                minLength={8}
                maxLength={128}
                required
              />
            </div>
          </>
        ) : (
          <div className="access-field">
            <Label htmlFor="reset-email">{t("E-mail-cím")}</Label>
            <Input
              id="reset-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
              required
            />
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        <Button type="submit" className="action" disabled={busy}>
          {sent
            ? t("Jelszó mentése", "Save password")
            : t("Kód küldése", "Send code")}{" "}
          <ArrowRight size={17} />
        </Button>
      </form>
      {sent && (
        <p className="auth-switch">
          <button type="button" disabled={busy} onClick={() => void request()}>
            {t("Új kód kérése", "Request another code")}
          </button>
        </p>
      )}
    </>
  )
}
