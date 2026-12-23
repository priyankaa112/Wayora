import {
  BudgetAllocationItem,
  BudgetTier,
  TravelPace,
  TravelerType,
  ActivityItem,
  DayPlanItem,
  TripFull,
} from '../types/trip';

/**
 * Calculates Haversine distance in kilometers between two geo coordinates.
 */
export function calculateDistanceKm(
  lat1?: number,
  lon1?: number,
  lat2?: number,
  lon2?: number
): number {
  if (lat1 === undefined || lon1 === undefined || lat2 === undefined || lon2 === undefined) {
    return 1.5; // default fallback 1.5 km
  }
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Estimates transit duration in minutes between two geo points.
 */
export function estimateTransitMinutes(distKm: number): number {
  if (distKm <= 1.0) {
    return Math.round(distKm * 14); // walking pace ~14 mins per km
  }
  // metro / city transit ~ 3 mins per km + 8 min wait
  return Math.min(60, Math.max(10, Math.round(distKm * 3.5 + 8)));
}

/**
 * Rule-based budget allocation based on total budget, duration, tier, and group type.
 */
export function computeInitialBudgetAllocation(
  totalBudget: number,
  durationDays: number,
  budgetTier: BudgetTier,
  travelerType: TravelerType
): BudgetAllocationItem {
  let flightPct = 0.28;
  let staysPct = 0.32;
  let foodPct = 0.18;
  let activitiesPct = 0.12;
  let transitPct = 0.04;
  let bufferPct = 0.06;

  if (budgetTier === 'BUDGET') {
    staysPct = 0.25;
    flightPct = 0.32;
    foodPct = 0.18;
    activitiesPct = 0.12;
    transitPct = 0.05;
    bufferPct = 0.08;
  } else if (budgetTier === 'LUXURY') {
    staysPct = 0.38;
    flightPct = 0.22;
    foodPct = 0.22;
    activitiesPct = 0.12;
    transitPct = 0.03;
    bufferPct = 0.03;
  }

  // Adjust for families
  if (travelerType === 'FAMILY') {
    bufferPct += 0.03;
    foodPct += 0.02;
    flightPct -= 0.03;
    activitiesPct -= 0.02;
  }

  const round = (val: number) => Math.round(val);

  return {
    flightsTarget: round(totalBudget * flightPct),
    flightsActual: round(totalBudget * flightPct),
    staysTarget: round(totalBudget * staysPct),
    staysActual: round(totalBudget * staysPct),
    foodTarget: round(totalBudget * foodPct),
    foodActual: round(totalBudget * (foodPct * 0.95)),
    activitiesTarget: round(totalBudget * activitiesPct),
    activitiesActual: round(totalBudget * (activitiesPct * 0.9)),
    transitTarget: round(totalBudget * transitPct),
    transitActual: round(totalBudget * transitPct),
    bufferTarget: round(totalBudget * bufferPct),
    bufferActual: round(totalBudget * bufferPct),
    totalTarget: totalBudget,
    totalEstimated: totalBudget,
  };
}

export type BudgetOptimizationPreset =
  | 'BALANCED'
  | 'LUXURY_STAYS_SAVER_FLIGHTS'
  | 'MAX_ACTIVITIES'
  | 'FOODIE_PARADISE'
  | 'MAX_SAVINGS';

export function optimizeBudgetAllocation(
  current: BudgetAllocationItem,
  preset: BudgetOptimizationPreset
): BudgetAllocationItem {
  const total = current.totalTarget;
  let f = current.flightsTarget / total;
  let s = current.staysTarget / total;
  let d = current.foodTarget / total;
  let a = current.activitiesTarget / total;
  let t = current.transitTarget / total;
  let b = current.bufferTarget / total;

  switch (preset) {
    case 'LUXURY_STAYS_SAVER_FLIGHTS':
      f = Math.max(0.18, f - 0.08);
      s = s + 0.08;
      break;
    case 'MAX_ACTIVITIES':
      s = Math.max(0.22, s - 0.06);
      d = Math.max(0.14, d - 0.03);
      a = a + 0.09;
      break;
    case 'FOODIE_PARADISE':
      a = Math.max(0.08, a - 0.04);
      s = Math.max(0.24, s - 0.04);
      d = d + 0.08;
      break;
    case 'MAX_SAVINGS':
      b = b + 0.08;
      s = Math.max(0.22, s - 0.04);
      f = Math.max(0.2, f - 0.04);
      break;
    case 'BALANCED':
    default:
      f = 0.28;
      s = 0.32;
      d = 0.18;
      a = 0.12;
      t = 0.04;
      b = 0.06;
      break;
  }

  const round = (val: number) => Math.round(val);
  const flightsTarget = round(total * f);
  const staysTarget = round(total * s);
  const foodTarget = round(total * d);
  const activitiesTarget = round(total * a);
  const transitTarget = round(total * t);
  const bufferTarget = round(total * b);

  return {
    ...current,
    flightsTarget,
    staysTarget,
    foodTarget,
    activitiesTarget,
    transitTarget,
    bufferTarget,
    totalTarget: total,
    totalEstimated: flightsTarget + staysTarget + foodTarget + activitiesTarget + transitTarget + bufferTarget,
  };
}

/**
 * Pacing rule: determines how many activities to schedule per day.
 */
export function getActivitiesCountForPace(pace: TravelPace): number {
  switch (pace) {
    case 'RELAXED':
      return 2;
    case 'PACKED':
      return 5;
    case 'BALANCED':
    default:
      return 3;
  }
}

/**
 * Clusters and sequences activities within a day using nearest-neighbor route heuristic.
 */
export function sequenceDayActivities(activities: ActivityItem[]): ActivityItem[] {
  if (activities.length <= 1) return activities;

  const result: ActivityItem[] = [];
  const remaining = [...activities];

  // Start with morning activity if present, otherwise first item
  const morningIdx = remaining.findIndex((a) => a.timeSlot === 'MORNING');
  const startItem = morningIdx !== -1 ? remaining.splice(morningIdx, 1)[0] : remaining.shift()!;
  startItem.transitFromPreviousMinutes = 0;
  result.push(startItem);

  let currentLat = startItem.lat;
  let currentLng = startItem.lng;

  while (remaining.length > 0) {
    // Find closest next activity
    let closestIdx = 0;
    let minDistance = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const dist = calculateDistanceKm(currentLat, currentLng, remaining[i].lat, remaining[i].lng);
      if (dist < minDistance) {
        minDistance = dist;
        closestIdx = i;
      }
    }

    const nextItem = remaining.splice(closestIdx, 1)[0];
    nextItem.transitFromPreviousMinutes = estimateTransitMinutes(minDistance);
    result.push(nextItem);
    currentLat = nextItem.lat;
    currentLng = nextItem.lng;
  }

  // Adjust timeSlots cleanly and attach chronological arrival/departure, distance & recommended transport
  const slotted = result.map((act, idx) => {
    let slot = act.timeSlot;
    if (result.length >= 3) {
      if (idx === 0) slot = 'MORNING';
      else if (idx === result.length - 1) slot = 'EVENING';
      else slot = 'AFTERNOON';
    }
    return { ...act, timeSlot: slot };
  });

  return scheduleDayChronologically(slotted);
}

