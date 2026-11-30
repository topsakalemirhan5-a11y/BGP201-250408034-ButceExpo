export interface RateItem {
  code: string;
  rate: number;
}

const RATES_API_URL = 'https://api.frankfurter.app/latest?from=USD&to=TRY,EUR,GBP';

export async function fetchUsdRates(): Promise<RateItem[]> {
  const response = await fetch(RATES_API_URL);

  if (!response.ok) {
    throw new Error(`API istegi basarisiz oldu (HTTP ${response.status})`);
  }

  const json: { rates?: Record<string, number> } = await response.json();

  if (!json.rates || typeof json.rates !== 'object') {
    throw new Error('Gecersiz kur verisi alindi.');
  }

  return Object.entries(json.rates)
    .filter(([, value]) => typeof value === 'number')
    .map(([code, rate]) => ({
      code,
      rate,
    }));
}
