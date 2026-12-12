type Rgb = [number, number, number]

type SkyPalette = {
  alpha: number
  stops: [string, string, string, string]
}

const DEG_TO_RAD = Math.PI / 180

const GRADIENT_STOPS = [
  { stopIndex: 0, position: 0, alphaScale: 1 },
  { stopIndex: 1, position: 26, alphaScale: 0.72 },
  { stopIndex: 2, position: 52, alphaScale: 0.42 },
  { stopIndex: 3, position: 76, alphaScale: 0.15 },
  { stopIndex: 3, position: 100, alphaScale: 0 },
] as const

const SKY_PALETTES = {
  midnight: { alpha: 0.19, stops: ['#2552AD', '#3063C2', '#477CD4', '#6897E0'] },
  astronomicalDawn: { alpha: 0.21, stops: ['#3F4DC2', '#585CC7', '#7F6FCC', '#A88AD4'] },
  blueHour: { alpha: 0.19, stops: ['#3C74E0', '#5B8FE0', '#94B3E3', '#DFC0DB'] },
  firstLight: { alpha: 0.18, stops: ['#6982E0', '#C48FD6', '#FA958C', '#FFC47D'] },
  morningHaze: { alpha: 0.16, stops: ['#6CAFF2', '#9CC8F5', '#CBE0F5', '#F5E1BE'] },
  highNoon: { alpha: 0.19, stops: ['#2E8EF0', '#5CA9F5', '#9ECBF7', '#D9ECFC'] },
  afternoonGold: { alpha: 0.18, stops: ['#579BE3', '#A4BDD6', '#F0C575', '#F7AF57'] },
  goldenHour: { alpha: 0.17, stops: ['#FF9436', '#F56D3B', '#E84F4B', '#C43E63'] },
  sunsetFire: { alpha: 0.2, stops: ['#944AC7', '#D9437E', '#F55D4C', '#FFAA47'] },
  duskViolet: { alpha: 0.2, stops: ['#634FD1', '#9B56D6', '#D96CB3', '#F58A85'] },
} satisfies Record<string, SkyPalette>

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function srgbToLinear(c: number) {
  const v = c / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

function linearToSrgb(c: number) {
  const v = clamp(c, 0, 1)
  return (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255
}

function rgbToOklab([r8, g8, b8]: Rgb): [number, number, number] {
  const r = srgbToLinear(r8)
  const g = srgbToLinear(g8)
  const b = srgbToLinear(b8)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function oklabToRgb([L, a, b]: [number, number, number]): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    linearToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ]
}

function mixOklab(fromHex: string, toHex: string, t: number): Rgb {
  const a = rgbToOklab(hexToRgb(fromHex))
  const b = rgbToOklab(hexToRgb(toHex))
  return oklabToRgb([
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ])
}

const TIMEZONE_LATITUDE: Record<string, number> = {
  'Asia/Kolkata': 19,
  'Asia/Calcutta': 19,
  'Asia/Dubai': 25,
  'Asia/Singapore': 1,
  'Asia/Tokyo': 36,
  'Australia/Sydney': -34,
  'Europe/London': 51,
  'Europe/Paris': 49,
  'Europe/Madrid': 40,
  'America/New_York': 41,
  'America/Chicago': 42,
  'America/Los_Angeles': 34,
  'America/Toronto': 44,
  'America/Sao_Paulo': -23,
}

function defaultLatitude(): number {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz && tz in TIMEZONE_LATITUDE) return TIMEZONE_LATITUDE[tz]
  } catch {
    // Fall back to mid-latitude when timezone lookup is unavailable.
  }
  return 28
}

/** Computes a solar-phase top ambient sky wash matching the viewer's local time of day. */
export function computeSkyGradient(now = new Date(), latitude = defaultLatitude()): string {
  const dayOfYear =
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
      Date.UTC(now.getFullYear(), 0, 0)) /
    86_400_000
  const janOffset = new Date(now.getFullYear(), 0, 1).getTimezoneOffset()
  const julOffset = new Date(now.getFullYear(), 6, 1).getTimezoneOffset()
  const isInDST = now.getTimezoneOffset() < Math.max(janOffset, julOffset)

  const latRad = clamp(latitude, -55, 55) * DEG_TO_RAD
  const decl = 23.44 * DEG_TO_RAD * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81))
  const halfDayMinutes =
    (Math.acos(clamp(-Math.tan(latRad) * Math.tan(decl), -1, 1)) / DEG_TO_RAD) * 4 + 7
  const solarNoonMinutes = isInDST ? 780 : 720
  const sunriseMinutes = solarNoonMinutes - halfDayMinutes
  const sunsetMinutes = solarNoonMinutes + halfDayMinutes
  const morningSpan = solarNoonMinutes - sunriseMinutes

  const schedule: Array<{ minutes: number; palette: SkyPalette }> = [
    { minutes: solarNoonMinutes - 720, palette: SKY_PALETTES.midnight },
    { minutes: sunriseMinutes - 105, palette: SKY_PALETTES.astronomicalDawn },
    { minutes: sunriseMinutes - 35, palette: SKY_PALETTES.blueHour },
    { minutes: sunriseMinutes + 10, palette: SKY_PALETTES.firstLight },
    { minutes: sunriseMinutes + 0.3 * morningSpan, palette: SKY_PALETTES.morningHaze },
    { minutes: solarNoonMinutes, palette: SKY_PALETTES.highNoon },
    { minutes: solarNoonMinutes + 0.58 * morningSpan, palette: SKY_PALETTES.afternoonGold },
    { minutes: sunsetMinutes - 40, palette: SKY_PALETTES.goldenHour },
    { minutes: sunsetMinutes + 5, palette: SKY_PALETTES.sunsetFire },
    { minutes: sunsetMinutes + 45, palette: SKY_PALETTES.duskViolet },
  ]

  const minuteOfDay = ((Math.floor(now.getHours() * 60 + now.getMinutes()) % 1440) + 1440) % 1440
  let from = schedule[schedule.length - 1]
  let to = schedule[0]
  for (let i = 0; i < schedule.length; i++) {
    if (minuteOfDay >= schedule[i].minutes) {
      from = schedule[i]
      to = schedule[(i + 1) % schedule.length]
    }
  }

  const span = (to.minutes - from.minutes + 1440) % 1440
  const elapsed = (minuteOfDay - from.minutes + 1440) % 1440
  const raw = span > 0 ? elapsed / span : 0
  const smooth = raw * raw * (3 - 2 * raw)

  const alpha = from.palette.alpha + (to.palette.alpha - from.palette.alpha) * smooth
  const mixedStops = from.palette.stops.map((hex, index) =>
    mixOklab(hex, to.palette.stops[index], smooth),
  )

  const cssStops = GRADIENT_STOPS.map(({ stopIndex, position, alphaScale }) => {
    const [r, g, b] = mixedStops[stopIndex]
    return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Number((alpha * alphaScale).toFixed(3))}) ${position}%`
  })
  return `linear-gradient(180deg, ${cssStops.join(', ')})`
}