/**
 * Formats an integer minute count from midnight as 24-hour HH:MM.
 */
function formatMinutesHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 45, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Determines sensible opening hours based on category and scheduled slot so attractions
 * are never placed outside typical operating hours.
 */
export function getTypicalOpeningHours(category: ActivityItem['category'], slot: ActivityItem['timeSlot']): string {
  if (category === 'ENTERTAINMENT' || slot === 'EVENING') {
    return category === 'CULTURE' ? '09:00 – 20:30' : '16:00 – 23:00';
  }
  if (category === 'FOOD' || category === 'SHOPPING') {
    return '10:00 – 22:00';
  }
  if (category === 'NATURE' || category === 'SIGHTSEEING') {
    return '07:00 – 20:00';
  }
  return '09:00 – 18:00';
}

/**
 * Recommends city transportation mode for a given inter-stop distance.
 */
export function getRecommendedLocalTransport(distKm: number, isFirstStop: boolean): string {
  if (isFirstStop) return 'Start from Accommodation';
  if (distKm <= 1.0) return 'Walk';
  if (distKm <= 4.5) return 'Local Metro / City Bus';
  return 'Taxi / Rideshare';
}

/**
 * Orders a day's activities chronologically (Morning -> Afternoon -> Evening)
 * and computes consistent Haversine distances, travel times, arrival/departure timestamps,
 * opening hours, and recommended transportation between consecutive stops.
 */
