import { z } from 'zod';

export const LOCALES = ['es', 'en'] as const;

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
  /** Sin fecha, el puesto se muestra sin período y no entra en el CV. */
  startDate: partialDate.optional(),
  /** null = actualidad */
  endDate: partialDate.nullable().optional(),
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
    /** Frase grande que abre «Sobre mí». */
    statement: text,
    about: z.array(text).min(1),
    languages: z.array(z.strictObject({ name: text, level: text })),
    photos: z.strictObject({ about: image }),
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
      /** El logo es un símbolo o unas iniciales: el nombre se escribe al lado. Si no, alcanza con el logo. */
      symbolLogo: z.boolean().optional(),
      description: text,
      category: z.enum(['apps', 'ecommerce', 'sitios-corporativos', 'landing']),
      role: z.enum(['fullstack', 'frontend']),
      /** true = caso destacado en la home. Requiere `tagline`. */
      featured: z.boolean(),
      /** Dos destacados seguidos con el mismo valor comparten una tarjeta, mitad y mitad. */
      pair: z.string().optional(),
      /** Frase corta para la tarjeta de la home. */
      tagline: text.optional(),
      /** Resumen de una o dos oraciones para la tarjeta. */
      summary: text.optional(),
      /** Datos cortos que se muestran grandes. */
      facts: z
        .array(z.strictObject({ value: z.string(), label: text }))
        .max(3)
        .optional(),
      /** Color propio del proyecto. */
      tone: z.strictObject({ background: color, foreground: color }),
      /** Composición de dispositivos (ver Rig.astro y src/styles/scenes.css). */
      scene: z.enum(['desk', 'hand', 'trio', 'studio', 'lead']),
      demoUrl: z.url(),
      /** Si está presente, se muestra. Solo repos públicos. */
      repoUrl: z.url().optional(),
      collaboration: z.boolean().optional(),
      /** Capturas por dispositivo. Si hay varias, se apilan y se recorren al scrollear. */
      screens: z.strictObject({
        mac: z.array(image).min(1),
        ipad: z.array(image).min(1).optional(),
        iphone: z.array(image).min(1).optional(),
      }),
      /** ids de skills.json */
      stack: z.array(z.string()).min(1),
      note: text.optional(),
    })
    .refine((project) => !project.featured || project.tagline, {
      message: 'Un caso destacado necesita `tagline`',
    });

/** Gráficos de un capítulo (ver Visual.astro). */
const createVisualSchema = <Image extends z.ZodType>(image: Image) => {
  const caption = text.optional();
  return z.discriminatedUnion('type', [
    /** Pasos en orden. */
    z.strictObject({
      type: z.literal('flow'),
      steps: z.array(z.strictObject({ title: text, text: text.optional() })).min(2),
      caption,
    }),
    /** Grupos de elementos: capas, módulos o estados. */
    z.strictObject({
      type: z.literal('layers'),
      rows: z.array(z.strictObject({ label: text, items: z.array(text).min(1) })).min(2),
      caption,
    }),
    /** Tabla de sí o no. */
    z.strictObject({
      type: z.literal('matrix'),
      columns: z.array(text).min(2),
      rows: z.array(z.strictObject({ label: text, cells: z.array(z.boolean()) })).min(1),
      caption,
    }),
    z.strictObject({
      type: z.literal('schedule'),
      columns: z.array(text).min(1),
      rows: z.array(z.strictObject({ label: text, cells: z.array(z.string()) })).min(1),
      caption,
    }),
    z.strictObject({
      type: z.literal('bars'),
      items: z.array(z.strictObject({ label: text, value: z.number().positive() })).min(2),
      caption,
    }),
    /** Un texto separado en partes con nombre. */
    z.strictObject({
      type: z.literal('parts'),
      parts: z.array(z.strictObject({ value: z.string(), label: text })).min(2),
      caption,
    }),
    z.strictObject({ type: z.literal('image'), src: image, alt: text, caption }),
  ]);
};

/** Historia de un proyecto: un archivo por slug en src/content/cases. */
export const createCaseSchema = <Image extends z.ZodType>(image: Image) =>
  z.strictObject({
    chapters: z
      .array(
        z.strictObject({
          title: text,
          body: z.array(text).min(1),
          visual: createVisualSchema(image).optional(),
        })
      )
      .min(1),
  });

export type Locale = (typeof LOCALES)[number];
export type I18nString = z.infer<typeof text>;
export type SiteConfig = z.infer<typeof siteSchema>;
