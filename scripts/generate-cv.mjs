/**
 * Genera public/cv-joaquin-pozzo-{es,en}.pdf. Correr `pnpm cv` si cambian cv.json, el perfil, la
 * experiencia, la educación o los proyectos. Una sola columna y texto real, para que lo lean los filtros de CV.
 */
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url));
const json = async (name) => JSON.parse(await read(`src/content/${name}.json`));

const [[profile], jobs, education, sites, cv] = await Promise.all(
  ['profile', 'experience', 'education', 'projects', 'cv'].map(json)
);
const font = (
  await read(
    'node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2'
  )
).toString('base64');

const site = 'https://portfolio-pozzo.vercel.app';
const labels = {
  es: {
    title: 'CV',
    profile: 'Perfil',
    experience: 'Experiencia',
    projects: 'Proyectos',
    skills: 'Habilidades',
    education: 'Formación e idiomas',
    present: 'actualidad',
    and: 'y',
  },
  en: {
    title: 'Résumé',
    profile: 'Profile',
    experience: 'Experience',
    projects: 'Projects',
    skills: 'Skills',
    education: 'Education and languages',
    present: 'present',
    and: 'and',
  },
};

const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const plain = (url) => url.replace(/^(https?:\/\/(www\.)?|mailto:)/, '').replace(/\/$/, '');
const link = (url) => `<a href="${url}">${plain(url)}</a>`;
const list = (items) => `<ul>${items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`;

function formatDate(value, locale) {
  const [year, month] = value.split('-').map(Number);
  if (!month) return value;
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-AR' : 'en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1)));
}

function render(locale) {
  const ui = labels[locale];
  const t = (value) => value[locale];
  const href = (id) => profile.socials.find((social) => social.id === id).href;
  const phone = href('whatsapp').replace(/.*wa\.me\/54(\d{3})(\d{3})(\d{4})$/, '+54 $1 $2-$3');
  const period = ({ startDate, endDate }) =>
    [startDate, endDate]
      .filter((date) => date !== undefined)
      .map((date) => (date === null ? ui.present : formatDate(date, locale)))
      .join(' – ');

  const experience = jobs
    .filter((job) => job.startDate)
    .map(
      (job) => `<article>
      <h3>${escape(job.company)} <span>${escape(t(job.title))}</span></h3>
      <p class="meta">${escape(t(job.employmentLabel))}, ${period(job)}</p>
      ${list(job.highlights.map(t))}
    </article>`
    );
  const projects = cv.projects.map(({ slugs, stack, highlights }) => {
    const items = slugs.map((slug) => sites.find((site) => site.slug === slug));
    return `<article>
      <h3>${escape(items.map(({ title }) => title).join(` ${ui.and} `))}</h3>
      <p class="meta">${link(items[0].demoUrl)}. ${escape(stack)}</p>
      ${list(highlights.map(t))}
    </article>`;
  });
  const skills = cv.skills.map(
    ({ label, items }) => `<p><b>${escape(t(label))}:</b> ${escape(items)}</p>`
  );
  const studies = education.map((item) => {
    const dates = period(item);
    return `<p><b>${escape(t(item.title))}</b>, ${escape(item.institution)}${dates && `, ${dates}`}</p>`;
  });
  const languages = profile.languages.map(
    ({ name, level }) => `<b>${t(name)}:</b> ${t(level).toLowerCase()}`
  );
  const section = (title, body) => `<section><h2>${title}</h2>${[body].flat().join('')}</section>`;

  return `<!doctype html>
<html lang="${locale}">
<title>${profile.name}. ${ui.title}</title>
<style>
  @font-face { font-family: Instrument; src: url(data:font/woff2;base64,${font}); font-weight: 400 700; }
  @page { size: A4; margin: 10mm 15mm; }
  * { box-sizing: border-box; margin: 0; }
  body { color: #121212; font: 9.2pt/1.36 Instrument; text-rendering: geometricPrecision; word-spacing: 0.04em; }
  h1 { font-size: 27pt; font-weight: 500; letter-spacing: -0.045em; line-height: 1; }
  .role { margin-top: 5pt; color: #d0112b; font-size: 13pt; font-weight: 600; }
  .contact { margin-top: 6pt; }
  a { color: inherit; }
  section { margin-top: 8pt; padding-top: 6pt; border-top: 1pt solid #121212; }
  h2 { margin-bottom: 3pt; font-size: 12.5pt; font-weight: 600; letter-spacing: -0.02em; break-after: avoid; }
  article { break-inside: avoid; }
  article + article { margin-top: 5pt; }
  h3 { font-size: 10.4pt; font-weight: 600; }
  h3 span { font-weight: 400; }
  .meta { color: #55524d; }
  ul { margin-top: 2pt; padding-left: 11pt; }
  li::marker { color: #d0112b; }
</style>
<header>
  <h1>${profile.name}</h1>
  <p class="role">${t(profile.role)}</p>
  <p class="contact">${t(profile.location)} | ${phone} | ${link(href('email'))}<br>
  ${link(locale === 'es' ? site : `${site}/en`)} | ${link(href('linkedin'))} | ${link(href('github'))}</p>
</header>
${section(ui.profile, `<p>${escape(t(cv.summary))}</p>`)}
${section(ui.experience, experience)}
${section(ui.projects, projects)}
${section(ui.skills, skills)}
${section(ui.education, [...studies, `<p>${languages.join('. ')}.</p>`])}
</html>`;
}

const browser = await chromium.launch();
const page = await browser.newPage();
for (const locale of Object.keys(labels)) {
  await page.setContent(render(locale));
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: `public/cv-joaquin-pozzo-${locale}.pdf`,
    preferCSSPageSize: true,
    tagged: true,
  });
}
await browser.close();
