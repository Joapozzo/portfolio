import type { Locale } from '@/content/schemas';

/** "2025-03" → "marzo de 2025"; "2022" → "2022". */
export function formatPartialDate(value: string, locale: Locale): string {
  const [year, month] = value.split('-').map(Number);
  if (!year || !month) return value;
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-AR' : 'en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1)));
}
