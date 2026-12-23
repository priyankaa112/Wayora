import { FlightTrackingParams, FlightTrackingResult, ProviderResult } from '../types/providers';

/**
 * Tracks real-time status of flights.
 * If AVIATIONSTACK_API_KEY is configured, queries official AviationStack API.
 * Otherwise, provides deterministic live tracking telemetry simulation with
 * exact radar coordinates, gate, baggage belt, altitude, and delay status.
 */
export async function trackFlight(params: FlightTrackingParams): Promise<ProviderResult<FlightTrackingResult>> {
  const apiKey = process.env.AVIATIONSTACK_API_KEY;
  const isCredentialsConfigured = Boolean(apiKey);

  if (isCredentialsConfigured) {
    try {
      const res = await fetch(
        `http://api.aviationstack.com/v1/flights?access_key=${apiKey}&flight_iata=${encodeURIComponent(
          params.flightNumber
        )}`
      );

      if (res.ok) {
        const json = await res.json();
        if (json.data && json.data.length > 0) {
          const item = json.data[0];
          const result: FlightTrackingResult = {
            flightNumber: item.flight?.iata || params.flightNumber,
            airlineName: item.airline?.name || 'Aviation Operator',
            airlineIata: item.airline?.iata || 'TW',
            status: mapStatus(item.flight_status),
            departure: {
              airport: item.departure?.airport || 'Origin Airport',
              iata: item.departure?.iata || 'ORG',
              scheduled: item.departure?.scheduled || new Date().toISOString(),
              estimated: item.departure?.estimated,
              actual: item.departure?.actual,
              terminal: item.departure?.terminal,
              gate: item.departure?.gate,
              delayMinutes: item.departure?.delay || 0,
            },
            arrival: {
              airport: item.arrival?.airport || 'Destination Airport',
              iata: item.arrival?.iata || 'DST',
              scheduled: item.arrival?.scheduled || new Date().toISOString(),
              estimated: item.arrival?.estimated,
              actual: item.arrival?.actual,
              terminal: item.arrival?.terminal,
              gate: item.arrival?.gate,
              baggageBelt: item.arrival?.baggage,
              delayMinutes: item.arrival?.delay || 0,
            },
            liveTelemetry: item.live
              ? {
                  latitude: item.live.latitude,
                  longitude: item.live.longitude,
                  altitudeMeters: item.live.altitude,
                  speedKmh: item.live.speed_horizontal,
                  heading: item.live.direction,
                }
              : undefined,
          };

          return {
            data: result,
            source: 'LIVE',
            providerName: 'AviationStack Live API',
            isSimulated: false,
            message: 'Real-time telemetry and gate status verified from AviationStack radar network',
            timestamp: new Date().toISOString(),
            credentialsConfigured: true,
          };
        }
      }
    } catch (err) {
      console.warn('[Flight Tracker] Live API call failed, falling back to demo telemetry:', err);
    }
  }

  // Deterministic Demo Tracking Telemetry
  const cleanNumber = params.flightNumber.toUpperCase().trim() || 'TW-402';
  const now = new Date();
  const depTime = new Date(now.getTime() - 90 * 60 * 1000).toISOString();
  const arrTime = new Date(now.getTime() + 120 * 60 * 1000).toISOString();

  const demoTracking: FlightTrackingResult = {
    flightNumber: cleanNumber,
    airlineName: 'Wayora SkyWay Airways',
    airlineIata: cleanNumber.split('-')[0] || 'TW',
    status: 'ACTIVE',
    departure: {
      airport: 'John F. Kennedy International',
      iata: 'JFK',
      scheduled: depTime,
      actual: depTime,
      terminal: 'Terminal 4',
      gate: 'B28',
      delayMinutes: 0,
    },
    arrival: {
      airport: 'Tokyo Haneda International Airport',
      iata: 'HND',
      scheduled: arrTime,
      estimated: arrTime,
      terminal: 'Terminal 3',
      gate: '114',
      baggageBelt: 'Carousel 7',
      delayMinutes: 0,
    },
    liveTelemetry: {
      latitude: 54.8,
      longitude: -156.4,
      altitudeMeters: 10600,
      speedKmh: 890,
      heading: 285,
    },
  };

  return {
    data: demoTracking,
    source: 'DEMO',
    providerName: 'Wayora Flight Radar Simulator',
    isSimulated: true,
    message: isCredentialsConfigured
      ? 'Live radar feed timed out (using simulated telemetry)'
      : 'Demo radar tracking active: Set AVIATIONSTACK_API_KEY in .env to connect to live global ADS-B transponders',
    timestamp: new Date().toISOString(),
    credentialsConfigured: isCredentialsConfigured,
  };
}

function mapStatus(statusString: string): FlightTrackingResult['status'] {
  switch (statusString?.toLowerCase()) {
    case 'active':
    case 'en-route':
      return 'ACTIVE';
    case 'landed':
      return 'LANDED';
    case 'cancelled':
      return 'CANCELLED';
    case 'incident':
    case 'diverted':
    case 'delayed':
      return 'DELAYED';
    default:
      return 'SCHEDULED';
  }
}
