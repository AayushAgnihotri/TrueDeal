export interface CurrencyOption {
  code: string;
  name: string;
  locale: string;
  symbol: string;
}

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  { code: 'USD', name: 'US Dollar', locale: 'en-US', symbol: '$' },
  { code: 'INR', name: 'Indian Rupee', locale: 'en-IN', symbol: '₹' },
  { code: 'EUR', name: 'Euro', locale: 'de-DE', symbol: '€' },
  { code: 'GBP', name: 'British Pound', locale: 'en-GB', symbol: '£' },
  { code: 'SAR', name: 'Saudi Riyal', locale: 'en-SA', symbol: 'SAR' },
  { code: 'AED', name: 'UAE Dirham', locale: 'en-AE', symbol: 'AED' },
  { code: 'QAR', name: 'Qatari Riyal', locale: 'en-QA', symbol: 'QAR' },
  { code: 'JPY', name: 'Japanese Yen', locale: 'ja-JP', symbol: '¥' },
  { code: 'CNY', name: 'Chinese Yuan (RMB)', locale: 'zh-CN', symbol: '¥' },
  { code: 'RUB', name: 'Russian Ruble', locale: 'ru-RU', symbol: '₽' },
  { code: 'CHF', name: 'Swiss Franc', locale: 'de-CH', symbol: 'CHF' },
  { code: 'SEK', name: 'Swedish Krona', locale: 'sv-SE', symbol: 'kr' },
  { code: 'PLN', name: 'Polish Zloty', locale: 'pl-PL', symbol: 'zł' },
  { code: 'CAD', name: 'Canadian Dollar', locale: 'en-CA', symbol: 'CA$' },
  { code: 'AUD', name: 'Australian Dollar', locale: 'en-AU', symbol: 'A$' },
  { code: 'SGD', name: 'Singapore Dollar', locale: 'en-SG', symbol: 'S$' },
  { code: 'KRW', name: 'South Korean Won', locale: 'ko-KR', symbol: '₩' },
  { code: 'TRY', name: 'Turkish Lira', locale: 'tr-TR', symbol: '₺' },
  { code: 'BRL', name: 'Brazilian Real', locale: 'pt-BR', symbol: 'R$' },
  { code: 'ZAR', name: 'South African Rand', locale: 'en-ZA', symbol: 'R' },
];
