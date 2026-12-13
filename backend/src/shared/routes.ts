import { eventCategories, type EventCategoryName } from './eventCategories.js'

export const apiPrefix = '/api'
const dashboard = '/dashboard'

export const appRoutes = {
  home: '/',
  login: '/login',
  register: '/register',
  dashboard,
  myBookings: '/my-bookings',
  discover: `${dashboard}/discover`,
  manage: `${dashboard}/manage`,
  create: `${dashboard}/create`,
} as const

export function normalizeSlug(name: string) {
  return name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

// Keep the short public links and accept the full category names as aliases.
const shortSlugs: Partial<Record<EventCategoryName, string>> = {
  'Food & Drink': 'food',
  'Arts & Culture': 'arts',
}

export const categoryRoutes = eventCategories.map(name => {
  const alias = normalizeSlug(name)
  return { name, slug: shortSlugs[name] ?? alias, alias }
})

// Event pages occupy a single path segment at the site root.
export const reservedEventSlugs: ReadonlySet<string> = new Set([
  ...[apiPrefix, ...Object.values(appRoutes)].map(path => path.split('/')[1]).filter(Boolean),
  ...categoryRoutes.flatMap(({ slug, alias }) => [slug, alias]),
])
