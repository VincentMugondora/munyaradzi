// Wave text for all page text, not just buttons and links.
// Text blocks are marked at load, but nothing is split until the pointer first reaches them.
// Splitting on demand keeps the layout unchanged at load (no CLS). Each block is split once.

const TEXT_TAGS = 'h1, h2, h3, h4, p, li, blockquote, figcaption, dt, dd, span';
// Controls, live regions, already-animated labels and the hero line masks are left alone
const EXCLUDE =
  'button, label, code, pre, textarea, select, option, [role="button"], [role="status"], [aria-live], [aria-hidden="true"], .wave-text, .sr-only, .reveal-line';

function splitInto(el: HTMLElement): void {
  const text = el.textContent ?? '';
  el.classList.add('wave-split');

  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = text;

  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');

  let index = 0;
  for (const part of text.split(/(\s+)/)) {
    if (!part) continue;
    if (/^\s+$/.test(part)) {
      visual.append(part);
      continue;
    }
    const word = document.createElement('span');
    word.className = 'wave-word';
    for (const char of Array.from(part)) {
      const span = document.createElement('span');
      span.className = 'wave-char';
      span.style.setProperty('--i', String(index++));
      span.textContent = char;
      word.append(span);
    }
    visual.append(word);
  }

  el.replaceChildren(sr, visual);
}

export function initTextWave(): void {
  if (!document.documentElement.classList.contains('motion-ready')) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;

  document.querySelectorAll<HTMLElement>(TEXT_TAGS).forEach((el) => {
    if (el.closest(EXCLUDE)) return;
    // Only blocks whose children are plain text, so no nested markup is changed
    if (![...el.childNodes].every((node) => node.nodeType === Node.TEXT_NODE)) return;
    if (!el.textContent?.trim()) return;
    el.dataset.waveCandidate = '';
  });

  document.addEventListener(
    'pointerover',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-wave-candidate]') : null;
      if (target && !target.classList.contains('wave-split')) splitInto(target);
    },
    { passive: true },
  );
}
