import { NextRequest, NextResponse } from 'next/server';
import { generateHybridTrip } from '@/lib/engine/hybrid-generator';
import { saveTrip } from '@/lib/db/repository';
import { TripWizardFormData } from '@/lib/types/trip';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body: TripWizardFormData = await req.json();

    if (!body || !body.destination) {
      return NextResponse.json(
        { success: false, error: 'Destination is required' },
        { status: 400 }
      );
    }

    const generatedTrip = await generateHybridTrip(body);
    await saveTrip(generatedTrip);

    return NextResponse.json({
      success: true,
      trip: generatedTrip,
    });
  } catch (err: any) {
    console.error('[API Generate] Error during trip generation:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Generation failed' },
      { status: 500 }
    );
  }
}
