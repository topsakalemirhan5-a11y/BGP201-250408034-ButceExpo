import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL, CURRENCY_CODES } from '../constants/api';
import { ApiRateRow, CurrencyRate } from '../types/rates';

const CACHE_KEY = 'currency-rates-v1';

interface RateCache {
  savedAt: number;
  rates: CurrencyRate[];
}

async function fetchRateToTry(base: string): Promise<CurrencyRate> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/rates?base=${base}&quotes=TRY`);
  } catch {
    throw new Error('Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.');
  }

  if (!response.ok) {
    throw new Error(`Sunucu hatası (${response.status})`);
  }

  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) {
    throw new Error('Beklenmeyen veri biçimi');
  }

  const row = (rows as ApiRateRow[]).find(r => r.quote === 'TRY');
  if (!row) {
    throw new Error('Kur verisi bulunamadı');
  }
  return { base, rate: row.rate };
}

export function fetchRatesToTry(): Promise<CurrencyRate[]> {
  return (async () => {
    const rawCache = await AsyncStorage.getItem(CACHE_KEY).catch(() => null);
    let cache: RateCache | null = null;
    if (rawCache) {
      try {
        cache = JSON.parse(rawCache) as RateCache;
      } catch {
        cache = null;
      }
    }

    const results = await Promise.allSettled(CURRENCY_CODES.map(code => fetchRateToTry(code)));
    const liveRates = results
      .filter((result): result is PromiseFulfilledResult<CurrencyRate> => result.status === 'fulfilled')
      .map(result => result.value);

    if (liveRates.length > 0) {
      await AsyncStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ savedAt: Date.now(), rates: liveRates } satisfies RateCache),
      ).catch(() => {});
      return liveRates;
    }

    if (cache?.rates?.length) {
      return cache.rates;
    }

    throw new Error('Kur verilerine ulaşılamadı. İnternet bağlantını kontrol et.');
  })();
}
