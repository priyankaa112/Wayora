import { TripFull } from '@/lib/types/trip';

const STORAGE_KEY = 'wayora_saved_trips_v1';

function readAll(): Record<string, TripFull> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(map: Record<string, TripFull>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveClientTrip(trip: TripFull) {
  if (!trip?.id) return;
  const map = readAll();
  map[trip.id] = trip;
  writeAll(map);
}

export function getClientTrip(id: string): TripFull | null {
  if (!id) return null;
  const map = readAll();
  return map[id] || null;
}

export function getAllClientTrips(): TripFull[] {
  const map = readAll();
  return Object.values(map).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function deleteClientTrip(id: string) {
  if (!id) return;
  const map = readAll();
  if (id in map) {
    delete map[id];
    writeAll(map);
  }
}
