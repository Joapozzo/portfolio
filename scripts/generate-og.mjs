/**
 * Genera public/og.png (1200×630) desde los datos del sitio. Correr `pnpm og` si cambian el nombre,
 * el rol o los casos destacados.
 */
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url));
const json = async (name) => JSON.parse(await read(`src/content/${name}.json`));
const dataUri = async (path, type) =>
  `data:${type};base64,${(await read(path)).toString('base64')}`;

const [profile] = await json('profile');
const cases = (await json('projects')).filter((project) => project.featured);
const font = await dataUri(
  'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2',
  'font/woff2'
);
const strips = await Promise.all(
  cases.map(async ({ tone, screens }) => {
    const src = await dataUri(screens.iphone[0].replace('../', 'src/'), 'image/webp');
    return `<div style="background:${tone.background}"><img src="${src}"></div>`;
  })
);

const html = `<!doctype html>
<style>
  @font-face { font-family: Archivo; src: url(${font}); font-weight: 100 900; font-stretch: 62% 125%; }
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; overflow: hidden; background: #fff; color: #121212; font-family: Archivo; }
  h1 { padding: 48px 56px 0; font: 800 118px/0.95 Archivo; font-stretch: 125%; letter-spacing: -0.035em; white-space: nowrap; }
  p { padding: 22px 60px 0; font-size: 46px; font-weight: 600; color: #d0112b; }
  main { position: absolute; inset: 300px 0 0; display: grid; grid-template-columns: repeat(${cases.length}, 1fr); }
  main div { overflow: hidden; padding: 36px 40px 0; }
  img { display: block; width: 100%; }
</style>
<h1>${profile.name}</h1>
<p>${profile.role.es}</p>
<main>${strips.join('')}</main>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'public/og.png' });
await browser.close();
