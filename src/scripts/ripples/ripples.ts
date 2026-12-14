// Pointer ripples: gentle rings while the pointer glides, and a three-ring burst when the pointer
// enters an interactive element or clicks. The loop runs only while rings are alive, so the
// canvas costs nothing when idle. Disabled on touch-only devices and under reduced motion.

type Rgb = [number, number, number];
type Rgba = [number, number, number, number];

const TONE_ON_LIGHT: Rgb = [49, 85, 245]; // site accent, for light sections
const TONE_ON_DARK: Rgb = [186, 206, 255]; // pale blue, for navy sections
const INTERACTIVE = 'a, button, h1, h2, .wave-trigger';

interface Ring {
  x: number;
  y: number;
  start: number; // performance.now() time the ring begins
  duration: number;
  maxRadius: number;
  peak: number; // starting alpha
  lineWidth: number;
  tone: Rgb;
}

/** Parses rgb()/rgba() and modern color(srgb ...) values from getComputedStyle. */
function parseColor(value: string): Rgba | null {
  const match = value.match(/^(rgba?|color)\((.*)\)$/);
  if (!match) return null;
  const isSrgb = match[1] === 'color';
  const parts = match[2]
    .replace('srgb', '')
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map(Number);
  if (parts.length < 3 || parts.slice(0, 3).some(Number.isNaN)) return null;
  const scale = isSrgb ? 255 : 1;
  return [parts[0] * scale, parts[1] * scale, parts[2] * scale, parts.length > 3 ? parts[3] : 1];
}

export function initRipples(): () => void {
  const canvas = document.getElementById('ripple-canvas') as HTMLCanvasElement | null;
  if (!canvas) return () => {};

  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');
  if (!finePointer || reduced || !ctx) {
    canvas.hidden = true;
    return () => {};
  }

  const rings: Ring[] = [];
  let raf = 0;
  let width = 0;
  let height = 0;
  let lastX = Number.NEGATIVE_INFINITY;
  let lastY = Number.NEGATIVE_INFINITY;
  let lastGlide = 0;
  let hoverEl: Element | null = null;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  /** Ring colour follows the background of the section under the pointer. */
  const toneAt = (x: number, y: number): Rgb => {
    let el: Element | null = document.elementFromPoint(x, y);
    while (el) {
      const bg = parseColor(getComputedStyle(el).backgroundColor);
      if (bg && bg[3] > 0.15) {
        const luminance = (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) / 255;
        return luminance < 0.5 ? TONE_ON_DARK : TONE_ON_LIGHT;
      }
      el = el.parentElement;
    }
    return document.documentElement.dataset.theme === 'dark' ? TONE_ON_DARK : TONE_ON_LIGHT;
  };

  const frame = (now: number) => {
    raf = 0;
    ctx.clearRect(0, 0, width, height);

    for (let i = rings.length - 1; i >= 0; i--) {
      const ring = rings[i];
      const t = (now - ring.start) / ring.duration;
      if (t >= 1) {
        rings.splice(i, 1);
        continue;
      }
      if (t < 0) continue; // staggered ring that has not started yet

      const eased = 1 - Math.pow(2, -10 * t); // exponential ease-out
      const alpha = ring.peak * (1 - t) * (1 - t); // quadratic fade
      const [r, g, b] = ring.tone;

      ctx.beginPath();
      ctx.arc(ring.x, ring.y, Math.max(ring.maxRadius * eased, 0.1), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = ring.lineWidth;
      ctx.stroke();
    }

    if (rings.length) raf = requestAnimationFrame(frame);
  };

  const spawn = (ring: Ring) => {
    rings.push(ring);
    if (!raf) raf = requestAnimationFrame(frame);
  };

  const burst = (x: number, y: number, scale: number) => {
    const now = performance.now();
    const tone = toneAt(x, y);
    [0, 140, 280].forEach((delay, i) =>
      spawn({
        x,
        y,
        start: now + delay,
        duration: 1300,
        maxRadius: (150 + i * 45) * scale,
        peak: 0.55 - i * 0.1,
        lineWidth: 1.4,
        tone,
      }),
    );
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const now = performance.now();
    const travelled = Math.hypot(e.clientX - lastX, e.clientY - lastY);
    // Spaced-out glide rings: one per ~120px of travel, and no faster than every 420ms
    if (travelled > 120 && now - lastGlide > 420) {
      lastX = e.clientX;
      lastY = e.clientY;
      lastGlide = now;
      spawn({
        x: e.clientX,
        y: e.clientY,
        start: now,
        duration: 1500,
        maxRadius: 90,
        peak: 0.22,
        lineWidth: 1,
        tone: toneAt(e.clientX, e.clientY),
      });
    }
  };

  const onPointerOver = (e: PointerEvent) => {
    const target = e.target instanceof Element ? e.target.closest(INTERACTIVE) : null;
    if (target === hoverEl) return;
    hoverEl = target;
    if (target) burst(e.clientX, e.clientY, 1);
  };

  const onPointerOut = (e: PointerEvent) => {
    if (!e.relatedTarget) hoverEl = null;
  };

  const onPointerDown = (e: PointerEvent) => burst(e.clientX, e.clientY, 1.25);

  const onResize = () => resize();

  resize();
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerover', onPointerOver, { passive: true });
  document.addEventListener('pointerout', onPointerOut, { passive: true });
  document.addEventListener('pointerdown', onPointerDown, { passive: true });

  return () => {
    cancelAnimationFrame(raf);
    raf = 0;
    rings.length = 0;
    window.removeEventListener('resize', onResize);
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerover', onPointerOver);
    document.removeEventListener('pointerout', onPointerOut);
    document.removeEventListener('pointerdown', onPointerDown);
  };
}
