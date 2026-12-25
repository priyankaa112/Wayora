import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get('name');
  const maxWidth = Math.min(1200, Math.max(200, parseInt(req.nextUrl.searchParams.get('maxWidth') || '800', 10) || 800));
  const apiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;

  if (!name || !apiKey) {
    return NextResponse.json({ error: 'Photo name or API key missing' }, { status: 400 });
  }

  // Validate resource format strictly: places/{placeId}/photos/{photoRef}
  if (!/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(name)) {
    return NextResponse.json({ error: 'Invalid photo resource name' }, { status: 400 });
  }

  try {
    const url = `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${maxWidth}&key=${apiKey}`;
    const res = await fetch(url, { next: { revalidate: 86400 } });

    if (!res.ok) {
      return NextResponse.json({ error: 'Failed to fetch photo from Google Places' }, { status: res.status });
    }

    const contentType = res.headers.get('content-type') || 'image/jpeg';
    const buffer = await res.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      },
    });
  } catch (err) {
    console.error('[Places Photo Proxy] Error:', err);
    return NextResponse.json({ error: 'Photo proxy error' }, { status: 500 });
  }
}
