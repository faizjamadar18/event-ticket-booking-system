export const eventCategories = [
  'Concert', 'Conference', 'Sports', 'Theatre', 'Tech', 'AI',
  'Food & Drink', 'Arts & Culture', 'Fitness', 'Wellness', 'Games', 'Family',
] as const

export type EventCategoryName = typeof eventCategories[number]

export function isEventCategory(name: string): name is EventCategoryName {
  return eventCategories.some(category => category === name)
}
