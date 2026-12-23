import { NextRequest, NextResponse } from 'next/server';
import { trackFlight } from '@/lib/adapters/flight-tracker';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const flightNumber = searchParams.get('flightNumber') || 'TW-402';

    const result = await trackFlight({ flightNumber });
    return NextResponse.json({ success: true, tracking: result });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
