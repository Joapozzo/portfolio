import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  createCaseSchema,
  createProfileSchema,
  createProjectSchema,
  educationSchema,
  experienceSchema,
  siteSchema,
  skillSchema,
} from '@/content/schemas';
import { findRelationErrors } from '@/lib/relations';

const dir = resolve(import.meta.dirname, '../../src/content');
const read = (name: string) => JSON.parse(readFileSync(resolve(dir, `${name}.json`), 'utf8'));

/** Igual que `image()` de Astro: falla si el archivo no existe. */
const image = z.string().refine((path) => existsSync(resolve(dir, path)), 'La imagen no existe');
const projectSchema = createProjectSchema(image);

const projects = z.array(projectSchema).parse(read('projects'));
const skills = z.array(skillSchema).parse(read('skills'));
const experience = z.array(experienceSchema).parse(read('experience'));

describe('contenido publicado', () => {
  it('cumple los esquemas', () => {
    expect(() => siteSchema.parse(read('site'))).not.toThrow();
    expect(() => z.array(createProfileSchema(image)).parse(read('profile'))).not.toThrow();
    expect(() => z.array(educationSchema).parse(read('education'))).not.toThrow();
  });

  it('tiene un logo por proyecto y un ícono por skill', () => {
    const assets = resolve(import.meta.dirname, '../../src/assets');
    for (const { slug } of projects)
      expect(existsSync(`${assets}/logos/${slug}.svg`), slug).toBe(true);
    for (const { id } of skills) expect(existsSync(`${assets}/icons/${id}.svg`), id).toBe(true);
  });

  it('tiene una historia válida por proyecto', () => {
    const slugs = readdirSync(resolve(dir, 'cases')).map((file) => file.replace('.json', ''));
    expect(slugs.sort()).toEqual(projects.map(({ slug }) => slug).sort());
    const schema = createCaseSchema(
      z.string().refine((path) => existsSync(resolve(dir, 'cases', path)), 'La imagen no existe')
    );
    for (const slug of slugs) {
      const { chapters } = schema.parse(read(`cases/${slug}`));
      for (const { title, visual } of chapters) {
        if (visual?.type !== 'matrix' && visual?.type !== 'schedule') continue;
        for (const row of visual.rows)
          expect(row.cells, title.es).toHaveLength(visual.columns.length);
      }
    }
  });

  it('no tiene referencias rotas', () => {
    expect(findRelationErrors({ projects, skills, experience })).toEqual([]);
  });

  it('el CV no publica cifras que el sitio no tenga', () => {
    const numbers = (value: string) =>
      value.replace(/(\d)[.,](?=\d{3})/g, '$1').match(/\d+/g) ?? [];
    for (const { slugs, highlights } of read('cv').projects as {
      slugs: string[];
      highlights: { es: string; en: string }[];
    }[]) {
      const source = slugs.map((slug) => {
        const project = projects.find((item) => item.slug === slug);
        expect(project, slug).toBeDefined();
        return JSON.stringify([project, read(`cases/${slug}`)]);
      });
      const known = new Set(numbers(source.join(' ')));
      for (const { es, en } of highlights)
        for (const number of numbers(`${es} ${en}`)) expect(known, es).toContain(number);
    }
  });
});

describe('validación', () => {
  const [project] = projects;
  if (!project) throw new Error('No hay proyectos');

  it('rechaza un destacado sin frase', () => {
    const result = projectSchema.safeParse({ ...project, featured: true, tagline: undefined });
    expect(result.success).toBe(false);
  });

  it('rechaza campos desconocidos, como un porcentaje de progreso', () => {
    expect(projectSchema.safeParse({ ...project, progress: 80 }).success).toBe(false);
  });

  it('detecta skills y proyectos inexistentes y slugs repetidos', () => {
    const errors = findRelationErrors({
      projects: [
        { slug: 'uno', stack: ['cobol'] },
        { slug: 'uno', stack: [] },
      ],
      skills: [{ id: 'react' }],
      experience: [{ id: 'trabajo', projectSlugs: ['dos'] }],
    });
    expect(errors).toHaveLength(3);
  });
});
