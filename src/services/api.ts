import { API_URL, CURRENCY_CODES } from '../constants/api';
import { ApiRateRow, CurrencyRate } from '../types/rates';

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
  return Promise.all(CURRENCY_CODES.map(code => fetchRateToTry(code)));
}
