export interface CityMapPin {
  x: number
  y: number
  venue: string
  district: string
}

export interface CityMapSpec {
  waterRibbon: string
  arterialPath: string
  pin: CityMapPin
}

// Keep the original artwork stable across list refreshes and shared links.
export function eventArtwork(id: string) {
  return themes[id.charCodeAt(id.length - 1) % themes.length]
}

const themes = [
  {
    accent: {
      navWash: 'rgba(151, 103, 189, 0.13)',
      bannerWash: 'rgba(151, 103, 189, 0.15)',
      brandBg: '#764f94',
      brandBgHover: '#56386e',
      brandText: '#a47ac7',
      pastelBg: '#d5bdf2',
      pastelInk: '#18131f',
    },
    badge: (
      <svg aria-hidden="true" viewBox="0 0 40 40">
        <rect width="40" height="40" rx="8" fill="#ffffff" />
        <circle cx="15" cy="20" r="8.5" fill="none" stroke="#6346d8" strokeWidth="2.2" strokeDasharray="2.5 2.5" />
        <circle cx="24.5" cy="20" r="6" fill="#2d6df6" fillOpacity="0.82" />
        <circle cx="19" cy="15.5" r="2.2" fill="#e93d82" />
      </svg>
    ),
    cityMap: {
      waterRibbon:
        'M -10 70 Q 110 52 220 90 T 450 142 T 660 228 L 660 278 Q 470 212 310 156 T -10 112 Z',
      arterialPath: 'M 140 285 L 272 152 L 592 0',
      pin: { x: 192, y: 58 },
    },
  },
  {
    accent: {
      navWash: 'rgba(74, 130, 238, 0.13)',
      bannerWash: 'rgba(74, 130, 238, 0.15)',
      brandBg: '#3b6fd8',
      brandBgHover: '#2b55ab',
      brandText: '#7ca8ff',
      pastelBg: '#c3d7ff',
      pastelInk: '#111827',
    },
    badge: (
      <svg aria-hidden="true" viewBox="0 0 40 40">
        <rect width="40" height="40" rx="8" fill="#ffffff" />
        <path d="M10 27L20 11L30 27H10Z" fill="#18181b" />
        <circle cx="20" cy="22" r="4" fill="#f26c27" />
      </svg>
    ),
    cityMap: {
      waterRibbon:
        'M -10 142 Q 160 88 320 132 T 650 148 L 650 186 Q 460 176 310 164 T -10 176 Z',
      arterialPath: 'M 80 280 L 340 132 L 560 0',
      pin: { x: 410, y: 92 },
    },
  },
  {
    accent: {
      navWash: 'rgba(218, 92, 108, 0.13)',
      bannerWash: 'rgba(218, 92, 108, 0.15)',
      brandBg: '#c04856',
      brandBgHover: '#963440',
      brandText: '#ef7d8a',
      pastelBg: '#f6c2c9',
      pastelInk: '#211316',
    },
    badge: (
      <svg aria-hidden="true" viewBox="0 0 40 40">
        <rect width="40" height="40" rx="8" fill="#ffffff" />
        <circle cx="14" cy="14" r="3" fill="#ba50e8" />
        <circle cx="23" cy="14" r="3" fill="#5e5ce6" />
        <circle cx="18.5" cy="22" r="3" fill="#e9286d" />
        <circle cx="27" cy="22" r="2.5" fill="#14b8a6" />
        <circle cx="14" cy="27" r="2.5" fill="#6366f1" />
      </svg>
    ),
    cityMap: {
      waterRibbon:
        'M -10 185 Q 150 140 310 182 T 650 140 L 650 175 Q 480 218 300 212 T -10 218 Z',
      arterialPath: 'M 210 0 L 290 145 L 430 285',
      pin: { x: 378, y: 112 },
    },
  },
  {
    accent: {
      navWash: 'rgba(218, 128, 52, 0.13)',
      bannerWash: 'rgba(218, 128, 52, 0.15)',
      brandBg: '#b66828',
      brandBgHover: '#8f4f1c',
      brandText: '#f0a35e',
      pastelBg: '#f7cfa8',
      pastelInk: '#211810',
    },
    badge: (
      <svg aria-hidden="true" viewBox="0 0 40 40">
        <rect width="40" height="40" rx="8" fill="#1b2b6b" />
        <circle cx="10.5" cy="20" r="3" fill="none" stroke="#ffffff" strokeWidth="1.7" />
        <text
          x="15.5"
          y="22.8"
          fill="#ffffff"
          fontSize="7"
          fontWeight="700"
          fontFamily="Inter, sans-serif"
          letterSpacing="-0.2"
        >
          Gather
        </text>
      </svg>
    ),
    cityMap: {
      waterRibbon:
        'M -10 105 Q 190 132 340 106 T 650 165 L 650 198 Q 470 156 320 144 T -10 138 Z',
      arterialPath: 'M 110 280 L 320 142 L 540 15',
      pin: { x: 370, y: 158 },
    },
  },
]
