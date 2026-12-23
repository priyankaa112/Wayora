import { NextResponse } from 'next/server';

const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

export async function POST(req: Request) {
  if (!GOOGLE_MAPS_API_KEY) {
    return NextResponse.json(
      { success: false, error: 'GOOGLE_MAPS_API_KEY not configured' },
      { status: 500 }
    );
  }

  let body: { legs: Array<{ origin: string; destination: string }> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request body' }, { status: 400 });
  }

  const { legs } = body;
  if (!Array.isArray(legs) || legs.length === 0) {
    return NextResponse.json({ success: false, error: 'No legs provided' }, { status: 400 });
  }

  const results: Array<{
    distanceKm: number;
    distanceMiles: number;
    durationMinutes: number;
    durationInTrafficMinutes: number;
    polyline: Array<{ lat: number; lng: number }>;
    summary?: string;
  } | null> = [];

  for (const leg of legs) {
    const { origin, destination } = leg;
    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&mode=driving&departure_time=now&key=${GOOGLE_MAPS_API_KEY}`;

    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) {
        results.push(null);
        continue;
      }
      const json = await res.json();

      if (json.status !== 'OK' || !json.routes?.[0]) {
        results.push(null);
        continue;
    }

    const route = json.routes[0];
    const routeLeg = route.legs[0];
    const steps = routeLeg.steps || [];

    const polyline = steps
      .map((s: any) => s.polyline?.points)
      .filter(Boolean)
      .map((encoded: string) => decodePolyline(encoded))
      .flat();

    results.push({
      distanceKm: Math.round((routeLeg.distance?.value || 0) / 100) / 10,
      distanceMiles: Math.round(((routeLeg.distance?.value || 0) / 1609.34) * 100) / 100,
      durationMinutes: Math.round((routeLeg.duration?.value || 0) / 60),
      durationInTrafficMinutes: routeLeg.duration_in_traffic
        ? Math.round(routeLeg.duration_in_traffic.value / 60)
        : Math.round((routeLeg.duration?.value || 0) / 60),
      polyline,
      summary: route.summary,
    });
    } catch {
      results.push(null);
    }
  }

  return NextResponse.json({ success: true, legs: results });
}

function decodePolyline(encoded: string): Array<{ lat: number; lng: number }> {
  const points: Array<{ lat: number; lng: number }> = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let result = 1;
    let shift = 0;
    let b;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result += (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const deltaLat = (result & 1) ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    result = 1;
    shift = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result += (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const deltaLng = (result & 1) ? ~(result >> 1) : result >> 1;
    lng += deltaLng;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }

  return points;
}
