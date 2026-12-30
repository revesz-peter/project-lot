import { useCopy } from "./language"
import { useEffect, useRef, useState } from "react"
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Globe2,
  Phone,
  Video,
  Check,
} from "lucide-react"
import { useStored } from "@/lib/account-store"

const types = {
  call: { label: "Telefonhívás", duration: 15, icon: Phone },
  visit: { label: "Megtekintés", duration: 30, icon: CalendarDays },
  video: { label: "Videóhívás", duration: 30, icon: Video },
}
type Kind = keyof typeof types
type Booking = {
  id: string
  homeId: string
  kind: Kind
  day: string
  time: string
  name: string
  contact: string
}
const slots = [
  "09:00",
  "10:00",
  "11:30",
  "13:00",
  "14:30",
  "16:00",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
]
const weekdays = ["H", "K", "Sze", "Cs", "P", "Szo", "V"]
function budapestNow() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Budapest",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(new Date())
    .replace(" ", "T")
}
function asDate(key: string) {
  return new Date(key + "T12:00:00")
}
function dayKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-")
}
function monthDays(month: string) {
  const first = asDate(month)
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  return Array.from(
    { length: count },
    (_, i) => month.slice(0, 8) + String(i + 1).padStart(2, "0")
  )
}
function label(day: string) {
  return asDate(day).toLocaleDateString("hu-HU", {
    month: "long",
    day: "numeric",
    weekday: "long",
  })
}

// Keep local wall time in the file so calendar clients apply Budapest daylight saving.
function calendarFile(event: Booking, property: string) {
  const { label, duration } = types[event.kind]
  const escape = (text: string) =>
    text.replace(/([\\,;])/g, "\\$1").replace(/\r?\n/g, "\\n")
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ingatlan1//Demo//HU",
    "BEGIN:VEVENT",
    "UID:" + event.id + "@ingatlan1.local",
    "DTSTAMP:" +
      new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
      "Z",
    "DTSTART;TZID=Europe/Budapest:" +
      event.day.replaceAll("-", "") +
      "T" +
      event.time.replace(":", "") +
      "00",
    "DURATION:PT" + duration + "M",
    "SUMMARY:" + label + " · " + escape(property),
    "DESCRIPTION:" +
      escape([event.name, event.contact].filter(Boolean).join(" · ")),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
  return (
    "data:text/calendar;charset=utf-8," + encodeURIComponent(lines.join("\r\n"))
  )
}

type Props = {
  property: string
  homeId: string
  names?: string[]
  initialName?: string
  onBooked?: (name: string, visit: boolean) => void
}

