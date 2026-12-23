/**
 * Currency conversion, destination currency inference, and dual-currency formatting for Wayora.
 * Normalizes all underlying provider baseline numbers to the traveler's chosen currency,
 * Indian INR, and the destination's local currency.
 */

export const EXCHANGE_RATES_FROM_USD: Record<string, number> = {
  USD: 1.0,
  INR: 84.5,    // Indian Rupee
  EUR: 0.92,    // Euro
  GBP: 0.79,    // British Pound
  AED: 3.67,    // UAE Dirham
  JPY: 154.0,   // Japanese Yen
  AUD: 1.52,    // Australian Dollar
  CAD: 1.39,    // Canadian Dollar
  SGD: 1.34,    // Singapore Dollar
  IDR: 15800.0, // Indonesian Rupiah
  THB: 34.5,    // Thai Baht
  MYR: 4.45,    // Malaysian Ringgit
  CHF: 0.88,    // Swiss Franc
  KRW: 1390.0,  // South Korean Won
  VND: 25300.0, // Vietnamese Dong
  TRY: 34.5,    // Turkish Lira
  LKR: 292.0,   // Sri Lankan Rupee
  QAR: 3.64,    // Qatari Riyal
  SAR: 3.75,    // Saudi Riyal
  OMR: 0.385,   // Omani Rial
  CNY: 7.24,    // Chinese Yuan
  HKD: 7.78,    // Hong Kong Dollar
  NZD: 1.69,    // New Zealand Dollar
  ZAR: 18.1,    // South African Rand
};

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  INR: '₹',
  EUR: '€',
  GBP: '£',
  AED: 'AED ',
  JPY: '¥',
  AUD: 'A$',
  CAD: 'C$',
  SGD: 'S$',
  IDR: 'Rp ',
  THB: '฿',
  MYR: 'RM ',
  CHF: 'CHF ',
  KRW: '₩',
  VND: '₫',
  TRY: '₺',
  LKR: 'LKR ',
  QAR: 'QAR ',
  SAR: 'SAR ',
  OMR: 'OMR ',
  CNY: '¥',
  HKD: 'HK$',
  NZD: 'NZ$',
  ZAR: 'R ',
};

/**
 * Converts a base USD amount to the target currency with culturally sensible rounding.
 */
export function convertCurrency(amountUSD: number, targetCurrency: string = 'USD'): number {
  if (amountUSD <= 0) return 0;
  const upperCurr = (targetCurrency || 'USD').toUpperCase();
  const rate = EXCHANGE_RATES_FROM_USD[upperCurr] ?? 1.0;
  const raw = amountUSD * rate;

  if (upperCurr === 'INR') {
    if (raw < 500) return Math.max(10, Math.round(raw / 10) * 10);
    if (raw < 10000) return Math.round(raw / 50) * 50;
    return Math.round(raw / 100) * 100;
  }

  if (upperCurr === 'IDR' || upperCurr === 'VND') {
    return Math.round(raw / 1000) * 1000;
  }

  if (upperCurr === 'JPY' || upperCurr === 'KRW') {
    if (raw < 1000) return Math.round(raw / 10) * 10;
    return Math.round(raw / 100) * 100;
  }

  if (upperCurr === 'AED' || upperCurr === 'THB' || upperCurr === 'LKR') {
    return Math.round(raw);
  }

  return Math.round(raw);
}

/**
 * Converts an amount from one currency into another currency.
 */
export function convertBetweenCurrencies(
  amount: number,
  fromCurrency: string = 'USD',
  toCurrency: string = 'INR'
): number {
  if (!amount || amount <= 0) return 0;
  const fromUpper = (fromCurrency || 'USD').toUpperCase();
  const toUpper = (toCurrency || 'INR').toUpperCase();
  if (fromUpper === toUpper) return Math.round(amount);

  const fromRate = EXCHANGE_RATES_FROM_USD[fromUpper] ?? 1.0;
  const amountInUSD = amount / fromRate;
  return convertCurrency(amountInUSD, toUpper);
}

