import { useEffect, useRef, useState, type ReactNode } from 'react';

type RevealPositionState = 'visible' | 'below' | 'above';

export interface RevealOnScrollProps {
  children: ReactNode;
  className?: string;
  /**
   * Set true for above-the-fold Hero/Header blocks so first paint has zero flicker
   * and only fades upward once scrolled past.
   */
  initialVisible?: boolean;
  delayMs?: number;
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const POSITION_STATE_CLASSES: Record<RevealPositionState, string> = {
  visible: 'opacity-100 translate-y-0 scale-100',
  below: 'opacity-0 translate-y-7 scale-[0.98]',
  above: 'opacity-0 -translate-y-6 scale-[0.98]',
};

/**
 * Lightweight bidirectional scroll-reveal wrapper powered purely by IntersectionObserver
 * and GPU-friendly CSS transitions (respects prefers-reduced-motion).
 */
export function RevealOnScroll({
  children,
  className = '',
  initialVisible = false,
  delayMs = 0,
}: RevealOnScrollProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getPrefersReducedMotion);
  const [revealState, setRevealState] = useState<RevealPositionState>(() =>
    initialVisible || getPrefersReducedMotion() ? 'visible' : 'below',
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMotionChange = () => {
      const prefersReduced = mediaQuery.matches;
      setReducedMotion(prefersReduced);
      if (prefersReduced) {
        setRevealState('visible');
      }
    };

    handleMotionChange();

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleMotionChange);
      return () => {
        mediaQuery.removeEventListener('change', handleMotionChange);
      };
    }

    mediaQuery.addListener(handleMotionChange);
    return () => {
      mediaQuery.removeListener(handleMotionChange);
    };
  }, []);

  useEffect(() => {
    const target = containerRef.current;
    if (!target) {
      return;
    }

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      setRevealState('visible');
      return;
    }

    const syncFromViewport = () => {
      const rect = target.getBoundingClientRect();
      const viewportHeight =
        window.innerHeight || document.documentElement.clientHeight;
      const topBoundary = viewportHeight * 0.08;
      const bottomBoundary = viewportHeight * 0.92;

      if (rect.bottom > topBoundary && rect.top < bottomBoundary) {
        setRevealState('visible');
      } else if (rect.bottom <= topBoundary) {
        setRevealState('above');
      } else {
        setRevealState('below');
      }
    };

    if (!initialVisible) {
      syncFromViewport();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target !== target) {
            continue;
          }
          if (entry.isIntersecting) {
            setRevealState('visible');
          } else if (entry.boundingClientRect.top < 0) {
            setRevealState('above');
          } else {
            setRevealState('below');
          }
        }
      },
      {
        threshold: 0.12,
        rootMargin: '-8% 0px -8% 0px',
      },
    );

    observer.observe(target);
    return () => {
      observer.disconnect();
    };
  }, [initialVisible, reducedMotion]);

  const motionClasses = reducedMotion
    ? 'opacity-100 translate-y-0 scale-100'
    : `transition-[opacity,transform] duration-500 ease-out will-change-[opacity,transform] ${POSITION_STATE_CLASSES[revealState]}`;

  return (
    <div
      ref={containerRef}
      style={
        !reducedMotion && delayMs > 0
          ? { transitionDelay: `${delayMs}ms` }
          : undefined
      }
      className={`${motionClasses} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
