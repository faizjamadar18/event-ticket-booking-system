import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './film-ridge-gallery-hero.css'

const photos = [
  { file: 'conference', w: 5, h: 4, alt: 'Audience watching a talk under a patterned ceiling' },
  { file: 'race', w: 3, h: 4, alt: 'Trail runner crossing a sunlit hillside' },
  { file: 'live-show', w: 4, h: 5, alt: 'Guests gathering at an outdoor event' },
  { file: 'festival', w: 4, h: 5, alt: 'A fan filming a concert under pink stage lights' },
  { file: 'concert', w: 5, h: 4, alt: 'A crowd facing a stage lit in gold' },
  { file: 'performance', w: 4, h: 5, alt: 'Blue confetti falling over a live performance' },
  { file: 'audience', w: 4, h: 5, alt: 'Festivalgoers cheering in the front rows' },
  { file: 'talk', w: 5, h: 4, alt: 'Round tables and projection screens set for a conference' },
]

/** Reference units: the source frame is 736 x 414; every size below is in those pixels. */
const REF_W = 736

/** Card spacing along the strip. */
const PITCH = 92
/** Each card covers about this square's area, whatever its aspect. */
const CARD_SIDE = 118

const easeInOutQuint = (t: number) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2)
const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5)

/**
 * The strip's own clock is the reference's velocity curve, measured with optical flow
 * at 30 fps: [seconds, speed] keys, speed in relative units (the sign is the direction).
 * Between keys the speed eases along a cosine, so it never jumps. The opening is a
 * steady drift that gathers into two bursts; then a hold, a long cubic-like swing back,
 * a small residual slide, and a firm quint-like return before a final hold.
 */
const VKEYS: [number, number][] = [
  [0, 0], [0.4, 0.48], [2.8, 0.44], [3.25, 1.23], [3.6, 2.52], [3.95, 2.04], [4.2, 1.09], [4.45, 0.34],
  [4.65, 3.06], [4.85, 3.75], [5.15, 2.04], [5.45, 0.45], [6.2, 0.25], [6.8, 0], [7, 0], [7.2, -0.13],
  [7.6, -0.45], [8, -0.72], [8.4, -1.52], [8.8, -2.71], [9.2, -3.9], [9.6, -4.24], [10, -3.14], [10.4, -2.12],
  [10.8, -1.27], [11.2, -0.72], [11.6, -0.36], [12, -0.12], [12.25, 0], [12.4, -0.37], [12.8, -0.23], [13.2, -0.15],
  [13.6, -0.05], [13.85, 0], [14, 0], [14.2, 0.24], [14.4, 0.51], [14.6, 0.95], [14.8, 2.21], [15.05, 3.47],
  [15.3, 1.9], [15.5, 1.25], [15.7, 0.95], [15.9, 0.5], [16.05, 0.2], [16.25, 0], [19, 0],
]
/**
 * How far each glide carries the strip, in cards. The flow underreads fast, blurred
 * motion, so the distances come from which card sits at the crown in each still hold.
 * Positive speed moves the photos right, so the crown's card index falls. They sum to
 * zero: one cycle lands the strip exactly where it began.
 */
const GLIDES: [number, number, number][] = [
  [0, 7.0, -6.2],
  [7.0, 12.3, 8.55],
  [12.3, 13.95, 0.27],
  [13.95, 16.3, -2.62],
]
const CYCLE = VKEYS[VKEYS.length - 1][0]
const STEP = 1 / 240
const TABLE: number[] = (() => {
  const speed = (t: number) => {
    let i = 0
    while (i < VKEYS.length - 2 && VKEYS[i + 1][0] <= t) i++
    const [t0, v0] = VKEYS[i]
    const [t1, v1] = VKEYS[i + 1]
    const k = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))
    return v0 + (v1 - v0) * (0.5 - Math.cos(Math.PI * k) / 2)
  }
  const n = Math.round(CYCLE / STEP)
  const raw = [0]
  for (let i = 1; i <= n; i++) raw.push(raw[i - 1] + speed((i - 0.5) * STEP) * STEP)
  const out = raw.slice()
  for (const [a, b, by] of GLIDES) {
    const ia = Math.round(a / STEP)
    const ib = Math.round(b / STEP)
    // Rescale this glide's measured shape so it covers exactly `by` cards.
    const got = raw[ib] - raw[ia]
    const k = got === 0 ? 0 : by / got
    const base = out[ia]
    for (let i = ia + 1; i <= ib; i++) out[i] = base + (raw[i] - raw[ia]) * k
    for (let i = ib + 1; i <= n; i++) out[i] = out[ib]
  }
  return out
})()

