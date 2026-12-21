import type { I18nString, Locale } from '@/content/schemas';
import { ui, type Dictionary } from './ui';

export function getDictionary(locale: Locale): Dictionary {
  const dictionary = ui[locale];
  if (!dictionary) throw new Error(`Falta el diccionario "${locale}" en src/i18n/ui.ts`);
  return dictionary;
}

/** Falla si falta la traducción: nunca se publica una página con idiomas mezclados. */
export function translate(value: I18nString, locale: Locale): string {
  const text = value[locale];
  if (!text) throw new Error(`Falta la traducción "${locale}" de: "${value.es}"`);
  return text;
}

/** El idioma por defecto va en la raíz; el resto, con prefijo. */
export function localizePath(path: string, locale: Locale, defaultLocale: Locale): string {
  return locale === defaultLocale ? path : `/${locale}${path}`;
}
