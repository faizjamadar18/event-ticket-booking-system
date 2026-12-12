import { existsSync } from 'node:fs'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { eventCategories } from '../../backend/src/shared/eventCategories'
import { App } from './App'

afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function categoryLinks() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/auth/me') return new Response(null, { status: 401 })
    if (url === '/api/public/events') return Response.json([])
    throw new Error('Unexpected request: ' + url)
  }))
  render(<App />)
  return within(screen.getByRole('region', { name: 'Browse by Category' }))
}

it('lists only the supported categories in backend order', () => {
  expect(categoryLinks().getAllByRole('link').map(link => link.textContent)).toEqual(eventCategories)
})

it.each(eventCategories)('opens %s with a description and local artwork', async name => {
  fireEvent.click(categoryLinks().getByRole('link', { name }))
  const hero = await screen.findByRole('region', { name })
  expect(within(hero).getByRole('heading', { level: 1, name })).toBeVisible()
  expect(hero.querySelector('p')?.textContent?.trim()).toBeTruthy()
  expect(within(hero).getByRole('img', { name: new RegExp(name, 'i') })).toBeVisible()
  for (const image of hero.querySelectorAll('img')) {
    const src = image.getAttribute('src')
    expect(existsSync('public' + src), src ?? name).toBe(true)
  }
})
