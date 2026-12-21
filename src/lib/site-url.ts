/**
 * Resuelve el dominio público, en este orden: el de site.json, SITE_URL (CI y builds locales) y el
 * que Vercel asigna al proyecto. Sin ninguno, el build falla: canonical, sitemap y Open Graph
 * necesitan una URL absoluta real.
 */
export function resolveSiteUrl(
  configured: string | null,
  env: Record<string, string | undefined>
): string {
  if (configured) return configured;
  if (env.SITE_URL) return env.SITE_URL;
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;

  throw new Error('Falta el dominio: completá "url" en src/content/site.json o definí SITE_URL.');
}
