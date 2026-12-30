import { ActivityItem, ActivityCategory } from '../types/trip';
import { PlacesSearchParams, ProviderResult } from '../types/providers';
import { findDestinationData } from '../data/curated-destinations';

function mapGoogleTypeToCategory(types: string[] = []): ActivityCategory {
  const joined = types.join(' ').toLowerCase();
  if (joined.includes('restaurant') || joined.includes('cafe') || joined.includes('food') || joined.includes('bakery')) {
    return 'FOOD';
  }
  if (joined.includes('museum') || joined.includes('art_gallery') || joined.includes('historic') || joined.includes('temple') || joined.includes('church')) {
    return 'CULTURE';
  }
  if (joined.includes('park') || joined.includes('natural') || joined.includes('garden') || joined.includes('beach')) {
    return 'NATURE';
  }
  if (joined.includes('shopping') || joined.includes('market') || joined.includes('mall')) {
    return 'SHOPPING';
  }
  if (joined.includes('amusement') || joined.includes('night_club') || joined.includes('theater') || joined.includes('stadium')) {
    return 'ENTERTAINMENT';
  }
  return 'SIGHTSEEING';
}

function mapPriceLevelToUSD(priceLevel?: string | number): number {
  if (typeof priceLevel === 'number') return priceLevel * 15;
  switch (priceLevel) {
    case 'PRICE_LEVEL_FREE':
      return 0;
    case 'PRICE_LEVEL_INEXPENSIVE':
      return 10;
    case 'PRICE_LEVEL_MODERATE':
      return 25;
    case 'PRICE_LEVEL_EXPENSIVE':
      return 55;
    case 'PRICE_LEVEL_VERY_EXPENSIVE':
      return 95;
    default:
      return 0;
  }
}

interface CachedPlacesEntry {
  result: ProviderResult<ActivityItem[]>;
  expiresAt: number;
}

const PLACES_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const globalForPlaces = globalThis as unknown as {
  __wayoraPlacesCache?: Map<string, CachedPlacesEntry>;
};

function getPlacesCache(): Map<string, CachedPlacesEntry> {
  if (!globalForPlaces.__wayoraPlacesCache) {
    globalForPlaces.__wayoraPlacesCache = new Map();
  }
  return globalForPlaces.__wayoraPlacesCache;
}

