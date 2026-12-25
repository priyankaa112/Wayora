export type TravelerType = 'SOLO' | 'COUPLE' | 'FAMILY' | 'FRIENDS';
export type BudgetTier = 'BUDGET' | 'MODERATE' | 'LUXURY';
export type TravelPace = 'RELAXED' | 'BALANCED' | 'PACKED';
export type DataSource = 'LIVE' | 'DEMO';
export type TimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING';

export type ActivityCategory =
  | 'SIGHTSEEING'
  | 'FOOD'
  | 'CULTURE'
  | 'NATURE'
  | 'ADVENTURE'
  | 'RELAXATION'
  | 'SHOPPING'
  | 'TRANSIT'
  | 'ENTERTAINMENT';

export interface ActivityItem {
  id: string;
  dayPlanId?: string;
  timeSlot: TimeSlot;
  title: string;
  description: string;
  category: ActivityCategory;
  cost: number;
  durationMinutes: number;
  lat?: number;
  lng?: number;
  address?: string;
  bookingUrl?: string;
  imageUrl?: string;
  openingHours?: string;
  suggestedArrivalTime?: string;
  suggestedDepartureTime?: string;
  distanceFromPreviousKm?: number;
  recommendedTransport?: string;
  isCustom?: boolean;
  providerSource: DataSource;
  providerName?: string;
  destinationArea?: string;
  transitFromPreviousMinutes?: number;
  completed?: boolean;
}

export interface DayPlanItem {
  id: string;
  tripId?: string;
  dayNumber: number;
  date: string;
  title: string;
  theme?: string;
  destinationArea?: string;
  notes?: string;
  activities: ActivityItem[];
  dailyEstimatedCost?: number;
}

export interface FlightOptionItem {
  id: string;
  tripId?: string;
  airline: string;
  flightNumber: string;
  originIata: string;
  destIata: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  currency: string;
  stops: number;
  cabinClass: string;
  providerSource: DataSource;
  providerName?: string;
  bookingUrl?: string;
}

export interface AccommodationOptionItem {
  id: string;
  tripId?: string;
  name: string;
  type: 'HOTEL' | 'BOUTIQUE' | 'RESORT' | 'HOSTEL' | 'APARTMENT' | 'LUXURY';
  pricePerNight: number;
  totalCost: number;
  rating: number;
  ratingCount?: number;
  providerType?: 'GOIBIBO' | 'AIRBNB' | 'BOOKING';
  hostName?: string;
  superhost?: boolean;
  propertyBadge?: string;
  roomType?: string;
  // Dual currency support: INR always shown; localCurrency shown for international destinations
  pricePerNightINR?: number;
  totalCostINR?: number;
  localCurrency?: string;
  pricePerNightLocal?: number;
  totalCostLocal?: number;
  lat?: number;
  lng?: number;
  address?: string;
  amenities?: string[];
  imageUrl?: string;
  providerSource: DataSource;
  providerName?: string;
  bookingUrl?: string;
}

export interface TransitOptionItem {
  id: string;
  tripId?: string;
  type: 'TRAIN' | 'BUS' | 'METRO' | 'FERRY' | 'PRIVATE_CAR';
  operator: string;
  fromStation: string;
  toStation: string;
  durationMinutes: number;
  price: number;
  providerSource: DataSource;
  providerName?: string;
  bookingUrl?: string;
  departureTime?: string;
  arrivalTime?: string;
  frequency?: string;
  routeNumber?: string;
  amenities?: string[];
  carbonKg?: number;
  comfortRating?: number;
}

export type TransportMode = 'FLIGHT' | 'TRAIN' | 'BUS' | 'CAR';

