// API'nin döndürdüğü satır
export interface ApiRateRow {
  quote: string;
  rate: number;
}

// Uygulamada kullandığımız biçim: 1 birim "base" kaç TL eder
export interface CurrencyRate {
  base: string;
  rate: number;
}