export async function searchPlaces(params: PlacesSearchParams): Promise<ProviderResult<ActivityItem[]>> {
  const googleApiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  const isCredentialsConfigured = Boolean(googleApiKey);
  const maxResults = Math.min(20, Math.max(6, params.limit || 12));

  const cacheKey = `${params.city.trim().toLowerCase()}|${maxResults}`;
  const cache = getPlacesCache();
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }

  if (isCredentialsConfigured && googleApiKey) {
    // 1. Primary: Google Places API (New) — Text Search
    try {
      const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': googleApiKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.regularOpeningHours.weekdayDescriptions,places.priceLevel,places.editorialSummary,places.photos,places.types,places.googleMapsUri',
        },
        body: JSON.stringify({
          textQuery: `top tourist attractions, landmarks, and local dining in ${params.city}`,
          maxResultCount: maxResults,
          languageCode: 'en',
        }),
      });

      if (res.ok) {
        const json = await res.json();
        const places = Array.isArray(json.places) ? json.places : [];
        if (places.length > 0) {
          const items: ActivityItem[] = places.map((p: any, idx: number) => {
            const photoName: string | undefined = p.photos?.[0]?.name;
            const openingHours: string | undefined =
              Array.isArray(p.regularOpeningHours?.weekdayDescriptions) &&
              p.regularOpeningHours.weekdayDescriptions.length > 0
                ? p.regularOpeningHours.weekdayDescriptions[0]
                : undefined;

            const ratingText =
              typeof p.rating === 'number'
                ? `Google rating: ${p.rating.toFixed(1)}${p.userRatingCount ? ` (${p.userRatingCount.toLocaleString()} reviews)` : ''}.`
                : '';

            const summary = p.editorialSummary?.text || p.formattedAddress || 'Verified Google Places location';
            const description = ratingText ? `${summary} ${ratingText}` : summary;

            return {
              id: `place-google-${p.id || idx}`,
              timeSlot: idx % 3 === 0 ? 'MORNING' : idx % 3 === 1 ? 'AFTERNOON' : 'EVENING',
              title: p.displayName?.text || params.city,
              description,
              category: mapGoogleTypeToCategory(p.types),
              cost: mapPriceLevelToUSD(p.priceLevel),
              durationMinutes: 90,
              lat: p.location?.latitude,
              lng: p.location?.longitude,
              address: p.formattedAddress,
              bookingUrl: p.googleMapsUri,
              openingHours,
              imageUrl: photoName
                ? `/api/places/photo?name=${encodeURIComponent(photoName)}&maxWidth=800`
                : undefined,
              providerSource: 'LIVE',
              providerName: 'Google Places API (New)',
            };
          });

          const liveResult: ProviderResult<ActivityItem[]> = {
            data: items,
            source: 'LIVE',
            providerName: 'Google Places API (New)',
            isSimulated: false,
            message: 'Live verified places queried from Google Places API (New)',
            timestamp: new Date().toISOString(),
            credentialsConfigured: true,
          };
          cache.set(cacheKey, { result: liveResult, expiresAt: Date.now() + PLACES_CACHE_TTL_MS });
          return liveResult;
        }
      } else {
        console.warn('[Places Adapter] Places API (New) status:', res.status);
      }
    } catch (err) {
      console.warn('[Places Adapter] Places API (New) error:', err);
    }

    // 2. Fallback: Legacy Google Places Text Search (if only legacy API is enabled on key)
    try {
      const legacyRes = await fetch(
        `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(
          params.city + ' attractions'
        )}&key=${googleApiKey}`
      );
      if (legacyRes.ok) {
        const json = await legacyRes.json();
        if (json.results && json.results.length > 0) {
          const items: ActivityItem[] = json.results.slice(0, maxResults).map((p: any, idx: number) => ({
            id: `place-google-${p.place_id || idx}`,
            timeSlot: idx % 3 === 0 ? 'MORNING' : idx % 3 === 1 ? 'AFTERNOON' : 'EVENING',
            title: p.name,
            description: p.formatted_address || 'Verified Google Places location',
            category: mapGoogleTypeToCategory(p.types),
            cost: p.price_level ? p.price_level * 15 : 0,
            durationMinutes: 90,
            lat: p.geometry?.location?.lat,
            lng: p.geometry?.location?.lng,
            address: p.formatted_address,
            bookingUrl: p.place_id
              ? `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(p.place_id)}`
              : undefined,
            providerSource: 'LIVE',
            providerName: 'Google Places API',
          }));

          return {
            data: items,
            source: 'LIVE',
            providerName: 'Google Places API',
            isSimulated: false,
            message: 'Live places queried from Google Places API',
            timestamp: new Date().toISOString(),
            credentialsConfigured: true,
          };
        }
      }
    } catch (err) {
      console.warn('[Places Adapter] Legacy Google Places API failed:', err);
    }
  }

  // Fallback to clearly labeled curated estimates only when live API is unavailable
  const dest = findDestinationData(params.city);
  const items: ActivityItem[] = dest.attractions.map((att, idx) => ({
    id: `act-curated-${idx}`,
    timeSlot: att.timeSlotPreference,
    title: att.title,
    description: att.description,
    category: att.category,
    cost: att.cost,
    durationMinutes: att.durationMinutes,
    lat: att.lat,
    lng: att.lng,
    address: att.address,
    destinationArea: att.destinationArea,
    providerSource: 'DEMO',
    providerName: 'Wayora Curated Estimate (Live Places API unavailable)',
  }));

  return {
    data: items,
    source: 'DEMO',
    providerName: 'Wayora Curated Places',
    isSimulated: true,
    message: isCredentialsConfigured
      ? 'Google Places API returned no results or requires Places API (New) & billing enabled.'
      : 'Demo places active: Set GOOGLE_PLACES_API_KEY in environment variables to query live Google Places.',
    timestamp: new Date().toISOString(),
    credentialsConfigured: isCredentialsConfigured,
  };
}
