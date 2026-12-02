import gsap from 'gsap';

function prefersReducedMotion() {
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export class UIAnimations {
  static revealPanel(element) {
    if (!element) return;
    if (prefersReducedMotion()) {
      gsap.set(element, { opacity: 1, scale: 1, y: 0 });
      return;
    }
    gsap.fromTo(
      element,
      { opacity: 0, scale: 0.96, y: 8 },
      { opacity: 1, scale: 1, y: 0, duration: 0.28, ease: 'power3.out', clearProps: 'transform' }
    );
  }

  static pulseToast(element) {
    if (!element) return;
    if (prefersReducedMotion()) {
      gsap.fromTo(element, { opacity: 0 }, { opacity: 1, duration: 0.16 });
      return;
    }
    gsap.fromTo(
      element,
      { opacity: 0, y: -10, scale: 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: 0.26, ease: 'power3.out', clearProps: 'transform' }
    );
  }
}
