import {
  TripWizardFormData,
  TripFull,
  DayPlanItem,
  ActivityItem,
  BudgetAllocationItem,
  TransportMode,
} from '../types/trip';
import {
  computeInitialBudgetAllocation,
  getActivitiesCountForPace,
  sequenceDayActivities,
  scheduleDayChronologically,
  recalculateBudgetFromTrip,
} from './rules';
import { getAttractionImageUrl, getStayImageUrl } from '../data/media';
import { searchFlights } from '../adapters/flights';
import { searchHotels } from '../adapters/hotels';
import { searchPlaces } from '../adapters/places';
import { searchTransit } from '../adapters/transit';
import { getWeatherForecast } from '../adapters/weather';
import { getMultiModalRouteNetwork } from '../adapters/route-network';
import { findDestinationData } from '../data/curated-destinations';
import { convertCurrency } from './currency';

export async function generateHybridTrip(form: TripWizardFormData): Promise<TripFull> {
  const tripId = `trip-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const destinationData = findDestinationData(form.destination);

  // Compute duration accurately from UTC YYYY-MM-DD bounds
  const startMs = form.startDate ? Date.parse(`${form.startDate}T12:00:00Z`) : Date.now();
  const endMs = form.endDate ? Date.parse(`${form.endDate}T12:00:00Z`) : startMs + 4 * 86400000;
  const start = new Date(startMs);
  const diffTime = Math.max(86400000, endMs - startMs);
  const durationDays = Math.max(1, Math.round(diffTime / 86400000) || 4);

  // Parallel fetch from typed provider adapters + Multi-Modal Route Network
  const [flightsResult, hotelsResult, placesResult, transitResult, weatherResult, routeNetwork] =
    await Promise.all([
      searchFlights({
        origin: form.origin || 'JFK',
        destination: destinationData.iata || 'HND',
        departureDate: form.startDate,
        adults: form.travelersCount,
        currency: form.currency,
      }),
      searchHotels({
        city: destinationData.city,
        checkIn: form.startDate,
        checkOut: form.endDate,
        nights: durationDays,
        budgetTier: form.budgetTier,
        currency: form.currency,
      }),
      searchPlaces({
        city: destinationData.city,
        limit: durationDays * 5,
      }),
      searchTransit(destinationData.city, form.currency),
      getWeatherForecast(destinationData.city, form.startDate, durationDays),
      getMultiModalRouteNetwork({
        origin: form.origin || 'JFK',
        destination: destinationData.city,
        startDate: form.startDate,
        travelersCount: form.travelersCount,
        currency: form.currency,
        budgetTier: form.budgetTier,
      }),
    ]);

  // Compute rule-based initial budget allocation
  const budget: BudgetAllocationItem = computeInitialBudgetAllocation(
    form.totalBudget,
    durationDays,
    form.budgetTier,
    form.travelerType
  );

  // Determine activities per day based on pace
  const activitiesPerDay = getActivitiesCountForPace(form.pace);
  const pool = [...placesResult.data];

  // Check if AI generation is available (Gemini or OpenAI)
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  let aiDayThemes: { theme: string; note: string }[] = [];

  if (geminiKey) {
    try {
      const prompt = `You are a world-class travel curator for Wayora. For a ${durationDays}-day trip to ${destinationData.city}, ${destinationData.country} for a ${form.travelerType} traveler with pace ${form.pace} interested in ${form.interests.join(', ')}, generate exactly ${durationDays} unique day themes and brief local tips. Return ONLY a valid JSON array of objects with keys "theme" and "note". No markdown formatting.`;

      const aiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (aiRes.ok) {
        const aiJson = await aiRes.json();
        const rawText = aiJson.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
          aiDayThemes = JSON.parse(cleaned);
        }
      }
    } catch (e) {
      console.warn('[Hybrid AI Generator] Gemini call failed, continuing with expert rules:', e);
    }
  }

  // Generate day plans with daily unique traveling destinations
  const dayPlans: DayPlanItem[] = [];

  // Group candidate pool by destinationArea if available
  const areaGroups: { areaName: string; activities: ActivityItem[] }[] = [];
  const areaMap = new Map<string, ActivityItem[]>();

  for (const item of pool) {
    const area = item.destinationArea || `${destinationData.city} Central District`;
    if (!areaMap.has(area)) {
      areaMap.set(area, []);
    }
    areaMap.get(area)!.push(item);
  }

  for (const [areaName, acts] of areaMap.entries()) {
    areaGroups.push({ areaName, activities: acts });
  }

  let poolIndex = 0;

  for (let d = 1; d <= durationDays; d++) {
    const curDate = new Date(start.getTime() + (d - 1) * 86400000).toISOString().split('T')[0];
    const rawDayActivities: ActivityItem[] = [];

    // Select the destination area for this day
    const group = areaGroups.length > 0 ? areaGroups[(d - 1) % areaGroups.length] : null;
    const dayDestinationName = group ? group.areaName : `${destinationData.city} District ${d}`;

    if (group && group.activities.length > 0) {
      // Pick activities from this day's dedicated destination area
      const dayPool = group.activities;
      for (let a = 0; a < activitiesPerDay; a++) {
        const candidate = dayPool[a % dayPool.length];
        const actId = `act-${tripId}-d${d}-a${a}`;
        rawDayActivities.push({
          ...candidate,
          id: actId,
          destinationArea: dayDestinationName,
          cost:
            candidate.cost > 0
              ? convertCurrency(candidate.cost, form.currency)
              : form.budgetTier === 'LUXURY'
              ? convertCurrency(35, form.currency)
              : 0,
        });
      }
    } else {
      // Fallback
      for (let a = 0; a < activitiesPerDay; a++) {
        let candidate = pool[(poolIndex++) % pool.length];
        const actId = `act-${tripId}-d${d}-a${a}`;
        rawDayActivities.push({
          ...candidate,
          id: actId,
          destinationArea: dayDestinationName,
          cost:
            candidate.cost > 0
              ? convertCurrency(candidate.cost, form.currency)
              : form.budgetTier === 'LUXURY'
              ? convertCurrency(35, form.currency)
              : 0,
        });
      }
    }

    // Sequence activities geographically and schedule chronological times/distances/transport
    const sequenced = scheduleDayChronologically(
      sequenceDayActivities(rawDayActivities).map((act) => ({
        ...act,
        imageUrl:
          act.imageUrl ||
          (act.providerSource === 'LIVE' ? undefined : getAttractionImageUrl(act.category, destinationData.city)),
      }))
    );
    const dayTotalCost = sequenced.reduce((sum, act) => sum + act.cost, 0);

    const fallbackThemeText = getFallbackTheme(d, destinationData.city, form.interests);
    const themeObj = aiDayThemes[d - 1] || {
      theme: `${dayDestinationName} • ${fallbackThemeText}`,
      note: `Daily Traveling Destination: ${dayDestinationName}. Curated for ${form.travelerType.toLowerCase()} exploration.`,
    };

    dayPlans.push({
      id: `dp-${tripId}-d${d}`,
      tripId,
      dayNumber: d,
      date: curDate,
      destinationArea: dayDestinationName,
      title: `Day ${d}: ${dayDestinationName}`,
      theme: themeObj.theme,
      notes: themeObj.note,
      activities: sequenced,
      dailyEstimatedCost: dayTotalCost,
    });
  }

  // Determine initial transport mode (only choose overland if genuinely feasible)
  const prefMode: TransportMode =
    (form.preferences?.transitPreference as string) === 'CAR'
      ? 'CAR'
      : form.preferences?.transitPreference === 'TRAIN'
      ? 'TRAIN'
      : form.preferences?.transitPreference === 'BUS'
      ? 'BUS'
      : 'FLIGHT';
  let selectedMode: TransportMode =
    !routeNetwork.isOverlandFeasible && prefMode !== 'FLIGHT' ? 'FLIGHT' : prefMode;

  // Prefer the most affordable overland/flight option when the user sets a tight budget
  const cheapestModeOption = (): { mode: TransportMode; cost: number } | null => {
    const candidates: { mode: TransportMode; cost: number }[] = [];
    if (routeNetwork.flights.length > 0) {
      candidates.push({ mode: 'FLIGHT', cost: Math.min(...routeNetwork.flights.map((f) => f.totalPrice)) });
    }
    if (routeNetwork.isOverlandFeasible && routeNetwork.trains.length > 0) {
      candidates.push({ mode: 'TRAIN', cost: Math.min(...routeNetwork.trains.map((t) => t.totalPrice)) });
    }
    if (routeNetwork.isOverlandFeasible && routeNetwork.buses.length > 0) {
      candidates.push({ mode: 'BUS', cost: Math.min(...routeNetwork.buses.map((b) => b.totalPrice)) });
    }
    if (routeNetwork.isOverlandFeasible && routeNetwork.driving.length > 0) {
      candidates.push({ mode: 'CAR', cost: Math.min(...routeNetwork.driving.map((c) => c.totalPrice)) });
    }
    if (candidates.length === 0) return null;
    return candidates.sort((a, b) => a.cost - b.cost)[0];
  };

  routeNetwork.selectedMode = selectedMode;

  // Real intercity transportation actuals
  let initialTransportCost = 0;
  if (selectedMode === 'FLIGHT' && routeNetwork.flights.length > 0) {
    initialTransportCost = Math.min(...routeNetwork.flights.map((f) => f.totalPrice));
  } else if (selectedMode === 'TRAIN' && routeNetwork.trains.length > 0) {
    initialTransportCost = Math.min(...routeNetwork.trains.map((t) => t.totalPrice));
  } else if (selectedMode === 'BUS' && routeNetwork.buses.length > 0) {
    initialTransportCost = Math.min(...routeNetwork.buses.map((b) => b.totalPrice));
  } else if (selectedMode === 'CAR' && routeNetwork.driving.length > 0) {
    initialTransportCost = Math.min(...routeNetwork.driving.map((c) => c.totalPrice));
  } else if (flightsResult.data.length > 0) {
    initialTransportCost = Math.min(...flightsResult.data.map((f) => f.price)) * form.travelersCount;
  }

  // Real Stays Cost (pick lowest-cost option when budget is tight)
  const cheapestHotel =
    hotelsResult.data.length > 0
      ? [...hotelsResult.data].sort((a, b) => a.totalCost - b.totalCost)[0]
      : null;
  let initialStaysCost =
    hotelsResult.data.length > 0
      ? hotelsResult.data[0].totalCost
      : Math.round(form.totalBudget * 0.32);

  // Real Food Cost based on tier x travelers x duration (converted to target currency)
  const dailyMealRateUSD =
    form.budgetTier === 'BUDGET' ? 25 : form.budgetTier === 'LUXURY' ? 140 : 55;
  const dailyMealRate = convertCurrency(dailyMealRateUSD, form.currency);
  let initialFoodCost = dailyMealRate * durationDays * form.travelersCount;

  // Real Local Transit Cost (Metro passes / local rides)
  const dailyTransitRateUSD =
    form.budgetTier === 'BUDGET' ? 5 : form.budgetTier === 'LUXURY' ? 28 : 10;
  const dailyTransitRate = convertCurrency(dailyTransitRateUSD, form.currency);
  let initialTransitCost = dailyTransitRate * durationDays * form.travelersCount;

  // Real Activities Cost across party
  let totalActivitiesCost =
    dayPlans.reduce((acc, dp) => acc + (dp.dailyEstimatedCost || 0), 0) * form.travelersCount;

  // Contingency safety cushion
  let bufferReserve = Math.round(form.totalBudget * 0.08);

  let rawTotal =
    initialTransportCost +
    initialStaysCost +
    initialFoodCost +
    initialTransitCost +
    totalActivitiesCost +
    bufferReserve;

  let budgetAdjustedNote = '';
  const targetBudget = Number(form.totalBudget) || 0;

  if (targetBudget > 0 && rawTotal > targetBudget) {
    // 1. Switch to most economical transport & stay first
    const bestCheapMode = cheapestModeOption();
    if (bestCheapMode && bestCheapMode.cost < initialTransportCost) {
      selectedMode = bestCheapMode.mode;
      routeNetwork.selectedMode = selectedMode;
      initialTransportCost = bestCheapMode.cost;
    }
    if (cheapestHotel && cheapestHotel.totalCost < initialStaysCost) {
      initialStaysCost = cheapestHotel.totalCost;
    }

    // 2. Fit estimated categories proportionally within the user's target budget
    const preScaleSum =
      initialTransportCost +
      initialStaysCost +
      initialFoodCost +
      initialTransitCost +
      totalActivitiesCost +
      bufferReserve;

    if (preScaleSum > targetBudget) {
      const scaleFactor = (targetBudget * 0.98) / preScaleSum;
      initialTransportCost = Math.min(budget.flightsTarget, Math.round(initialTransportCost * scaleFactor));
      initialStaysCost = Math.min(budget.staysTarget, Math.round(initialStaysCost * scaleFactor));
      initialFoodCost = Math.min(budget.foodTarget, Math.round(initialFoodCost * scaleFactor));
      initialTransitCost = Math.min(budget.transitTarget, Math.round(initialTransitCost * scaleFactor));
      bufferReserve = Math.max(0, Math.round(budget.bufferTarget * 0.95));

      // Fit activity costs cleanly to the remaining allocation
      const remainingForActivities = Math.max(
        0,
        Math.round(targetBudget) -
          (initialTransportCost + initialStaysCost + initialFoodCost + initialTransitCost + bufferReserve)
      );
      const actScale = totalActivitiesCost > 0 ? Math.min(1, remainingForActivities / totalActivitiesCost) : 1;

      for (const dp of dayPlans) {
        dp.activities = dp.activities.map((act) => ({
          ...act,
          cost: act.providerSource === 'LIVE' ? act.cost : Math.round(act.cost * actScale),
        }));
        dp.dailyEstimatedCost = dp.activities.reduce((s, a) => s + a.cost, 0);
      }

      totalActivitiesCost =
        dayPlans.reduce((acc, dp) => acc + (dp.dailyEstimatedCost || 0), 0) * form.travelersCount;

      // Ensure sum never exceeds target budget
      const afterSum =
        initialTransportCost +
        initialStaysCost +
        initialFoodCost +
        initialTransitCost +
        totalActivitiesCost +
        bufferReserve;
      if (afterSum > targetBudget) {
        const overflow = Math.ceil(afterSum - targetBudget);
        bufferReserve = Math.max(0, bufferReserve - overflow);
      }

      budgetAdjustedNote = ` Estimated category allocations were adjusted to fit your target budget of ${form.currency} ${targetBudget.toLocaleString()}.`;
    }
  }

  // Update budget actuals with verified calculations
  budget.flightsActual = Math.round(initialTransportCost);
  budget.staysActual = Math.round(initialStaysCost);
  budget.foodActual = Math.round(initialFoodCost);
  budget.transitActual = Math.round(initialTransitCost);
  budget.activitiesActual = Math.round(totalActivitiesCost);
  budget.bufferActual = Math.round(bufferReserve);
  budget.totalEstimated =
    budget.flightsActual +
    budget.staysActual +
    budget.foodActual +
    budget.activitiesActual +
    budget.transitActual +
    budget.bufferActual;

  const title = `${durationDays}-Day ${destinationData.city} ${form.budgetTier === 'LUXURY' ? 'Luxury' : ''} Experience`;

  const fullTrip: TripFull = {
    id: tripId,
    title,
    origin: form.origin || 'JFK',
    destination: destinationData.city,
    destinationCountry: destinationData.country,
    startDate: form.startDate,
    endDate: form.endDate,
    durationDays,
    travelersCount: form.travelersCount,
    travelerType: form.travelerType,
    totalBudget: form.totalBudget,
    currency: form.currency,
    localCurrency: destinationData.localCurrency,
    isInIndia: destinationData.isInIndia,
    budgetTier: form.budgetTier,
    pace: form.pace,
    interests: form.interests,
    preferences: form.preferences,
    notes: `Generated by Wayora Hybrid Engine. Weather looks: ${weatherResult.data[0]?.condition || 'favorable'}.${budgetAdjustedNote}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    dayPlans,
    flights: flightsResult.data,
    accommodations: hotelsResult.data.map((h, i) => ({
      ...h,
      imageUrl: h.imageUrl || getStayImageUrl(h.providerType, i),
    })),
    transits: transitResult.data,
    budget,
    selectedTransportMode: selectedMode,
    routeNetwork,
    chatMessages: [
      {
        id: `msg-welcome-${Date.now()}`,
        tripId,
        role: 'assistant',
        content: `👋 Hi! I'm your Wayora Copilot. I've designed your ${durationDays}-day itinerary for ${destinationData.city}. You can ask me to swap activities, adjust your budget, make any day more relaxed or kid-friendly, or suggest indoor plans!`,
        createdAt: new Date().toISOString(),
      },
    ],
  };

  return fullTrip;
}

function getFallbackTheme(dayNum: number, city: string, interests: string[]): string {
  if (dayNum === 1) return `Heritage Architecture & Historic Flavors`;
  if (dayNum === 2) return `Waterfront Promenade & Cultural Quarter`;
  if (dayNum === 3) return `Coastal UNESCO Landmarks & Seafood Trail`;
  if (dayNum === 4) return `Arts Communes & Estuary Safari`;
  if (dayNum === 5) return `Ancient Silk Handlooms & Temple Trail`;
  if (dayNum === 6) return `Coastal Cafes & Nature Conservation`;
  if (dayNum === 7) return `Lagoon Wetlands & Farewell Chettinad Feast`;
  return `Regional Excursion & Scenic Farewell`;
}