/** Offset (in cards) of the scheduled strip, t seconds into the loop. */
function scheduleAt(t: number): number {
  const u = ((t % CYCLE) + CYCLE) % CYCLE
  const f = u / STEP
  const i = Math.min(TABLE.length - 2, Math.floor(f))
  return TABLE[i] + (TABLE[i + 1] - TABLE[i]) * (f - i)
}

/** Wraps a card's distance from the crown (in cards) into [-n/2, n/2). */
function wrap(d: number, n: number): number {
  return d - n * Math.floor(d / n + 0.5)
}

/** How far a card at |d| reference px from the centre sits below the crown, and its scale. */
function hill(d: number): { drop: number; scale: number } {
  const a = Math.abs(d)
  const drop = 0.3 * a + 0.0068 * Math.max(0, a - 180) ** 2
  const scale = 1 - 0.09 * Math.min(1, a / 368)
  return { drop, scale }
}

/** A card's laid-out size in reference px: the same area for every aspect. */
function cardSize(w: number, h: number): { w: number; h: number } {
  const ar = w / h
  return { w: CARD_SIDE * Math.sqrt(ar), h: CARD_SIDE / Math.sqrt(ar) }
}


type Sim = {
  n: number
  born: number
  clock: number // seconds of the schedule played
  base: number // card index at the crown when the clock read 0
  pos: number
  vel: number // cards per second, after a release
  glide: null | { from: number; to: number; t0: number; dur: number }
  drag: null | { x0: number; p0: number; lastX: number; lastT: number; moved: boolean; id: number }
  idleUntil: number
  visible: boolean
  raf: number
  last: number
  written: string[]
}

