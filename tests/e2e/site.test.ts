import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

interface ProjectJson {
  slug: string;
  title: string;
  featured: boolean;
}

const projects: ProjectJson[] = JSON.parse(readFileSync('src/content/projects.json', 'utf8'));
const pages = ['/', '/proyectos/altiplano/', '/proyectos/ducco/', '/404/'];

test('la home presenta a Joaquín y muestra cada proyecto una vez', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Joaquín Pozzo | Frontend Developer');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Frontend Developer');

  const featured = projects.filter((project) => project.featured);
  await expect(page.locator('#proyectos article')).toHaveCount(featured.length);
  await expect(page.locator('a[data-scene="view"]')).toHaveCount(projects.length - featured.length);
  for (const { slug } of projects) {
    await expect(page.locator(`main a[href="/proyectos/${slug}/"]`).first()).toBeAttached();
  }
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
    for (const path of ['/', ...projects.map(({ slug }) => `/proyectos/${slug}/`)]) {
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

test('las escenas avanzan con el scroll', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('#proyectos .scene').first();
  const progress = () => scene.evaluate((el) => Number(el.style.getPropertyValue('--p')));

  await expect.poll(progress).toBe(0);
  await scene.evaluate((el) =>
    window.scrollTo({
      top: el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight,
      behavior: 'instant',
    })
  );
  await expect.poll(progress).toBe(1);
  await expect(scene.getByRole('link', { name: 'Ver proyecto' })).toBeInViewport();
});

test('un link de una escena se ve al recibir foco con el teclado', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('#proyectos .scene').first();
  await page.getByRole('link', { name: 'Contactame' }).focus();
  await page.keyboard.press('Tab');
  await expect(scene.getByRole('link', { name: 'Ver proyecto' })).toBeFocused();
  await expect(scene.locator('.scene-info')).toHaveCSS('opacity', '1');
});

test('con movimiento reducido no hay escenas fijas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/motion/);
  await expect(page.locator('.scene-info').first()).toHaveCSS('opacity', '1');
});
