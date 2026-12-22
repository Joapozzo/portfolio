/**
 * Motor de scroll. Escribe en cada `[data-scene]` una variable `--p` de 0 a 1 y el resto lo resuelve
 * el CSS. Tipos de escena:
 * - sticky: avanza mientras la escena está fija en pantalla.
 * - stack: tarjeta de la pila. Avanza desde que asoma por abajo hasta que se despega.
 * - view: avanza desde que el elemento entra por abajo hasta que sale por arriba.
 * - enter: avanza durante la entrada y queda en 1.
 */
interface Scene {
  element: HTMLElement;
  start: number;
  distance: number;
  progress: number;
}

/** Cuanto más alto, más pegado al scroll. Más bajo, más inercia. */
const RESPONSE = 10;

export function clampProgress(scroll: number, start: number, distance: number): number {
  if (distance <= 0) return 1;
  return Math.min(1, Math.max(0, (scroll - start) / distance));
}

export function sceneRange(
  kind: string | undefined,
  top: number,
  height: number,
  viewport: number
) {
  if (kind === 'sticky') return { start: top, distance: height - viewport };
  if (kind === 'stack') return { start: top - viewport, distance: height };
  if (kind === 'enter') return { start: top - viewport, distance: viewport * 0.55 };
  return { start: top - viewport, distance: height + viewport };
}

export function startMotion(): void {
  const root = document.documentElement;
  if (!root.classList.contains('motion')) return;

  const scenes: Scene[] = [...document.querySelectorAll<HTMLElement>('[data-scene]')].map(
    (element) => ({ element, start: 0, distance: 1, progress: -1 })
  );
  const header = document.querySelector<HTMLElement>('[data-header]');
  let frame = 0;
  let last = 0;
  let lastScroll = window.scrollY;

  function measure() {
    for (const scene of scenes) {
      // offsetTop ignora los transforms, así la medida no depende de la animación.
      let top = 0;
      let node: HTMLElement | null = scene.element;
      while (node) {
        top += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      const { offsetHeight, dataset } = scene.element;
      Object.assign(scene, sceneRange(dataset.scene, top, offsetHeight, window.innerHeight));
    }
    request();
  }

  function render(time: number) {
    frame = 0;
    const elapsed = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
    last = time;
    const ease = 1 - Math.exp(-RESPONSE * elapsed);
    let moving = false;

    for (const scene of scenes) {
      const target = clampProgress(window.scrollY, scene.start, scene.distance);
      if (target === scene.progress) continue;
      const first = scene.progress < 0;
      const next = first ? target : scene.progress + (target - scene.progress) * ease;
      const settled = Math.abs(target - next) < 0.0005;
      scene.progress = settled ? target : next;
      moving ||= !settled;
      scene.element.style.setProperty('--p', scene.progress.toFixed(4));
    }

    if (moving) request();
    else last = 0;
  }

  function request() {
    frame ||= requestAnimationFrame(render);
  }

  window.addEventListener(
    'scroll',
    () => {
      const delta = window.scrollY - lastScroll;
      if (header && Math.abs(delta) > 4) {
        header.toggleAttribute('data-hidden', delta > 0 && window.scrollY > 120);
        lastScroll = window.scrollY;
      }
      request();
    },
    { passive: true }
  );
  new ResizeObserver(measure).observe(document.body);
  window.addEventListener('resize', measure);

  // Los links de una tarjeta pueden estar tapados por la siguiente: con foco, se la trae al frente.
  document.addEventListener('focusin', (event) => {
    const element = (event.target as Element).closest<HTMLElement>('.layer');
    const scene = scenes.find((item) => item.element === element);
    if (!scene || !(event.target as Element).matches(':focus-visible')) return;
    window.scrollTo({ top: scene.start + window.innerHeight, behavior: 'instant' });
  });

  measure();
}
