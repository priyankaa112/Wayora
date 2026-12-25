export interface CountryCityData {
  country: string;
  code: string;
  currency: string;
  cities: { name: string; airportCode: string }[];
}

export const COUNTRIES_CITIES: CountryCityData[] = [
  {
    country: 'United States',
    code: 'US',
    currency: 'USD',
    cities: [
      { name: 'New York', airportCode: 'JFK' },
      { name: 'Los Angeles', airportCode: 'LAX' },
      { name: 'San Francisco', airportCode: 'SFO' },
      { name: 'Chicago', airportCode: 'ORD' },
      { name: 'Miami', airportCode: 'MIA' },
      { name: 'Seattle', airportCode: 'SEA' },
      { name: 'Boston', airportCode: 'BOS' },
    ],
  },
  {
    country: 'Japan',
    code: 'JP',
    currency: 'JPY',
    cities: [
      { name: 'Tokyo', airportCode: 'HND' },
      { name: 'Kyoto', airportCode: 'KIX' },
      { name: 'Osaka', airportCode: 'KIX' },
      { name: 'Sapporo', airportCode: 'CTS' },
      { name: 'Fukuoka', airportCode: 'FUK' },
    ],
  },
  {
    country: 'France',
    code: 'FR',
    currency: 'EUR',
    cities: [
      { name: 'Paris', airportCode: 'CDG' },
      { name: 'Nice', airportCode: 'NCE' },
      { name: 'Lyon', airportCode: 'LYS' },
      { name: 'Marseille', airportCode: 'MRS' },
    ],
  },
  {
    country: 'United Kingdom',
    code: 'GB',
    currency: 'GBP',
    cities: [
      { name: 'London', airportCode: 'LHR' },
      { name: 'Edinburgh', airportCode: 'EDI' },
      { name: 'Manchester', airportCode: 'MAN' },
    ],
  },
  {
    country: 'Italy',
    code: 'IT',
    currency: 'EUR',
    cities: [
      { name: 'Rome', airportCode: 'FCO' },
      { name: 'Milan', airportCode: 'MXP' },
      { name: 'Florence', airportCode: 'FLR' },
      { name: 'Venice', airportCode: 'VCE' },
    ],
  },
  {
    country: 'India',
    code: 'IN',
    currency: 'INR',
    cities: [
      { name: 'New Delhi', airportCode: 'DEL' },
      { name: 'Mumbai', airportCode: 'BOM' },
      { name: 'Bengaluru', airportCode: 'BLR' },
      { name: 'Goa', airportCode: 'GOI' },
      { name: 'Jaipur', airportCode: 'JAI' },
      { name: 'Kochi', airportCode: 'COK' },
    ],
  },
  {
    country: 'Indonesia',
    code: 'ID',
    currency: 'IDR',
    cities: [
      { name: 'Bali', airportCode: 'DPS' },
      { name: 'Jakarta', airportCode: 'CGK' },
      { name: 'Surabaya', airportCode: 'SUB' },
    ],
  },
  {
    country: 'Australia',
    code: 'AU',
    currency: 'AUD',
    cities: [
      { name: 'Sydney', airportCode: 'SYD' },
      { name: 'Melbourne', airportCode: 'MEL' },
      { name: 'Brisbane', airportCode: 'BNE' },
    ],
  },
  {
    country: 'Germany',
    code: 'DE',
    currency: 'EUR',
    cities: [
      { name: 'Berlin', airportCode: 'BER' },
      { name: 'Munich', airportCode: 'MUC' },
      { name: 'Frankfurt', airportCode: 'FRA' },
    ],
  },
  {
    country: 'Canada',
    code: 'CA',
    currency: 'CAD',
    cities: [
      { name: 'Toronto', airportCode: 'YYZ' },
      { name: 'Vancouver', airportCode: 'YVR' },
      { name: 'Montreal', airportCode: 'YUL' },
    ],
  },
  {
    country: 'Spain',
    code: 'ES',
    currency: 'EUR',
    cities: [
      { name: 'Madrid', airportCode: 'MAD' },
      { name: 'Barcelona', airportCode: 'BCN' },
      { name: 'Seville', airportCode: 'SVQ' },
    ],
  },
  {
    country: 'Switzerland',
    code: 'CH',
    currency: 'CHF',
    cities: [
      { name: 'Zurich', airportCode: 'ZRH' },
      { name: 'Geneva', airportCode: 'GVA' },
    ],
  },
];
