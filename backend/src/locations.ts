import type { Request, Response } from 'express'

async function lookup(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(3000) })
  if (!response.ok) throw new Error('Location provider unavailable')
  return response.json()
}

export async function searchLocations(req: Request, res: Response) {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  if (query.length < 2 || query.length > 200) {
    res.status(400).json({ error: 'Enter a location between 2 and 200 characters.' })
    return
  }

  const name = encodeURIComponent(query)
  try {
    const data = await lookup(`https://photon.komoot.io/api/?q=${name}&limit=6&lang=en`)
    if (Array.isArray(data.features)) {
      res.json({ features: data.features })
      return
    }
  } catch {
    // Keep city search available during a venue provider outage.
  }

  try {
    const data = await lookup(`https://geocoding-api.open-meteo.com/v1/search?name=${name}&count=6&language=en`)
    const cities: { name: string; admin1?: string; country?: string }[] = data.results ?? []
    const features = cities.map(({ name, admin1, country }) => ({
      properties: { name, state: admin1, country },
    }))
    res.json({ features, source: 'open-meteo' })
  } catch {
    res.status(503).json({ error: 'Location search is temporarily unavailable.' })
  }
}
