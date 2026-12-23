import { ActivityItem } from '../types/trip';
import { ProviderResult } from '../types/providers';

const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

export interface GooglePlaceResult {
  placeId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating?: number;
  priceLevel?: number;
  types: string[];
  photoReference?: string;
  businessStatus?: string;
  userRatingsTotal?: number;
}

export interface GoogleRouteLeg {
  from: string;
  to: string;
  distanceKm: number;
  distanceMiles: number;
  durationMinutes: number;
  durationInTrafficMinutes: number;
  polyline: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
}

export interface GoogleDirectionsResult {
  origin: string;
  destination: string;
  legs: GoogleRouteLeg[];
  totalDistanceKm: number;
  totalDistanceMiles: number;
  totalDurationMinutes: number;
  totalDurationInTrafficMinutes: number;
  summary: string;
  isLive: boolean;
}

const isConfigured = Boolean(GOOGLE_MAPS_API_KEY);

async function fetchGoogle<T>(url: string): Promise<T | null> {
  if (!isConfigured) return null;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function googleMapsConfigured(): boolean {
  return isConfigured;
}

/**
 * Real-time place search via Google Places API (Text Search).
 * Returns live points of interest with coordinates, ratings, and photos.
 */
export async function searchGooglePlaces(params: {
  query: string;
  lat?: number;
  lng?: number;
  radius?: number;
  type?: string;
}): Promise<ProviderResult<ActivityItem[]>> {
  const { query, lat, lng, radius = 5000, type } = params;

  if (!isConfigured) {
    return {
      data: [],
      source: 'DEMO',
      providerName: 'Google Places API',
      isSimulated: true,
      message: 'Set GOOGLE_MAPS_API_KEY in .env to query real-time Google Places data',
      timestamp: new Date().toISOString(),
      credentialsConfigured: false,
    };
  }

  const locationBias = lat && lng ? `&location=${lat},${lng}&radius=${radius}` : '';
  const typeFilter = type ? `&type=${type}` : '';
  const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}${locationBias}${typeFilter}&key=${GOOGLE_MAPS_API_KEY}`;

  const json = await fetchGoogle<any>(url);
  if (!json || json.status !== 'OK' || !json.results || json.results.length === 0) {
    return {
      data: [],
      source: 'DEMO',
      providerName: 'Google Places API',
      isSimulated: true,
      message: 'Google Places API returned no results; using curated fallback',
      timestamp: new Date().toISOString(),
      credentialsConfigured: true,
    };
  }

  const items: ActivityItem[] = json.results.slice(0, 12).map((p: any, idx: number) => {
    const location = p.geometry?.location;
    const category = mapPlaceTypeToCategory(p.types);
    return {
      id: `google-place-${p.place_id}`,
      timeSlot: idx % 3 === 0 ? 'MORNING' : idx % 3 === 1 ? 'AFTERNOON' : 'EVENING',
      title: p.name,
      description: p.formatted_address || 'Popular local point of interest',
      category,
      cost: p.price_level ? p.price_level * 15 : 0,
      durationMinutes: 90,
      lat: location?.lat,
      lng: location?.lng,
      address: p.formatted_address,
      imageUrl: p.photos?.[0]?.photo_reference
        ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photoreference=${p.photos[0].photo_reference}&key=${GOOGLE_MAPS_API_KEY}`
        : undefined,
      providerSource: 'LIVE',
      providerName: 'Google Places API',
      rating: p.rating,
      userRatingsTotal: p.user_ratings_total,
    };
  });

  return {
    data: items,
    source: 'LIVE',
    providerName: 'Google Places API',
    isSimulated: false,
    message: `Live places queried from Google Places API (${items.length} results)`,
    timestamp: new Date().toISOString(),
    credentialsConfigured: true,
  };
}

/**
 * Convert a place/address to coordinates using Google Geocoding API.
 */
export async function geocodeAddress(address: string): Promise<{ lat: number; lng: number; formattedAddress: string } | null> {
  if (!isConfigured) return null;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${GOOGLE_MAPS_API_KEY}`;
  const json = await fetchGoogle<any>(url);
  if (!json || json.status !== 'OK' || !json.results?.[0]) return null;
  const result = json.results[0];
  const loc = result.geometry.location;
  return { lat: loc.lat, lng: loc.lng, formattedAddress: result.formatted_address };
}

/**
 * Reverse geocode coordinates to a human-readable address.
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  if (!isConfigured) return null;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}`;
  const json = await fetchGoogle<any>(url);
  if (!json || json.status !== 'OK' || !json.results?.[0]) return null;
  return json.results[0].formatted_address;
}

