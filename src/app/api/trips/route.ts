import { NextRequest, NextResponse } from 'next/server';
import { getAllTrips, saveTrip } from '@/lib/db/repository';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const trips = await getAllTrips();
    return NextResponse.json({ success: true, trips });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body || !body.id) {
      return NextResponse.json({ success: false, error: 'Invalid trip payload' }, { status: 400 });
    }
    const saved = await saveTrip(body);
    return NextResponse.json({ success: true, trip: saved });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