/**
 * Infers the local currency and whether a destination is in India.
 */
export function inferDestinationCurrency(
  destination: string,
  country?: string | null
): { localCurrency: string; isInIndia: boolean } {
  const combined = `${destination || ''} ${country || ''}`.toLowerCase().trim();

  const indianKeywords = [
    'india', 'mumbai', 'bom', 'bombay', 'delhi', 'del', 'new delhi',
    'chennai', 'maa', 'madras', 'bangalore', 'bengaluru', 'blr',
    'kolkata', 'ccu', 'calcutta', 'hyderabad', 'hyd', 'jaipur', 'jai',
    'goa', 'goi', 'kochi', 'cok', 'cochin', 'pune', 'pnq', 'ahmedabad', 'amd',
    'varanasi', 'udaipur', 'jodhpur', 'shimla', 'manali', 'leh', 'ladakh',
    'rishikesh', 'haridwar', 'agra', 'amritsar', 'mysore', 'mysuru', 'ooty',
    'pondicherry', 'puducherry', 'coorg', 'munnar', 'alleppey', 'kerala',
    'rajasthan', 'darjeeling', 'gangtok', 'shillong', 'andaman', 'port blair',
    'srinagar', 'kashmir', 'tirupati', 'madurai', 'coimbatore', 'lucknow',
    'bhopal', 'indore', 'surat', 'nagpur', 'patna', 'bhubaneswar', 'puri',
    'visakhapatnam', 'guwahati', 'chandigarh',
  ];

  if (indianKeywords.some((kw) => combined.includes(kw))) {
    return { localCurrency: 'INR', isInIndia: true };
  }

  const currencyRules: { keywords: string[]; currency: string }[] = [
    { keywords: ['japan', 'tokyo', 'hnd', 'nrt', 'kyoto', 'osaka', 'sapporo', 'hiroshima', 'fukuoka'], currency: 'JPY' },
    { keywords: ['dubai', 'dxb', 'abu dhabi', 'auh', 'sharjah', 'uae', 'united arab emirates'], currency: 'AED' },
    { keywords: ['uk', 'united kingdom', 'england', 'london', 'lhr', 'lgw', 'manchester', 'edinburgh', 'scotland', 'birmingham'], currency: 'GBP' },
    { keywords: ['bali', 'dps', 'indonesia', 'jakarta', 'yogyakarta', 'lombok', 'ubud', 'seminyak'], currency: 'IDR' },
    { keywords: ['thailand', 'bangkok', 'bkk', 'phuket', 'hkt', 'chiang mai', 'pattaya', 'krabi', 'koh samui'], currency: 'THB' },
    { keywords: ['singapore', 'sin'], currency: 'SGD' },
    { keywords: ['malaysia', 'kuala lumpur', 'kul', 'penang', 'langkawi'], currency: 'MYR' },
    { keywords: ['switzerland', 'zurich', 'zrh', 'geneva', 'gva', 'interlaken', 'lucerne', 'zermatt', 'bern'], currency: 'CHF' },
    { keywords: ['korea', 'seoul', 'icn', 'busan', 'jeju'], currency: 'KRW' },
    { keywords: ['vietnam', 'hanoi', 'han', 'ho chi minh', 'sgn', 'da nang', 'phu quoc', 'hoi an'], currency: 'VND' },
    { keywords: ['australia', 'sydney', 'syd', 'melbourne', 'mel', 'brisbane', 'perth', 'gold coast'], currency: 'AUD' },
    { keywords: ['canada', 'toronto', 'yyz', 'vancouver', 'yvr', 'montreal', 'banff', 'calgary'], currency: 'CAD' },
    { keywords: ['turkey', 'istanbul', 'ist', 'cappadocia', 'antalya'], currency: 'TRY' },
    { keywords: ['sri lanka', 'colombo', 'cmb', 'kandy', 'galle'], currency: 'LKR' },
    { keywords: ['qatar', 'doha', 'doh'], currency: 'QAR' },
    { keywords: ['saudi', 'riyadh', 'jeddah', 'makkah', 'medina'], currency: 'SAR' },
    { keywords: ['oman', 'muscat', 'mct'], currency: 'OMR' },
    { keywords: ['china', 'beijing', 'shanghai', 'guangzhou', 'shenzhen'], currency: 'CNY' },
    { keywords: ['hong kong', 'hkg'], currency: 'HKD' },
    { keywords: ['new zealand', 'auckland', 'queenstown', 'wellington'], currency: 'NZD' },
    { keywords: ['south africa', 'cape town', 'johannesburg'], currency: 'ZAR' },
    {
      keywords: [
        'france', 'paris', 'cdg', 'ory', 'nice', 'lyon', 'marseille',
        'italy', 'rome', 'fco', 'milan', 'mxp', 'venice', 'florence', 'naples', 'amalfi',
        'spain', 'barcelona', 'bcn', 'madrid', 'seville', 'ibiza',
        'germany', 'berlin', 'munich', 'frankfurt', 'fra', 'hamburg',
        'netherlands', 'amsterdam', 'ams', 'portugal', 'lisbon', 'porto',
        'greece', 'athens', 'santorini', 'mykonos', 'austria', 'vienna', 'salzburg',
        'belgium', 'brussels', 'ireland', 'dublin', 'finland', 'helsinki', 'europe',
      ],
      currency: 'EUR',
    },
    {
      keywords: [
        'usa', 'united states', 'america', 'new york', 'nyc', 'jfk', 'los angeles', 'lax',
        'san francisco', 'sfo', 'chicago', 'ord', 'miami', 'las vegas', 'boston', 'seattle',
        'washington', 'orlando', 'hawaii', 'honolulu', 'maldives', 'male', 'mle',
      ],
      currency: 'USD',
    },
  ];

  for (const rule of currencyRules) {
    if (rule.keywords.some((kw) => combined.includes(kw))) {
      return { localCurrency: rule.currency, isInIndia: false };
    }
  }

  return { localCurrency: 'USD', isInIndia: false };
}

