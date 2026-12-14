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

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );

  items.forEach((el) => io.observe(el));
}
