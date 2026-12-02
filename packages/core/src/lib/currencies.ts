import type { MessageKey } from '../i18n';

/**
 * Currencies to choose from in Settings. Changing it relabels amounts; nothing is converted.
 * `description` is a message key: show it with `t(c.description)`.
 */
export const CURRENCIES: { value: string; label: string; description: MessageKey }[] = [
  { value: 'RSD', label: 'RSD', description: 'settings.currencyName.RSD' },
  { value: 'EUR', label: 'EUR', description: 'settings.currencyName.EUR' },
  { value: 'USD', label: 'USD', description: 'settings.currencyName.USD' },
  { value: 'GBP', label: 'GBP', description: 'settings.currencyName.GBP' },
  { value: 'CHF', label: 'CHF', description: 'settings.currencyName.CHF' },
  { value: 'BAM', label: 'BAM', description: 'settings.currencyName.BAM' },
  { value: 'HUF', label: 'HUF', description: 'settings.currencyName.HUF' },
  { value: 'MKD', label: 'MKD', description: 'settings.currencyName.MKD' },
];
