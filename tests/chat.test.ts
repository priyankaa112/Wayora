import test from 'node:test';
import assert from 'node:assert';
import { processChatRefinement } from '../src/lib/engine/chat-engine';
import { TripFull } from '../src/lib/types/trip';

const mockTrip: TripFull = {
  id: 'test-trip-1',
  title: 'Tokyo Journey',
  origin: 'JFK',
  destination: 'Tokyo',
  startDate: '2026-11-01',
  endDate: '2026-11-05',
  durationDays: 4,
  travelersCount: 2,
  travelerType: 'COUPLE',
  totalBudget: 3000,
  currency: 'USD',
  budgetTier: 'MODERATE',
  pace: 'BALANCED',
  interests: ['CULTURE', 'FOOD'],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  dayPlans: [
    {
      id: 'dp-1',
      dayNumber: 1,
      date: '2026-11-01',
      title: 'Day 1: Arrival & Sights',
      activities: [
        {
          id: 'act-1',
          timeSlot: 'MORNING',
          title: 'Morning Walk',
          description: 'Walk',
          category: 'SIGHTSEEING',
          cost: 0,
          durationMinutes: 60,
          providerSource: 'DEMO',
        },
      ],
    },
    {
      id: 'dp-2',
      dayNumber: 2,
      date: '2026-11-02',
      title: 'Day 2: City Exploration',
      activities: [],
    },
  ],
  flights: [],
  accommodations: [],
  transits: [],
  budget: {
    flightsTarget: 900,
    flightsActual: 900,
    staysTarget: 1000,
    staysActual: 1000,
    foodTarget: 500,
    foodActual: 500,
    activitiesTarget: 350,
    activitiesActual: 350,
    transitTarget: 100,
    transitActual: 100,
    bufferTarget: 150,
    bufferActual: 150,
    totalTarget: 3000,
    totalEstimated: 3000,
  },
};

test('Chat Engine Intent: Relaxed Pace Refinement', async () => {
  const res = await processChatRefinement(
    { tripId: 'test-trip-1', message: 'Make Day 2 more relaxed please' },
    mockTrip
  );

  assert.ok(res.reply.includes('relaxed pace'));
  assert.strictEqual(res.action?.type, 'SWAP_ACTIVITY');
  assert.strictEqual(res.action?.dayNumber, 2);
  assert.strictEqual(res.action?.newActivity?.category, 'RELAXATION');
});

test('Chat Engine Intent: Kid-Friendly Adjustment', async () => {
  const res = await processChatRefinement(
    { tripId: 'test-trip-1', message: 'Can we add activities for kids on day 1?' },
    mockTrip
  );

  assert.ok(res.reply.includes('family-friendly') || res.reply.includes('children'));
  assert.strictEqual(res.action?.type, 'ADD_ACTIVITY');
  assert.strictEqual(res.action?.dayNumber, 1);
});

test('Chat Engine Intent: Rain & Indoor Backup', async () => {
  const res = await processChatRefinement(
    { tripId: 'test-trip-1', message: 'It might rain on day 1, suggest indoor plans' },
    mockTrip
  );

  assert.ok(res.reply.includes('Rain backup'));
  assert.strictEqual(res.action?.type, 'SWAP_ACTIVITY');
  assert.strictEqual(res.action?.dayNumber, 1);
});

test('Chat Engine Intent: Budget Reduction Strategy', async () => {
  const res = await processChatRefinement(
    { tripId: 'test-trip-1', message: 'Help me save money on this trip' },
    mockTrip
  );

  assert.ok(res.reply.includes('save'));
  assert.strictEqual(res.action?.type, 'ADJUST_BUDGET');
  assert.ok(res.action?.budgetAdjustment?.flightsTarget !== undefined);
});
