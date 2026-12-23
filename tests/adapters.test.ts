import test from 'node:test';
import assert from 'node:assert';
import { searchFlights } from '../src/lib/adapters/flights';
import { trackFlight } from '../src/lib/adapters/flight-tracker';
import { searchHotels } from '../src/lib/adapters/hotels';
import { getWeatherForecast } from '../src/lib/adapters/weather';

test('Flight Adapter Fallback and Labeling', async () => {
  const result = await searchFlights({
    origin: 'JFK',
    destination: 'HND',
    departureDate: '2026-11-01',
    currency: 'USD',
  });

  assert.ok(result.data.length > 0);
  assert.strictEqual(result.source, 'DEMO');
  assert.strictEqual(result.isSimulated, true);
  assert.ok(result.message.includes('Demo flight data active'));
  assert.ok(result.data[0].price > 0);
  assert.strictEqual(result.data[0].currency, 'USD');
});

test('Flight Radar Tracker Simulation', async () => {
  const result = await trackFlight({ flightNumber: 'SW-824' });

  assert.strictEqual(result.source, 'DEMO');
  assert.strictEqual(result.data.flightNumber, 'SW-824');
  assert.ok(result.data.departure.airport.length > 0);
  assert.ok(result.data.arrival.airport.length > 0);
  assert.ok(result.data.liveTelemetry !== undefined);
  assert.ok(result.data.liveTelemetry.altitudeMeters > 5000);
});

test('Hotel Adapter Tier Matching', async () => {
  const result = await searchHotels({
    city: 'Tokyo',
    checkIn: '2026-11-01',
    checkOut: '2026-11-06',
    budgetTier: 'MODERATE',
    currency: 'USD',
  });

  assert.ok(result.data.length > 0);
  assert.strictEqual(result.source, 'DEMO');
  assert.ok(result.data[0].totalCost > 0);
});

test('Weather Adapter Forecast Fallback', async () => {
  const result = await getWeatherForecast('Tokyo', '2026-11-01', 5);

  assert.strictEqual(result.data.length, 5);
  assert.ok(result.data[0].tempCelsius > 0);
  assert.ok(result.data[0].condition.length > 0);
});
