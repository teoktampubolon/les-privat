let activeRafId: number | null = null;
let cleanupInterruptListeners: (() => void) | null = null;

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function cancelActiveSmoothScroll(): void {
  if (activeRafId !== null) {
    window.cancelAnimationFrame(activeRafId);
    activeRafId = null;
  }
  if (cleanupInterruptListeners) {
    cleanupInterruptListeners();
    cleanupInterruptListeners = null;
  }
}

const SCROLL_INTERRUPT_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

export function smoothScrollToId(
  targetId: string,
  options?: { offset?: number; duration?: number }
): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  const targetEl = document.getElementById(targetId);
  if (!targetEl) return false;

  const offset = options?.offset ?? 80;
  const duration = options?.duration ?? 900;

  const startY = window.scrollY || window.pageYOffset || 0;
  const targetTop = Math.max(
    0,
    targetEl.getBoundingClientRect().top + startY - offset
  );

  cancelActiveSmoothScroll();

  const distance = targetTop - startY;
  if (Math.abs(distance) < 1) return true;

  let startTime: number | null = null;

  const onWheel = () => {
    if (startTime !== null && performance.now() - startTime > 120) {
      cancelActiveSmoothScroll();
    }
  };

  const onTouchMove = () => {
    if (startTime !== null && performance.now() - startTime > 120) {
      cancelActiveSmoothScroll();
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (SCROLL_INTERRUPT_KEYS.has(e.key)) {
      cancelActiveSmoothScroll();
    }
  };

  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: true });
  window.addEventListener("keydown", onKeyDown, { passive: true });

  cleanupInterruptListeners = () => {
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("keydown", onKeyDown);
  };

  const step = (timestamp: number) => {
    if (startTime === null) {
      startTime = timestamp;
    }

    const elapsed = timestamp - startTime;
    const progress = Math.min(1, elapsed / duration);
    const eased = easeInOutCubic(progress);

    window.scrollTo({
      top: startY + distance * eased,
      behavior: "instant" as ScrollBehavior,
    });

    if (progress < 1) {
      activeRafId = window.requestAnimationFrame(step);
    } else {
      cancelActiveSmoothScroll();
    }
  };

  activeRafId = window.requestAnimationFrame(step);
  return true;
}
