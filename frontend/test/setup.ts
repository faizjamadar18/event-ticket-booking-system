import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no media queries. Default to a viewport without hover or reduced motion.
Object.defineProperty(window, 'matchMedia', {
  configurable: true,
  writable: true,
  value: (media: string) => ({ media, matches: false }),
})

// Route changes reset the scroll position, which jsdom does not implement.
window.scrollTo = () => {}

afterEach(cleanup)
