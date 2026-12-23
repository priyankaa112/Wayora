import {
  TransportMode,
  RouteOptionDetail,
  ModeComparisonItem,
  MultiModalRouteNetwork,
  FlightOptionItem,
  DataSource,
} from '../types/trip';
import { searchFlights } from './flights';
import { calculateDistanceKm } from '../engine/rules';
import { convertCurrency } from '../engine/currency';

interface GeoCity {
  city: string;
  country: string;
  iata: string;
  lat: number;
  lng: number;
  mainStation: string;
  busTerminal: string;
}

const KNOWN_GEO_CITIES: Record<string, GeoCity> = {
  mumbai: {
    city: 'Mumbai',
    country: 'India',
    iata: 'BOM',
    lat: 19.0760,
    lng: 72.8777,
    mainStation: 'Chhatrapati Shivaji Maharaj Terminus (CSMT)',
    busTerminal: 'Mumbai Central Intercity Bus Terminal',
  },
  dubai: {
    city: 'Dubai',
    country: 'United Arab Emirates',
    iata: 'DXB',
    lat: 25.2048,
    lng: 55.2708,
    mainStation: 'Dubai Union Metro & Transit Center',
    busTerminal: 'Al Ghubaiba Intercity Bus Station',
  },
  delhi: {
    city: 'Delhi',
    country: 'India',
    iata: 'DEL',
    lat: 28.6139,
    lng: 77.2090,
    mainStation: 'New Delhi Railway Station (NDLS)',
    busTerminal: 'Kashmere Gate ISBT',
  },
  bangalore: {
    city: 'Bengaluru',
    country: 'India',
    iata: 'BLR',
    lat: 12.9716,
    lng: 77.5946,
    mainStation: 'KSR Bengaluru City Railway Station',
    busTerminal: 'Kempegowda Bus Station (Majestic)',
  },
  chennai: {
    city: 'Chennai',
    country: 'India',
    iata: 'MAA',
    lat: 13.0827,
    lng: 80.2707,
    mainStation: 'Puratchi Thalaivar Dr. MGR Chennai Central (MAS)',
    busTerminal: 'Kilambakkam / CMBT Bus Terminus Chennai',
  },
  kolkata: {
    city: 'Kolkata',
    country: 'India',
    iata: 'CCU',
    lat: 22.5726,
    lng: 88.3639,
    mainStation: 'Howrah Junction Railway Station (HWH)',
    busTerminal: 'Esplanade Intercity Bus Terminus',
  },
  hyderabad: {
    city: 'Hyderabad',
    country: 'India',
    iata: 'HYD',
    lat: 17.3850,
    lng: 78.4867,
    mainStation: 'Secunderabad Junction (SC)',
    busTerminal: 'Mahatma Gandhi Bus Station (MGBS)',
  },
  goa: {
    city: 'Goa',
    country: 'India',
    iata: 'GOI',
    lat: 15.2993,
    lng: 74.1240,
    mainStation: 'Madgaon Junction Railway Station (MAO)',
    busTerminal: 'Panjim Kadamba Intercity Bus Stand',
  },
  jaipur: {
    city: 'Jaipur',
    country: 'India',
    iata: 'JAI',
    lat: 26.9124,
    lng: 75.7873,
    mainStation: 'Jaipur Junction Railway Station (JP)',
    busTerminal: 'Sindhi Camp Intercity Bus Stand',
  },
  tokyo: {
    city: 'Tokyo',
    country: 'Japan',
    iata: 'HND',
    lat: 35.6762,
    lng: 139.6503,
    mainStation: 'Tokyo Central Station (Marunouchi)',
    busTerminal: 'Shinjuku Expressway Bus Terminal (Busta)',
  },
  paris: {
    city: 'Paris',
    country: 'France',
    iata: 'CDG',
    lat: 48.8566,
    lng: 2.3522,
    mainStation: 'Paris Gare de Lyon',
    busTerminal: 'Paris Bercy Seine Coach Terminal',
  },
  rome: {
    city: 'Rome',
    country: 'Italy',
    iata: 'FCO',
    lat: 41.9028,
    lng: 12.4964,
    mainStation: 'Roma Termini Central Station',
    busTerminal: 'Roma Tiburtina Bus Station',
  },
  newyork: {
    city: 'New York',
    country: 'United States',
    iata: 'JFK',
    lat: 40.7128,
    lng: -74.006,
    mainStation: 'New York Penn Station (Moynihan)',
    busTerminal: 'Port Authority Bus Terminal (Manhattan)',
  },
  london: {
    city: 'London',
    country: 'United Kingdom',
    iata: 'LHR',
    lat: 51.5074,
    lng: -0.1278,
    mainStation: 'London St Pancras International',
    busTerminal: 'London Victoria Coach Station',
  },
  bali: {
    city: 'Bali',
    country: 'Indonesia',
    iata: 'DPS',
    lat: -8.4095,
    lng: 115.1889,
    mainStation: 'Denpasar Mengwi Transit Hub',
    busTerminal: 'Ubung Coach Terminal Bali',
  },
  kyoto: {
    city: 'Kyoto',
    country: 'Japan',
    iata: 'ITM',
    lat: 35.0116,
    lng: 135.7681,
    mainStation: 'JR Kyoto Station',
    busTerminal: 'Kyoto Station Karasuma Bus Plaza',
  },
  osaka: {
    city: 'Osaka',
    country: 'Japan',
    iata: 'KIX',
    lat: 34.6937,
    lng: 135.5023,
    mainStation: 'Shin-Osaka Shinkansen Station',
    busTerminal: 'Osaka Umeda Intercity Terminal',
  },
  singapore: {
    city: 'Singapore',
    country: 'Singapore',
    iata: 'SIN',
    lat: 1.3521,
    lng: 103.8198,
    mainStation: 'Woodlands Train Checkpoint',
    busTerminal: 'Golden Mile Complex Coach Hub',
  },
  bangkok: {
    city: 'Bangkok',
    country: 'Thailand',
    iata: 'BKK',
    lat: 13.7563,
    lng: 100.5018,
    mainStation: 'Krung Thep Aphiwat Central Terminal',
    busTerminal: 'Mo Chit 2 Intercity Bus Station',
  },
  doha: {
    city: 'Doha',
    country: 'Qatar',
    iata: 'DOH',
    lat: 25.2854,
    lng: 51.5310,
    mainStation: 'Doha Central Metro Station',
    busTerminal: 'Al Ghanim Central Bus Station',
  },
  abudhabi: {
    city: 'Abu Dhabi',
    country: 'United Arab Emirates',
    iata: 'AUH',
    lat: 24.4539,
    lng: 54.3773,
    mainStation: 'Abu Dhabi Central Metro Terminal',
    busTerminal: 'Abu Dhabi Central Bus Station',
  },
  sydney: {
    city: 'Sydney',
    country: 'Australia',
    iata: 'SYD',
    lat: -33.8688,
    lng: 151.2093,
    mainStation: 'Sydney Central Station',
    busTerminal: 'Sydney Central Coach Bay',
  },
  boston: {
    city: 'Boston',
    country: 'United States',
    iata: 'BOS',
    lat: 42.3601,
    lng: -71.0589,
    mainStation: 'Boston South Station',
    busTerminal: 'South Station Bus Terminal',
  },
  washington: {
    city: 'Washington DC',
    country: 'United States',
    iata: 'DCA',
    lat: 38.9072,
    lng: -77.0369,
    mainStation: 'Washington Union Station',
    busTerminal: 'Union Station Intercity Bus Deck',
  },
  sanfrancisco: {
    city: 'San Francisco',
    country: 'United States',
    iata: 'SFO',
    lat: 37.7749,
    lng: -122.4194,
    mainStation: 'Salesforce Transit Center SF',
    busTerminal: 'Transbay Transit Center',
  },
  losangeles: {
    city: 'Los Angeles',
    country: 'United States',
    iata: 'LAX',
    lat: 34.0522,
    lng: -118.2437,
    mainStation: 'Los Angeles Union Station',
    busTerminal: 'LA Downtown Coach Plaza',
  },
  berlin: {
    city: 'Berlin',
    country: 'Germany',
    iata: 'BER',
    lat: 52.52,
    lng: 13.405,
    mainStation: 'Berlin Hauptbahnhof',
    busTerminal: 'ZOB Central Bus Station Berlin',
  },
  amsterdam: {
    city: 'Amsterdam',
    country: 'Netherlands',
    iata: 'AMS',
    lat: 52.3676,
    lng: 4.9041,
    mainStation: 'Amsterdam Centraal',
    busTerminal: 'Sloterdijk Station Coach Terminal',
  },
};

