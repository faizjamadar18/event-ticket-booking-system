import { useEffect, useRef, useState, type ReactNode } from 'react'
import './event-schedule.css'

const cities = {
  'America/Los_Angeles': 'Los Angeles', 'America/Chicago': 'Chicago', 'America/Toronto': 'Toronto',
  'America/New_York': 'New York', 'America/Sao_Paulo': 'São Paulo', 'Europe/London': 'London',
  'Europe/Madrid': 'Madrid', 'Europe/Paris': 'Paris', 'Asia/Dubai': 'Dubai', 'Asia/Kolkata': 'Kolkata',
  'Asia/Singapore': 'Singapore', 'Asia/Tokyo': 'Tokyo', 'Australia/Sydney': 'Sydney',
}
const zones = Object.entries(cities).map(([id, city]) => ({
  id, city, formatter: new Intl.DateTimeFormat('en', { timeZone: id, timeZoneName: 'longOffset' }),
}))
type Zone = typeof zones[number]
type LocalTime = { date: string; time: string }
const times = Array.from({ length: 48 }, (_, index) =>
  String(Math.floor(index / 2)).padStart(2, '0') + (index % 2 ? ':30' : ':00'))

function offset(zone: Zone, instant: number) {
  const label = zone.formatter.formatToParts(instant).find(part => part.type === 'timeZoneName')?.value
  return label === 'GMT' || !label ? '+00:00' : label.slice(3)
}

function localTime(zone: Zone, instant: number): LocalTime {
  const difference = offset(zone, instant)
  const adjustment = Date.parse('1970-01-01T00:00:00' + difference)
  const local = new Date(instant - adjustment).toISOString()
  return { date: local.slice(0, 10), time: local.slice(11, 16) }
}

// Try both sides of a clock change. A skipped local time has no valid offset.
function toInstant(zone: Zone, { date, time }: LocalTime, original?: string) {
  if (!date || !time) return NaN
  if (original) {
    const saved = localTime(zone, Date.parse(original))
    if (saved.date === date && saved.time === time) return Date.parse(original)
  }
  const wallClock = date + 'T' + time
  const utc = Date.parse(wallClock + 'Z')
  for (const probe of [utc - 86_400_000, utc + 86_400_000]) {
    const candidate = offset(zone, probe)
    const instant = Date.parse(wallClock + candidate)
    if (offset(zone, instant) === candidate) return instant
  }
  return NaN
}

function dateLabel(date: string) {
  return new Date(date).toLocaleDateString('en-GB', {
    timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short',
  }).replace(',', '')
}

function Calendar({ date, minimum, select }: { date: string; minimum: string; select: (date: string) => void }) {
  const [month, setMonth] = useState(() => new Date(date.slice(0, 7) + '-01'))
  const year = month.getUTCFullYear()
  const index = month.getUTCMonth()
  const firstDay = month.getUTCDay()
  const count = new Date(Date.UTC(year, index + 1, 0)).getUTCDate()
  const move = (step: number) => setMonth(new Date(Date.UTC(year, index + step, 1)))
  return <>
    <div className="calendar-month">
      <button type="button" aria-label="Previous month" onClick={() => move(-1)}>‹</button>
      <strong aria-live="polite">{month.toLocaleDateString('en', { timeZone: 'UTC', month: 'long', year: 'numeric' })}</strong>
      <button type="button" aria-label="Next month" onClick={() => move(1)}>›</button>
    </div>
    <div className="calendar-days">
      {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => <span key={day}>{day}</span>)}
      {Array.from({ length: count }, (_, i) => {
        const value = new Date(Date.UTC(year, index, i + 1)).toISOString().slice(0, 10)
        return <button key={value} type="button" style={i === 0 ? { gridColumnStart: firstDay + 1 } : undefined}
          aria-label={dateLabel(value) + ' ' + year} aria-pressed={date === value}
          disabled={value < minimum} onClick={() => select(value)}>{i + 1}</button>
      })}
    </div>
  </>
}

