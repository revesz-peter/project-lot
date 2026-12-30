import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { authClient } from "@/lib/auth-client"
import { useAccount } from "@/lib/account-store"
import { useCopy } from "./language"

export function VerifyEmail({ email }: { email: string }) {
  const tr = useCopy()
  const store = useAccount()
  const [code, setCode] = useState("")
  const [sent, setSent] = useState(false)
  const [busy, wait] = useState(false)
  const [error, warn] = useState("")
  async function submit(verify: boolean) {
    if (busy) return
    wait(true)
    warn("")
    try {
      if (!(await store.flush())) throw Error()
      if (verify) {
        const result = await authClient.emailOtp.verifyEmail({
          email,
          otp: code.trim(),
        })
        if (result.error) throw Error()
        location.reload()
        return
      }
      const result = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "email-verification",
      })
      if (result.error) throw Error()
      setSent(true)
      setCode("")
    } catch {
      warn(
        verify
          ? tr(
              "Ellenőrizd a kódot, vagy kérj újat.",
              "Check your code or request a new one."
            )
          : tr(
              "Nem sikerült elküldeni a kódot. Próbáld később.",
              "Could not send a code. Try again later."
            )
      )
    } finally {
      wait(false)
    }
  }
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        void submit(sent)
      }}
    >
      <p>
        {tr(
          "A folytatáshoz erősítsd meg az e-mail-címedet.",
          "Verify your email to continue."
        )}{" "}
        <strong style={{ overflowWrap: "anywhere" }}>{email}</strong>
      </p>
      {sent && (
        <label>
          {tr("E-mailben kapott kód", "Code from your email")}
          <input
            autoComplete="one-time-code"
            inputMode="numeric"
            required
            maxLength={12}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <Button type="submit" className="action" disabled={busy}>
        {sent
          ? tr("Megerősítés", "Verify email")
          : tr("Kód küldése", "Send code")}
      </Button>
      {sent && (
        <button
          type="button"
          className="textlink"
          disabled={busy}
          onClick={() => submit(false)}
        >
          {tr("Új kód kérése", "Request another code")}
        </button>
      )}
    </form>
  )
}
