import test from 'node:test';
import assert from 'node:assert';
import {
  calculateDistanceKm,
  estimateTransitMinutes,
  computeInitialBudgetAllocation,
  optimizeBudgetAllocation,
  getActivitiesCountForPace,
  sequenceDayActivities,
} from '../src/lib/engine/rules';
import { ActivityItem } from '../src/lib/types/trip';

test('Distance and Transit Heuristics', () => {
  const dist = calculateDistanceKm(35.6812, 139.7671, 35.6595, 139.7005);
  assert.ok(dist >= 6.0 && dist <= 7.5, `Expected ~6.6km, got ${dist}km`);

  const transitMins = estimateTransitMinutes(dist);
  assert.ok(transitMins >= 25 && transitMins <= 40, `Expected ~30 mins, got ${transitMins} mins`);

  const walkMins = estimateTransitMinutes(0.5);
  assert.strictEqual(walkMins, 7);
});

test('Rule-based Initial Budget Allocation', () => {
  const total = 4000;
  const budgetModerate = computeInitialBudgetAllocation(total, 5, 'MODERATE', 'COUPLE');

  assert.strictEqual(budgetModerate.totalTarget, total);
  assert.ok(budgetModerate.staysTarget > 0);
  assert.ok(budgetModerate.flightsTarget > 0);
  assert.ok(budgetModerate.foodTarget > 0);
  assert.ok(budgetModerate.bufferTarget > 0);

  const lodgingAndFlights = budgetModerate.staysTarget + budgetModerate.flightsTarget;
  assert.ok(lodgingAndFlights >= 2200 && lodgingAndFlights <= 2600);

  const budgetLuxury = computeInitialBudgetAllocation(total, 5, 'LUXURY', 'COUPLE');
  assert.ok(budgetLuxury.staysTarget > budgetModerate.staysTarget);
});

test('Budget Optimizer Presets', () => {
  const initial = computeInitialBudgetAllocation(3000, 4, 'MODERATE', 'SOLO');

  const luxuryStays = optimizeBudgetAllocation(initial, 'LUXURY_STAYS_SAVER_FLIGHTS');
  assert.ok(luxuryStays.staysTarget > initial.staysTarget);
  assert.ok(luxuryStays.flightsTarget < initial.flightsTarget);

  const maxActs = optimizeBudgetAllocation(initial, 'MAX_ACTIVITIES');
  assert.ok(maxActs.activitiesTarget > initial.activitiesTarget);

  const maxSavings = optimizeBudgetAllocation(initial, 'MAX_SAVINGS');
  assert.ok(maxSavings.bufferTarget > initial.bufferTarget);
});

test('Pacing Rules', () => {
  assert.strictEqual(getActivitiesCountForPace('RELAXED'), 2);
  assert.strictEqual(getActivitiesCountForPace('BALANCED'), 3);
  assert.strictEqual(getActivitiesCountForPace('PACKED'), 5);
});

test('Geographic Clustering and Sequencing', () => {
  const activities: ActivityItem[] = [
    {
      id: '1',
      title: 'Stop A',
      category: 'CULTURE',
      cost: 10,
      durationMinutes: 60,
      timeSlot: 'MORNING',
      lat: 35.7148,
      lng: 139.7967,
      providerSource: 'DEMO',
      description: 'Asakusa',
    },
    {
      id: '2',
      title: 'Stop B (Far away)',
      category: 'SIGHTSEEING',
      cost: 15,
      durationMinutes: 60,
      timeSlot: 'AFTERNOON',
      lat: 35.6595,
      lng: 139.7005,
      providerSource: 'DEMO',
      description: 'Shibuya',
    },
    {
      id: '3',
      title: 'Stop C (Near Asakusa)',
      category: 'CULTURE',
      cost: 0,
      durationMinutes: 60,
      timeSlot: 'EVENING',
      lat: 35.7188,
      lng: 139.7985,
      providerSource: 'DEMO',
      description: 'Near Asakusa',
    },
  ];

  const sequenced = sequenceDayActivities(activities);
  assert.strictEqual(sequenced.length, 3);
  assert.strictEqual(sequenced[0].title, 'Stop A');
  assert.strictEqual(sequenced[1].title, 'Stop C (Near Asakusa)');
  assert.strictEqual(sequenced[2].title, 'Stop B (Far away)');
});
