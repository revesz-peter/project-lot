import { ArrowUp } from "lucide-react"

export function LeaInput({
  value,
  placeholder,
  onChange,
  send,
  reply = false,
}: {
  value: string
  placeholder: string
  onChange: (value: string) => void
  send: (text: string) => void
  reply?: boolean
}) {
  const text = value.trim()
  return (
    <form
      className="answer-line"
      onSubmit={(e) => {
        e.preventDefault()
        if (text) send(text)
      }}
    >
      <input
        aria-label={reply ? "Válasz Leának" : "Kérdés Leának"}
        name="message"
        placeholder={placeholder}
        autoComplete="off"
        maxLength={300}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="submit"
        className="circle"
        aria-label={reply ? "Válasz küldése" : "Küldés"}
        disabled={!text}
      >
        <ArrowUp />
      </button>
    </form>
  )
}
