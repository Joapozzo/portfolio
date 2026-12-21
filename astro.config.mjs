// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import site from './src/content/site.json' with { type: 'json' };
import { resolveSiteUrl } from './src/lib/site-url.ts';

const isBuild = process.argv.includes('build');

export default defineConfig({
  site: isBuild ? resolveSiteUrl(site.url, process.env) : 'http://localhost:4321',
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