export function scheduleDayChronologically(activities: ActivityItem[]): ActivityItem[] {
  if (!activities || activities.length === 0) return [];

  const slotOrder: Record<string, number> = { MORNING: 0, AFTERNOON: 1, EVENING: 2 };
  const ordered = [...activities].sort(
    (a, b) => (slotOrder[a.timeSlot] ?? 1) - (slotOrder[b.timeSlot] ?? 1)
  );

  let currentCursorMinutes = 9 * 60; // Start day at 09:00

  return ordered.map((act, idx) => {
    const isFirst = idx === 0;
    const prev = isFirst ? null : ordered[idx - 1];

    const distKm = isFirst
      ? 0
      : calculateDistanceKm(prev?.lat, prev?.lng, act.lat, act.lng);
    const transitMins = isFirst ? 0 : estimateTransitMinutes(distKm);
    const transport = getRecommendedLocalTransport(distKm, isFirst);

    // Respect slot start anchors cleanly while maintaining chronological flow
    const slotFloor =
      act.timeSlot === 'EVENING' ? 18 * 60 : act.timeSlot === 'AFTERNOON' ? 13 * 60 : 9 * 60;

    let arrivalMins = isFirst
      ? slotFloor
      : Math.max(currentCursorMinutes + transitMins, slotFloor);

    // Keep within typical evening cap (no later than 21:00 start)
    arrivalMins = Math.min(arrivalMins, 21 * 60);
    const duration = Math.max(30, act.durationMinutes || 90);
    const departureMins = Math.min(22 * 60 + 45, arrivalMins + duration);

    currentCursorMinutes = departureMins;

    return {
      ...act,
      distanceFromPreviousKm: distKm,
      transitFromPreviousMinutes: transitMins,
      recommendedTransport: act.recommendedTransport && isFirst ? act.recommendedTransport : transport,
      openingHours: act.openingHours || getTypicalOpeningHours(act.category, act.timeSlot),
      suggestedArrivalTime: formatMinutesHHMM(arrivalMins),
      suggestedDepartureTime: formatMinutesHHMM(departureMins),
    };
  });
}

/**
 * Recomputes budget totals whenever itinerary activities, transport, or stays change
 * so totalEstimated always equals the sum of all expense categories.
 */
export function recalculateBudgetFromTrip(trip: TripFull): BudgetAllocationItem {
  const travelers = Math.max(1, trip.travelersCount || 1);
  const activitiesCost = trip.dayPlans.reduce(
    (sum, dp) =>
      sum + dp.activities.reduce((aSum, act) => aSum + (Number(act.cost) || 0), 0),
    0
  ) * travelers;

  const b = trip.budget;
  const totalEstimated =
    (b.flightsActual || 0) +
    (b.staysActual || 0) +
    (b.foodActual || 0) +
    activitiesCost +
    (b.transitActual || 0) +
    (b.bufferActual || 0);

  return {
    ...b,
    activitiesActual: Math.round(activitiesCost),
    totalEstimated: Math.round(totalEstimated),
  };
}

/**
 * Formats YYYY-MM-DD cleanly into a weekday + date string without local timezone shift.
 */
export function formatDateWithWeekday(dateStr: string): string {
  if (!dateStr) return 'Date unavailable';
  const parsed = new Date(`${dateStr}T12:00:00Z`);
  if (isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
