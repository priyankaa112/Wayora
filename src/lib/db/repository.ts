import { prisma } from './prisma';
import { TripFull, ChatMessageItem, DayPlanItem, ActivityItem, BudgetAllocationItem } from '../types/trip';
import { getMultiModalRouteNetwork } from '../adapters/route-network';
import { findDestinationData } from '../data/curated-destinations';
import { searchHotels } from '../adapters/hotels';
import { searchTransit } from '../adapters/transit';
import { getAttractionImageUrl, getStayImageUrl } from '../data/media';
import { scheduleDayChronologically, recalculateBudgetFromTrip } from '../engine/rules';
import { inferDestinationCurrency, convertBetweenCurrencies } from '../engine/currency';
import fs from 'fs';
import os from 'os';
import path from 'path';

// Fallback storage: in-memory Map (survives warm serverless instances) + writable file
const FALLBACK_DIR = path.join(process.cwd(), 'prisma');
const FALLBACK_FILE = path.join(FALLBACK_DIR, 'local-trips.json');
const TMP_FALLBACK_FILE = path.join(os.tmpdir(), 'wayora-local-trips.json');

const globalForTrips = globalThis as unknown as {
  __wayoraTrips?: Map<string, TripFull>;
};

function getMemoryStore(): Map<string, TripFull> {
  if (!globalForTrips.__wayoraTrips) {
    globalForTrips.__wayoraTrips = new Map();
  }
  return globalForTrips.__wayoraTrips;
}

function readJsonFile(filePath: string): Record<string, TripFull> | null {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(data);
      return parsed && typeof parsed === 'object' ? parsed : null;
    }
  } catch {
    // Ignore read errors
  }
  return null;
}

function ensureFallbackFile(): Map<string, TripFull> {
  const mem = getMemoryStore();
  if (mem.size === 0) {
    const primaryData = readJsonFile(FALLBACK_FILE);
    const tmpData = readJsonFile(TMP_FALLBACK_FILE);
    const merged = { ...(primaryData || {}), ...(tmpData || {}) };
    for (const [k, v] of Object.entries(merged)) {
      mem.set(k, v);
    }
  }
  return mem;
}

function persistFallback(map: Map<string, TripFull>) {
  const obj = Object.fromEntries(map);
  const serialized = JSON.stringify(obj, null, 2);

  // Try project prisma directory first (local dev)
  try {
    if (!fs.existsSync(FALLBACK_DIR)) {
      fs.mkdirSync(FALLBACK_DIR, { recursive: true });
    }
    fs.writeFileSync(FALLBACK_FILE, serialized, 'utf-8');
    return;
  } catch {
    // Read-only filesystem (e.g. Vercel serverless /var/task) — fall back to /tmp
  }

  try {
    fs.writeFileSync(TMP_FALLBACK_FILE, serialized, 'utf-8');
  } catch (err) {
    console.warn('[Storage] Fallback file write unavailable (using in-memory store):', err);
  }
}

