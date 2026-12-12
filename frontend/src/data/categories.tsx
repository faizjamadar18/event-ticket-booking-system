import type { ReactElement } from 'react'
import { eventCategories, type EventCategoryName } from '../../../backend/src/shared/eventCategories'

export interface EventCategoryMeta {
  slug: string
  name: EventCategoryName
  description: string
  tintColor: string
  heroImage: string
  iconImage: string
  landingIcon?: { color: string; glyph: ReactElement }
  coverKeywords?: string
}

const details: Record<EventCategoryName, Omit<EventCategoryMeta, 'name'>> = {
  'Concert': {
    slug: 'concert',
    description: 'Catch a local band, hear a jazz quartet up close, or join the crowd for an outdoor show.',
    tintColor: '#9864D8',
    heroImage: '/images/hero/concert.jpg',
    iconImage: '/images/categories/concert-icon.svg',
    coverKeywords: 'Jazz\nLive music\nBands Festivals',
  },
  'Conference': {
    slug: 'conference',
    description: 'Hear from keynote speakers, join panel discussions, and meet people in your field between sessions.',
    tintColor: '#4686CE',
    heroImage: '/images/hero/conference.jpg',
    iconImage: '/images/categories/conference-icon.svg',
    coverKeywords: 'Talks\nKeynotes\nPanels Networking',
  },
  'Sports': {
    slug: 'sports',
    description: 'Join a community race, play in a local tournament, or cheer on your team from the stands.',
    tintColor: '#65A64B',
    heroImage: '/images/hero/race.jpg',
    iconImage: '/images/categories/sports-icon.svg',
    coverKeywords: 'Races\nTeam sports\nMatches Training',
  },
  'Theatre': {
    slug: 'theatre',
    description: 'Find a seat for a new play, a touring musical, or an evening of one-act performances on a local stage.',
    tintColor: '#DC5973',
    // Stephen Leonardi, Pexels License — https://www.pexels.com/photo/red-theater-curtain-drapes-on-stage-35962860/
    heroImage: '/images/categories/theatre.jpg',
    iconImage: '/images/categories/theatre-icon.svg',
    coverKeywords: 'Plays\nMusicals\nDrama Comedy',
  },
  'Family': {
    slug: 'family',
    description:
      'From parent walks to youth workshops, find neighborhood meetups, seasonal camps, and welcoming family gatherings near you.',
    tintColor: '#AE6BCF',
    heroImage: '/images/categories/family.png',
    iconImage: '/images/categories/family-icon.png',
    coverKeywords: 'Family walks\nYouth workshops\nCamps Meetups',
    landingIcon: {
      color: '#b975da',
      glyph: (
        <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
          <path
            d="M8.5 18.2L20 9L31.5 18.2V29.5C31.5 30.8 30.5 31.8 29.2 31.8H10.8C9.5 31.8 8.5 30.8 8.5 29.5V18.2Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M20 26.8C20 26.8 15.2 23.6 15.2 20.3C15.2 18.7 16.5 17.5 17.9 17.5C18.8 17.5 19.6 18 20 18.7C20.4 18 21.2 17.5 22.1 17.5C23.5 17.5 24.8 18.7 24.8 20.3C24.8 23.6 20 26.8 20 26.8Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
  },
  'Games': {
    slug: 'games',
    description:
      'From tabletop strategy nights and trivia to co-op tournaments and indie playtests, find a table to join.',
    tintColor: '#AF7A35',
    heroImage: '/images/categories/games.png',
    iconImage: '/images/categories/games-icon.png',
    coverKeywords: 'Tabletop nights\nTrivia\nCo-op tournaments',
    landingIcon: {
      color: '#d97706',
      glyph: (
        <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
          <path
            d="M20 8.2L31.2 14.2V25.8L20 31.8L8.8 25.8V14.2L20 8.2Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M8.8 14.2L20 20.2L31.2 14.2M20 20.2V31.8" stroke="currentColor" strokeWidth="1.55" />
          <circle cx="20" cy="14.2" r="1.35" fill="currentColor" />
          <circle cx="14.4" cy="21" r="1.3" fill="currentColor" />
          <circle cx="25.6" cy="24.8" r="1.3" fill="currentColor" />
        </svg>
      ),
    },
  },
  'Tech': {
    slug: 'tech',
    description:
      'Join a weekend hackathon, jam on product architecture, and meet builders working across systems, web, and hardware.',
    tintColor: '#5773CF',
    heroImage: '/images/categories/tech.png',
    iconImage: '/images/categories/tech-icon.png',
    coverKeywords: 'Hackathons\nProduct architecture\nWeb Hardware',
    landingIcon: {
      color: '#6b8bf5',
      glyph: (
        <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
          <rect
            x="9.5"
            y="11"
            width="21"
            height="14.5"
            rx="2.4"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path d="M7 29.2H33" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M16 16L13.5 18.2L16 20.4M24 16L26.5 18.2L24 20.4M21.2 15L18.8 21.4" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  },
  'Food & Drink': {
    slug: 'food',
    description:
      'From morning espresso tastings to supper clubs and popup kitchens, share great food and conversation with old and new friends.',
    tintColor: '#D58530',
    heroImage: '/images/categories/food.png',
    iconImage: '/images/categories/food-icon.png',
    coverKeywords: 'Tastings\nSupper clubs\nPopup kitchens',
    landingIcon: {
      color: '#e59238',
      glyph: (
        <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
          <path
            d="M9 20C9 26.5 13.6 30.8 20 30.8C26.4 30.8 31 26.5 31 20H9Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M15.2 10.2L20 20M22.5 9.2L23 20M11.5 16.5H28.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M15.5 30.8H24.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      ),
    },
  },
  'AI': {
    slug: 'ai',
    description:
      'Join a build night, explore model evaluation and agent systems, and connect with practitioners shipping applied AI.',
    tintColor: '#D96D9B',
    heroImage: '/images/categories/ai.png',
    iconImage: '/images/categories/ai-icon.png',
    coverKeywords: 'Build nights\nModel evaluation\nAgents Systems',
    landingIcon: {
      color: '#ea5f9e',
      glyph: (
        <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
          <rect
            x="12"
            y="12"
            width="16"
            height="16"
            rx="3.4"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <rect x="16.8" y="16.8" width="6.4" height="6.4" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M16.5 8V12M23.5 8V12M16.5 28V32M23.5 28V32M8 16.5H12M8 23.5H12M28 16.5H32M28 23.5H32"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
  },
  'Arts & Culture': {
    slug: 'arts',
    description:
      'Whether it’s painting workshops, ceramic studios, or gallery openings, join sessions to create and connect with fellow makers.',
    tintColor: '#AEA73C',
    heroImage: '/images/categories/arts.png',
    iconImage: '/images/categories/arts-icon.png',
    coverKeywords: 'Painting\nCeramics\nGallery openings',
    landingIcon: {
      color: '#b4ae34',
      glyph: (
        <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
          <path
            d="M20 8.8C13.8 8.8 8.8 13.6 8.8 19.5C8.8 25.4 13.5 30.2 19.4 30.2C21.2 30.2 22.4 29.1 22.4 27.4C22.4 26.6 22 26 21.6 25.4C21.3 24.8 21.6 23.9 22.5 23.9H25.4C28.6 23.9 31.2 21.4 31.2 18.2C31.2 13 26.2 8.8 20 8.8Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="14.6" cy="17.8" r="1.5" fill="currentColor" />
          <circle cx="19.5" cy="14.2" r="1.5" fill="currentColor" />
          <circle cx="24.8" cy="17.2" r="1.5" fill="currentColor" />
        </svg>
      ),
    },
  },
  'Fitness': {
    slug: 'fitness',
    description:
      'From group training sessions to pickleball matches and mobility clinics, take part in events that keep you moving.',
    tintColor: '#5DA3C9',
    heroImage: '/images/categories/fitness.png',
    iconImage: '/images/categories/fitness-icon.png',
    coverKeywords: 'Group training\nPickleball\nMobility clinics',
    landingIcon: {
      color: '#5da3c9',
      glyph: (
        <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
          <path
            d="M17.2 11.5C21.2 8.6 27 9.4 29.5 13.2C32 17 30.6 22.6 26.5 25.4C22.4 28.2 16.5 27.4 14 23.6C11.5 19.8 13.2 14.4 17.2 11.5Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path d="M15.2 25L10.5 31" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="27.8" cy="27.8" r="2.7" stroke="currentColor" strokeWidth="1.6" fill="currentColor" fillOpacity="0.2" />
        </svg>
      ),
    },
  },
  'Wellness': {
    slug: 'wellness',
    description:
      'Discover wellness gatherings around you. Join mindfulness walks, breathwork, yoga, and longevity conversations.',
    tintColor: '#73AFBB',
    heroImage: '/images/categories/wellness.png',
    iconImage: '/images/categories/wellness-icon.png',
    coverKeywords: 'Mindfulness walks\nBreathwork Yoga\nLongevity talks',
    landingIcon: {
      color: '#5eb8ca',
      glyph: (
        <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
          <path
            d="M20 9.8C22.6 14 23.2 18.8 20 26C16.8 18.8 17.4 14 20 9.8Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M20 26.2C13.5 24.8 10 19.8 10.8 14.6C14.8 15.5 18 19 20 26.2ZM20 26.2C26.5 24.8 30 19.8 29.2 14.6C25.2 15.5 22 19 20 26.2Z"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <path d="M13 29.4C17 28.2 23 28.2 27 29.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ),
    },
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
