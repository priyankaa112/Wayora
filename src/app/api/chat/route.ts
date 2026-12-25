import { NextRequest, NextResponse } from 'next/server';
import { getTrip, saveTrip, addChatMessage } from '@/lib/db/repository';
import { processChatRefinement } from '@/lib/engine/chat-engine';
import { ChatRefinementRequest } from '@/lib/types/chat';
import { ActivityItem, DayPlanItem } from '@/lib/types/trip';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body: ChatRefinementRequest = await req.json();
    const { tripId, message } = body;

    if (!tripId || !message) {
      return NextResponse.json({ success: false, error: 'tripId and message are required' }, { status: 400 });
    }

    const trip = await getTrip(tripId);
    if (!trip) {
      return NextResponse.json({ success: false, error: 'Trip not found' }, { status: 404 });
    }

    // 1. Record user message
    await addChatMessage(tripId, {
      role: 'user',
      content: message,
    });

    // 2. Process refinement
    const result = await processChatRefinement(body, trip);

    // 3. Apply action to trip if actionable
    let updatedTrip = trip;
    if (result.action) {
      const act = result.action;
      if (act.type === 'ADD_ACTIVITY' && act.dayNumber && act.newActivity) {
        const dayIdx = trip.dayPlans.findIndex((dp) => dp.dayNumber === act.dayNumber);
        if (dayIdx !== -1) {
          const newAct: ActivityItem = {
            id: `act-chat-${Date.now()}`,
            timeSlot: act.newActivity.timeSlot || 'AFTERNOON',
            title: act.newActivity.title || 'Curated Spot',
            description: act.newActivity.description || 'Recommended by Wayora Copilot',
            category: act.newActivity.category || 'CULTURE',
            cost: act.newActivity.cost ?? 15,
            durationMinutes: act.newActivity.durationMinutes ?? 90,
            isCustom: true,
            providerSource: 'DEMO',
            providerName: 'Wayora Copilot',
          };
          trip.dayPlans[dayIdx].activities.push(newAct);
          trip.dayPlans[dayIdx].dailyEstimatedCost = trip.dayPlans[dayIdx].activities.reduce((s, a) => s + a.cost, 0);
          updatedTrip = (await saveTrip(trip)) || trip;
        }
      } else if (act.type === 'SWAP_ACTIVITY' && act.dayNumber && act.newActivity) {
        const dayIdx = trip.dayPlans.findIndex((dp) => dp.dayNumber === act.dayNumber);
        if (dayIdx !== -1 && trip.dayPlans[dayIdx].activities.length > 0) {
          const acts = trip.dayPlans[dayIdx].activities;
          // Replace second or last activity
          const replaceIdx = acts.length > 1 ? 1 : 0;
          acts[replaceIdx] = {
            ...acts[replaceIdx],
            title: act.newActivity.title || acts[replaceIdx].title,
            description: act.newActivity.description || acts[replaceIdx].description,
            category: act.newActivity.category || acts[replaceIdx].category,
            cost: act.newActivity.cost ?? acts[replaceIdx].cost,
            isCustom: true,
          };
          trip.dayPlans[dayIdx].dailyEstimatedCost = acts.reduce((s, a) => s + a.cost, 0);
          updatedTrip = (await saveTrip(trip)) || trip;
        }
      } else if (act.type === 'ADJUST_BUDGET' && act.budgetAdjustment) {
        trip.budget = {
          ...trip.budget,
          ...act.budgetAdjustment,
        };
        updatedTrip = (await saveTrip(trip)) || trip;
      }
    }

    // 4. Record assistant message
    const savedAssistantMsg = await addChatMessage(tripId, {
      role: 'assistant',
      content: result.reply,
      actionPayload: result.action,
    });

    return NextResponse.json({
      success: true,
      reply: result.reply,
      action: result.action,
      messageId: savedAssistantMsg.id,
      trip: updatedTrip,
      providerSource: result.providerSource,
      aiEngine: result.aiEngine,
    });
  } catch (err: any) {
    console.error('[API Chat] Error processing chat:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
