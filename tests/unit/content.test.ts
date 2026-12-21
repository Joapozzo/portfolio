import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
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

  it('no tiene referencias rotas', () => {
    expect(findRelationErrors({ projects, skills, experience })).toEqual([]);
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