export async function saveTrip(trip: TripFull): Promise<TripFull> {
  try {
    // Upsert into Prisma
    await prisma.trip.upsert({
      where: { id: trip.id },
      create: {
        id: trip.id,
        title: trip.title,
        origin: trip.origin,
        destination: trip.destination,
        destinationCountry: trip.destinationCountry || null,
        startDate: trip.startDate,
        endDate: trip.endDate,
        durationDays: trip.durationDays,
        travelersCount: trip.travelersCount,
        travelerType: trip.travelerType,
        totalBudget: trip.totalBudget,
        currency: trip.currency,
        budgetTier: trip.budgetTier,
        pace: trip.pace,
        interests: JSON.stringify(trip.interests),
        preferences: trip.preferences ? JSON.stringify(trip.preferences) : null,
        notes: trip.notes || null,
        budget: {
          create: {
            flightsTarget: trip.budget.flightsTarget,
            flightsActual: trip.budget.flightsActual,
            staysTarget: trip.budget.staysTarget,
            staysActual: trip.budget.staysActual,
            foodTarget: trip.budget.foodTarget,
            foodActual: trip.budget.foodActual,
            activitiesTarget: trip.budget.activitiesTarget,
            activitiesActual: trip.budget.activitiesActual,
            transitTarget: trip.budget.transitTarget,
            transitActual: trip.budget.transitActual,
            bufferTarget: trip.budget.bufferTarget,
            bufferActual: trip.budget.bufferActual,
            totalTarget: trip.budget.totalTarget,
            totalEstimated: trip.budget.totalEstimated,
          },
        },
        dayPlans: {
          create: trip.dayPlans.map((dp) => ({
            id: dp.id,
            dayNumber: dp.dayNumber,
            date: dp.date,
            title: dp.title,
            theme: dp.theme,
            notes: dp.notes,
            activities: {
              create: dp.activities.map((act) => ({
                id: act.id,
                timeSlot: act.timeSlot,
                title: act.title,
                description: act.description,
                category: act.category,
                cost: act.cost,
                durationMinutes: act.durationMinutes,
                lat: act.lat,
                lng: act.lng,
                address: act.address,
                bookingUrl: act.bookingUrl,
                isCustom: act.isCustom || false,
                providerSource: act.providerSource,
                providerName: act.providerName,
              })),
            },
          })),
        },
        flights: {
          create: trip.flights.map((fl) => ({
            id: fl.id,
            airline: fl.airline,
            flightNumber: fl.flightNumber,
            originIata: fl.originIata,
            destIata: fl.destIata,
            departureTime: fl.departureTime,
            arrivalTime: fl.arrivalTime,
            price: fl.price,
            currency: fl.currency,
            stops: fl.stops,
            cabinClass: fl.cabinClass,
            providerSource: fl.providerSource,
            providerName: fl.providerName,
          })),
        },
        accommodations: {
          create: trip.accommodations.map((acc) => ({
            id: acc.id,
            name: acc.name,
            type: acc.type,
            pricePerNight: acc.pricePerNight,
            totalCost: acc.totalCost,
            rating: acc.rating,
            lat: acc.lat,
            lng: acc.lng,
            address: acc.address,
            providerSource: acc.providerSource,
            providerName: acc.providerName,
          })),
        },
        transits: {
          create: trip.transits.map((tr) => ({
            id: tr.id,
            type: tr.type,
            operator: tr.operator,
            fromStation: tr.fromStation,
            toStation: tr.toStation,
            durationMinutes: tr.durationMinutes,
            price: tr.price,
            providerSource: tr.providerSource,
            providerName: tr.providerName,
          })),
        },
      },
      update: {
        title: trip.title,
        totalBudget: trip.totalBudget,
        currency: trip.currency,
        notes: trip.notes || null,
        updatedAt: new Date(),
      },
    });

    if (trip.budget) {
      await prisma.budgetAllocation.upsert({
        where: { tripId: trip.id },
        create: {
          tripId: trip.id,
          flightsTarget: trip.budget.flightsTarget,
          flightsActual: trip.budget.flightsActual,
          staysTarget: trip.budget.staysTarget,
          staysActual: trip.budget.staysActual,
          foodTarget: trip.budget.foodTarget,
          foodActual: trip.budget.foodActual,
          activitiesTarget: trip.budget.activitiesTarget,
          activitiesActual: trip.budget.activitiesActual,
          transitTarget: trip.budget.transitTarget,
          transitActual: trip.budget.transitActual,
          bufferTarget: trip.budget.bufferTarget,
          bufferActual: trip.budget.bufferActual,
          totalTarget: trip.budget.totalTarget,
          totalEstimated: trip.budget.totalEstimated,
        },
        update: {
          flightsTarget: trip.budget.flightsTarget,
          flightsActual: trip.budget.flightsActual,
          staysTarget: trip.budget.staysTarget,
          staysActual: trip.budget.staysActual,
          foodTarget: trip.budget.foodTarget,
          foodActual: trip.budget.foodActual,
          activitiesTarget: trip.budget.activitiesTarget,
          activitiesActual: trip.budget.activitiesActual,
          transitTarget: trip.budget.transitTarget,
          transitActual: trip.budget.transitActual,
          bufferTarget: trip.budget.bufferTarget,
          bufferActual: trip.budget.bufferActual,
          totalTarget: trip.budget.totalTarget,
          totalEstimated: trip.budget.totalEstimated,
        },
      });
    }

    // Also sync fallback cache
    const fallback = ensureFallbackFile();
    fallback.set(trip.id, trip);
    persistFallback(fallback);

    return trip;
  } catch (err) {
    console.warn('[Repository] Prisma save encountered error, utilizing persistent file fallback:', err);
    const fallback = ensureFallbackFile();
    fallback.set(trip.id, trip);
    persistFallback(fallback);
    return trip;
  }
}

