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
        imageUrl: act.imageUrl || getAttractionImageUrl(act.category, destinationData.city),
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
  const selectedMode: TransportMode =
    !routeNetwork.isOverlandFeasible && prefMode !== 'FLIGHT' ? 'FLIGHT' : prefMode;
  routeNetwork.selectedMode = selectedMode;

  // Real intercity transportation actuals
  let initialTransportCost = 0;
  if (selectedMode === 'FLIGHT' && routeNetwork.flights.length > 0) {
    initialTransportCost = routeNetwork.flights[0].totalPrice;
  } else if (selectedMode === 'TRAIN' && routeNetwork.trains.length > 0) {
    initialTransportCost = routeNetwork.trains[0].totalPrice;
  } else if (selectedMode === 'BUS' && routeNetwork.buses.length > 0) {
    initialTransportCost = routeNetwork.buses[0].totalPrice;
  } else if (selectedMode === 'CAR' && routeNetwork.driving.length > 0) {
    initialTransportCost = routeNetwork.driving[0].totalPrice;
  } else if (flightsResult.data.length > 0) {
    initialTransportCost = flightsResult.data[0].price * form.travelersCount;
  }

  // Real Stays Cost
  const initialStaysCost =
    hotelsResult.data.length > 0
      ? hotelsResult.data[0].totalCost
      : Math.round(form.totalBudget * 0.32);

  // Real Food Cost based on tier x travelers x duration (converted to target currency)
  const dailyMealRateUSD =
    form.budgetTier === 'BUDGET' ? 25 : form.budgetTier === 'LUXURY' ? 140 : 55;
  const dailyMealRate = convertCurrency(dailyMealRateUSD, form.currency);
  const initialFoodCost = dailyMealRate * durationDays * form.travelersCount;

  // Real Local Transit Cost (Metro passes / local rides)
  const dailyTransitRateUSD =
    form.budgetTier === 'BUDGET' ? 5 : form.budgetTier === 'LUXURY' ? 28 : 10;
  const dailyTransitRate = convertCurrency(dailyTransitRateUSD, form.currency);
  const initialTransitCost = dailyTransitRate * durationDays * form.travelersCount;

  // Real Activities Cost across party
  const totalActivitiesCost =
    dayPlans.reduce((acc, dp) => acc + (dp.dailyEstimatedCost || 0), 0) * form.travelersCount;

  // Contingency safety cushion
  const bufferReserve = Math.round(form.totalBudget * 0.08);

  // Update budget actuals with verified calculations
  budget.flightsActual = initialTransportCost;
  budget.staysActual = initialStaysCost;
  budget.foodActual = initialFoodCost;
  budget.transitActual = initialTransitCost;
  budget.activitiesActual = totalActivitiesCost;
  budget.bufferActual = bufferReserve;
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
    notes: `Generated by Wayora Hybrid Engine. Weather looks: ${weatherResult.data[0]?.condition || 'favorable'}.`,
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
