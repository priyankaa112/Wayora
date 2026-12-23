import { DataSource } from './trip';

export interface ProviderResult<T> {
  data: T;
  source: DataSource;
  providerName: string;
  isSimulated: boolean;
  message: string;
  timestamp: string;
  credentialsConfigured: boolean;
}

export interface FlightSearchParams {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  adults?: number;
  currency?: string;
  cabinClass?: string;
}

export interface FlightTrackingParams {
  flightNumber: string;
  date?: string;
}

export interface FlightTrackingResult {
  flightNumber: string;
  airlineName: string;
  airlineIata: string;
  status: 'SCHEDULED' | 'ACTIVE' | 'LANDED' | 'DELAYED' | 'CANCELLED';
  departure: {
    airport: string;
    iata: string;
    scheduled: string;
    estimated?: string;
    actual?: string;
    terminal?: string;
    gate?: string;
    delayMinutes?: number;
  };
  arrival: {
    airport: string;
    iata: string;
    scheduled: string;
    estimated?: string;
    actual?: string;
    terminal?: string;
    gate?: string;
    baggageBelt?: string;
    delayMinutes?: number;
  };
  liveTelemetry?: {
    latitude: number;
    longitude: number;
    altitudeMeters: number;
    speedKmh: number;
    heading: number;
  };
}

export interface HotelSearchParams {
  city: string;
  checkIn: string;
  checkOut: string;
  nights?: number;
  guests?: number;
  budgetTier?: 'BUDGET' | 'MODERATE' | 'LUXURY';
  currency?: string;
}

export interface PlacesSearchParams {
  city: string;
  category?: string;
  lat?: number;
  lng?: number;
  limit?: number;
}

export interface WeatherForecastItem {
  date: string;
  tempCelsius: number;
  condition: string;
  icon: string;
  humidityPercent: number;
  windSpeedKmh: number;
  rainChancePercent: number;
}