/**
 * Get real-time driving directions with traffic data via Google Directions API.
 * Returns route legs with distance, duration, duration in traffic, and encoded polyline.
 */
export async function getGoogleDirections(params: {
  origin: string;
  destination: string;
  waypoints?: string[];
  mode?: 'driving' | 'walking' | 'transit' | 'bicycling';
  avoid?: 'tolls' | 'highways' | 'ferries';
  departureTime?: 'now';
}): Promise<GoogleDirectionsResult | null> {
  if (!isConfigured) return null;

  const { origin, destination, waypoints = [], mode = 'driving', avoid, departureTime = 'now' } = params;

  let url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&mode=${mode}&departure_time=${departureTime}&key=${GOOGLE_MAPS_API_KEY}`;
  if (waypoints.length > 0) {
    url += `&waypoints=${encodeURIComponent(waypoints.join('|'))}`;
  }
  if (avoid) url += `&avoid=${avoid}`;

  const json = await fetchGoogle<any>(url);
  if (!json || json.status !== 'OK' || !json.routes?.[0]) return null;

  const route = json.routes[0];
  const legs: GoogleRouteLeg[] = route.legs.map((leg: any) => {
    const steps = leg.steps || [];
    const polyline = steps.map((s: any) => s.polyline?.points).filter(Boolean).join('');
    return {
      from: leg.start_address,
      to: leg.end_address,
      distanceKm: Math.round((leg.distance?.value || 0) / 100) / 10,
      distanceMiles: Math.round(((leg.distance?.value || 0) / 1609.34) * 100) / 100,
      durationMinutes: Math.round((leg.duration?.value || 0) / 60),
      durationInTrafficMinutes: leg.duration_in_traffic ? Math.round(leg.duration_in_traffic.value / 60) : Math.round((leg.duration?.value || 0) / 60),
      polyline,
      startLat: leg.start_location.lat,
      startLng: leg.start_location.lng,
      endLat: leg.end_location.lat,
      endLng: leg.end_location.lng,
    };
  });

  return {
    origin: route.legs[0]?.start_address || origin,
    destination: route.legs[route.legs.length - 1]?.end_address || destination,
    legs,
    totalDistanceKm: Math.round((route.legs.reduce((s: number, l: any) => s + (l.distance?.value || 0), 0) / 1000) * 10) / 10,
    totalDistanceMiles: Math.round((route.legs.reduce((s: number, l: any) => s + (l.distance?.value || 0), 0) / 1609.34) * 100) / 100,
    totalDurationMinutes: Math.round(route.legs.reduce((s: number, l: any) => s + (l.duration?.value || 0), 0) / 60),
    totalDurationInTrafficMinutes: Math.round(route.legs.reduce((s: number, l: any) => s + (l.duration_in_traffic?.value || l.duration?.value || 0), 0) / 60),
    summary: route.summary || '',
    isLive: true,
  };
}

function mapPlaceTypeToCategory(types: string[]): ActivityItem['category'] {
  const typeSet = new Set(types);
  if (typeSet.has('restaurant') || typeSet.has('cafe') || typeSet.has('bar') || typeSet.has('food')) return 'FOOD';
  if (typeSet.has('museum') || typeSet.has('art_gallery') || typeSet.has('tourist_attraction') || typeSet.has('place_of_worship')) return 'CULTURE';
  if (typeSet.has('park') || typeSet.has('natural_feature') || typeSet.has('garden') || typeSet.has('campground')) return 'NATURE';
  if (typeSet.has('amusement_park') || typeSet.has('zoo') || typeSet.has('aquarium') || typeSet.has('night_club')) return 'ENTERTAINMENT';
  if (typeSet.has('spa') || typeSet.has('beauty_salon')) return 'RELAXATION';
  if (typeSet.has('shopping_mall') || typeSet.has('store') || typeSet.has('department_store')) return 'SHOPPING';
  if (typeSet.has('transit_station') || typeSet.has('train_station') || typeSet.has('bus_station') || typeSet.has('airport')) return 'TRANSIT';
  if (typeSet.has('lodging') || typeSet.has('hotel')) return 'SIGHTSEEING';
  return 'SIGHTSEEING';
}