export function AppointmentCalendar({
  homeId,
  property,
  names = [],
  initialName = "",
  onBooked,
}: Props) {
  const tr = useCopy()

  const [bookings, save] = useStored<Booking[]>("appointments", [])
  const [now, tick] = useState(budapestNow)
  useEffect(() => {
    const timer = setInterval(() => tick(budapestNow()), 30000)
    return () => clearInterval(timer)
  }, [])
  const today = now.slice(0, 10)
  const firstMonth = today.slice(0, 7) + "-01"
  const [selected, select] = useState(() => {
    const next = asDate(today)
    next.setDate(next.getDate() + 1)
    return dayKey(next)
  })
  const [month, show] = useState(selected.slice(0, 7) + "-01")
  const [kind, change] = useState<Kind>(initialName ? "visit" : "call")
  const [slot, pick] = useState("")
  const time = slot.slice(11)
  const [name, identify] = useState(initialName)
  const [contact, reach] = useState("")
  const [editing, edit] = useState("")
  const [cancelling, confirmCancel] = useState("")
  const [status, notify] = useState("")
  const body = useRef<HTMLDivElement>(null)
  const times = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (status) body.current?.parentElement?.scrollIntoView({ block: "start" })
  }, [status])
  const upcoming = bookings.filter((b) => b.day + "T" + b.time > now)
  const mine = upcoming
    .filter((b) => b.homeId === homeId)
    .sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time))
  // Check the whole interval, including in-progress calls and other properties.
  function available(day: string, time: string) {
    if (!time || day + "T" + time <= now) return false
    const minutes = (t: string) =>
      Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
    const start = minutes(time),
      end = start + types[kind].duration
    return (
      end <= 1440 &&
      !bookings.some(
        (b) =>
          b.day === day &&
          b.id !== editing &&
          minutes(b.time) < end &&
          minutes(b.time) + types[b.kind].duration > start
      )
    )
  }
  const days = monthDays(month)
  const day =
    selected.startsWith(month.slice(0, 7)) && selected >= today
      ? selected
      : days.find((d) => d >= today)
  function move(delta: number) {
    const date = asDate(month)
    date.setMonth(date.getMonth() + delta)
    show(dayKey(date))
    pick("")
  }
  function reset() {
    edit("")
    identify("")
    reach("")
    pick("")
    confirmCancel("")
  }
  function reschedule(b: Booking) {
    edit(b.id)
    identify(b.name)
    reach(b.contact)
    change(b.kind)
    select(b.day)
    show(b.day.slice(0, 7) + "-01")
    pick("")
    notify("")
    confirmCancel("")
    body.current?.scrollIntoView({ block: "nearest" })
  }
  const isEmail = kind === "video"
  const choosing = day && slot.startsWith(day + "T")
  const existing = mine.find((b) => b.id === editing)
  const summary = editing
    ? "Időpont módosítása"
    : "Egyeztetett időpont rögzítése"
  return (
    <section className="booking" aria-label={tr("Időpontok")}>
      {mine.length > 0 && (
        <div className="agenda">
          <h3>{tr("Közelgő időpontok")}</h3>
          {mine.map((b) => {
            const { icon: Icon, label: kindLabel, duration } = types[b.kind]
            return (
              <div key={b.id} className="agenda-entry">
                <Icon size={18} />
                <div>
                  <b>
                    {label(b.day)} · {b.time}
                  </b>
                  <span>
                    {kindLabel} · {duration} {tr("perc ·")} {b.name}
                    {b.contact && " · " + b.contact}
                  </span>
                </div>
                {cancelling === b.id ? (
                  <>
                    <button onClick={() => confirmCancel("")}>
                      {tr("Mégse")}
                    </button>
                    <button
                      className="cancel-booking"
                      onClick={() => {
                        if (save(bookings.filter((item) => item.id !== b.id))) {
                          if (editing === b.id) reset()
                          confirmCancel("")
                          notify("Időpont lemondva.")
                        }
                      }}
                    >
                      {tr("Lemondás megerősítése")}
                    </button>
                  </>
                ) : (
                  <>
                    <a
                      href={calendarFile(b, property)}
                      download={"ingatlan1-" + b.day + ".ics"}
                      aria-label={tr("Mentés saját naptárba")}
                      title={tr("Mentés saját naptárba (.ics)")}
                    >
                      <CalendarPlus size={17} />
                    </a>
                    <button onClick={() => reschedule(b)}>
                      {tr("Módosítás")}
                    </button>
                    <button onClick={() => confirmCancel(b.id)}>
                      {tr("Lemondás")}
                    </button>
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}
      <div role="status">{status}</div>
      <div className="booking-body" ref={body}>
        <div className="booking-title">
          <h3>
            {tr(summary)}
            {!time && name ? " · " + name : ""}
          </h3>
          {editing ? (
            <button onClick={reset}>{tr("Mégse")}</button>
          ) : (
            <span>
              <Globe2 size={14} />
              {tr("Budapesti idő")}
            </span>
          )}
        </div>
        <div className="booking-kinds">
          {(Object.keys(types) as Kind[]).map((id) => {
            const { icon: Icon, label, duration } = types[id]
            return (
              <button
                key={id}
                aria-pressed={kind === id}
                onClick={() => {
                  if ((id === "video") !== isEmail) reach("")
                  change(id)
                  notify("")
                }}
              >
                <Icon size={18} />
                <span>{tr(label)}</span>
                <small>
                  {duration} {tr("perc")}
                </small>
              </button>
            )
          })}
        </div>
        <div className="booking-grid">
          <div className="month-picker">
            <div className="booking-month">
              <h4 aria-live="polite">
                {asDate(month).toLocaleDateString("hu-HU", {
                  month: "long",
                  year: "numeric",
                })}
              </h4>
              <button
                disabled={month <= firstMonth}
                aria-label={tr("Előző hónap")}
                onClick={() => move(-1)}
              >
                <ChevronLeft size={17} />
              </button>
              <button
                aria-label={tr("Következő hónap")}
                onClick={() => move(1)}
              >
                <ChevronRight size={17} />
              </button>
            </div>
            <div className="month-grid">
              {weekdays.map((d) => (
                <span key={d}>{d}</span>
              ))}
              {days.map((d, i) => (
                <button
                  key={d}
                  style={
                    i === 0
                      ? {
                          gridColumnStart:
                            ((asDate(month).getDay() + 6) % 7) + 1,
                        }
                      : undefined
                  }
                  aria-label={label(d)}
                  aria-current={d === today ? "date" : undefined}
                  aria-pressed={day === d}
                  data-event={mine.some((b) => b.day === d)}
                  disabled={d < today}
                  onClick={() => {
                    select(d)
                    pick("")
                    notify("")
                    times.current?.scrollIntoView({ block: "nearest" })
                  }}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
          <div className="booking-slots" ref={times}>
            {day ? (
              <>
                <div className="booking-day">
                  <h4>{label(day)}</h4>
                  <span>
                    <Clock3 size={14} /> {types[kind].duration} {tr("perc")}
                  </span>
                </div>
                {choosing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const start = day + "T" + time
                      if (!name.trim()) return
                      if (
                        start <= budapestNow() ||
                        !available(day, time) ||
                        (editing && !existing)
                      ) {
                        tick(budapestNow())
                        pick("")
                        notify(
                          "Ez az időpont már nem elérhető. Válassz másikat."
                        )
                        return
                      }
                      const next = {
                        id: editing || crypto.randomUUID(),
                        day,
                        time,
                        kind,
                        name: name.trim(),
                        contact: contact.trim(),
                        homeId,
                      }
                      if (
                        save([
                          ...bookings.filter((b) => b.id !== editing),
                          next,
                        ])
                      ) {
                        onBooked?.(next.name, kind === "visit")
                        notify(
                          editing
                            ? "Módosítás mentve."
                            : "Időpont mentve a demóban."
                        )
                        reset()
                      }
                    }}
                  >
                    <button
                      type="button"
                      className="chosen-time"
                      onClick={() => pick("")}
                    >
                      <ChevronLeft size={16} />
                      {tr("Időpontjavaslatok")}
                    </button>
                    <label>
                      {tr("Egyeztetett kezdés")}
                      <input
                        type="time"
                        required
                        value={time}
                        onChange={(e) => pick(day + "T" + e.target.value)}
                      />
                    </label>
                    {time && !available(day, time) && (
                      <p role="alert">
                        Válassz jövőbeli, szabad időpontot, amely még aznap
                        véget ér.
                      </p>
                    )}
                    <label>
                      {tr("Érdeklődő neve")}
                      <input
                        name="name"
                        list="inquiry-names"
                        maxLength={70}
                        value={name}
                        onChange={(e) => identify(e.target.value)}
                        placeholder={tr("Teljes név")}
                        required
                      />
                    </label>
                    {names.length > 0 && (
                      <datalist id="inquiry-names">
                        {names.map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </datalist>
                    )}
                    <label>
                      {isEmail ? tr("E-mail-cím") : tr("Telefonszám")}
                      {tr("(opcionális)")}
                      <input
                        name="contact"
                        type={isEmail ? "email" : "tel"}
                        pattern={isEmail ? undefined : "[+0-9 \\(\\)\\-]{6,24}"}
                        placeholder={
                          isEmail ? "nev@pelda.hu" : "+36 30 123 4567"
                        }
                        value={contact}
                        onChange={(e) => reach(e.target.value)}
                        maxLength={100}
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={!name.trim() || !available(day, time)}
                    >
                      <Check size={16} />
                      {editing
                        ? tr("Módosítás mentése")
                        : tr("Időpont mentése")}
                    </button>
                  </form>
                ) : (
                  <div className="slot-grid">
                    {slots.map((t) => (
                      <button
                        key={t}
                        disabled={!available(day, t)}
                        onClick={() => {
                          pick(day + "T" + t)
                          notify("")
                        }}
                      >
                        {t}
                      </button>
                    ))}
                    <button
                      className="custom-time"
                      onClick={() => {
                        pick(day + "T")
                        notify("")
                      }}
                    >
                      {tr("Más időpont megadása")}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p>Ebben a hónapban nincs szabad időpont.</p>
            )}
          </div>
        </div>
      </div>
      <small>
        {tr(
          "Demó · Nem küldünk meghívót vagy videólinket.",
          "Demo · No invitation or video link is sent."
        )}
      </small>
    </section>
  )
}
