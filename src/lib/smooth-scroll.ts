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
  const duration = options?.duration ?? 850;

  const targetTop = Math.max(
    0,
    targetEl.getBoundingClientRect().top + window.scrollY - offset
  );

  cancelActiveSmoothScroll();

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo({
      top: targetTop,
      behavior: "instant" as ScrollBehavior,
    });
    return true;
  }

  const startY = window.scrollY;
  const distance = targetTop - startY;
  if (Math.abs(distance) < 1) return true;

  const stopOnUserInput = () => {
    cancelActiveSmoothScroll();
  };

  window.addEventListener("wheel", stopOnUserInput, { passive: true });
  window.addEventListener("touchstart", stopOnUserInput, { passive: true });
  window.addEventListener("keydown", stopOnUserInput, { passive: true });

  cleanupInterruptListeners = () => {
    window.removeEventListener("wheel", stopOnUserInput);
    window.removeEventListener("touchstart", stopOnUserInput);
    window.removeEventListener("keydown", stopOnUserInput);
  };

  let startTime: number | null = null;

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