export function FilmRidgeGalleryHero({ registerTo }: { registerTo: string }) {
  const rootRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const sim = useRef<Sim | null>(null)
  const [width, setWidth] = useState(0)
  const [autoplay, setAutoplay] = useState(true)
  const n = photos.length

  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage || typeof ResizeObserver === 'undefined') return
    const measure = () => setWidth(stage.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  // The strip: one clock, one position, written straight to the cards.
  useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    if (!root || !stage || !width || n === 0) return
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false
    const T = Math.max(1.22, Math.min(2.5, width / REF_W))
    const sizes = photos.map((p) => cardSize(p.w, p.h))
    const maxW = Math.max(...sizes.map((s) => s.w)) * T
    const half = width / 2
    cardRefs.current.forEach((c, i) => {
      if (!c) return
      c.style.width = sizes[i].w * T + "px"
      c.style.height = sizes[i].h * T + "px"
    })

    // The strip's state outlives this effect: a resize or a new photos array re-lays the
    // cards but never restarts the clock or replays the arrival.
    if (!sim.current || sim.current.n !== n) {
      const mid = Math.floor(n / 2)
      sim.current = { n, born: performance.now(), clock: 0, base: mid, pos: mid, vel: 0, glide: null, drag: null, idleUntil: 0, visible: true, raf: 0, last: 0, written: [] }
    }
    const st = sim.current
    st.last = performance.now()
    st.written = []
    st.drag = null

    const intro = (x: number, now: number) => {
      if (reduced) return 1
      const rank = Math.abs(x) / (PITCH * T)
      const t = (now - st.born - 250 - rank * 70) / 1150
      return easeOutQuint(Math.min(1, Math.max(0, t)))
    }

    const paint = (now: number) => {
      for (let i = 0; i < n; i++) {
        const c = cardRefs.current[i]
        if (!c) continue
        const d = wrap(i - st.pos, n)
        const x = d * PITCH * T
        const { drop, scale } = hill(x / T)
        const w = sizes[i].w * T
        const k = intro(x, now)
        const y = drop * T + (1 - k) * (200 * T)
        const tx = half + x - w / 2
        const off = Math.abs(x) > half + maxW
        const tf = "translate3d(" + tx.toFixed(2) + "px," + y.toFixed(2) + "px,0) scale(" + scale.toFixed(4) + ")"
        const z = String(400 - Math.round(Math.abs(d) * 10))
        const key = tf + z + (off ? "h" : "")
        if (st.written[i] !== key) {
          st.written[i] = key
          c.style.transform = tf
          c.style.zIndex = z
          c.style.opacity = off ? "0" : "1"
        }
      }

    }

    const tick = () => {
      // One time base for everything (rAF's own timestamp can sit on another origin).
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0, (now - st.last) / 1000))
      st.last = now
      const introDone = now - st.born > 1500
      if (st.drag) {
        // pos is written by the pointer
      } else if (st.glide) {
        const g = st.glide
        const p = Math.min(1, Math.max(0, (now - g.t0) / (g.dur * 1000)))
        st.pos = g.from + (g.to - g.from) * easeInOutQuint(p)
        if (p >= 1) {
          st.glide = null
          st.idleUntil = now + 2600
        }
      } else if (Math.abs(st.vel) > 0.04) {
        st.pos += st.vel * dt
        st.vel *= Math.exp(-dt / 0.42)
        if (Math.abs(st.vel) <= 0.04) {
          const to = Math.round(st.pos)
          st.glide = { from: st.pos, to, t0: now, dur: 0.55 + Math.min(0.5, Math.abs(to - st.pos)) }
          st.vel = 0
        }
      } else if (autoplay && !reduced && introDone && now > st.idleUntil && st.visible) {
        if (st.clock === 0 && st.base !== st.pos) st.base = st.pos
        st.clock += dt
        st.pos = st.base + scheduleAt(st.clock)
      }
      paint(now)
      if (st.visible) st.raf = requestAnimationFrame(tick)
    }

    const handBack = (now: number) => {
      // Whatever the visitor leaves, the clock restarts from there.
      st.clock = 0
      st.base = st.pos
      st.idleUntil = now + 2600
    }

    const cardAt = (target: EventTarget | null) => {
      const el = (target as HTMLElement | null)?.closest?.("[data-frg-i]") as HTMLElement | null
      return el ? Number(el.dataset.frgI) : -1
    }

    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest(".frg-cta")) return
      if (e.button !== 0) return
      st.glide = null
      st.vel = 0
      st.drag = { x0: e.clientX, p0: st.pos, lastX: e.clientX, lastT: performance.now(), moved: false, id: e.pointerId }
    }
    const onMove = (e: PointerEvent) => {
      const d = st.drag
      if (!d || e.pointerId !== d.id) return
      const dx = e.clientX - d.x0
      if (!d.moved && Math.abs(dx) > 5) {
        d.moved = true
        stage.classList.add("is-drag")
        try {
          stage.setPointerCapture(e.pointerId)
        } catch {
          /* synthetic pointers have nothing to capture */
        }
      }
      if (!d.moved) return
      const now = performance.now()
      const step = (e.clientX - d.lastX) / (PITCH * T)
      const ddt = Math.max(0.008, (now - d.lastT) / 1000)
      st.vel = st.vel * 0.6 + (-step / ddt) * 0.4
      d.lastX = e.clientX
      d.lastT = now
      st.pos = d.p0 - dx / (PITCH * T)
    }
    const onUp = (e: PointerEvent) => {
      const d = st.drag
      if (!d || e.pointerId !== d.id) return
      st.drag = null
      stage.classList.remove("is-drag")
      const now = performance.now()
      if (d.moved) {
        if (reduced || now - d.lastT > 90) st.vel = 0
        st.vel = Math.max(-14, Math.min(14, st.vel))
        if (Math.abs(st.vel) <= 0.04) {
          const to = Math.round(st.pos)
          st.glide = { from: st.pos, to, t0: now, dur: reduced ? 0.001 : 0.6 }
        }
      } else {
        const i = cardAt(e.target)
        if (i >= 0) {
          const to = st.pos + wrap(i - st.pos, n)
          st.glide = { from: st.pos, to, t0: now, dur: reduced ? 0.001 : 0.9 + Math.min(0.6, Math.abs(to - st.pos) * 0.12) }
        }
      }
      handBack(now)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
      e.preventDefault()
      const now = performance.now()
      const from = st.glide ? st.glide.to : st.pos
      const to = Math.round(from) + (e.key === "ArrowRight" ? 1 : -1)
      st.vel = 0
      st.glide = { from: st.pos, to, t0: now, dur: reduced ? 0.001 : 0.7 }
      handBack(now)
    }
    const onWheel = (e: WheelEvent) => {
      // Only sideways wheels scrub; vertical scrolling stays with the page.
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      st.glide = null
      st.pos += e.deltaX / (PITCH * T)
      st.vel = 0
      const now = performance.now()
      st.glide = { from: st.pos, to: Math.round(st.pos), t0: now + 140, dur: 0.6 }
      handBack(now)
    }

    stage.addEventListener("pointerdown", onDown)
    stage.addEventListener("pointermove", onMove)
    stage.addEventListener("pointerup", onUp)
    stage.addEventListener("pointercancel", onUp)
    stage.addEventListener("keydown", onKey)
    stage.addEventListener("wheel", onWheel, { passive: false })
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting === st.visible) return
      st.visible = en.isIntersecting
      cancelAnimationFrame(st.raf)
      if (st.visible) {
        st.last = performance.now()
        st.raf = requestAnimationFrame(tick)
      }
    })
    io.observe(root)
    const onVis = () => {
      st.last = performance.now()
    }
    document.addEventListener("visibilitychange", onVis)
    st.raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(st.raf)
      io.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      stage.removeEventListener("pointerdown", onDown)
      stage.removeEventListener("pointermove", onMove)
      stage.removeEventListener("pointerup", onUp)
      stage.removeEventListener("pointercancel", onUp)
      stage.removeEventListener("keydown", onKey)
      stage.removeEventListener("wheel", onWheel)
    }
  }, [width, n, autoplay])

  return (
    <section className="ridge-hero" ref={rootRef} aria-labelledby="ridge-title">
      <div className="ridge-copy">
        <h1 id="ridge-title">Some things are better <em>in person.</em></h1>
        <p>Find your next gig, workshop, or community meetup and book your spot.</p>
        <Link to={registerTo} className="ridge-register">Create an account</Link>
      </div>
      <div className="ridge-stage" ref={stageRef} tabIndex={0} role="group"
        aria-roledescription="carousel" aria-label="Event photos. Drag or use the arrow keys to browse.">
        {photos.map((photo, i) => (
          <div className="ridge-card" key={photo.file} data-frg-i={i}
            ref={el => { cardRefs.current[i] = el }}>
            <img src={`/images/hero/${photo.file}.jpg`} alt={photo.alt} width={600} height={650} draggable={false} />
          </div>
        ))}
        <a href="#discover" className="frg-cta">Discover events <span aria-hidden="true">↗</span></a>
      </div>
      <button className="ridge-playback" onClick={() => setAutoplay(!autoplay)}
        aria-label={autoplay ? 'Pause gallery' : 'Play gallery'}>{autoplay ? 'Ⅱ' : '▶'}</button>
    </section>
  )
}
