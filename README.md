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
| `pnpm cv`        | Regenera los CV en PDF de `public/` desde `cv.json`                |

## Editar el contenido

Todos los textos y datos están en `src/content/*.json`. No hace falta tocar componentes.

- **Sumar un proyecto:** agregá una entrada en `projects.json` y sus capturas en `src/assets/projects/<slug>/`. Aparece en la home y se genera `/proyectos/<slug>/`. El orden del archivo es el orden en pantalla.
- **Destacarlo como caso:** `featured: true` y una `tagline` corta. Dos destacados seguidos con el mismo `pair` comparten una tarjeta.
- **Contar un proyecto:** la historia va en `cases/<slug>.json`, en capítulos. Cada capítulo puede sumar un gráfico: `flow` (pasos), `layers` (grupos), `matrix` (tabla de sí o no), `schedule`, `bars`, `parts` o `image`.
- **CV:** fechas, puestos, tareas y formación salen de los mismos archivos que el sitio. En `cv.json` están solo el perfil, los proyectos elegidos y las habilidades. Después de editar, correr `pnpm cv`.
- **Datos grandes:** `facts` en `projects.json`, hasta tres.
- **Textos de interfaz** (botones, títulos de sección): `src/i18n/ui.ts`.

El build falla si un dato no cumple su esquema (`src/content/schemas.ts`), si falta una imagen o si un proyecto apunta a un skill que no existe.

## Animaciones

`src/lib/motion.ts` escribe en cada escena una variable `--p` (0 a 1) según el scroll, y `src/styles/scenes.css` la traduce en movimiento. Los casos destacados son tarjetas que se apilan: `--hold` define cuánto dura cada una. La composición de dispositivos se elige con `scene` en `projects.json`: `desk`, `hand`, `trio`, `studio` o `lead`. Con `prefers-reduced-motion` o sin JavaScript se ven las tarjetas una debajo de la otra.

Los dispositivos son renders 3D (`src/assets/devices`). `devices.json` guarda la posición de cada pantalla para montar la captura con la misma perspectiva.

Las capturas van en `screens` (`mac`, `ipad`, `iphone`). Una sola captura larga de la página completa da el mejor recorrido. Los logos y los íconos son SVG de un color: `src/assets/logos/<slug>.svg` y `src/assets/icons/<id>.svg`.

## Dominio

Se resuelve en `src/lib/site-url.ts`: `url` de `src/content/site.json`, después la variable `SITE_URL` y por último el dominio que asigna Vercel. Con un dominio propio, alcanza con completar `url`.

## Idiomas

Español en la raíz e inglés en `/en/`. Cada texto lleva `es` y `en`: si falta una traducción, el build falla. Los textos de interfaz están en `src/i18n/ui.ts` y los idiomas publicados, en `locales` de `site.json`.

## Deploy

Vercel. El deploy automático está apagado en `vercel.json` (`git.deploymentEnabled`).
