import type { I18nString, Locale } from '@/content/schemas';
import { getDictionary, localizePath, translate } from '@/i18n';
import { site } from './content';

/** Un path por idioma publicado, para las rutas `[...locale]`. */
export const localePaths = site.locales.map((locale) => ({
  params: { locale: locale === site.defaultLocale ? undefined : locale },
  props: { locale },
}));

/** Helpers de texto y rutas atados a un idioma. */
export function useLocale(locale: Locale) {
  return {
    ui: getDictionary(locale),
    t: (value: I18nString) => translate(value, locale),
    path: (path: string) => localizePath(path, locale, site.defaultLocale),
  };
}

/** PDF que genera `pnpm cv`. */
export const cvPath = (locale: Locale) => `/cv-joaquin-pozzo-${locale}.pdf`;
