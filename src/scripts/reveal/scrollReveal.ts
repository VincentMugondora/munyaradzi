// useScrollReveal: adds .is-visible once to each [data-reveal] element as it enters the viewport,
// then stops observing it. Only active when the layout has set .motion-ready (no reduced motion).

export function useScrollReveal(): void {
  const items = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (!items.length) return;

  const motionOn = document.documentElement.classList.contains('motion-ready');
  if (!motionOn || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const show = (el: HTMLElement) => el.classList.add('is-visible');

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const target = entry.target as HTMLElement;
        if (target.dataset.revealGroup !== undefined) {
          // Wipe rows are clipped to nothing until revealed, so a clipped row never intersects.
          // Its container is watched instead and reveals all of its wipe rows together.
          target.querySelectorAll<HTMLElement>(':scope > [data-reveal="wipe"]').forEach(show);
        } else {
          show(target);
        }
        io.unobserve(target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );

  const groups = new Set<HTMLElement>();
  items.forEach((el) => {
    if (el.dataset.reveal === 'wipe' && el.parentElement) {
      groups.add(el.parentElement);
    } else {
      io.observe(el);
    }
  });

  groups.forEach((group) => {
    group.dataset.revealGroup = '';
    io.observe(group);
  });
}
