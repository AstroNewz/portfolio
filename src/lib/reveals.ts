export function mountReveals() {
  if (!('IntersectionObserver' in window)) return;

  const blocks = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const shown = new WeakSet<HTMLElement>();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) reveal(entry.target as HTMLElement);
    }
  }, { rootMargin: '0px 0px -80px 0px' });

  function reveal(block: HTMLElement) {
    block.classList.remove('is-reveal-pending');
    shown.add(block);
    observer.unobserve(block);
  }

  function revealAnchor() {
    const id = window.location.hash.slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    for (const block of blocks) {
      if (target.contains(block) || block.contains(target)) reveal(block);
    }
  }

  function syncMotion() {
    observer.disconnect();
    for (const block of blocks) {
      if (motion.matches) {
        block.classList.remove('is-reveal-pending');
      } else if (block.getBoundingClientRect().top < window.innerHeight - 80) {
        reveal(block);
      } else if (!shown.has(block)) {
        block.classList.add('is-reveal-pending');
        observer.observe(block);
      }
    }
    revealAnchor();
  }

  document.addEventListener('focusin', (event) => {
    const block = (event.target as HTMLElement).closest<HTMLElement>('[data-reveal]');
    if (block) reveal(block);
  });
  window.addEventListener('hashchange', revealAnchor);
  motion.addEventListener('change', syncMotion);
  syncMotion();
}
