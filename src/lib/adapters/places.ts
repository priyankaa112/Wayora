import { ActivityItem } from '../types/trip';
import { PlacesSearchParams, ProviderResult } from '../types/providers';
import { findDestinationData } from '../data/curated-destinations';

export async function searchPlaces(params: PlacesSearchParams): Promise<ProviderResult<ActivityItem[]>> {
  const googleApiKey = process.env.GOOGLE_PLACES_API_KEY;
  const isCredentialsConfigured = Boolean(googleApiKey);

  if (isCredentialsConfigured) {
    try {
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(
          params.city + ' attractions'
        )}&key=${googleApiKey}`
      );
      if (res.ok) {
        const json = await res.json();
        if (json.results && json.results.length > 0) {
          const items: ActivityItem[] = json.results.slice(0, 10).map((p: any, idx: number) => ({
            id: `place-google-${idx}`,
            timeSlot: idx % 3 === 0 ? 'MORNING' : idx % 3 === 1 ? 'AFTERNOON' : 'EVENING',
            title: p.name,
            description: p.formatted_address || 'Popular local point of interest',
            category: 'SIGHTSEEING',
            cost: p.price_level ? p.price_level * 15 : 0,
            durationMinutes: 90,
            lat: p.geometry?.location?.lat,
            lng: p.geometry?.location?.lng,
            address: p.formatted_address,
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
      console.warn('[Places Adapter] Google Places API failed, falling back to curated attractions:', err);
    }
  }

  // Fallback to verified curated attractions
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
    providerName: 'Wayora Curated Knowledge',
  }));

  return {
    data: items,
    source: 'DEMO',
    providerName: 'Wayora Curated Places',
    isSimulated: true,
    message: isCredentialsConfigured
      ? 'Google Places API query fallback active'
      : 'Demo places active: Set GOOGLE_PLACES_API_KEY or OPENTRIPMAP_API_KEY in .env to query real-time places',
    timestamp: new Date().toISOString(),
    credentialsConfigured: isCredentialsConfigured,
  };
}
