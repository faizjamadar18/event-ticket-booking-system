import { useState } from 'react'
import type { CityMapSpec } from '../data/majorEvents'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

export function formatIsoDate(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`
}

interface MonthSlot {
  key: string
  iso: string | null
  day: number | null
}

function buildCurrentMonthSlots(year: number, month: number): MonthSlot[] {
  const firstDayOfWeek = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const slots: MonthSlot[] = []

  for (let i = 0; i < firstDayOfWeek; i += 1) {
    slots.push({ key: `pad-${i}`, iso: null, day: null })
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    slots.push({
      key: `day-${day}`,
      iso: formatIsoDate(year, month, day),
      day,
    })
  }

  return slots
}

interface MiniMonthCalendarProps {
  year: number
  month: number
  startDate: string
  endDate: string
}

export function MiniMonthCalendar({
  year,
  month,
  startDate,
  endDate,
}: MiniMonthCalendarProps) {
  const slots = buildCurrentMonthSlots(year, month)
  const monthLabel = MONTH_NAMES[month] ?? ''

  return (
    <div className="gather-cal-panel">
      <div className="gather-cal-mini-top">
        <span className="gather-cal-mini-title">{monthLabel}</span>
      </div>

      <div className="gather-cal-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day, idx) => (
          <div key={`${day}-${idx}`} className="gather-cal-weekday">
            {day}
          </div>
        ))}
      </div>

      <div className="gather-cal-days" role="grid" aria-label={`${monthLabel} ${year}`}>
        {slots.map((slot) => {
          if (!slot.iso || !slot.day) {
            return <div key={slot.key} className="gather-cal-day-spacer" aria-hidden="true" />
          }

          const isEventDay = slot.iso >= startDate && slot.iso <= endDate
          const classes = [
            'gather-cal-day-cell',
            isEventDay ? 'has-event' : '',
            slot.iso === startDate ? 'is-range-start' : '',
            slot.iso === endDate ? 'is-range-end' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <div
              key={slot.key}
              role="gridcell"
              aria-label={`${monthLabel} ${slot.day}${isEventDay ? ', event day' : ''}`}
              className={classes}
            >
              {slot.day}
            </div>
          )
        })}
      </div>
    </div>
  )
}

interface CityEventMapProps {
  cityMap: CityMapSpec
  city: string
}

export function CityEventMap({ cityMap, city }: CityEventMapProps) {
  const { pin } = cityMap
  const [pinActive, setPinActive] = useState(false)

  return (
    <div className="gather-cal-map-card">
      <svg
        className="gather-cal-map-svg"
        viewBox="0 0 640 280"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={`${city} venue map`}
      >
        <rect width="640" height="280" fill="#171b22" />
        <path d={cityMap.waterRibbon} fill="#101319" />

        <g stroke="#252c39" strokeWidth="1">
          <line x1="0" y1="205" x2="640" y2="205" />
          <line x1="128" y1="0" x2="128" y2="280" />
          <line x1="365" y1="0" x2="365" y2="280" />
          <line x1="560" y1="0" x2="560" y2="280" />
        </g>

        <path
          d={cityMap.arterialPath}
          fill="none"
          stroke="#465f87"
          strokeWidth="1.5"
          strokeOpacity="0.85"
        />

        <g
          className={`gather-cal-map-pin${pinActive ? ' is-active' : ''}`}
          transform={`translate(${pin.x}, ${pin.y})`}
          data-venue={pin.venue}
          role="button"
          tabIndex={0}
          aria-label={`Show venue ${pin.venue}`}
          aria-expanded={pinActive}
          onClick={() => setPinActive((active) => !active)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              setPinActive((active) => !active)
            }
          }}
        >
          <title>{pin.venue}</title>
          <circle r={pinActive ? 22 : 16} fill="var(--cal-pastel-bg)" fillOpacity={pinActive ? 0.28 : 0.16} />
          <circle
            r={pinActive ? 7 : 5.5}
            fill="var(--cal-pastel-bg)"
            stroke="rgba(21, 21, 21, 0.45)"
            strokeWidth="1"
          />
        </g>
      </svg>

      {pinActive && (
        <div className="gather-cal-map-pill">
          <span className="gather-cal-map-pill-text">
            <strong>{pin.venue}</strong> · {pin.district}
          </span>
          <button
            type="button"
            className="gather-cal-map-pill-close"
            aria-label="Hide venue details"
            onClick={() => setPinActive(false)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}