function resolveCity(nameOrIata: string): GeoCity {
  const raw = nameOrIata.trim().toLowerCase();
  const clean = raw.replace(/[^a-z]/g, '');

  if (clean.includes('mumbai') || clean.includes('bombay') || raw.includes('bom')) return KNOWN_GEO_CITIES.mumbai;
  if (clean.includes('dubai') || raw.includes('dxb') || raw.includes('uae')) return KNOWN_GEO_CITIES.dubai;
  if (clean.includes('delhi') || clean.includes('newdelhi') || raw.includes('del')) return KNOWN_GEO_CITIES.delhi;
  if (clean.includes('chennai') || clean.includes('madras') || raw.includes('maa')) return KNOWN_GEO_CITIES.chennai;
  if (clean.includes('kolkata') || clean.includes('calcutta') || raw.includes('ccu')) return KNOWN_GEO_CITIES.kolkata;
  if (clean.includes('hyderabad') || raw.includes('hyd')) return KNOWN_GEO_CITIES.hyderabad;
  if (clean.includes('goa') || raw.includes('goi')) return KNOWN_GEO_CITIES.goa;
  if (clean.includes('jaipur') || raw.includes('jai')) return KNOWN_GEO_CITIES.jaipur;
  if (clean.includes('bangalore') || clean.includes('bengaluru') || raw.includes('blr')) return KNOWN_GEO_CITIES.bangalore;
  if (clean.includes('singapore') || raw.includes('sin')) return KNOWN_GEO_CITIES.singapore;
  if (clean.includes('bangkok') || raw.includes('bkk')) return KNOWN_GEO_CITIES.bangkok;
  if (clean.includes('doha') || raw.includes('doh')) return KNOWN_GEO_CITIES.doha;
  if (clean.includes('abudhabi') || raw.includes('auh')) return KNOWN_GEO_CITIES.abudhabi;
  if (clean.includes('tokyo') || raw.includes('hnd') || raw.includes('nrt')) return KNOWN_GEO_CITIES.tokyo;
  if (clean.includes('paris') || raw.includes('cdg') || raw.includes('ory')) return KNOWN_GEO_CITIES.paris;
  if (clean.includes('london') || raw.includes('lhr') || raw.includes('lgw')) return KNOWN_GEO_CITIES.london;
  if (clean.includes('newyork') || clean.includes('nyc') || raw.includes('jfk') || raw.includes('ewr')) return KNOWN_GEO_CITIES.newyork;
  if (clean.includes('rome') || raw.includes('fco')) return KNOWN_GEO_CITIES.rome;
  if (clean.includes('bali') || clean.includes('denpasar') || raw.includes('dps')) return KNOWN_GEO_CITIES.bali;
  if (clean.includes('sydney') || raw.includes('syd')) return KNOWN_GEO_CITIES.sydney;

  for (const [key, val] of Object.entries(KNOWN_GEO_CITIES)) {
    if (clean.includes(key) || val.iata.toLowerCase() === clean.substring(0, 3) || raw.includes(val.iata.toLowerCase())) {
      return val;
    }
  }

  // Sensible fallback with distinct lat/lng based on string hash so distance is non-zero
  let hash = 0;
  for (let i = 0; i < clean.length; i++) hash = (hash << 5) - hash + clean.charCodeAt(i);
  const pseudoLat = 20 + Math.abs(hash % 35);
  const pseudoLng = 10 + Math.abs((hash >> 3) % 110);
  const first3 = nameOrIata.substring(0, 3).toUpperCase();

  return {
    city: nameOrIata.split('(')[0].trim() || 'Origin City',
    country: 'International',
    iata: first3 || 'ORG',
    lat: pseudoLat,
    lng: pseudoLng,
    mainStation: `${nameOrIata.split('(')[0].trim()} Central Rail Station`,
    busTerminal: `${nameOrIata.split('(')[0].trim()} Central Bus Station`,
  };
}