export async function getTrip(id: string): Promise<TripFull | null> {
  try {
    const raw = await prisma.trip.findUnique({
      where: { id },
      include: {
        dayPlans: {
          include: {
            activities: true,
          },
          orderBy: { dayNumber: 'asc' },
        },
        flights: true,
        accommodations: true,
        transits: true,
        budget: true,
        chatMessages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (raw) {
      const interestsParsed: string[] = raw.interests ? JSON.parse(raw.interests) : [];
      const preferencesParsed = raw.preferences ? JSON.parse(raw.preferences) : undefined;

      const fullTrip: TripFull = {
        id: raw.id,
        title: raw.title,
        origin: raw.origin,
        destination: raw.destination,
        destinationCountry: raw.destinationCountry,
        startDate: raw.startDate,
        endDate: raw.endDate,
        durationDays: raw.durationDays,
        travelersCount: raw.travelersCount,
        travelerType: raw.travelerType as any,
        totalBudget: raw.totalBudget,
        currency: raw.currency,
        budgetTier: raw.budgetTier as any,
        pace: raw.pace as any,
        interests: interestsParsed,
        preferences: preferencesParsed,
        notes: raw.notes,
        createdAt: raw.createdAt.toISOString(),
        updatedAt: raw.updatedAt.toISOString(),
        dayPlans: raw.dayPlans.map((dp) => ({
          id: dp.id,
          tripId: dp.tripId,
          dayNumber: dp.dayNumber,
          date: dp.date,
          title: dp.title,
          theme: dp.theme ?? undefined,
          notes: dp.notes ?? undefined,
          activities: dp.activities.map((a) => ({
            id: a.id,
            dayPlanId: a.dayPlanId,
            timeSlot: a.timeSlot as any,
            title: a.title,
            description: a.description,
            category: a.category as any,
            cost: a.cost,
            durationMinutes: a.durationMinutes,
            lat: a.lat ?? undefined,
            lng: a.lng ?? undefined,
            address: a.address ?? undefined,
            bookingUrl: a.bookingUrl ?? undefined,
            isCustom: a.isCustom,
            providerSource: a.providerSource as any,
            providerName: a.providerName ?? undefined,
          })),
        })),
        flights: raw.flights.map((f) => ({
          id: f.id,
          tripId: f.tripId,
          airline: f.airline,
          flightNumber: f.flightNumber,
          originIata: f.originIata,
          destIata: f.destIata,
          departureTime: f.departureTime,
          arrivalTime: f.arrivalTime,
          price: f.price,
          currency: f.currency,
          stops: f.stops,
          cabinClass: f.cabinClass,
          providerSource: f.providerSource as any,
          providerName: f.providerName ?? undefined,
        })),
        accommodations: raw.accommodations.map((a) => ({
          id: a.id,
          tripId: a.tripId,
          name: a.name,
          type: a.type as any,
          pricePerNight: a.pricePerNight,
          totalCost: a.totalCost,
          rating: a.rating,
          lat: a.lat ?? undefined,
          lng: a.lng ?? undefined,
          address: a.address ?? undefined,
          providerSource: a.providerSource as any,
          providerName: a.providerName ?? undefined,
        })),
        transits: raw.transits.map((t) => ({
          id: t.id,
          tripId: t.tripId,
          type: t.type as any,
          operator: t.operator,
          fromStation: t.fromStation,
          toStation: t.toStation,
          durationMinutes: t.durationMinutes,
          price: t.price,
          providerSource: t.providerSource as any,
          providerName: t.providerName ?? undefined,
        })),
        budget: raw.budget
          ? {
              id: raw.budget.id,
              tripId: raw.budget.tripId,
              flightsTarget: raw.budget.flightsTarget,
              flightsActual: raw.budget.flightsActual,
              staysTarget: raw.budget.staysTarget,
              staysActual: raw.budget.staysActual,
              foodTarget: raw.budget.foodTarget,
              foodActual: raw.budget.foodActual,
              activitiesTarget: raw.budget.activitiesTarget,
              activitiesActual: raw.budget.activitiesActual,
              transitTarget: raw.budget.transitTarget,
              transitActual: raw.budget.transitActual,
              bufferTarget: raw.budget.bufferTarget,
              bufferActual: raw.budget.bufferActual,
              totalTarget: raw.budget.totalTarget,
              totalEstimated: raw.budget.totalEstimated,
            }
          : {
              flightsTarget: 0,
              flightsActual: 0,
              staysTarget: 0,
              staysActual: 0,
              foodTarget: 0,
              foodActual: 0,
              activitiesTarget: 0,
              activitiesActual: 0,
              transitTarget: 0,
              transitActual: 0,
              bufferTarget: 0,
              bufferActual: 0,
              totalTarget: raw.totalBudget,
              totalEstimated: 0,
            },
        chatMessages: raw.chatMessages.map((cm) => ({
          id: cm.id,
          tripId: cm.tripId,
          role: cm.role as any,
          content: cm.content,
          actionPayload: cm.actionPayload ? JSON.parse(cm.actionPayload) : undefined,
          applied: cm.applied,
          createdAt: cm.createdAt.toISOString(),
        })),
      };

      return await hydrateTripMetadata(fullTrip, ensureFallbackFile().get(id));
    }
  } catch (err) {
    console.warn('[Repository] Prisma get failed, checking fallback cache:', err);
  }

  const fallback = ensureFallbackFile();
  const trip = fallback.get(id) || null;
  if (!trip) return null;
  return await hydrateTripMetadata(trip, trip);
}

async function hydrateTripMetadata(
  trip: TripFull,
  cached?: TripFull
): Promise<TripFull> {
  const destData = findDestinationData(trip.destination);
  const currMeta = inferDestinationCurrency(trip.destination, trip.destinationCountry || destData.country);

  trip.localCurrency = trip.localCurrency || destData.localCurrency || currMeta.localCurrency;
  trip.isInIndia = trip.isInIndia ?? (destData.isInIndia ?? currMeta.isInIndia);
  trip.destinationCountry = trip.destinationCountry || destData.country;

  // Preserve routeNetwork & transport selection from cached JSON if Prisma omitted it
  if (cached) {
    if (cached.routeNetwork && !trip.routeNetwork) trip.routeNetwork = cached.routeNetwork;
    if (cached.selectedTransportMode && !trip.selectedTransportMode) {
      trip.selectedTransportMode = cached.selectedTransportMode;
    }
    if (cached.budget) trip.budget = { ...trip.budget, ...cached.budget };
  }

  // Hydrate or upgrade accommodations to ensure Goibibo + Airbnb + dual currency fields
  const hasBothProviders =
    trip.accommodations.some((a) => a.providerType === 'GOIBIBO') &&
    trip.accommodations.some((a) => a.providerType === 'AIRBNB');

  if (cached?.accommodations?.length && cached.accommodations.some((a) => a.providerType)) {
    trip.accommodations = cached.accommodations;
  } else if (!hasBothProviders || trip.accommodations.length <= 1) {
    try {
      const freshHotels = await searchHotels({
        city: trip.destination,
        checkIn: trip.startDate,
        checkOut: trip.endDate,
        nights: trip.durationDays,
        budgetTier: trip.budgetTier,
        currency: trip.currency,
      });
      if (freshHotels.data.length > 0) {
        trip.accommodations = freshHotels.data;
      }
    } catch (e) {
      console.warn('[Repository] Hotel hydration warning:', e);
    }
  }

  // Ensure dual-currency fields & images on every accommodation
  trip.accommodations = trip.accommodations.map((acc, idx) => {
    const nights = trip.durationDays || 4;
    const pricePerNightINR =
      acc.pricePerNightINR ?? convertBetweenCurrencies(acc.pricePerNight, trip.currency, 'INR');
    const localCurr = trip.isInIndia ? undefined : (acc.localCurrency || trip.localCurrency);
    const pricePerNightLocal =
      localCurr
        ? acc.pricePerNightLocal ?? convertBetweenCurrencies(acc.pricePerNight, trip.currency, localCurr)
        : undefined;

    return {
      ...acc,
      imageUrl: acc.imageUrl || getStayImageUrl(acc.providerType, idx),
      pricePerNightINR,
      totalCostINR: pricePerNightINR * nights,
      localCurrency: localCurr,
      pricePerNightLocal,
      totalCostLocal: pricePerNightLocal !== undefined ? pricePerNightLocal * nights : undefined,
    };
  });

  // Hydrate destinationArea & chronological schedule fields for each day plan
  const curatedAreas: string[] = [];
  for (const attr of destData.attractions) {
    if (attr.destinationArea && !curatedAreas.includes(attr.destinationArea)) {
      curatedAreas.push(attr.destinationArea);
    }
  }

  trip.dayPlans = trip.dayPlans.map((dp, idx) => {
    const cachedDp = cached?.dayPlans?.find((c) => c.dayNumber === dp.dayNumber);
    const area =
      dp.destinationArea ||
      cachedDp?.destinationArea ||
      curatedAreas[idx % Math.max(1, curatedAreas.length)] ||
      dp.title.replace(/^Day \d+:\s*/, '');
    const rawActivities = (cachedDp?.activities?.length ? cachedDp.activities : dp.activities).map((act) => ({
      ...act,
      destinationArea: act.destinationArea || area,
      imageUrl: act.imageUrl || getAttractionImageUrl(act.category, destData.city),
    }));
    const scheduledActivities = scheduleDayChronologically(rawActivities);
    const dailyCost = scheduledActivities.reduce((s, a) => s + a.cost, 0);

    return {
      ...dp,
      destinationArea: area,
      activities: scheduledActivities,
      dailyEstimatedCost: dailyCost,
    };
  });

  // Refresh local transit options in trip currency if needed
  if (!trip.transits || trip.transits.length === 0) {
    try {
      const trRes = await searchTransit(trip.destination, trip.currency);
      trip.transits = trRes.data;
    } catch (e) {
      console.warn('[Repository] Transit hydration warning:', e);
    }
  }

  // Recompute routeNetwork if missing OR if legacy data had overland modes across non-overland routes
  if (
    !trip.routeNetwork ||
    (!trip.routeNetwork.isOverlandFeasible && trip.routeNetwork.trains.length > 0)
  ) {
    try {
      trip.routeNetwork = await getMultiModalRouteNetwork({
        origin: trip.origin,
        destination: trip.destination,
        startDate: trip.startDate,
        travelersCount: trip.travelersCount,
        currency: trip.currency,
        budgetTier: trip.budgetTier,
      });
      if (!trip.routeNetwork.isOverlandFeasible) {
        trip.selectedTransportMode = 'FLIGHT';
      } else {
        trip.selectedTransportMode = trip.selectedTransportMode || 'FLIGHT';
      }
    } catch (e) {
      console.warn('[Repository] Route network generation warning:', e);
    }
  }

  // Ensure totalEstimated matches exact sum of category actuals
  trip.budget = recalculateBudgetFromTrip(trip);

  return trip;
}

export async function getAllTrips(): Promise<TripFull[]> {
  try {
    const list = await prisma.trip.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        dayPlans: {
          include: { activities: true },
          orderBy: { dayNumber: 'asc' },
        },
        flights: true,
        accommodations: true,
        transits: true,
        budget: true,
      },
    });

    if (list && list.length > 0) {
      return list.map((raw) => ({
        id: raw.id,
        title: raw.title,
        origin: raw.origin,
        destination: raw.destination,
        destinationCountry: raw.destinationCountry,
        startDate: raw.startDate,
        endDate: raw.endDate,
        durationDays: raw.durationDays,
        travelersCount: raw.travelersCount,
        travelerType: raw.travelerType as any,
        totalBudget: raw.totalBudget,
        currency: raw.currency,
        budgetTier: raw.budgetTier as any,
        pace: raw.pace as any,
        interests: raw.interests ? JSON.parse(raw.interests) : [],
        preferences: raw.preferences ? JSON.parse(raw.preferences) : undefined,
        notes: raw.notes,
        createdAt: raw.createdAt.toISOString(),
        updatedAt: raw.updatedAt.toISOString(),
        dayPlans: raw.dayPlans.map((dp) => ({
          id: dp.id,
          tripId: dp.tripId,
          dayNumber: dp.dayNumber,
          date: dp.date,
          title: dp.title,
          theme: dp.theme ?? undefined,
          notes: dp.notes ?? undefined,
          activities: dp.activities.map((a) => ({
            id: a.id,
            dayPlanId: a.dayPlanId,
            timeSlot: a.timeSlot as any,
            title: a.title,
            description: a.description,
            category: a.category as any,
            cost: a.cost,
            durationMinutes: a.durationMinutes,
            lat: a.lat ?? undefined,
            lng: a.lng ?? undefined,
            address: a.address ?? undefined,
            bookingUrl: a.bookingUrl ?? undefined,
            isCustom: a.isCustom,
            providerSource: a.providerSource as any,
            providerName: a.providerName ?? undefined,
          })),
        })),
        flights: raw.flights.map((f) => ({
          id: f.id,
          tripId: f.tripId,
          airline: f.airline,
          flightNumber: f.flightNumber,
          originIata: f.originIata,
          destIata: f.destIata,
          departureTime: f.departureTime,
          arrivalTime: f.arrivalTime,
          price: f.price,
          currency: f.currency,
          stops: f.stops,
          cabinClass: f.cabinClass,
          providerSource: f.providerSource as any,
          providerName: f.providerName ?? undefined,
        })),
        accommodations: raw.accommodations.map((a) => ({
          id: a.id,
          tripId: a.tripId,
          name: a.name,
          type: a.type as any,
          pricePerNight: a.pricePerNight,
          totalCost: a.totalCost,
          rating: a.rating,
          lat: a.lat ?? undefined,
          lng: a.lng ?? undefined,
          address: a.address ?? undefined,
          providerSource: a.providerSource as any,
          providerName: a.providerName ?? undefined,
        })),
        transits: raw.transits.map((t) => ({
          id: t.id,
          tripId: t.tripId,
          type: t.type as any,
          operator: t.operator,
          fromStation: t.fromStation,
          toStation: t.toStation,
          durationMinutes: t.durationMinutes,
          price: t.price,
          providerSource: t.providerSource as any,
          providerName: t.providerName ?? undefined,
        })),
        budget: raw.budget
          ? {
              id: raw.budget.id,
              tripId: raw.budget.tripId,
              flightsTarget: raw.budget.flightsTarget,
              flightsActual: raw.budget.flightsActual,
              staysTarget: raw.budget.staysTarget,
              staysActual: raw.budget.staysActual,
              foodTarget: raw.budget.foodTarget,
              foodActual: raw.budget.foodActual,
              activitiesTarget: raw.budget.activitiesTarget,
              activitiesActual: raw.budget.activitiesActual,
              transitTarget: raw.budget.transitTarget,
              transitActual: raw.budget.transitActual,
              bufferTarget: raw.budget.bufferTarget,
              bufferActual: raw.budget.bufferActual,
              totalTarget: raw.budget.totalTarget,
              totalEstimated: raw.budget.totalEstimated,
            }
          : {
              flightsTarget: 0,
              flightsActual: 0,
              staysTarget: 0,
              staysActual: 0,
              foodTarget: 0,
              foodActual: 0,
              activitiesTarget: 0,
              activitiesActual: 0,
              transitTarget: 0,
              transitActual: 0,
              bufferTarget: 0,
              bufferActual: 0,
              totalTarget: raw.totalBudget,
              totalEstimated: 0,
            },
      }));
    }
  } catch (err) {
    console.warn('[Repository] Prisma list trips error:', err);
  }

  const fallback = ensureFallbackFile();
  return Array.from(fallback.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function updateTrip(id: string, updates: Partial<TripFull>): Promise<TripFull | null> {
  const existing = await getTrip(id);
  if (!existing) return null;

  const merged: TripFull = {
    ...existing,
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  return await saveTrip(merged);
}

export async function deleteTrip(id: string): Promise<boolean> {
  try {
    await prisma.trip.delete({ where: { id } });
  } catch (err) {
    console.warn('[Repository] Prisma delete warning:', err);
  }

  const fallback = ensureFallbackFile();
  const deleted = fallback.delete(id);
  persistFallback(fallback);
  return deleted;
}

export async function addChatMessage(
  tripId: string,
  message: { role: 'user' | 'assistant' | 'system'; content: string; actionPayload?: any }
): Promise<ChatMessageItem> {
  const newMsg: ChatMessageItem = {
    id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    tripId,
    role: message.role,
    content: message.content,
    actionPayload: message.actionPayload,
    applied: false,
    createdAt: new Date().toISOString(),
  };

  try {
    await prisma.chatMessage.create({
      data: {
        id: newMsg.id,
        tripId: newMsg.tripId,
        role: newMsg.role,
        content: newMsg.content,
        actionPayload: newMsg.actionPayload ? JSON.stringify(newMsg.actionPayload) : null,
        applied: false,
      },
    });
  } catch (err) {
    console.warn('[Repository] Chat persist warning:', err);
  }

  // Update fallback trip if exists
  const fallback = ensureFallbackFile();
  const trip = fallback.get(tripId);
  if (trip) {
    trip.chatMessages = trip.chatMessages || [];
    trip.chatMessages.push(newMsg);
    fallback.set(tripId, trip);
    persistFallback(fallback);
  }

  return newMsg;
}
