import { VERTEX_SHADER, FRAGMENT_SHADER } from './shaders';

type Vec3 = [number, number, number];
type ThemeName = 'dark' | 'light';

interface Palette {
  baseA: Vec3;
  baseB: Vec3;
  lineCol: Vec3;
  hi: Vec3;
  accent: Vec3;
  lineAlpha: number;
}

// Midnight navy for dark mode, pale silver-blue for light mode.
// Colours are linear 0..1 values converted from the hex palette.
const PALETTES: Record<ThemeName, Palette> = {
  dark: {
    baseA: [0.02, 0.047, 0.094], // #050c18 deep midnight
    baseB: [0.047, 0.122, 0.227], // #0c1f3a dark blue
    lineCol: [0.5, 0.64, 0.84], // #7fa3d6 muted ocean blue
    hi: [0.84, 0.88, 0.93], // #d6e0ee silver
    accent: [0.37, 0.82, 0.88], // #5fd0e0 restrained cyan
    lineAlpha: 0.26,
  },
  light: {
    baseA: [0.914, 0.937, 0.969], // #e9eff7
    baseB: [0.969, 0.98, 0.992], // #f7fafd
    lineCol: [0.369, 0.498, 0.682], // #5e7fae
    hi: [1, 1, 1],
    accent: [0.357, 0.749, 0.839], // #5bbfd6
    lineAlpha: 0.3,
  },
};

const MAX_RIPPLES = 8;
const TOUCH_RIPPLE_INTERVAL_MS = 140;

