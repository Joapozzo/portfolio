import { z } from 'zod';

export const LOCALES = ['es', 'en'] as const;

/** `en` queda vacío hasta tener una traducción aprobada. */
const text = z.strictObject({ es: z.string().min(1), en: z.string().min(1).optional() });
const partialDate = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, 'Usá YYYY o YYYY-MM');
const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'Usá un color hexadecimal de 6 dígitos');

export const siteSchema = z.strictObject({
  /** Dominio público. Con `null` se usa el que asigna Vercel (ver src/lib/site-url.ts). */
  url: z.url().nullable(),
  defaultLocale: z.enum(LOCALES),
  /** Solo los idiomas publicados. Sumar "en" genera /en/ y exige la traducción completa. */
  locales: z.array(z.enum(LOCALES)).min(1),
  titleTemplate: z.string().includes('%s'),
  seo: z.strictObject({ title: text, description: text, ogImage: z.string().startsWith('/') }),
  nav: z.array(z.strictObject({ id: z.string(), label: text, href: z.string().startsWith('/') })),
});

export const experienceSchema = z.strictObject({
  id: z.string(),
  title: text,
  company: z.string(),
  companyUrl: z.url().optional(),
  employmentLabel: text,
  startDate: partialDate,
  /** null = actualidad */
  endDate: partialDate.nullable(),
  highlights: z.array(text),
  /** Única relación entre proyectos y puestos. */
  projectSlugs: z.array(z.string()),
});

export const educationSchema = z.strictObject({
  id: z.string(),
  title: text,
  institution: z.string(),
  startDate: partialDate.optional(),
  endDate: partialDate.optional(),
  highlights: z.array(text).optional(),
});

export const skillSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  group: z.enum(['frontend', 'languages', 'backend', 'data', 'cloud', 'design', 'workflow', 'ai']),
  featured: z.boolean().optional(),
});

/**
 * Los esquemas con imágenes reciben el tipo de imagen: Astro pasa `image()`, que resuelve el
 * archivo, y los tests pasan un string.
 */
export const createProfileSchema = <Image extends z.ZodType>(image: Image) =>
  z.strictObject({
    id: z.literal('main'),
    name: z.string(),
    role: text,
    location: text,
    availability: z.strictObject({ active: z.boolean(), label: text, href: z.url() }),
    hero: text,
    about: z.array(text).min(1),
    languages: z.array(z.strictObject({ name: text, level: text })),
    photos: z.strictObject({ avatar: image, about: image }),
    socials: z.array(
      z.strictObject({
        id: z.enum(['email', 'linkedin', 'github', 'whatsapp']),
        label: text,
        href: z.url(),
      })
    ),
  });

export const createProjectSchema = <Image extends z.ZodType>(image: Image) =>
  z
    .strictObject({
      slug: z.string().regex(/^[a-z0-9-]+$/),
      title: z.string(),
      description: text,
      category: z.enum(['apps', 'ecommerce', 'sitios-corporativos', 'landing']),
      role: z.enum(['fullstack', 'frontend']),
      /** true = caso destacado en la home. Requiere `tone` e `images.mobile`. */
      featured: z.boolean(),
      /** Color propio del caso. */
      tone: z.strictObject({ background: color, foreground: color }).optional(),
      demoUrl: z.url(),
      /** Si está presente, se muestra. Solo repos públicos. */
      repoUrl: z.url().optional(),
      collaboration: z.boolean().optional(),
      images: z.strictObject({
        desktop: image,
        mobile: image.optional(),
        extra: z.array(image).optional(),
      }),
      /** ids de skills.json */
      stack: z.array(z.string()).min(1),
      /** Qué incluye el producto. */
      highlights: z.array(text).optional(),
      /** Cada campo se renderiza solo si existe. */
      caseStudy: z
        .strictObject({
          problem: text.optional(),
          contribution: text.optional(),
          approach: text.optional(),
          result: text.optional(),
        })
        .optional(),
      note: text.optional(),
    })
    .refine((p) => !p.featured || (p.tone && p.images.mobile), {
      message: 'Un caso destacado necesita `tone` e `images.mobile`',
    });

export type Locale = (typeof LOCALES)[number];
export type I18nString = z.infer<typeof text>;
export type SiteConfig = z.infer<typeof siteSchema>;
