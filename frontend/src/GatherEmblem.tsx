export function GatherEmblem({ size = 20 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="12" cy="12" r="3.4" fill="currentColor" />
    </svg>
  )
}
