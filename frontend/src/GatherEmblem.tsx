function Encore() {
  return <path d="M-4 .6l.5-4.5M-1.3 1.4l3.5-4.3M.6 4 5 2.5" strokeWidth="2.15" strokeLinecap="round" />
}

export function GatherEmblem({ size = 20 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="-6 -6 13 12" fill="none" stroke="currentColor">
      <Encore />
    </svg>
  )
}

export function GatherWordmark() {
  return (
    <svg className="gather-wordmark" aria-hidden="true" width="82" height="25" viewBox="-1 -2 93 29"
      fill="none" stroke="#fff" strokeWidth="2.8" strokeLinejoin="round">
      <circle cx="7.4" cy="13" r="5.7" />
      <path d="M13.1 6.3v12.5c0 4-2.4 6.1-6.1 6.1-2.2 0-4.1-.8-5.3-2.2" />
      <circle cx="22.7" cy="13" r="5.7" />
      <path d="M28.4 6.3v13.1M34.5 3.2v11.6c0 3.5 2.4 4.9 5.6 3.5M31.1 7.6h9" />
      <path d="M43.5 1.5v17.9M43.5 12.8c0-3.4 2.2-5.5 5.1-5.5 2.8 0 4.5 1.9 4.5 5v7.1" />
      <path d="M57.2 13H68c0-3.4-2.1-5.7-5.3-5.7-3.3 0-5.6 2.4-5.6 5.8 0 3.5 2.4 5.8 5.9 5.8 2 0 3.6-.7 4.7-2" />
      <path d="M72 6.4v13M72 13c0-3.7 2.1-5.7 5.8-5.7" />
      <g transform="translate(84.4 4.2)" stroke="currentColor"><Encore /></g>
    </svg>
  )
}