/**
 * Formats an amount with the currency code or symbol.
 */
export function formatPrice(amount: number, currency: string = 'USD'): string {
  const symbol = CURRENCY_SYMBOLS[currency.toUpperCase()] || `${currency} `;
  return `${symbol}${Math.round(amount).toLocaleString()}`;
}

/**
 * Computes formatted display pair for any price:
 * - Inside India: INR only
 * - Outside India: Indian INR AND Local Currency of that destination
 */
export function getDualCurrencyDisplay(
  amount: number,
  sourceCurrency: string = 'INR',
  destination?: string,
  destinationCountry?: string | null,
  explicitLocalCurrency?: string,
  explicitIsInIndia?: boolean
): {
  inrAmount: number;
  inrText: string;
  localCurrency: string;
  localAmount: number;
  localText: string;
  isOutsideIndia: boolean;
} {
  const inferred = inferDestinationCurrency(destination || '', destinationCountry);
  const localCurrency = (explicitLocalCurrency || inferred.localCurrency).toUpperCase();
  const isInIndia = explicitIsInIndia ?? inferred.isInIndia;
  const isOutsideIndia = !isInIndia && localCurrency !== 'INR';

  const inrAmount = convertBetweenCurrencies(amount, sourceCurrency, 'INR');
  const localAmount = convertBetweenCurrencies(amount, sourceCurrency, localCurrency);

  return {
    inrAmount,
    inrText: `INR ${inrAmount.toLocaleString()}`,
    localCurrency,
    localAmount,
    localText: `${localCurrency} ${localAmount.toLocaleString()}`,
    isOutsideIndia,
  };
}