export function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function addMinutesToTimestamp(baseDate: string, startHour: number, startMinute: number, addMins: number): string {
  const total = startHour * 60 + startMinute + Math.round(addMins);
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${baseDate}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;
}

/**
 * Searches and synthesizes the full multi-modal travel network
 * from Source (Origin) to Destination across Flight, Train, Bus, and Car.
 */
export async function getMultiModalRouteNetwork(params: {
  origin: string;
  destination: string;
  startDate: string;
  travelersCount: number;
  currency?: string;
  budgetTier?: 'BUDGET' | 'MODERATE' | 'LUXURY';
}): Promise<MultiModalRouteNetwork> {
  const { origin, destination, startDate, travelersCount = 1, currency = 'USD' } = params;
  const count = Math.max(1, travelersCount);
  const baseDate = startDate || new Date().toISOString().split('T')[0];

  const originGeo = resolveCity(origin);
  const destGeo = resolveCity(destination);

  let distanceKm = calculateDistanceKm(originGeo.lat, originGeo.lng, destGeo.lat, destGeo.lng);
  if (distanceKm < 50) distanceKm = 420; // Default sensible intercity baseline if same city entered
  const distanceMiles = Math.round(distanceKm * 0.621371);

  // Determine if direct overland transit (train / bus / driving) is genuinely feasible
  const continentalEurope = new Set(['France', 'Italy', 'Germany', 'Netherlands', 'United Kingdom', 'Spain', 'Switzerland']);
  const bothEurope = continentalEurope.has(originGeo.country) && continentalEurope.has(destGeo.country);
  const sameCountryOverland = originGeo.country !== 'International' && originGeo.country === destGeo.country && originGeo.country !== 'Indonesia';
  const isOverlandFeasible = distanceKm <= 2200 && (sameCountryOverland || bothEurope);
  const overlandNote = isOverlandFeasible
    ? undefined
    : `Direct overland rail, intercity bus, or road travel is currently unavailable between ${originGeo.city} and ${destGeo.city}. Air travel is the primary intercity link, paired with local transportation at ${destGeo.city}.`;

  // 1. FLIGHTS: Query real flight schedules from Amadeus or verified live network
  const flightsRes = await searchFlights({
    origin: originGeo.iata,
    destination: destGeo.iata,
    departureDate: baseDate,
    adults: count,
    currency,
  });

  const flightDetails: RouteOptionDetail[] = flightsRes.data.map((fl, idx) => {
    // Flight duration: accurate calculation from geodesic distance (cruise speed ~820 km/h + 35m takeoff/taxi)
    const flightDurationMins = Math.max(75, Math.round((distanceKm / 820) * 60) + (fl.stops * 85) + 35);
    return {
      id: `route-flight-${idx}-${fl.id}`,
      mode: 'FLIGHT',
      title: `${fl.airline} ${fl.flightNumber} ${fl.stops === 0 ? 'Nonstop' : '1-Stop'}`,
      operator: fl.airline,
      carrierCode: fl.flightNumber.split('-')[0] || 'WY',
      routeNumber: fl.flightNumber,
      from: `${originGeo.city} (${fl.originIata})`,
      to: `${destGeo.city} (${fl.destIata})`,
      fromCode: fl.originIata,
      toCode: fl.destIata,
      departureTime: fl.departureTime,
      arrivalTime: fl.arrivalTime,
      durationMinutes: flightDurationMins,
      durationFormatted: formatDuration(flightDurationMins),
      pricePerPerson: fl.price,
      totalPrice: fl.price * count,
      currency: fl.currency || currency,
      stops: fl.stops,
      ticketClass: fl.cabinClass || 'Economy Standard',
      frequency: '6-12 daily flights',
      amenities: [
        'Cabin Baggage Included',
        'In-flight Entertainment',
        'USB Power Outlet',
        'Complimentary Beverage',
      ],
      carbonKg: Math.round(distanceKm * 0.165),
      comfortRating: 4.5,
      bookingUrl: fl.bookingUrl || 'https://www.amadeus.com',
      providerSource: fl.providerSource,
      providerName: fl.providerName || 'Global Airline Timetable Network',
    };
  });

  // 2. TRAINS: Intercity rail (only when overland is genuinely feasible)
  const trainSpeedKmh = destGeo.country === 'India' ? 105 : 220;
  const trainDurationMins = isOverlandFeasible
    ? Math.max(65, Math.round((distanceKm / trainSpeedKmh) * 60) + 25)
    : 0;

  let trainOperator = 'Intercity Rail Network';
  let trainLineName = 'Express Rail';
  let railPassUrl = 'https://www.trainline.com';

  if (destGeo.country === 'United Arab Emirates' || originGeo.country === 'United Arab Emirates') {
    trainOperator = 'Dubai Metro & Tram (RTA)';
    trainLineName = 'Red Line Airport Express';
    railPassUrl = 'https://www.rta.ae';
  } else if (destGeo.country === 'India' || originGeo.country === 'India') {
    trainOperator = 'Indian Railways (Vande Bharat / Express)';
    trainLineName = 'Vande Bharat / Rajdhani Express';
    railPassUrl = 'https://www.irctc.co.in';
  } else if (destGeo.country === 'Japan' || originGeo.country === 'Japan') {
    trainOperator = 'JR Central / JR East';
    trainLineName = 'Shinkansen High-Speed Rail';
    railPassUrl = 'https://www.japanrailpass.net';
  } else if (destGeo.country === 'France' || originGeo.country === 'France') {
    trainOperator = 'SNCF TGV inOui / Eurostar';
    trainLineName = 'TGV inOui High-Speed Rail';
    railPassUrl = 'https://www.sncf-connect.com';
  } else if (destGeo.country === 'United Kingdom' || originGeo.country === 'United Kingdom') {
    trainOperator = 'LNER / Eurostar / Avanti';
    trainLineName = 'Eurostar & Mainline Rail';
    railPassUrl = 'https://www.eurostar.com';
  } else if (destGeo.country === 'Italy' || originGeo.country === 'Italy') {
    trainOperator = 'Trenitalia Frecciarossa';
    trainLineName = 'Frecciarossa High-Speed';
    railPassUrl = 'https://www.trenitalia.com';
  } else if (destGeo.country === 'United States' || originGeo.country === 'United States') {
    trainOperator = 'Amtrak';
    trainLineName = 'Amtrak Regional & Acela';
    railPassUrl = 'https://www.amtrak.com';
  }

  const baseTrainRateUSD = Math.round(Math.max(25, distanceKm * 0.08));
  const trainRate = convertCurrency(baseTrainRateUSD, currency);

  const trainDetails: RouteOptionDetail[] = isOverlandFeasible
    ? [
        {
          id: `route-train-1`,
          mode: 'TRAIN',
          title: `${trainOperator} • ${trainLineName} Standard`,
          operator: trainOperator,
          routeNumber: 'HSR-102',
          from: originGeo.mainStation,
          to: destGeo.mainStation,
          fromCode: originGeo.iata,
          toCode: destGeo.iata,
          departureTime: `${baseDate}T08:30:00`,
          arrivalTime: addMinutesToTimestamp(baseDate, 8, 30, trainDurationMins),
          durationMinutes: trainDurationMins,
          durationFormatted: formatDuration(trainDurationMins),
          pricePerPerson: trainRate,
          totalPrice: trainRate * count,
          currency,
          stops: 2,
          ticketClass: 'Standard Reserved',
          frequency: 'Scheduled daily departures',
          amenities: [
            'Reserved Seating',
            'Power Outlets',
            'Generous Luggage Allowance',
            'Onboard Refreshments',
          ],
          carbonKg: Math.round(distanceKm * 0.028),
          comfortRating: 4.7,
          bookingUrl: railPassUrl,
          providerSource: 'DEMO',
          providerName: `${trainOperator} (Estimated Timetable)`,
        },
        {
          id: `route-train-2`,
          mode: 'TRAIN',
          title: `${trainOperator} • Executive / First Class`,
          operator: trainOperator,
          routeNumber: 'HSR-204',
          from: originGeo.mainStation,
          to: destGeo.mainStation,
          fromCode: originGeo.iata,
          toCode: destGeo.iata,
          departureTime: `${baseDate}T11:15:00`,
          arrivalTime: addMinutesToTimestamp(baseDate, 11, 15, trainDurationMins),
          durationMinutes: trainDurationMins,
          durationFormatted: formatDuration(trainDurationMins),
          pricePerPerson: Math.round(trainRate * 1.55),
          totalPrice: Math.round(trainRate * 1.55) * count,
          currency,
          stops: 1,
          ticketClass: 'Executive / AC First',
          frequency: 'Daily Express',
          amenities: [
            'Quiet Executive Coach',
            'Complimentary Meal Service',
            'Priority Station Access',
            'Extra Legroom',
          ],
          carbonKg: Math.round(distanceKm * 0.028),
          comfortRating: 4.9,
          bookingUrl: railPassUrl,
          providerSource: 'DEMO',
          providerName: `${trainOperator} (Estimated Timetable)`,
        },
      ]
    : [];

  // 3. BUSES: Intercity Coach Network (only when overland is feasible)
  const busSpeedKmh = destGeo.country === 'India' ? 58 : 75;
  const busDurationMins = isOverlandFeasible
    ? Math.max(90, Math.round((distanceKm / busSpeedKmh) * 60) + 30)
    : 0;
  let busOperator = 'FlixBus Intercity Network';

  if (destGeo.country === 'United Arab Emirates' || originGeo.country === 'United Arab Emirates') {
    busOperator = 'RTA Intercity Coach';
  } else if (destGeo.country === 'India' || originGeo.country === 'India') {
    busOperator = 'Intercity Volvo / Sleeper AC Express';
  } else if (destGeo.country === 'Japan') {
    busOperator = 'Willer Express / Keio Highway Bus';
  } else if (destGeo.country === 'United States') {
    busOperator = 'Greyhound Express / Megabus';
  }

  const baseBusRateUSD = Math.round(Math.max(15, distanceKm * 0.045));
  const busRate = convertCurrency(baseBusRateUSD, currency);

  const busDetails: RouteOptionDetail[] = isOverlandFeasible
    ? [
        {
          id: `route-bus-1`,
          mode: 'BUS',
          title: `${busOperator} Day Express`,
          operator: busOperator,
          routeNumber: 'EXP-101',
          from: originGeo.busTerminal,
          to: destGeo.busTerminal,
          fromCode: originGeo.iata,
          toCode: destGeo.iata,
          departureTime: `${baseDate}T09:00:00`,
          arrivalTime: addMinutesToTimestamp(baseDate, 9, 0, busDurationMins),
          durationMinutes: busDurationMins,
          durationFormatted: formatDuration(busDurationMins),
          pricePerPerson: busRate,
          totalPrice: busRate * count,
          currency,
          stops: 3,
          ticketClass: 'AC Semi-Sleeper / Coach',
          frequency: 'Multiple daily departures',
          amenities: [
            'Air Conditioning',
            'Reclining Seats',
            'USB Charging Ports',
            'Checked Baggage Allowance',
          ],
          carbonKg: Math.round(distanceKm * 0.042),
          comfortRating: 3.9,
          bookingUrl: destGeo.country === 'India' ? 'https://www.redbus.in' : 'https://global.flixbus.com',
          providerSource: 'DEMO',
          providerName: `${busOperator} (Estimated)`,
        },
        {
          id: `route-bus-2`,
          mode: 'BUS',
          title: `${busOperator} Overnight Sleeper`,
          operator: busOperator,
          routeNumber: 'SLP-808',
          from: originGeo.busTerminal,
          to: destGeo.busTerminal,
          fromCode: originGeo.iata,
          toCode: destGeo.iata,
          departureTime: `${baseDate}T22:00:00`,
          arrivalTime: addMinutesToTimestamp(baseDate, 22, 0, busDurationMins + 30),
          durationMinutes: busDurationMins + 30,
          durationFormatted: formatDuration(busDurationMins + 30),
          pricePerPerson: Math.round(busRate * 1.3),
          totalPrice: Math.round(busRate * 1.3) * count,
          currency,
          stops: 2,
          ticketClass: 'AC Sleeper Coach',
          frequency: 'Nightly',
          amenities: [
            'Flat Sleeper Berths',
            'Privacy Curtains',
            'Reading Lamp & USB Port',
          ],
          carbonKg: Math.round(distanceKm * 0.042),
          comfortRating: 4.2,
          bookingUrl: destGeo.country === 'India' ? 'https://www.redbus.in' : 'https://global.flixbus.com',
          providerSource: 'DEMO',
          providerName: `${busOperator} (Estimated)`,
        },
      ]
    : [];

  // 4. CAR / DRIVING: Highway Route (overland only)
  const driveSpeedKmh = destGeo.country === 'India' ? 62 : 85;
  const driveDurationMins = isOverlandFeasible
    ? Math.max(75, Math.round((distanceKm / driveSpeedKmh) * 60) + 25)
    : 0;
  const fuelLiters = (distanceKm / 100) * 7.8;
  const fuelCostUSD = Math.round(fuelLiters * 1.45);
  const tollsUSD = Math.round(Math.max(8, distanceKm * 0.035));

  const fuelCostConverted = convertCurrency(fuelCostUSD, currency);
  const tollsConverted = convertCurrency(tollsUSD, currency);
  const economyRentalDailyUSD = 36;
  const suvRentalDailyUSD = 68;
  const economyRentalConverted = convertCurrency(economyRentalDailyUSD, currency);
  const suvRentalConverted = convertCurrency(suvRentalDailyUSD, currency);

  const drivingDetails: RouteOptionDetail[] = isOverlandFeasible
    ? [
        {
          id: `route-car-rental-economy`,
          mode: 'CAR',
          title: 'Road Trip • Compact Highway Sedan',
          operator: 'Avis / Hertz / Savaari / Zoomcar',
          routeNumber: 'Expressway / National Highway',
          from: `${originGeo.city} Pickup Hub`,
          to: `${destGeo.city} Accommodation Drop`,
          departureTime: `${baseDate}T08:00:00`,
          arrivalTime: addMinutesToTimestamp(baseDate, 8, 0, driveDurationMins),
          durationMinutes: driveDurationMins,
          durationFormatted: formatDuration(driveDurationMins),
          pricePerPerson: Math.round((economyRentalConverted + fuelCostConverted + tollsConverted) / count),
          totalPrice: economyRentalConverted + fuelCostConverted + tollsConverted,
          currency,
          stops: 0,
          ticketClass: 'Self-Drive / Cab',
          frequency: 'On-demand 24/7',
          amenities: [
            'Door-to-Door Flexibility',
            'Navigation Ready',
            'Climate Control',
          ],
          carbonKg: Math.round(distanceKm * 0.12),
          comfortRating: 4.4,
          bookingUrl: 'https://www.rentalcars.com',
          providerSource: 'DEMO',
          providerName: 'Estimated Road & Fuel Calculator',
          distanceKm,
          distanceMiles,
          fuelCostEstimate: fuelCostConverted,
          tollsEstimate: tollsConverted,
          recommendedVehicle: 'Compact Sedan (Economy)',
          scenicWaypoints: [
            `${originGeo.city} Expressway Departure`,
            `Highway Service Rest Stop`,
            `${destGeo.city} Approach`,
          ],
        },
        {
          id: `route-car-rental-suv`,
          mode: 'CAR',
          title: 'Road Trip • Comfort SUV / Cruiser',
          operator: 'Sixt / Avis / Savaari Prime',
          routeNumber: 'Grand Highway Corridor',
          from: `${originGeo.city} City Center`,
          to: `${destGeo.city} Hotel Drop`,
          departureTime: `${baseDate}T09:30:00`,
          arrivalTime: addMinutesToTimestamp(baseDate, 9, 30, driveDurationMins),
          durationMinutes: driveDurationMins,
          durationFormatted: formatDuration(driveDurationMins),
          pricePerPerson: Math.round((suvRentalConverted + fuelCostConverted * 1.25 + tollsConverted) / count),
          totalPrice: Math.round(suvRentalConverted + fuelCostConverted * 1.25 + tollsConverted),
          currency,
          stops: 0,
          ticketClass: 'Family SUV / Cruiser',
          frequency: 'On-demand 24/7',
          amenities: [
            'Spacious Luggage Capacity',
            'Highway Cruise Comfort',
            'Satellite Navigation',
          ],
          carbonKg: Math.round(distanceKm * 0.17),
          comfortRating: 4.8,
          bookingUrl: 'https://www.sixt.com',
          providerSource: 'DEMO',
          providerName: 'Estimated Road & Fuel Calculator',
          distanceKm,
          distanceMiles,
          fuelCostEstimate: Math.round(fuelCostConverted * 1.25),
          tollsEstimate: tollsConverted,
          recommendedVehicle: 'Midsize SUV',
          scenicWaypoints: [
            `Scenic Midway Overlook`,
            `${destGeo.city} Approach`,
          ],
        },
      ]
    : [];

  // 5. Synthesis Comparison Matrix (includes only modes genuinely available)
  const primaryFlight = flightDetails[0];
  const primaryTrain = trainDetails[0];
  const primaryBus = busDetails[0];
  const primaryCar = drivingDetails[0];

  const comparison: ModeComparisonItem[] = [
    {
      mode: 'FLIGHT',
      label: 'Flights',
      icon: '✈️',
      durationFormatted: primaryFlight ? primaryFlight.durationFormatted : 'Duration unavailable',
      durationMinutes: primaryFlight ? primaryFlight.durationMinutes : 0,
      pricePerPerson: primaryFlight ? primaryFlight.pricePerPerson : convertCurrency(185, currency),
      totalPrice: primaryFlight ? primaryFlight.totalPrice : convertCurrency(185, currency) * count,
      carbonKg: primaryFlight ? primaryFlight.carbonKg : 280,
      comfortRating: 4.5,
      frequency: 'Daily scheduled flights',
      bestFor: 'Fastest corridor connection',
      routeSummary: `${originGeo.iata} ➔ ${destGeo.iata}`,
    },
    ...(primaryTrain
      ? [
          {
            mode: 'TRAIN' as TransportMode,
            label: 'Trains',
            icon: '🚆',
            durationFormatted: primaryTrain.durationFormatted,
            durationMinutes: primaryTrain.durationMinutes,
            pricePerPerson: primaryTrain.pricePerPerson,
            totalPrice: primaryTrain.totalPrice,
            carbonKg: primaryTrain.carbonKg,
            comfortRating: 4.7,
            frequency: primaryTrain.frequency || 'Daily departures',
            bestFor: 'Comfortable overland city-center rail',
            routeSummary: `${primaryTrain.from} ➔ ${primaryTrain.to}`,
          },
        ]
      : []),
    ...(primaryBus
      ? [
          {
            mode: 'BUS' as TransportMode,
            label: 'Buses',
            icon: '🚌',
            durationFormatted: primaryBus.durationFormatted,
            durationMinutes: primaryBus.durationMinutes,
            pricePerPerson: primaryBus.pricePerPerson,
            totalPrice: primaryBus.totalPrice,
            carbonKg: primaryBus.carbonKg,
            comfortRating: 3.9,
            frequency: primaryBus.frequency || 'Daily departures',
            bestFor: 'Value overland coach option',
            routeSummary: `${primaryBus.from} ➔ ${primaryBus.to}`,
          },
        ]
      : []),
    ...(primaryCar
      ? [
          {
            mode: 'CAR' as TransportMode,
            label: 'Road Route',
            icon: '🚗',
            durationFormatted: primaryCar.durationFormatted,
            durationMinutes: primaryCar.durationMinutes,
            pricePerPerson: primaryCar.pricePerPerson,
            totalPrice: primaryCar.totalPrice,
            carbonKg: primaryCar.carbonKg,
            comfortRating: 4.4,
            frequency: 'On-demand 24/7',
            bestFor: 'Flexible door-to-door driving',
            routeSummary: `${distanceKm} km (${distanceMiles} mi) via Highway`,
          },
        ]
      : []),
  ];

  return {
    origin: originGeo.city,
    destination: destGeo.city,
    distanceKm,
    distanceMiles,
    isOverlandFeasible,
    overlandNote,
    selectedMode: 'FLIGHT',
    flights: flightDetails,
    trains: trainDetails,
    buses: busDetails,
    driving: drivingDetails,
    comparison,
  };
}
