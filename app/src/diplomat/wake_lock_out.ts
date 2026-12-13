export interface WakeLockPort {
  isSupported(): boolean;
  setEnabled(enabled: boolean): Promise<boolean>;
}

export function createBrowserWakeLock(): WakeLockPort {
  let sentinel: WakeLockSentinel | null = null;
  let desiredEnabled = false;
  let listenerRegistered = false;

  async function acquire(): Promise<boolean> {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      return false;
    }
    try {
      sentinel = await navigator.wakeLock.request('screen');
      return true;
    } catch {
      sentinel = null;
      return false;
    }
  }

  function ensureVisibilityListener() {
    if (listenerRegistered || typeof document === 'undefined') return;
    listenerRegistered = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && desiredEnabled) {
        void acquire();
      }
    });
  }

  return {
    isSupported(): boolean {
      return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
    },

    async setEnabled(enabled: boolean): Promise<boolean> {
      desiredEnabled = enabled;
      ensureVisibilityListener();

      if (!enabled) {
        if (sentinel && !sentinel.released) {
          try {
            await sentinel.release();
          } catch {
            // Ignora erro caso já tenha sido liberado pelo SO
          }
        }
        sentinel = null;
        return false;
      }

      return acquire();
    },
  };
}

export function createNoopWakeLock(): WakeLockPort {
  return {
    isSupported: () => false,
    setEnabled: async () => false,
  };
}
