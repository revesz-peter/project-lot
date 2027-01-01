"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react"
import { useCopy } from "@/components/language"
import { authClient } from "./auth-client"
import { validKey, type AccountData, type Item } from "./account-data"

export const guestKey = "lot:guest"
export function guestItems(): Record<string, unknown> {
  try {
    return JSON.parse(sessionStorage.getItem(guestKey) ?? "{}")
  } catch {
    return {}
  }
}

// A store belongs to one React root. Never share a server-side singleton between requests.
class AccountStore {
  readonly user
  readonly initial = new Map<string, unknown>()
  readonly values = new Map<string, unknown>()
  private revisions = new Map<string, number>()
  private pending = new Set<string>()
  private syncing?: Promise<boolean>
  private listeners = new Set<() => void>()
  private channel?: BroadcastChannel
  error = 0
  constructor({ user, items }: AccountData) {
    this.user = user
    for (const { key, value, revision } of items) {
      this.initial.set(key, value)
      this.values.set(key, value)
      this.revisions.set(key, revision)
    }
    if (!user && typeof window !== "undefined") {
      for (const [key, value] of Object.entries(guestItems()))
        if (validKey(key)) this.values.set(key, value)
    }
  }
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
  notify() {
    this.listeners.forEach((listener) => listener())
  }
  revision(key: string) {
    return this.revisions.get(key) ?? 0
  }
  get dirty() {
    return !!this.pending.size
  }
  set(key: string, value: unknown) {
    if (!validKey(key)) return false
    this.values.set(key, value)
    if (this.user) {
      this.pending.add(key)
      queueMicrotask(() => void this.flush())
    } else {
      // Anonymous drafts expire with the tab, including across OAuth redirects.
      try {
        sessionStorage.setItem(
          guestKey,
          JSON.stringify(Object.fromEntries(this.values))
        )
      } catch {
        this.error = 507
      }
    }
    this.notify()
    return true
  }
  async flush(): Promise<boolean> {
    if (!this.user || !this.dirty) return true
    if (!this.syncing)
      this.syncing = this.drain(this.user.id).finally(() => {
        this.syncing = undefined
      })
    return (await this.syncing) && (!this.dirty || this.flush())
  }
  private async drain(owner: string) {
    try {
      while (this.pending.size) {
        const batch = Array.from(this.pending, (key) => ({
          key,
          value: this.values.get(key),
          revision: this.revision(key),
        }))
        const body = JSON.stringify(batch)
        const res = await fetch("/api/account-state", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-account": owner },
          body,
          keepalive: body.length < 20000,
        })
        if (!res.ok) {
          this.error = res.status
          return false
        }
        const { items }: { items: Pick<Item, "key" | "revision">[] } =
          await res.json()
        for (const { key, revision } of items) this.revisions.set(key, revision)
        for (const { key, value } of batch)
          if (this.values.get(key) === value) this.pending.delete(key)
      }
      this.error = 0
      return true
    } catch {
      this.error = 503
      return false
    } finally {
      this.notify()
    }
  }
  listenForSessionChanges() {
    if (typeof BroadcastChannel === "undefined") return () => {}
    const channel = new BroadcastChannel("lot-auth")
    this.channel = channel
    channel.onmessage = (event) => {
      if (event.data !== (this.user?.id ?? null)) location.reload()
    }
    if (this.user && new URLSearchParams(location.search).has("welcome"))
      channel.postMessage(this.user.id)
    return () => {
      channel.close()
      this.channel = undefined
    }
  }
  // The server already removed the account and its session.
  closed() {
    this.pending.clear()
    this.channel?.postMessage(null)
    location.replace("/")
  }
  async logout() {
    if (!(await this.flush())) return
    try {
      if ((await authClient.signOut()).error) throw Error()
      this.channel?.postMessage(null)
      location.replace("/")
    } catch {
      this.error = 502
      this.notify()
    }
  }
}

const Context = createContext<AccountStore | null>(null)
export function useAccount() {
  const store = useContext(Context)
  if (!store) throw Error("AccountProvider missing")
  return store
}
export function useStored<T>(key: string, initial: T) {
  const store = useAccount()
  const current = useSyncExternalStore(
    store.subscribe,
    () => store.values.get(key),
    () => store.initial.get(key)
  )
  const save = useCallback((value: T) => store.set(key, value), [store, key])
  return [current === undefined ? initial : (current as T), save] as const
}
export function AccountProvider({
  initial,
  children,
}: {
  initial: AccountData
  children: React.ReactNode
}) {
  const [store] = useState(() => new AccountStore(initial))
  const t = useCopy()
  const error = useSyncExternalStore(
    store.subscribe,
    () => store.error,
    () => 0
  )
  useEffect(() => {
    function guard(e: BeforeUnloadEvent) {
      if (store.dirty) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) location.reload()
    }
    function retry() {
      if (store.dirty) void store.flush()
    }
    const disconnect = store.listenForSessionChanges()
    window.addEventListener("beforeunload", guard)
    window.addEventListener("pageshow", restore)
    window.addEventListener("online", retry)
    return () => {
      window.removeEventListener("beforeunload", guard)
      window.removeEventListener("pageshow", restore)
      window.removeEventListener("online", retry)
      disconnect()
    }
  }, [store])
  const reload = [401, 403, 409, 507].includes(error)
  return (
    <Context.Provider value={store}>
      {children}
      {!!error && (
        <div role="alert" className="sync-error">
          {error === 502
            ? t("Sikertelen kijelentkezés.", "Sign-out failed.")
            : error === 409
              ? t(
                  "Másik ablakban változtak az adatok. Az újratöltés elveti a nem mentett módosításokat.",
                  "Another tab changed this data. Reloading discards unsaved edits."
                )
              : error === 401 || error === 403
                ? t(
                    "A bejelentkezés megváltozott. A módosításokat nem mentettük.",
                    "Your session changed. Edits are unsaved."
                  )
                : error === 507
                  ? t(
                      "Az ideiglenes mentés nem sikerült.",
                      "Tab storage unavailable."
                    )
                  : t(
                      "A módosításokat nem sikerült menteni.",
                      "Changes could not be saved."
                    )}
          <button
            onClick={() =>
              reload
                ? location.reload()
                : error === 502
                  ? store.logout()
                  : store.flush()
            }
          >
            {reload ? t("Újratöltés", "Reload") : t("Újra", "Retry")}
          </button>
        </div>
      )}
    </Context.Provider>
  )
}
