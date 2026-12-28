import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

interface ProjectJson {
  slug: string;
  title: string;
  featured: boolean;
}

const projects: ProjectJson[] = JSON.parse(readFileSync('src/content/projects.json', 'utf8'));
const pages = [
  '/',
  '/proyectos/altiplano/',
  '/proyectos/ducco/',
  '/en/',
  '/en/proyectos/copa-relampago/',
  '/proyectos/maxshop/',
  '/proyectos/mate-mas-2/',
  '/404/',
];

test('la home presenta a Joaquín y muestra cada proyecto una vez', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Joaquín Pozzo | Frontend Developer');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Joaquín Pozzo');
  await expect(page.locator('.hero').getByText('Frontend Developer')).toBeVisible();

  const featured = projects.filter((project) => project.featured);
  await expect(page.locator('#proyectos article')).toHaveCount(featured.length);
  await expect(page.locator('a[data-scene="view"]')).toHaveCount(projects.length - featured.length);
  for (const { slug } of projects) {
    await expect(page.locator(`main a[href="/proyectos/${slug}/"]`).first()).toBeAttached();
  }
});

test('el navbar comparte los límites laterales con la página', async ({ page }) => {
  for (const width of [390, 1440, 1840, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const edges = await page.evaluate(() => {
      const content = (selector: string) => {
        const element = document.querySelector(selector)!;
        const { left, right } = element.getBoundingClientRect();
        const { paddingLeft, paddingRight } = getComputedStyle(element);
        return [left + parseFloat(paddingLeft), right - parseFloat(paddingRight)];
      };
      return {
        hero: content('.hero-pin'),
        header: content('.site-header > div'),
        experience: content('#experiencia'),
        contact: content('#contacto > div'),
      };
    });
    expect(edges.header, `navbar a ${width} px`).toEqual(edges.hero);
    expect(edges.experience, `experiencia a ${width} px`).toEqual(edges.hero);
    expect(edges.contact, `contacto a ${width} px`).toEqual(edges.hero);
  }
});

test('el logo se contrae a las iniciales y se abre con el foco', async ({ page }) => {
  await page.goto('/');
  const logo = page.getByRole('banner').getByRole('link', { name: 'Joaquín Pozzo' });
  const width = async () => (await logo.locator('.monogram').boundingBox())!.width;
  await expect.poll(width).toBeLessThan(60);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(logo).toBeFocused();
  await expect.poll(width).toBeGreaterThan(120);
});

test('la carga lleva el logo al navbar y no se repite al navegar', async ({ page }) => {
  const root = page.locator('html');
  for (const width of [390, 1840]) {
    await page.setViewportSize({ width, height: 860 });
    await page.goto('/');
    await expect(root).toHaveClass(/intro-on/);
    // Con la secuencia frenada justo antes del final, las dos marcas tienen que coincidir.
    const offset = await page.evaluate(() => {
      for (const animation of document.getAnimations()) {
        animation.pause();
        animation.currentTime = 2180;
      }
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const from = box('.intro-mark .monogram');
      const to = box('.monogram-link .monogram');
      return Math.max(
        Math.abs(from.left - to.left),
        Math.abs(from.right - to.right),
        Math.abs(from.top - to.top)
      );
    });
    expect(offset, `a ${width} px`).toBeLessThan(1);
  }

  await page.reload();
  await expect(root).toHaveClass(/intro-on/);
  await expect(page.locator('.intro')).toBeHidden();
  await page.getByRole('banner').getByRole('link', { name: 'Contacto' }).click();
  await page.goto('/proyectos/ucfa/', { referer: new URL('/', page.url()).href });
  await expect(root).not.toHaveClass(/intro-on/);
});

for (const { slug, title } of projects) {
  test(`detalle de ${slug}`, async ({ page }) => {
    const response = await page.goto(`/proyectos/${slug}/`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.getByRole('link', { name: 'Ver sitio' })).toBeVisible();

    const og = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect((await page.request.get(new URL(og ?? '').pathname)).status()).toBe(200);
  });
}

test('los links internos funcionan', async ({ page }) => {
  await page.goto('/');
  const hrefs = await page
    .locator('a[href^="/"], a[href^="#"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));

  for (const href of new Set(hrefs)) {
    const [path, hash] = href.split('#');
    if (path) expect((await page.request.get(path)).status(), href).toBe(200);
    if (hash) await expect(page.locator(`[id="${hash}"]`), href).toHaveCount(1);
  }
});

test('no hay desborde horizontal', async ({ page }) => {
  for (const width of [320, 390, 834, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const details = projects.map(({ slug }) => `/proyectos/${slug}/`);
    for (const path of ['/', '/en/', ...details]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `${path} a ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`sin errores de accesibilidad en ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    for (const path of pages) {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations, path).toEqual([]);
    }
  });
}

test('el tema elegido se mantiene al navegar', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Cambiar entre tema claro y oscuro' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.goto('/proyectos/ucfa/');
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('se puede saltar al contenido con el teclado', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#contenido')).toBeFocused();
});

test('las tarjetas se apilan y avanzan con el scroll', async ({ page }) => {
  await page.goto('/');
  const layer = page.locator('#proyectos .layer').first();
  const progress = () => layer.evaluate((el) => Number(el.style.getPropertyValue('--p')));
  const scrollTo = (screens: number) =>
    layer.evaluate(
      (el, value) =>
        window.scrollTo({
          top: el.getBoundingClientRect().top + window.scrollY + value * window.innerHeight,
          behavior: 'instant',
        }),
      screens
    );

  await expect.poll(progress).toBeLessThan(0.05);
  await scrollTo(0.3);
  await expect.poll(progress).toBeGreaterThan(0.45);
  await expect(layer.getByRole('link', { name: 'Ver proyecto' })).toBeInViewport();
  await scrollTo(1.6);
  await expect.poll(progress).toBe(1);
  await expect(page.locator('.sheet').nth(1)).toBeInViewport({ ratio: 0.9 });
});

test('en las tarjetas los dispositivos nunca tocan el texto', async ({ page }) => {
  const sizes = [
    [360, 740],
    [390, 844],
    [700, 620],
    [700, 900],
    [834, 1112],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ];
  for (const [width = 0, height = 0] of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto('/en/');
    const failures = await page.evaluate(async () => {
      const failed: string[] = [];
      for (const layer of document.querySelectorAll<HTMLElement>('.layer')) {
        const sheet = layer.querySelector('.sheet')!;
        const parts = [...layer.querySelectorAll('.sheet-text > *')];
        const top = layer.getBoundingClientRect().top + window.scrollY;
        for (const screens of [0, 0.3, 0.6]) {
          window.scrollTo({ top: top + (1 + screens) * window.innerHeight, behavior: 'instant' });
          layer.style.setProperty('--p', String((1 + screens) / 2.6));
          for (const device of layer.querySelectorAll('.screen')) {
            const d = device.getBoundingClientRect();
            for (const part of parts) {
              const r = part.getBoundingClientRect();
              if (r.height === 0) continue;
              const apart =
                d.right <= r.left || d.left >= r.right || d.bottom <= r.top || d.top >= r.bottom;
              if (!apart)
                failed.push(`${layer.querySelector('h3')?.textContent} ${part.className}`);
              if (r.bottom > sheet.getBoundingClientRect().bottom)
                failed.push(`corte ${part.className}`);
            }
          }
        }
      }
      return [...new Set(failed)];
    });
    expect(failures, `${width}x${height}`).toEqual([]);
  }
});

test('se puede cambiar de idioma sin perder la página', async ({ page }) => {
  await page.goto('/proyectos/copa-relampago/');
  await page.getByRole('link', { name: 'View in English' }).click();
  await expect(page).toHaveURL('/en/proyectos/copa-relampago/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('link', { name: 'Visit site' })).toBeVisible();
  await page.getByRole('link', { name: 'Ver en español' }).click();
  await expect(page).toHaveURL('/proyectos/copa-relampago/');
});

test('un link de una tarjeta queda al frente al recibir foco con el teclado', async ({ page }) => {
  await page.goto('/');
  const sheets = page.locator('.sheet');
  await sheets.first().getByRole('link', { name: 'Ver sitio' }).focus();
  await page.keyboard.press('Tab');
  const link = sheets.nth(1).getByRole('link', { name: 'Ver proyecto' }).first();
  await expect(link).toBeFocused();
  await expect(async () => {
    const onTop = await link.evaluate((el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(left + width / 2, top + height / 2));
    });
    expect(onTop).toBe(true);
  }).toPass();
});

test('con movimiento reducido no hay tarjetas fijas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/motion/);
  await expect(page.locator('.sheet').first()).toHaveCSS('position', 'static');
});
