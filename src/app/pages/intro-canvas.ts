import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';

/** "intro" es la portada; "sutil" es el fondo atenuado del resto de las páginas. */
export type CanvasMode = 'intro' | 'sutil';

const SUBTLE_SHARE = 0.4; // fracción de partículas visibles en modo sutil
const SUBTLE_SPEED = 0.4; // fracción de la velocidad en modo sutil
const MODE_TRANSITION = 400; // ms
const MIN_PARTICLES = 35; // para que la red no se vea vacía en móvil
const MAX_PARTICLES = 120;
const AREA_PER_PARTICLE = 11000; // px² de pantalla por cada partícula
const LINK_DISTANCE = 120;
const SUBTLE_LINK_DISTANCE = 180; // con menos partículas, líneas más largas para que haya red
const MOUSE_RADIUS = 140;
const MOUSE_PUSH = 90; // px/s en el centro del puntero
const ARC_DURATION = 300; // ms

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Arc {
  from: Particle;
  to: Particle;
  offsets: number[];
  born: number;
}

interface Network {
  setMode(mode: CanvasMode): void;
  /** Cancela la animación y los listeners. */
  stop(): void;
}

/** Fondo decorativo de la app: red de partículas, con arcos eléctricos en la portada. */
@Component({
  selector: 'app-intro-canvas',
  host: { 'aria-hidden': 'true', '[class.sutil]': "mode() === 'sutil'" },
  template: '<canvas #canvas></canvas>',
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: -1;
      overflow: hidden;
      pointer-events: none;
    }

    /* Resplandor central de la portada, detrás de las partículas. */
    :host::before {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(circle, var(--surface), var(--bg) 70%);
      transition: opacity 400ms;
    }

    canvas {
      display: block;
      position: relative;
      width: 100%;
      height: 100%;
      transition: opacity 400ms;
    }

    :host(.sutil)::before {
      opacity: 0;
    }

    :host(.sutil) canvas {
      opacity: 0.7;
    }

    @media (prefers-reduced-motion: reduce) {
      :host::before,
      canvas {
        transition: none;
      }
    }
  `,
})
export class IntroCanvas {
  readonly mode = input<CanvasMode>('intro');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    let network: Network | undefined;
    afterNextRender(() => (network = startNetwork(this.canvas().nativeElement, this.mode())));
    effect(() => {
      const mode = this.mode(); // se lee siempre, para que el effect quede suscrito
      network?.setMode(mode);
    });
    inject(DestroyRef).onDestroy(() => network?.stop());
  }
}

function startNetwork(canvas: HTMLCanvasElement, initialMode: CanvasMode): Network {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setMode: () => {}, stop: () => {} };

  const theme = getComputedStyle(canvas);
  const cyan = theme.getPropertyValue('--cyan').trim();
  const ambar = theme.getPropertyValue('--ambar').trim();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const particles: Particle[] = [];
  let width = 0;
  let height = 0;
  let ratio = 0;
  let frame = 0;
  let lastTime: number | undefined;
  let nextArcAt = 0;
  let arc: Arc | undefined;
  let mouse: { x: number; y: number } | undefined;
  let mode = initialMode;
  // 0 = sutil, 1 = intro; los valores intermedios son la transición.
  let blend = mode === 'intro' ? 1 : 0;

  const targetBlend = () => (mode === 'intro' ? 1 : 0);

  const newParticle = (): Particle => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 24,
    vy: (Math.random() - 0.5) * 24,
  });

  const move = (seconds: number) => {
    const speed = SUBTLE_SPEED + (1 - SUBTLE_SPEED) * blend;
    for (const p of particles) {
      p.x += p.vx * speed * seconds;
      p.y += p.vy * speed * seconds;

      if (mouse) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0 && distance < MOUSE_RADIUS) {
          const push = (1 - distance / MOUSE_RADIUS) * MOUSE_PUSH * seconds;
          p.x += (dx / distance) * push;
          p.y += (dy / distance) * push;
        }
      }

      // Rebote en los bordes.
      if (p.x < 0 || p.x > width) {
        p.vx = p.x < 0 ? Math.abs(p.vx) : -Math.abs(p.vx);
        p.x = Math.min(Math.max(p.x, 0), width);
      }
      if (p.y < 0 || p.y > height) {
        p.vy = p.y < 0 ? Math.abs(p.vy) : -Math.abs(p.vy);
        p.y = Math.min(Math.max(p.y, 0), height);
      }
    }
  };

  /** Busca al azar dos partículas ni muy juntas ni muy lejanas. */
  const newArc = (born: number): Arc | undefined => {
    for (let attempt = 0; attempt < 20; attempt++) {
      const from = particles[Math.floor(Math.random() * particles.length)];
      const to = particles[Math.floor(Math.random() * particles.length)];
      if (!from || !to) return undefined;

      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      if (distance > 90 && distance < 280) {
        const offsets = Array.from({ length: 8 }, () => (Math.random() - 0.5) * 28);
        return { from, to, offsets, born };
      }
    }
    return undefined;
  };

  const drawArc = ({ from, to, offsets, born }: Arc, now: number) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    const segments = offsets.length + 1;

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    offsets.forEach((offset, i) => {
      const t = (i + 1) / segments;
      ctx.lineTo(
        from.x + dx * t - (dy / length) * offset,
        from.y + dy * t + (dx / length) * offset,
      );
    });
    ctx.lineTo(to.x, to.y);

    ctx.globalAlpha = Math.max(0, 1 - (now - born) / ARC_DURATION);
    ctx.strokeStyle = ambar;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = ambar;
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 0;
  };

  const draw = (now: number) => {
    ctx.clearRect(0, 0, width, height);

    // Las primeras "base" partículas se ven siempre; el resto aparece al pasar a intro.
    const base = Math.round(particles.length * SUBTLE_SHARE);
    const shown = blend > 0 ? particles.length : base;
    const weight = (index: number) => (index < base ? 1 : blend);
    const linkDistance = SUBTLE_LINK_DISTANCE + (LINK_DISTANCE - SUBTLE_LINK_DISTANCE) * blend;

    ctx.strokeStyle = cyan;
    ctx.lineWidth = 0.6;
    for (let i = 0; i < shown; i++) {
      for (let j = i + 1; j < shown; j++) {
        const a = particles[i];
        const b = particles[j];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance < linkDistance) {
          ctx.globalAlpha = (1 - distance / linkDistance) * 0.35 * weight(j);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    ctx.fillStyle = cyan;
    for (let i = 0; i < shown; i++) {
      const p = particles[i];
      ctx.globalAlpha = 0.65 * weight(i);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    if (arc) drawArc(arc, now);
    ctx.globalAlpha = 1;
  };

  const tick = (now: number) => {
    // Tope de 50 ms para que no den un salto al volver de una pestaña oculta.
    const elapsed = Math.min(now - (lastTime ?? now), 50);
    lastTime = now;
    const step = elapsed / MODE_TRANSITION;
    blend = mode === 'intro' ? Math.min(1, blend + step) : Math.max(0, blend - step);
    move(elapsed / 1000);

    if (arc && now - arc.born >= ARC_DURATION) arc = undefined;
    if (mode === 'intro' && now >= nextArcAt) {
      arc = newArc(now);
      nextArcAt = now + 2000 + Math.random() * 3000;
    }

    draw(now);
    frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    if (!rect.width || !rect.height) return;
    if (rect.width === width && rect.height === height && dpr === ratio) return;

    for (const p of particles) {
      p.x *= rect.width / width;
      p.y *= rect.height / height;
    }
    width = rect.width;
    height = rect.height;
    ratio = dpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const byArea = Math.round((width * height) / AREA_PER_PARTICLE);
    const count = Math.min(MAX_PARTICLES, Math.max(MIN_PARTICLES, byArea));
    while (particles.length < count) particles.push(newParticle());
    particles.length = count;

    arc = undefined;
    draw(performance.now()); // cambiar el tamaño borra el canvas
  };

  /** Anima, o deja un único cuadro estático si el usuario pide menos movimiento. */
  const applyMotionPreference = () => {
    cancelAnimationFrame(frame);
    arc = undefined;
    if (reducedMotion.matches) {
      blend = targetBlend();
      draw(performance.now());
    } else {
      lastTime = undefined;
      nextArcAt = performance.now() + 1500;
      frame = requestAnimationFrame(tick);
    }
  };

  const onMouseMove = (event: MouseEvent) => {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const onMouseOut = (event: MouseEvent) => {
    if (!event.relatedTarget) mouse = undefined; // el puntero salió de la ventana
  };
  const removeMouseListeners = () => {
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseout', onMouseOut);
    mouse = undefined;
  };
  /** El mouse solo se escucha en la portada. */
  const syncMouseListeners = () => {
    removeMouseListeners();
    if (mode === 'intro') {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseout', onMouseOut);
    }
  };

  /** Cambia de modo sin tocar el canvas ni las partículas: la transición la hace tick(). */
  const setMode = (next: CanvasMode) => {
    if (next === mode) return;
    mode = next;
    arc = undefined;
    nextArcAt = performance.now() + 1500;
    syncMouseListeners();
    if (reducedMotion.matches) {
      blend = targetBlend();
      draw(performance.now());
    }
  };

  // El observer cubre cambios de layout; "resize" cubre además cambios de devicePixelRatio.
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener('resize', resize);
  reducedMotion.addEventListener('change', applyMotionPreference);
  syncMouseListeners();

  resize();
  applyMotionPreference();

  const stop = () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('resize', resize);
    removeMouseListeners();
    reducedMotion.removeEventListener('change', applyMotionPreference);
  };
  return { setMode, stop };
}