export interface RouteOptionDetail {
  id: string;
  mode: TransportMode;
  title: string;
  operator: string;
  carrierCode?: string;
  routeNumber?: string;
  from: string;
  to: string;
  fromCode?: string;
  toCode?: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  durationFormatted: string;
  pricePerPerson: number;
  totalPrice: number;
  currency: string;
  stops: number;
  ticketClass?: string;
  frequency?: string;
  amenities: string[];
  carbonKg: number;
  comfortRating: number; // 1 to 5
  bookingUrl: string;
  providerSource: DataSource;
  providerName: string;
  // Car / Driving specific
  distanceKm?: number;
  distanceMiles?: number;
  fuelCostEstimate?: number;
  tollsEstimate?: number;
  recommendedVehicle?: string;
  scenicWaypoints?: string[];
}

export interface ModeComparisonItem {
  mode: TransportMode;
  label: string;
  icon: string;
  durationFormatted: string;
  durationMinutes: number;
  pricePerPerson: number;
  totalPrice: number;
  carbonKg: number;
  comfortRating: number;
  frequency: string;
  bestFor: string;
  routeSummary: string;
}

export interface MultiModalRouteNetwork {
  origin: string;
  destination: string;
  distanceKm: number;
  distanceMiles: number;
  isOverlandFeasible: boolean;
  overlandNote?: string;
  selectedMode: TransportMode;
  flights: RouteOptionDetail[];
  trains: RouteOptionDetail[];
  buses: RouteOptionDetail[];
  driving: RouteOptionDetail[];
  comparison: ModeComparisonItem[];
}

export interface BudgetAllocationItem {
  id?: string;
  tripId?: string;
  flightsTarget: number;
  flightsActual: number;
  staysTarget: number;
  staysActual: number;
  foodTarget: number;
  foodActual: number;
  activitiesTarget: number;
  activitiesActual: number;
  transitTarget: number;
  transitActual: number;
  bufferTarget: number;
  bufferActual: number;
  totalTarget: number;
  totalEstimated: number;
}

export interface TripWizardFormData {
  origin: string;
  destination: string;
  destinationCountry?: string;
  startDate: string;
  endDate: string;
  travelersCount: number;
  travelerType: TravelerType;
  totalBudget: number;
  currency: string;
  localCurrency?: string;
  isInIndia?: boolean;
  budgetTier: BudgetTier;
  pace: TravelPace;
  interests: string[];
  preferences: {
    dietary?: string[];
    accommodationType?: 'HOTEL' | 'BOUTIQUE' | 'RESORT' | 'HOSTEL' | 'APARTMENT';
    transitPreference?: 'FLIGHT' | 'TRAIN' | 'BUS' | 'ANY';
    mobilityNeeds?: boolean;
    indoorPreference?: boolean;
    notes?: string;
  };
}

export interface TripFull {
  id: string;
  title: string;
  origin: string;
  destination: string;
  destinationCountry?: string | null;
  startDate: string;
  endDate: string;
  durationDays: number;
  travelersCount: number;
  travelerType: TravelerType;
  totalBudget: number;
  currency: string;
  localCurrency?: string;
  isInIndia?: boolean;
  budgetTier: BudgetTier;
  pace: TravelPace;
  interests: string[];
  preferences?: TripWizardFormData['preferences'];
  notes?: string | null;
  createdAt: string;
  updatedAt: string;

  dayPlans: DayPlanItem[];
  flights: FlightOptionItem[];
  accommodations: AccommodationOptionItem[];
  transits: TransitOptionItem[];
  budget: BudgetAllocationItem;
  chatMessages?: ChatMessageItem[];
  selectedTransportMode?: TransportMode;
  routeNetwork?: MultiModalRouteNetwork;
}

export interface ChatMessageItem {
  id: string;
  tripId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  actionPayload?: {
    type: 'ADD_ACTIVITY' | 'REMOVE_ACTIVITY' | 'SWAP_ACTIVITY' | 'ADJUST_BUDGET' | 'REORDER_DAY' | 'GENERAL_TIP';
    summary: string;
    dayNumber?: number;
    activityId?: string;
    newActivity?: Partial<ActivityItem>;
    budgetAdjustment?: Partial<BudgetAllocationItem>;
  };
  applied?: boolean;
  createdAt: string;
}
