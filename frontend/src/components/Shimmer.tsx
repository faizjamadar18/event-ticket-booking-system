import type { CSSProperties } from 'react'
import '../shimmer.css'

export type ShimmerShape = 'rect' | 'rounded' | 'card' | 'circle'

export function ShimmerBlock({
  width,
  height,
  shape = 'rounded',
  radius,
  className,
  style,
}: {
  width: string | number
  height: string | number
  shape?: ShimmerShape
  radius?: string
  className?: string
  style?: CSSProperties
}) {
  const mergedStyle: CSSProperties = {
    width,
    height,
    ...(radius ? { borderRadius: radius } : {}),
    ...style,
  }
  const base = `gather-shimmer gather-shimmer-${shape}`
  return <div className={className ? `${base} ${className}` : base} style={mergedStyle} aria-hidden="true" />
}

export function ShimmerText({
  width,
  fontSize = '1rem',
  lineHeight = 1.5,
  className,
}: {
  width: string | number
  fontSize?: string
  lineHeight?: number
  className?: string
}) {
  const wrapperStyle = {
    '--shimmer-font-size': fontSize,
    '--shimmer-line-height': String(lineHeight),
  } as CSSProperties

  return (
    <div
      className={className ? `gather-text-shimmer ${className}` : 'gather-text-shimmer'}
      style={wrapperStyle}
      aria-hidden="true"
    >
      <div className="gather-shimmer gather-shimmer-rect gather-text-shimmer-bar" style={{ width }} />
    </div>
  )
}