function Picker({ label, value, display, children }: {
  label: string; value: string; display?: ReactNode; children: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  function close() {
    setOpen(false)
    trigger.current?.focus()
  }
  useEffect(() => {
    if (!open) return
    function outside(event: MouseEvent) {
      if (!trigger.current?.parentElement?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('click', outside)
    return () => document.removeEventListener('click', outside)
  }, [open])
  return <div className="schedule-picker" onKeyDown={e => { if (open && e.key === 'Escape') close() }}
    onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
    <button ref={trigger} type="button" aria-expanded={open} aria-label={label + ' ' + value}
      onClick={() => setOpen(!open)}>{display ?? value}</button>
    {open && <div className="schedule-menu">{children(close)}</div>}
  </div>
}

function ScheduleRow({ label, kind, zone, value, minimum, change }: {
  label: string; kind: 'start' | 'end'; zone: Zone; value: LocalTime; minimum: number; change: (value: LocalTime) => void
}) {
  const firstDate = localTime(zone, minimum).date
  return <div className="schedule-row" data-kind={kind}>
    <span className="schedule-marker" aria-hidden="true" />
    <strong>{label}</strong>
    <div className="schedule-pair">
      <Picker label={label + ' date'} value={dateLabel(value.date)}>
        {close => <Calendar date={value.date} minimum={firstDate} select={date => {
          change({ ...value, date })
          close()
        }} />}
      </Picker>
      <Picker label={label + ' time'} value={value.time || 'Time'}>
        {close => times.map(time => <button key={time} type="button" aria-pressed={value.time === time}
          disabled={!(toInstant(zone, { date: value.date, time }) > minimum)}
          onClick={() => { change({ ...value, time }); close() }}>{time}</button>)}
      </Picker>
    </div>
  </div>
}

export function EventSchedule({ current }: { current?: { startsAt: string; endsAt?: string; timeZone?: string } }) {
  const [zone, setZone] = useState(() => zones.find(item => item.id === (current?.timeZone ?? 'Asia/Kolkata')) ?? zones[0])
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    // A slot can become unavailable only at a half-hour boundary.
    const interval = 30 * 60_000
    const timer = window.setTimeout(() => setNow(Date.now()), interval - (Date.now() % interval))
    return () => window.clearTimeout(timer)
  }, [now])
  const [start, setStart] = useState(() => current ? localTime(zone, Date.parse(current.startsAt)) : {
    date: localTime(zone, now).date, time: '',
  })
  const [end, setEnd] = useState(() => current?.endsAt ? localTime(zone, Date.parse(current.endsAt)) : {
    date: start.date, time: '',
  })
  const startsAt = toInstant(zone, start, current?.startsAt)
  const endsAt = toInstant(zone, end, current?.endsAt)
  const earliestEnd = startsAt > now ? startsAt : now
  const zoneOffset = (item: Zone) => {
    const instant = toInstant(item, { date: start.date, time: start.time || '12:00' })
    return 'GMT' + offset(item, Number.isFinite(instant) ? instant : now)
  }
  const zoneLabel = (item: Zone) => zoneOffset(item) + ' · ' + item.city

  return <div className="event-schedule">
    <input type="hidden" name="startsAt" value={startsAt > now ? new Date(startsAt).toISOString() : ''} />
    <input type="hidden" name="endsAt" value={endsAt > earliestEnd ? new Date(endsAt).toISOString() : ''} />
    <input type="hidden" name="timeZone" value={zone.id} />
    <div className="schedule-stack">
      <ScheduleRow label="Start" kind="start" zone={zone} minimum={now} value={start} change={value => {
        setStart(value)
        if (value.date > end.date) setEnd({ ...end, date: value.date })
      }} />
      <ScheduleRow label="End" kind="end" zone={zone} minimum={earliestEnd} value={end} change={setEnd} />
      <div className="schedule-zone">
        <strong className="sr-only">Time zone</strong>
        <Picker label="Time zone" value={zoneLabel(zone)} display={
          <span className="tz-tile">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>
            </svg>
            <span className="tz-offset">{zoneOffset(zone)}</span>
            <span className="tz-city">{zone.city}</span>
          </span>
        }>
          {close => zones.map(item => <button type="button" key={item.id} aria-pressed={zone.id === item.id}
            onClick={() => { setZone(item); close() }}>{zoneLabel(item)}</button>)}
        </Picker>
      </div>
    </div>
  </div>
}
