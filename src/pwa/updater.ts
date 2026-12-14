import { registerSW } from 'virtual:pwa-register';

export type UpdateStatus = 'idle' | 'checking' | 'up-to-date' | 'updating';

export interface AutoUpdaterOptions {
  /** Returns true while the user is actively reading words so reload waits for pause. */
  isBusy: () => boolean;
  /** Flush settings and reading progress to storage before reloading into the new release. */
  beforeReload: () => Promise<void> | void;
  /** Optional status listener for UI feedback / toasts. */
  onStatusChange?: (status: UpdateStatus) => void;
}

export interface AutoUpdater {
  /** Trigger an immediate check for a fresh release (e.g. from Settings). */
  checkNow: () => Promise<'updating' | 'up-to-date' | 'unavailable'>;
  /** Call when playback pauses so any deferred update installs immediately. */
  notifyIdle: () => void;
  destroy: () => void;
}

const PERIODIC_CHECK_MS = 30 * 60 * 1000; // 30 minutes
const RELOAD_GUARD_KEY = 'unline.lastSwReloadAt';

/**
 * Registers the PWA Service Worker with proactive automatic updates:
 * - Checks for a new release on startup, when returning to the app, on reconnect, and every 30 min.
 * - Immediately installs fresh releases (`skipWaiting` + `clientsClaim`).
 * - Flushes reading progress & settings before reloading so user data is never lost.
 * - If an update arrives mid-reading, defers the reload until the user pauses.
 */
export function initAutoUpdater(options: AutoUpdaterOptions): AutoUpdater {
  let registration: ServiceWorkerRegistration | null = null;
  let pendingReload = false;
  let reloading = false;
  let checkIntervalId: ReturnType<typeof setInterval> | null = null;

  const setStatus = (status: UpdateStatus) => {
    options.onStatusChange?.(status);
  };

  async function performSafeReload(): Promise<void> {
    if (reloading) return;

    // Prevent accidental rapid reload loops within 5 seconds
    try {
      const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) ?? '0');
      if (Date.now() - last < 5000) {
        pendingReload = false;
        return;
      }
      sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
    } catch {
      // Ignore sessionStorage restrictions
    }

    reloading = true;
    pendingReload = false;
    setStatus('updating');

    try {
      await options.beforeReload();
    } catch {
      // Proceed even if flush fails
    }

    // Small pause so any toast is visible and IndexedDB transaction commits cleanly
    setTimeout(() => {
      window.location.reload();
    }, 650);
  }

  function requestReloadWhenIdle(): void {
    if (options.isBusy()) {
      pendingReload = true;
      setStatus('updating');
    } else {
      void performSafeReload();
    }
  }

  const onControllerChange = () => {
    requestReloadWhenIdle();
  };

  const triggerSilentCheck = () => {
    if (!registration) return;
    void registration.update().catch(() => {});
  };

  const onVisibilityChange = () => {
    if (!document.hidden) {
      triggerSilentCheck();
      if (pendingReload && !options.isBusy()) {
        void performSafeReload();
      }
    }
  };

  const onOnline = () => {
    triggerSilentCheck();
  };

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('online', onOnline);

    try {
      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, reg) {
          if (!reg) return;
          registration = reg;

          // Check immediately after mount and periodically while open
          void reg.update().catch(() => {});
          checkIntervalId = setInterval(triggerSilentCheck, PERIODIC_CHECK_MS);
        },
        onNeedRefresh() {
          // Even in autoUpdate mode, handle explicit refresh signal gracefully
          requestReloadWhenIdle();
        },
      });
    } catch {
      // Non-SW environment (e.g. unit tests)
    }
  }

  return {
    async checkNow() {
      if (!registration) {
        return 'unavailable';
      }
      setStatus('checking');
      try {
        await registration.update();
        if (registration.installing || registration.waiting || pendingReload) {
          setStatus('updating');
          return 'updating';
        }
        setStatus('up-to-date');
        return 'up-to-date';
      } catch {
        setStatus('idle');
        return 'unavailable';
      }
    },
    notifyIdle() {
      if (pendingReload && !options.isBusy()) {
        void performSafeReload();
      }
    },
    destroy() {
      if (checkIntervalId !== null) {
        clearInterval(checkIntervalId);
        checkIntervalId = null;
      }
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('online', onOnline);
    },
  };
}

