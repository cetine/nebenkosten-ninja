import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

type RevealKeyframe = 'riseIn' | 'fadeSlideIn';

interface RevealOptions {
  /** Verzoegerung zwischen Zeilen einer Gruppe in ms, hart auf 60 ms begrenzt */
  stagger?: number;
  /** Bestehender Keyframe aus index.css, keine neuen Keyframes */
  keyframe?: RevealKeyframe;
  /** Selektor fuer die zu enthuellenden Elemente, Standard: direkte Kinder */
  selector?: string;
}

const DURATION_MS = 400;
const MAX_STAGGER_MS = 60;
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

/**
 * Scroll-Reveal per IntersectionObserver, nur opacity/transform.
 * Der versteckte Zustand wird erst NACH dem Mount per Inline-Style gesetzt:
 * ohne JavaScript bleibt der Inhalt vollstaendig sichtbar.
 * Bei prefers-reduced-motion passiert gar nichts (der globale CSS-Kill
 * in index.css bleibt zusaetzlich massgeblich).
 */
export function useReveal<T extends HTMLElement>(options: RevealOptions = {}): RefObject<T | null> {
  const { stagger = 50, keyframe = 'riseIn', selector = ':scope > *' } = options;
  const ref = useRef<T>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const targets = Array.from(root.querySelectorAll<HTMLElement>(selector));
    if (targets.length === 0) return;

    const step = Math.min(Math.max(stagger, 0), MAX_STAGGER_MS);
    const order = new Map<Element, number>(targets.map((el, i) => [el, i]));

    for (const el of targets) {
      el.style.opacity = '0';
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const incoming = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => (order.get(a.target) ?? 0) - (order.get(b.target) ?? 0));
        incoming.forEach((entry, index) => {
          const el = entry.target as HTMLElement;
          el.style.opacity = '';
          el.style.animation = `${keyframe} ${DURATION_MS}ms ${EASE} ${index * step}ms backwards`;
          observer.unobserve(el);
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
    );

    for (const el of targets) {
      observer.observe(el);
    }

    return () => {
      observer.disconnect();
      for (const el of targets) {
        el.style.opacity = '';
        el.style.animation = '';
      }
    };
  }, [stagger, keyframe, selector]);

  return ref;
}
