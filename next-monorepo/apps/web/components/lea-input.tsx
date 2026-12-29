import { useCopy } from "./language"
import { ArrowUp } from "lucide-react"

import { useRef, type KeyboardEvent } from "react"

export function useMessageRecall(
  history: string[],
  value: string,
  change: (value: string) => void
) {
  const cursor = useRef<{ index: number; draft: string; value: string } | null>(
    null
  )
  function reset() {
    cursor.current = null
  }
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (
      e.nativeEvent.isComposing ||
      e.altKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.metaKey
    )
      return
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return
    const active = cursor.current?.value === value ? cursor.current : null
    if (!history.length || (!active && e.key === "ArrowDown")) return
    e.preventDefault()
    const draft = active?.draft ?? value
    const index = Math.max(
      0,
      (active?.index ?? history.length) + (e.key === "ArrowUp" ? -1 : 1)
    )
    const next = history[index]
    cursor.current = next === undefined ? null : { index, draft, value: next }
    change(next ?? draft)
  }
  return { onKeyDown, reset }
}

export function LeaInput({
  history,
  value,
  placeholder,
  onChange,
  send,
  reply = false,
}: {
  history: string[]
  value: string
  placeholder: string
  onChange: (value: string) => void
  send: (text: string) => void
  reply?: boolean
}) {
  const tr = useCopy()

  const recall = useMessageRecall(history, value, onChange)
  const text = value.trim()
  return (
    <form
      className="answer-line"
      onSubmit={(e) => {
        e.preventDefault()
        recall.reset()
        if (text) send(text)
      }}
    >
      <input
        aria-label={reply ? tr("Válasz Leának") : tr("Kérdés Leának")}
        name="message"
        placeholder={placeholder}
        autoComplete="off"
        maxLength={300}
        value={value}
        onKeyDown={recall.onKeyDown}
        onChange={(e) => {
          recall.reset()
          onChange(e.target.value)
        }}
      />
      <button
        type="submit"
        className="circle"
        aria-label={reply ? tr("Válasz küldése") : tr("Küldés")}
        disabled={!text}
      >
        <ArrowUp />
      </button>
    </form>
  )
}
