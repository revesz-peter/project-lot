import { useState } from "react"
import { ArrowDown } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { AccountFeatures } from "./account-features"
import { Label } from "@workspace/ui/components/label"

type Props = {
  seller: boolean
  pending?: string
  finish: (email: string, register: boolean) => void
}

export default function SignUp({ pending, finish, seller }: Props) {
  const [register, setRegister] = useState(false)
  const [error, setError] = useState(false)

  return (
    <div className="account-welcome">
      <section className="account-entry">
        <div className="text-center">
          <h1 className="auth-title">
            {register ? "Fiók létrehozása" : "Bejelentkezés"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {pending
              ? "A figyelő beállításához fiók szükséges."
              : seller
                ? "Kezeld a hirdetéseidet és kövesd az érdeklődőket."
                : register
                  ? "A keresés és az értesítések ingyenesek."
                  : "Mentsd el a kedvenceidet, és kérj értesítést az új találatokról. Vevőként minden funkció ingyenes."}
          </p>
          {pending && <p className="mt-2 text-sm font-medium">{pending}</p>}
          <button
            type="button"
            className="tour-start"
            onClick={() => {
              const tour = document.getElementById("account-tour")
              tour?.focus({ preventScroll: true })
              tour?.scrollIntoView()
            }}
          >
            Mit tud az ingatlan1? <ArrowDown size={14} />
          </button>
        </div>

        <Card variant="outline" className="auth-card mt-6 p-6 sm:p-8">
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault()
              const fields = new FormData(event.currentTarget)
              if (fields.get("code") !== "123456") {
                setError(true)
                return
              }
              finish(String(fields.get("email")).trim().toLowerCase(), register)
            }}
          >
            <div className="space-y-3">
              <Label htmlFor="email">E-mail-cím</Label>
              <Input
                type="email"
                id="email"
                name="email"
                className="h-11 text-base md:text-sm"
                placeholder="pelda@example.com"
                autoComplete="email"
                required
              />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="code">Hatjegyű kód</Label>
                <span className="text-xs text-muted-foreground" id="code-hint">
                  Demókód <b className="font-medium tracking-wide">123456</b>
                </span>
              </div>
              <Input
                type="text"
                inputMode="numeric"
                id="code"
                name="code"
                className="h-11 text-base tracking-widest"
                maxLength={6}
                autoComplete="off"
                aria-invalid={error}
                aria-describedby={error ? "code-error" : "code-hint"}
                onChange={() => setError(false)}
                required
              />
              {error && (
                <p role="alert" id="code-error" className="text-sm">
                  Hibás kód. Írd be a 123456 demókódot.
                </p>
              )}
            </div>
            <Button type="submit" className="action h-11 w-full">
              {register ? "Fiók létrehozása" : "Bejelentkezés"}
            </Button>
          </form>
          <div className="my-6 flex items-center gap-3">
            <hr className="flex-1" />
            <span className="text-xs text-muted-foreground">vagy</span>
            <hr className="flex-1" />
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-10 w-full"
            onClick={() => finish("google@example.com", register)}
          >
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              className="size-4 grayscale"
              viewBox="0 0 256 262"
            >
              <path
                fill="#4285f4"
                d="M255.878 133.451c0-10.734-.871-18.567-2.756-26.69H130.55v48.448h71.947c-1.45 12.04-9.283 30.172-26.69 42.356l-.244 1.622l38.755 30.023l2.685.268c24.659-22.774 38.875-56.282 38.875-96.027"
              ></path>
              <path
                fill="#34a853"
                d="M130.55 261.1c35.248 0 64.839-11.605 86.453-31.622l-41.196-31.913c-11.024 7.688-25.82 13.055-45.257 13.055c-34.523 0-63.824-22.773-74.269-54.25l-1.531.13l-40.298 31.187l-.527 1.465C35.393 231.798 79.49 261.1 130.55 261.1"
              ></path>
              <path
                fill="#fbbc05"
                d="M56.281 156.37c-2.756-8.123-4.351-16.827-4.351-25.82c0-8.994 1.595-17.697 4.206-25.82l-.073-1.73L15.26 71.312l-1.335.635C5.077 89.644 0 109.517 0 130.55s5.077 40.905 13.925 58.602z"
              ></path>
              <path
                fill="#eb4335"
                d="M130.55 50.479c24.514 0 41.05 10.589 50.479 19.438l36.844-35.974C195.245 12.91 165.798 0 130.55 0C79.49 0 35.393 29.301 13.925 71.947l42.211 32.783c10.59-31.477 39.891-54.251 74.414-54.251"
              ></path>
            </svg>
            <span>Google</span>
          </Button>
        </Card>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {register ? "Van már fiókod?" : "Még nincs fiókod?"}{" "}
          <button
            type="button"
            className="font-medium text-primary hover:underline"
            onClick={() => {
              setError(false)
              setRegister(!register)
            }}
          >
            {register ? "Bejelentkezés" : "Regisztráció"}
          </button>
        </p>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Demófelület. Használj tesztcímet. A Google gomb helyi próbafiókot nyit
          meg.
        </p>
      </section>
      <AccountFeatures seller={seller} pending={!!pending} />
    </div>
  )
}
