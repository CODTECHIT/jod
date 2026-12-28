import { ensureRedis } from '../db/redis.ts';

const MAPBOX_TOKEN = process.env.MAPBOX_TOKEN || '';

export interface CitySuggestion {
  city: string;
  label: string;
  latitude: number;
  longitude: number;
}

export async function suggestCities(query: string): Promise<CitySuggestion[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const cacheKey = `geo:suggest:${clean.toLowerCase()}`;
  try {
    const r = await ensureRedis();
    const cached = await r.get(cacheKey);
    if (cached) return JSON.parse(cached) as CitySuggestion[];
  } catch {
    // proceed without cache
  }

  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(clean)}.json?types=place,locality,district&autocomplete=true&limit=6&access_token=${encodeURIComponent(MAPBOX_TOKEN)}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as {
    features?: Array<{
      text?: string;
      place_name?: string;
      center?: [number, number];
    }>;
  };

  const results: CitySuggestion[] = (data.features || [])
    .filter((f) => Array.isArray(f.center) && f.center.length >= 2)
    .map((f) => ({
      city: f.text || clean,
      label: f.place_name || f.text || clean,
      longitude: Number(f.center![0]),
      latitude: Number(f.center![1]),
    }));

  try {
    const r = await ensureRedis();
    await r.set(cacheKey, JSON.stringify(results), { EX: 60 * 60 * 24 });
  } catch {
    // ignore cache write failure
  }
  return results;
}

export async function reverseGeocode(lat: number, lng: number): Promise<CitySuggestion | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const cacheKey = `geo:rev:${lat.toFixed(2)},${lng.toFixed(2)}`;
  try {
    const r = await ensureRedis();
    const cached = await r.get(cacheKey);
    if (cached) return JSON.parse(cached) as CitySuggestion;
  } catch {
    // ignore
  }

  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?types=place,locality,district&limit=1&access_token=${encodeURIComponent(MAPBOX_TOKEN)}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as {
    features?: Array<{
      text?: string;
      place_name?: string;
      center?: [number, number];
    }>;
  };
  const f = data.features?.[0];
  if (!f) return null;
  const loc: CitySuggestion = {
    city: f.text || 'Hyderabad',
    label: f.place_name || f.text || 'Hyderabad',
    latitude: lat,
    longitude: lng,
  };
  try {
    const r = await ensureRedis();
    await r.set(cacheKey, JSON.stringify(loc), { EX: 60 * 60 * 24 });
  } catch {
    // ignore
  }
  return loc;
}

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}
