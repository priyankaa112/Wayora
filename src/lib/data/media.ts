import { ActivityCategory } from '../types/trip';

/**
 * Curated city & category photography for attraction and accommodation cards.
 * Components render these in fixed-aspect containers with graceful SVG fallback on error.
 */
const CITY_HERO_IMAGES: Record<string, string> = {
  tokyo: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80',
  paris: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80',
  rome: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=800&q=80',
  'new york': 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=800&q=80',
  bali: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80',
  london: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
  dubai: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80',
  mumbai: 'https://images.unsplash.com/photo-1529253355930-ddbe423a2ac7?auto=format&fit=crop&w=800&q=80',
  chennai: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
};

const CATEGORY_IMAGES: Record<ActivityCategory, string> = {
  CULTURE: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=640&q=80',
  FOOD: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=640&q=80',
  NATURE: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=640&q=80',
  ADVENTURE: 'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=640&q=80',
  RELAXATION: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=640&q=80',
  SHOPPING: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=640&q=80',
  ENTERTAINMENT: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=640&q=80',
  SIGHTSEEING: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=640&q=80',
  TRANSIT: 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=640&q=80',
};

const STAY_IMAGES = {
  GOIBIBO: [
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=720&q=80',
  ],
  AIRBNB: [
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=720&q=80',
  ],
};

export function getDestinationImageUrl(city: string): string | undefined {
  const key = (city || '').toLowerCase().trim();
  for (const [cityKey, url] of Object.entries(CITY_HERO_IMAGES)) {
    if (key.includes(cityKey)) return url;
  }
  return undefined;
}

export function getAttractionImageUrl(category: ActivityCategory, city?: string): string {
  return CATEGORY_IMAGES[category] || getDestinationImageUrl(city || '') || CATEGORY_IMAGES.SIGHTSEEING;
}

export function getStayImageUrl(providerType?: string, index: number = 0): string {
  const pool = providerType === 'AIRBNB' ? STAY_IMAGES.AIRBNB : STAY_IMAGES.GOIBIBO;
  return pool[index % pool.length];
}