/** Reads the active theme. The wave palette follows the light/dark toggle. */
function currentTheme(): ThemeName {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('[waves] shader compile failed:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('[waves] program link failed:', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

/**
 * Starts the full-site wave background. Returns a cleanup function that stops the loop,
 * removes every listener and releases the GPU resources.
 */
export function initWaves(): () => void {
  const noop = () => {};
  const canvas = document.getElementById('wave-canvas') as HTMLCanvasElement | null;
  const fallback = document.getElementById('wave-fallback') as HTMLElement | null;
  if (!canvas) return noop;

  const showFallback = () => {
    canvas.hidden = true;
    if (fallback) fallback.hidden = false;
  };

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    powerPreference: 'low-power',
  });
  if (!gl) {
    showFallback();
    return noop;
  }

  const program = createProgram(gl);
  if (!program) {
    showFallback();
    return noop;
  }

  // Device tiers: touch devices and weak hardware get fewer layers and fewer pixels
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  const lowEnd = coarse || cores <= 4 || memory <= 4;
  const layers = lowEnd ? 3 : 5;
  const dprCap = lowEnd ? 1 : 1.5;
  let renderScale = lowEnd ? 0.6 : 1;

  // Full-screen triangle
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.useProgram(program);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = {
    uRes: gl.getUniformLocation(program, 'uRes'),
    uTime: gl.getUniformLocation(program, 'uTime'),
    uScroll: gl.getUniformLocation(program, 'uScroll'),
    uMouse: gl.getUniformLocation(program, 'uMouse'),
    uMouseInfl: gl.getUniformLocation(program, 'uMouseInfl'),
    uRipples: gl.getUniformLocation(program, 'uRipples'),
    uLayers: gl.getUniformLocation(program, 'uLayers'),
    uBaseA: gl.getUniformLocation(program, 'uBaseA'),
    uBaseB: gl.getUniformLocation(program, 'uBaseB'),
    uLineCol: gl.getUniformLocation(program, 'uLineCol'),
    uHi: gl.getUniformLocation(program, 'uHi'),
    uAccent: gl.getUniformLocation(program, 'uAccent'),
    uLineAlpha: gl.getUniformLocation(program, 'uLineAlpha'),
  };

  // ---- State. Everything here lives in plain variables, never React or DOM state. ----
  let palette = PALETTES[currentTheme()];
  const ripples = new Float32Array(MAX_RIPPLES * 4); // x, y, birth, amplitude per ripple
  let rippleCursor = 0;

  const pointer = {
    inside: false,
    tx: 0, // target position, shader space
    ty: 0,
    x: 0, // eased position
    y: 0,
    hasPosition: false,
    speed: 0, // smoothed pointer speed, px per event
    influence: 0, // eased 0..1 strength of the distortion
  };
  let scrollRatio = 0;
  let lastTouchRipple = 0;

  const start = performance.now();
  const elapsed = () => (performance.now() - start) / 1000;

  /** Converts client pixels to shader space (aspect-corrected, y up). */
  const toShader = (clientX: number, clientY: number): [number, number] => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const aspect = w / h;
    return [(clientX / w * 2 - 1) * aspect, (1 - clientY / h) * 2 - 1];
  };

  const addRipple = (x: number, y: number, amplitude: number) => {
    const i = rippleCursor * 4;
    ripples[i] = x;
    ripples[i + 1] = y;
    ripples[i + 2] = elapsed();
    ripples[i + 3] = amplitude;
    rippleCursor = (rippleCursor + 1) % MAX_RIPPLES;
  };

  // ---- Sizing ----
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const w = Math.max(1, Math.round(window.innerWidth * dpr * renderScale));
    const h = Math.max(1, Math.round(window.innerHeight * dpr * renderScale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
  };

  // ---- Drawing ----
  const draw = (time: number) => {
    gl.useProgram(program);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uScroll, scrollRatio);
    gl.uniform2f(u.uMouse, pointer.x, pointer.y);
    gl.uniform1f(u.uMouseInfl, pointer.influence);
    gl.uniform4fv(u.uRipples, ripples);
    gl.uniform1i(u.uLayers, layers);
    gl.uniform3fv(u.uBaseA, palette.baseA);
    gl.uniform3fv(u.uBaseB, palette.baseB);
    gl.uniform3fv(u.uLineCol, palette.lineCol);
    gl.uniform3fv(u.uHi, palette.hi);
    gl.uniform3fv(u.uAccent, palette.accent);
    gl.uniform1f(u.uLineAlpha, palette.lineAlpha);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ---- Animation loop ----
  let raf = 0;
  let last = performance.now();
  let disposed = false;

  // Adaptive quality: if frames run slow, drop the render resolution a little
  let sampleTotal = 0;
  let sampleCount = 0;

  const update = (dt: number) => {
    // Frame-rate independent easing
    const followK = 1 - Math.exp(-dt * 9);
    const strengthK = 1 - Math.exp(-dt * 2.2);
    const decayK = Math.exp(-dt * 6);

    pointer.x += (pointer.tx - pointer.x) * followK;
    pointer.y += (pointer.ty - pointer.y) * followK;
    pointer.speed *= decayK;

    // Faster movement gives a stronger disturbance; slow movement stays subtle
    const energy = Math.min(pointer.speed / 22, 1);
    const target = pointer.inside ? 0.45 + 0.55 * energy : 0;
    pointer.influence += (target - pointer.influence) * strengthK;
  };

  const frame = (now: number) => {
    raf = 0;
    if (disposed) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;

    sampleTotal += dt;
    sampleCount++;
    if (sampleCount >= 90) {
      const avg = sampleTotal / sampleCount;
      if (avg > 0.024 && renderScale > 0.5) {
        renderScale = Math.max(0.5, renderScale * 0.85);
        resize();
      }
      sampleTotal = 0;
      sampleCount = 0;
    }

    update(dt);
    draw(elapsed());
    raf = requestAnimationFrame(frame);
  };

  const startLoop = () => {
    if (raf || disposed || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const stopLoop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  // ---- Pointer and touch input (listeners sit on window, so content stays clickable) ----
  const onPointerMove = (e: PointerEvent) => {
    const [x, y] = toShader(e.clientX, e.clientY);

    if (e.pointerType === 'touch') {
      // Light ripples while a finger drags, throttled so they stay subtle
      const now = performance.now();
      if (now - lastTouchRipple > TOUCH_RIPPLE_INTERVAL_MS) {
        addRipple(x, y, 0.3);
        lastTouchRipple = now;
      }
      return;
    }

    pointer.inside = true;
    pointer.tx = x;
    pointer.ty = y;
    if (!pointer.hasPosition) {
      pointer.x = x;
      pointer.y = y;
      pointer.hasPosition = true;
    }
    pointer.speed = pointer.speed * 0.8 + Math.hypot(e.movementX, e.movementY) * 0.2;
    startLoop();
  };

  const onPointerDown = (e: PointerEvent) => {
    const [x, y] = toShader(e.clientX, e.clientY);
    // Clicks send a full ripple, touches a gentler one
    addRipple(x, y, e.pointerType === 'touch' ? 0.55 : 1.0);
    if (e.pointerType === 'touch') {
      pointer.tx = x;
      pointer.ty = y;
    }
    startLoop();
  };

  const onPointerLeaveWindow = () => {
    pointer.inside = false;
  };

  const onScroll = () => {
    const h = window.innerHeight || 1;
    scrollRatio = window.scrollY / h;
  };

  const onResize = () => {
    resize();
    if (reduced) draw(elapsed());
  };

  const onVisibility = () => {
    if (document.hidden) stopLoop();
    else startLoop();
  };

  const observer = new MutationObserver(() => {
    palette = PALETTES[currentTheme()];
    if (reduced) draw(elapsed());
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  resize();

  if (reduced) {
    // Reduced motion: one still frame, redrawn only on resize or theme change. No loop, no interaction.
    draw(0);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      observer.disconnect();
      releaseGl();
    };
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  document.documentElement.addEventListener('mouseleave', onPointerLeaveWindow);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);

  onScroll();
  startLoop();

  function releaseGl() {
    gl!.deleteBuffer(buffer);
    gl!.deleteProgram(program);
    gl!.getExtension('WEBGL_lose_context')?.loseContext();
  }

  return () => {
    disposed = true;
    stopLoop();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
    document.documentElement.removeEventListener('mouseleave', onPointerLeaveWindow);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    observer.disconnect();
    releaseGl();
  };
}
