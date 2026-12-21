# Portfolio de Joaquín Pozzo

Sitio estático hecho con [Astro](https://astro.build), Tailwind CSS y TypeScript. Sin framework de cliente: el único JavaScript propio es el del cambio de tema y el motor de scroll.

## Desarrollo

Requiere Node 22 y pnpm.

```sh
pnpm install
pnpm dev                                    # http://localhost:4321
SITE_URL=http://localhost:4321 pnpm build   # genera dist/
pnpm preview
```

| Comando          | Qué hace                                                           |
| ---------------- | ------------------------------------------------------------------ |
| `pnpm lint`      | ESLint                                                             |
| `pnpm typecheck` | Tipos y plantillas de Astro                                        |
| `pnpm test`      | Tests unitarios y validación del contenido                         |
| `pnpm test:e2e`  | Playwright sobre el sitio compilado, con axe                       |
| `pnpm og`        | Regenera `public/og.png`, la imagen que se ve al compartir el link |

## Editar el contenido

Todos los textos y datos están en `src/content/*.json`. No hace falta tocar componentes.

- **Sumar un proyecto:** agregá una entrada en `projects.json` y sus capturas en `src/assets/projects/<slug>/`. Aparece en la home y se genera `/proyectos/<slug>/`. El orden del archivo es el orden en pantalla.
- **Destacarlo como caso:** `featured: true` y una `tagline` corta.
- **Profundizar un caso:** completá `caseStudy` (`problem`, `contribution`, `approach`, `result`). Lo que no está no se muestra.
- **Textos de interfaz** (botones, títulos de sección): `src/i18n/ui.ts`.

El build falla si un dato no cumple su esquema (`src/content/schemas.ts`), si falta una imagen o si un proyecto apunta a un skill que no existe.

## Animaciones

`src/lib/motion.ts` escribe en cada escena una variable `--p` (0 a 1) según el scroll, y `src/styles/scenes.css` la traduce en movimiento. La coreografía de cada proyecto se elige con `scene` en `projects.json`: `spin`, `lid`, `fan`, `track` o `iso`. Con `prefers-reduced-motion` o sin JavaScript se ve la pose final.

Las capturas van en `screens` (`mac`, `ipad`, `iphone`). Una sola captura larga de la página completa da el mejor recorrido. Los logos y los íconos son SVG de un color: `src/assets/logos/<slug>.svg` y `src/assets/icons/<id>.svg`.

## Dominio

Se resuelve en `src/lib/site-url.ts`: `url` de `src/content/site.json`, después la variable `SITE_URL` y por último el dominio que asigna Vercel. Con un dominio propio, alcanza con completar `url`.

## Publicar en inglés

Completá `en` en todos los textos de `src/content`, sumá el diccionario `en` en `src/i18n/ui.ts` y agregá `"en"` a `locales` en `site.json`. Recién ahí se generan `/en/`, `hreflang` y el selector. Si falta una traducción, el build falla.

## Deploy

Vercel. El deploy automático está apagado en `vercel.json` (`git.deploymentEnabled`).
