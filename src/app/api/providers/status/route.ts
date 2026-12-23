import { NextResponse } from 'next/server';

export async function GET() {
  const amadeus = Boolean(process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET);
  const aviationstack = Boolean(process.env.AVIATIONSTACK_API_KEY);
  const googlePlaces = Boolean(process.env.GOOGLE_PLACES_API_KEY);
  const openWeather = Boolean(process.env.OPENWEATHER_API_KEY);
  const gemini = Boolean(process.env.GEMINI_API_KEY);
  const openai = Boolean(process.env.OPENAI_API_KEY);
  const mapbox = Boolean(process.env.MAPBOX_ACCESS_TOKEN);

  return NextResponse.json({
    success: true,
    providers: [
      {
        category: 'Flights & Stays',
        provider: 'Amadeus Self-Service API',
        configured: amadeus,
        mode: amadeus ? 'LIVE' : 'DEMO',
        envVar: 'AMADEUS_CLIENT_ID / AMADEUS_CLIENT_SECRET',
        description: amadeus
          ? 'Live Flight Offers & Hotel Lists enabled via OAuth2'
          : 'Demo Mode: Deterministic realistic airline schedules and rates. No live rate fabrication.',
      },
      {
        category: 'Flight Tracking',
        provider: 'AviationStack Radar API',
        configured: aviationstack,
        mode: aviationstack ? 'LIVE' : 'DEMO',
        envVar: 'AVIATIONSTACK_API_KEY',
        description: aviationstack
          ? 'Live ADS-B flight telemetry and terminal gates active'
          : 'Demo Mode: Simulated live flight radar telemetry with actual geographic coordinates.',
      },
      {
        category: 'Places & Points of Interest',
        provider: 'Google Places API / OpenTripMap',
        configured: googlePlaces,
        mode: googlePlaces ? 'LIVE' : 'DEMO',
        envVar: 'GOOGLE_PLACES_API_KEY',
        description: googlePlaces
          ? 'Live Places and photos queried from Google Maps Platform'
          : 'Demo Mode: Verified curated heritage sites, cultural venues, and culinary spots.',
      },
      {
        category: 'Weather Forecast',
        provider: 'OpenWeatherMap API',
        configured: openWeather,
        mode: openWeather ? 'LIVE' : 'DEMO',
        envVar: 'OPENWEATHER_API_KEY',
        description: openWeather
          ? 'Live 7-day atmospheric forecasts and precipitation indices'
          : 'Demo Mode: Historical seasonal climate averages and typical precipitation models.',
      },
      {
        category: 'AI Recommendation & Copilot',
        provider: 'Google Gemini 1.5 Flash',
        configured: gemini,
        mode: gemini ? 'LIVE' : 'DEMO',
        envVar: 'GEMINI_API_KEY',
        description: gemini
          ? 'Live Google Gemini LLM reasoning for hyper-personalized itineraries and copilot chat'
          : 'Demo Mode: Heuristic expert rule graph + NLP intent parser with one-click mutations.',
      },
      {
        category: 'Interactive Map & Routing',
        provider: 'Leaflet.js + OpenStreetMap (OSM) / Mapbox',
        configured: mapbox,
        mode: 'LIVE',
        envVar: 'MAPBOX_ACCESS_TOKEN (Optional)',
        description:
          'OpenStreetMap live tile layers and dynamic route polylines are active out-of-the-box.',
      },
    ],
  });
}
