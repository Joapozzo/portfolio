import { describe, expect, it } from 'vitest';
import { getDictionary, localizePath, translate } from '@/i18n';
import { formatPartialDate } from '@/lib/dates';
import { clampProgress, sceneRange } from '@/lib/motion';
import { resolveSiteUrl } from '@/lib/site-url';

describe('resolveSiteUrl', () => {
  it('prioriza site.json, después SITE_URL y después Vercel', () => {
    const env = { SITE_URL: 'https://b.com', VERCEL_PROJECT_PRODUCTION_URL: 'c.vercel.app' };
    expect(resolveSiteUrl('https://a.com', env)).toBe('https://a.com');
    expect(resolveSiteUrl(null, env)).toBe('https://b.com');
    expect(resolveSiteUrl(null, { ...env, SITE_URL: undefined })).toBe('https://c.vercel.app');
  });

  it('falla si no hay dominio', () => {
    expect(() => resolveSiteUrl(null, {})).toThrow('Falta el dominio');
  });
});

describe('formatPartialDate', () => {
  it('formatea año y mes sin correrse por la zona horaria', () => {
    expect(formatPartialDate('2025-05', 'es')).toBe('mayo de 2025');
    expect(formatPartialDate('2022', 'es')).toBe('2022');
  });
});

describe('i18n', () => {
  it('falla ante una traducción o un diccionario faltante', () => {
    expect(translate({ es: 'Hola' }, 'es')).toBe('Hola');
    expect(() => translate({ es: 'Hola' }, 'en')).toThrow('Falta la traducción');
    expect(() => getDictionary('en')).toThrow('Falta el diccionario');
  });

  it('solo agrega prefijo a los idiomas secundarios', () => {
    expect(localizePath('/#contacto', 'es', 'es')).toBe('/#contacto');
    expect(localizePath('/proyectos/ucfa/', 'en', 'es')).toBe('/en/proyectos/ucfa/');
  });
});

describe('progreso de escenas', () => {
  it('una escena fija avanza mientras ocupa la pantalla', () => {
    const { start, distance } = sceneRange('sticky', 1000, 3000, 800);
    expect(clampProgress(1000, start, distance)).toBe(0);
    expect(clampProgress(3200, start, distance)).toBe(1);
  });

  it('nunca sale de 0 a 1, aunque la escena no tenga recorrido', () => {
    expect(clampProgress(-50, 0, 100)).toBe(0);
    expect(clampProgress(500, 0, 100)).toBe(1);
    expect(clampProgress(0, 0, 0)).toBe(1);
  });
});
