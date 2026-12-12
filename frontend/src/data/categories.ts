import { eventCategories } from '../../../backend/src/shared/eventCategories'

export interface EventCategoryMeta {
  slug: string
  name: string
  description: string
  tintColor: string
  heroImage: string
  iconImage: string
}

const details: Record<string, Omit<EventCategoryMeta, 'name'>> = {
  'Concert': {
    slug: 'concert',
    description: 'Catch a local band, hear a jazz quartet up close, or join the crowd for an outdoor show.',
    tintColor: '#9864D8',
    heroImage: '/images/hero/concert.jpg',
    iconImage: '/images/categories/concert-icon.svg',
  },
  'Conference': {
    slug: 'conference',
    description: 'Hear from keynote speakers, join panel discussions, and meet people in your field between sessions.',
    tintColor: '#4686CE',
    heroImage: '/images/hero/conference.jpg',
    iconImage: '/images/categories/conference-icon.svg',
  },
  'Sports': {
    slug: 'sports',
    description: 'Join a community race, play in a local tournament, or cheer on your team from the stands.',
    tintColor: '#65A64B',
    heroImage: '/images/hero/race.jpg',
    iconImage: '/images/categories/sports-icon.svg',
  },
  'Theatre': {
    slug: 'theatre',
    description: 'Find a seat for a new play, a touring musical, or an evening of one-act performances on a local stage.',
    tintColor: '#DC5973',
    // Stephen Leonardi, Pexels License — https://www.pexels.com/photo/red-theater-curtain-drapes-on-stage-35962860/
    heroImage: '/images/categories/theatre.jpg',
    iconImage: '/images/categories/theatre-icon.svg',
  },
  'Family': {
    slug: 'family',
    description:
      'From parent walks to youth workshops, find neighborhood meetups, seasonal camps, and welcoming family gatherings near you.',
    tintColor: '#AE6BCF',
    heroImage: '/images/categories/family.png',
    iconImage: '/images/categories/family-icon.png',
  },
  'Games': {
    slug: 'games',
    description:
      'From tabletop strategy nights and trivia to co-op tournaments and indie playtests, find a table to join.',
    tintColor: '#AF7A35',
    heroImage: '/images/categories/games.png',
    iconImage: '/images/categories/games-icon.png',
  },
  'Tech': {
    slug: 'tech',
    description:
      'Join a weekend hackathon, jam on product architecture, and meet builders working across systems, web, and hardware.',
    tintColor: '#5773CF',
    heroImage: '/images/categories/tech.png',
    iconImage: '/images/categories/tech-icon.png',
  },
  'Food & Drink': {
    slug: 'food',
    description:
      'From morning espresso tastings to supper clubs and popup kitchens, share great food and conversation with old and new friends.',
    tintColor: '#D58530',
    heroImage: '/images/categories/food.png',
    iconImage: '/images/categories/food-icon.png',
  },
  'AI': {
    slug: 'ai',
    description:
      'Join a build night, explore model evaluation and agent systems, and connect with practitioners shipping applied AI.',
    tintColor: '#D96D9B',
    heroImage: '/images/categories/ai.png',
    iconImage: '/images/categories/ai-icon.png',
  },
  'Arts & Culture': {
    slug: 'arts',
    description:
      'Whether it’s painting workshops, ceramic studios, or gallery openings, join sessions to create and connect with fellow makers.',
    tintColor: '#AEA73C',
    heroImage: '/images/categories/arts.png',
    iconImage: '/images/categories/arts-icon.png',
  },
  'Fitness': {
    slug: 'fitness',
    description:
      'From group training sessions to pickleball matches and mobility clinics, take part in events that keep you moving.',
    tintColor: '#5DA3C9',
    heroImage: '/images/categories/fitness.png',
    iconImage: '/images/categories/fitness-icon.png',
  },
  'Wellness': {
    slug: 'wellness',
    description:
      'Discover wellness gatherings around you. Join mindfulness walks, breathwork, yoga, and longevity conversations.',
    tintColor: '#73AFBB',
    heroImage: '/images/categories/wellness.png',
    iconImage: '/images/categories/wellness-icon.png',
  },
}

export const EVENT_CATEGORIES: EventCategoryMeta[] = eventCategories.map(name => ({
  name, ...details[name],
}))

export function findCategoryBySlug(slug: string | undefined): EventCategoryMeta | undefined {
  if (!slug) return undefined
  const normalized = slug.toLowerCase()
  return EVENT_CATEGORIES.find(
    (item) =>
      item.slug === normalized ||
      item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === normalized
  )
}
