import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Rgb = [number, number, number]

const imageGlowCache = new Map<string, [string, string]>()

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

function parseHex(hex: string): Rgb | null {
  const clean = hex.trim()
  if (!/^#[\da-f]{6}$/i.test(clean)) return null
  const num = Number.parseInt(clean.slice(1), 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function hslSaturation([r8, g8, b8]: Rgb): { validHue: boolean; saturation: number } {
  const r = r8 / 255
  const g = g8 / 255
  const b = b8 / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  if (delta === 0) return { validHue: false, saturation: 0 }
  const l = (max + min) / 2
  const saturation = delta / (1 - Math.abs(2 * l - 1))
  return { validHue: true, saturation }
}

function srgbToLinear(c: number) {
  const v = c / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

function linearToSrgbByte(v: number) {
  const c = clamp01(v)
  const gamma = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055
  return Math.round(gamma * 255)
}

function labFInv(t: number) {
  return t > 6 / 29 ? t ** 3 : 3 * (6 / 29) ** 2 * (t - 4 / 29)
}

function labF(t: number) {
  return t > (6 / 29) ** 3 ? Math.cbrt(t) : t / (3 * (6 / 29) ** 2) + 4 / 29
}

function rgbToLchHue([r8, g8, b8]: Rgb): number {
  const r = srgbToLinear(r8)
  const g = srgbToLinear(g8)
  const b = srgbToLinear(b8)
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883
  const fx = labF(x)
  const fy = labF(y)
  const fz = labF(z)
  const a = 500 * (fx - fy)
  const bStar = 200 * (fy - fz)
  return (Math.atan2(bStar, a) * 180) / Math.PI
}

function lchToHex(lightness: number, chroma: number, hueDeg: number): string {
  const hueRad = (hueDeg * Math.PI) / 180
  const a = chroma * Math.cos(hueRad)
  const b = chroma * Math.sin(hueRad)
  const fy = (lightness + 16) / 116
  const fx = a / 500 + fy
  const fz = fy - b / 200
  const x = 0.95047 * labFInv(fx)
  const y = labFInv(fy)
  const z = 1.08883 * labFInv(fz)
  const rLin = 3.2404542 * x - 1.5371385 * y - 0.4985314 * z
  const gLin = -0.969266 * x + 1.8760108 * y + 0.041556 * z
  const bLin = 0.0556434 * x - 0.2040259 * y + 1.0572252 * z
  const toHex = (byte: number) => byte.toString(16).padStart(2, '0')
  return `#${toHex(linearToSrgbByte(rLin))}${toHex(linearToSrgbByte(gLin))}${toHex(linearToSrgbByte(bLin))}`
}

/** Boosts chromatic colors into vivid border glow luminance (LCH 60/60) while leaving achromatic colors neutral. */
function boostGlowColor(input: Rgb | string): string | null {
  const rgb = typeof input === 'string' ? parseHex(input) : input
  if (!rgb) return null
  const { validHue, saturation } = hslSaturation(rgb)
  if (!validHue || saturation < 0.12) return null
  return lchToHex(60, 60, rgbToLchHue(rgb))
}

function sampleImageGlow(data: Uint8ClampedArray): [string, string] | null {
  function sampleRegion(colStart: number, colEnd: number): Rgb | null {
    const all = { r: 0, g: 0, b: 0, count: 0 }
    const chromatic = { r: 0, g: 0, b: 0, count: 0 }
    for (let y = 0; y < 8; y++) {
      for (let x = colStart; x < colEnd; x++) {
        const idx = (8 * y + x) * 4
        if ((data[idx + 3] ?? 0) < 128) continue
        const r = data[idx] ?? 0
        const g = data[idx + 1] ?? 0
        const b = data[idx + 2] ?? 0
        all.r += r
        all.g += g
        all.b += b
        all.count += 1
        const nearNeutral = (r > 240 && g > 240 && b > 240) || (r < 16 && g < 16 && b < 16)
        if (!nearNeutral) {
          chromatic.r += r
          chromatic.g += g
          chromatic.b += b
          chromatic.count += 1
        }
      }
    }
    const bucket = chromatic.count >= 4 ? chromatic : all
    return bucket.count
      ? [
          Math.round(bucket.r / bucket.count),
          Math.round(bucket.g / bucket.count),
          Math.round(bucket.b / bucket.count),
        ]
      : null
  }

  const left = sampleRegion(0, 4)
  const right = sampleRegion(4, 8)
  if (!left || !right) return null
  const start = boostGlowColor(left)
  const end = boostGlowColor(right)
  const fallback = start ?? end
  return fallback ? [start ?? fallback, end ?? fallback] : null
}

function useImageGlow(accentImage?: string) {
  const [colors, setColors] = useState<[string, string] | null>(() =>
    accentImage ? (imageGlowCache.get(accentImage) ?? null) : null,
  )

  useEffect(() => {
    if (!accentImage) {
      setColors(null)
      return
    }
    const cached = imageGlowCache.get(accentImage)
    if (cached) {
      setColors(cached)
      return
    }
    let cancelled = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (cancelled) return
      const canvas = document.createElement('canvas')
      canvas.width = 8
      canvas.height = 8
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0, 8, 8)
      try {
        const sampled = sampleImageGlow(ctx.getImageData(0, 0, 8, 8).data)
        if (sampled) {
          imageGlowCache.set(accentImage, sampled)
          if (!cancelled) setColors(sampled)
        }
      } catch {
        // Ignore cross-origin tainted image data if external host lacks CORS headers.
      }
    }
    img.src = accentImage
    return () => {
      cancelled = true
    }
  }, [accentImage])

  return colors
}

export function GatherCard({
  to,
  tintColor,
  accentImage,
  className,
  surfaceClassName,
  children,
}: {
  to: string
  tintColor?: string
  accentImage?: string
  className?: string
  surfaceClassName?: string
  children: ReactNode
}) {
  const cardRef = useRef<HTMLAnchorElement>(null)
  const imageColors = useImageGlow(accentImage)
  const glowPair = useMemo<[string, string] | null>(() => {
    if (imageColors) return imageColors
    if (!tintColor) return null
    const boosted = boostGlowColor(tintColor)
    return boosted ? [boosted, boosted] : null
  }, [imageColors, tintColor])

  useEffect(() => {
    const el = cardRef.current
    if (!el || !window.matchMedia('(hover: hover)').matches) return

    let active = false

    function onMouseMove(event: MouseEvent) {
      if (!el) return
      const rect = el.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      const dist = Math.hypot(
        Math.max(-x, x - rect.width, 0),
        Math.max(-y, y - rect.height, 0),
      )
      const glowOpacity = dist === 0 ? 1 : 0.5 * Math.max(0, 1 - dist / 160)
      if (glowOpacity > 0 || active) {
        active = glowOpacity > 0
        el.style.setProperty('--mouse-x', `${x}px`)
        el.style.setProperty('--mouse-y', `${y}px`)
        el.style.setProperty('--glow-opacity', glowOpacity.toFixed(3))
      }
    }

    function onMouseLeave() {
      if (!el) return
      active = false
      el.style.setProperty('--glow-opacity', '0')
    }

    document.addEventListener('mousemove', onMouseMove)
    document.documentElement.addEventListener('mouseleave', onMouseLeave)
    return () => {
      document.removeEventListener('mousemove', onMouseMove)
      document.documentElement.removeEventListener('mouseleave', onMouseLeave)
    }
  }, [])

  const glowStyle = glowPair
    ? ({ '--glow-start': glowPair[0], '--glow-end': glowPair[1] } as CSSProperties)
    : undefined

  return (
    <Link
      ref={cardRef}
      style={glowStyle}
      className={className ? `gather-card ${className}` : 'gather-card'}
      to={to}
    >
      <span className="gather-card-glow-wrap" aria-hidden="true">
        <span className="gather-card-glow" />
      </span>
      <span className="gather-card-backdrop" aria-hidden="true" />
      <span className="gather-card-sheen" aria-hidden="true" />
      <div
        className={
          surfaceClassName
            ? `gather-card-surface ${surfaceClassName}`
            : 'gather-card-surface'
        }
      >
        {children}
      </div>
    </Link>
  )
}
