import { TransitOptionItem } from '../types/trip';
import { ProviderResult } from '../types/providers';
import { findDestinationData } from '../data/curated-destinations';
import { convertCurrency } from '../engine/currency';

export async function searchTransit(
  destinationCity: string,
  currency: string = 'USD'
): Promise<ProviderResult<TransitOptionItem[]>> {
  const dest = findDestinationData(destinationCity);

  const transits: TransitOptionItem[] = dest.transitOptions.map((opt, idx) => ({
    id: `tr-${idx}-${opt.type.toLowerCase()}`,
    type: opt.type,
    operator: `${dest.city} Transport Authority`,
    fromStation: `${dest.city} Central Station`,
    toStation: `${dest.city} Metro / Transit Network`,
    durationMinutes: 45,
    price: convertCurrency(opt.cost, currency),
    providerSource: 'DEMO',
    providerName: 'Estimated Local Transit Fare',
  }));

  return {
    data: transits,
    source: 'DEMO',
    providerName: 'Wayora Transit Network',
    isSimulated: true,
    message: 'Estimated local transit pass fares active (no live regional transit feed configured).',
    timestamp: new Date().toISOString(),
    credentialsConfigured: false,
  };
}
