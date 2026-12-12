import { useCallback, useEffect, useRef, type RefObject } from 'react'

interface MatrixBuffers {
  alive: Uint8Array
  age: Uint8Array
  dying: Uint8Array
}

interface MatrixGrid {
  rows: number
  cols: number
  cells: MatrixBuffers
  next: MatrixBuffers
}

const CELL_PITCH = 8
const STEP_INTERVAL_MS = 160
const RESEED_EVERY_TICKS = 60
const FADE_STEPS = 6
const DORMANT_RADIUS = 1.1

const DORMANT_COLOR = 'rgb(255, 255, 255)'
const ACTIVE_DOT_COLOR = 'rgb(245, 188, 124)'
const DORMANT_ALPHA = 0.08
const MATURE_ALPHA = 0.24
const BRIGHT_ALPHA = 0.36
const FADE_ALPHA = 0.1

const SEED_PATTERNS: [number, number][][] = [
  [[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
  [[0, 1], [0, 4], [1, 0], [2, 0], [2, 4], [3, 0], [3, 1], [3, 2], [3, 3]],
  [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]],
  [[0, 1], [1, 3], [2, 0], [2, 1], [2, 4], [2, 5], [2, 6]],
  [[0, 6], [1, 0], [1, 1], [2, 1], [2, 5], [2, 6], [2, 7]],
  [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
  [[0, 0], [0, 1], [0, 2], [2, 1], [3, 1]],
  [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [0, 9]],
  [[0, 0], [1, 0], [1, 2], [2, 0], [2, 1], [3, 0]],
  [[0, 0], [0, 2], [0, 3], [1, 0], [1, 1], [1, 2], [2, 1]],
  [[0, 2], [0, 3], [1, 1], [1, 4], [2, 0], [2, 5], [3, 0], [3, 5], [4, 1], [4, 4], [5, 2], [5, 3]],
  [[0, 1], [0, 2], [1, 0], [1, 3], [2, 1], [2, 3], [3, 2]],
  [[0, 0], [0, 1], [1, 0], [2, 3], [3, 2], [3, 3]],
  [[0, 1], [1, 2], [1, 3], [2, 0], [2, 1], [3, 2]],
]

function createBuffers(count: number): MatrixBuffers {
  return {
    alive: new Uint8Array(count),
    age: new Uint8Array(count),
    dying: new Uint8Array(count),
  }
}

function seedPatterns(grid: MatrixGrid, count: number) {
  const { rows, cols, cells } = grid
  for (let i = 0; i < count; i++) {
    const pattern = SEED_PATTERNS[Math.floor(Math.random() * SEED_PATTERNS.length)] ?? []
    const originR = Math.floor(Math.random() * rows)
    const originC = Math.floor(Math.random() * cols)
    for (const [dr, dc] of pattern) {
      const idx = ((originR + dr) % rows) * cols + ((originC + dc) % cols)
      cells.alive[idx] = 1
      cells.age[idx] = 0
      cells.dying[idx] = 0
    }
  }
}

function createMatrixGrid(rows: number, cols: number): MatrixGrid {
  const grid: MatrixGrid = {
    rows,
    cols,
    cells: createBuffers(rows * cols),
    next: createBuffers(rows * cols),
  }
  seedPatterns(grid, Math.max(12, Math.floor((rows * cols) / 400)))
  const { alive } = grid.cells
  for (let i = 0; i < alive.length; i++) {
    if (!alive[i] && Math.random() < 0.03) {
      alive[i] = 1
    }
  }
  return grid
}

function stepMatrixGrid(grid: MatrixGrid) {
  const { rows, cols, cells, next } = grid
  const { alive, age, dying } = cells

  for (let r = 0; r < rows; r++) {
    const up = ((r - 1 + rows) % rows) * cols
    const mid = r * cols
    const down = ((r + 1) % rows) * cols

    for (let c = 0; c < cols; c++) {
      const left = (c - 1 + cols) % cols
      const right = (c + 1) % cols
      const neighbors =
        (alive[up + left] ?? 0) +
        (alive[up + c] ?? 0) +
        (alive[up + right] ?? 0) +
        (alive[mid + left] ?? 0) +
        (alive[mid + right] ?? 0) +
        (alive[down + left] ?? 0) +
        (alive[down + c] ?? 0) +
        (alive[down + right] ?? 0)

      const idx = mid + c
      const isAlive = alive[idx]
      if ((isAlive && neighbors === 2) || neighbors === 3) {
        next.alive[idx] = 1
        next.age[idx] = isAlive ? Math.min((age[idx] ?? 0) + 1, 3) : 0
        next.dying[idx] = 0
      } else {
        next.alive[idx] = 0
        next.age[idx] = 0
        next.dying[idx] = isAlive ? FADE_STEPS : Math.max(0, (dying[idx] ?? 0) - 1)
      }
    }
  }

  grid.cells = next
  grid.next = cells
}

export function ClosingMatrix({ wrapperRef }: { wrapperRef: RefObject<HTMLDivElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gridRef = useRef<MatrixGrid | null>(null)
  const sizeRef = useRef({ rows: 0, cols: 0 })
  const rafRef = useRef(0)
  const activeRef = useRef(false)
  const lastStepRef = useRef(0)
  const tickCountRef = useRef(0)

  const paintFrame = useCallback((timestamp: number) => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext?.('2d') ?? null
    const grid = gridRef.current
    const { rows, cols } = sizeRef.current
    if (!canvas || !ctx || !grid || !rows || !cols) return

    if (timestamp > 0 && timestamp - lastStepRef.current >= STEP_INTERVAL_MS) {
      lastStepRef.current = timestamp
      tickCountRef.current += 1
      stepMatrixGrid(grid)
      if (tickCountRef.current % RESEED_EVERY_TICKS === 0) {
        seedPatterns(grid, Math.max(2, Math.floor((rows * cols) / 3000)))
      }
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const logicalW = canvas.width / dpr
    const logicalH = canvas.height / dpr
    const offsetX = (logicalW % CELL_PITCH) / 2
    const offsetY = (logicalH % CELL_PITCH) / 2
    const { alive, age, dying } = grid.cells

    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, logicalW, logicalH)

    for (let r = 0; r < rows; r++) {
      const cy = offsetY + CELL_PITCH * r + 4
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c
        const cx = offsetX + CELL_PITCH * c + 4
        const fade = dying[idx] ?? 0
        let fill = DORMANT_COLOR
        let alpha = DORMANT_ALPHA
        let radius = DORMANT_RADIUS

        if (alive[idx]) {
          const newborn = (age[idx] ?? 0) < 3
          fill = ACTIVE_DOT_COLOR
          alpha = newborn ? BRIGHT_ALPHA : MATURE_ALPHA
          radius = DORMANT_RADIUS + (newborn ? 0.6 : 0.2)
        } else if (fade > 0) {
          const frac = fade / FADE_STEPS
          fill = ACTIVE_DOT_COLOR
          alpha = FADE_ALPHA * frac
          radius = DORMANT_RADIUS * (0.8 + 0.2 * frac)
        }

        ctx.globalAlpha = alpha
        ctx.beginPath()
        ctx.arc(cx, cy, radius, 0, Math.PI * 2)
        ctx.fillStyle = fill
        ctx.fill()
      }
    }

    ctx.globalAlpha = 1
    ctx.restore()

    if (activeRef.current) {
      rafRef.current = requestAnimationFrame(paintFrame)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrapper = wrapperRef.current
    if (!canvas || !wrapper) return

    const syncGridToWrapper = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = wrapper.clientWidth
      const height = wrapper.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`

      const cols = Math.ceil(width / CELL_PITCH) + 1
      const rows = Math.ceil(height / CELL_PITCH) + 1
      sizeRef.current = { rows, cols }
      gridRef.current = createMatrixGrid(rows, cols)
      tickCountRef.current = 0
      paintFrame(0)
    }

    syncGridToWrapper()

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncGridToWrapper) : null
    resizeObserver?.observe(wrapper)

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      return () => {
        resizeObserver?.disconnect()
        cancelAnimationFrame(rafRef.current)
      }
    }

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      if (!entry) return
      if (entry.isIntersecting && !activeRef.current) {
        activeRef.current = true
        rafRef.current = requestAnimationFrame(paintFrame)
      } else if (!entry.isIntersecting) {
        activeRef.current = false
        cancelAnimationFrame(rafRef.current)
      }
    })
    intersectionObserver.observe(wrapper)

    return () => {
      resizeObserver?.disconnect()
      intersectionObserver.disconnect()
      activeRef.current = false
      cancelAnimationFrame(rafRef.current)
    }
  }, [paintFrame, wrapperRef])

  return <canvas ref={canvasRef} className="gather-closing-canvas" aria-hidden="true" />
}
