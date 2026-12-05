import { registerSW } from 'virtual:pwa-register';

let initialized = false;

export function initPWAUpdates(): void {
  if (initialized || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  initialized = true;

  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      // Check for fresh builds periodically and whenever user returns to the app
      window.setInterval(() => {
        if (navigator.onLine) {
          void registration.update();
        }
      }, 60 * 60 * 1000);

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) {
          void registration.update();
        }
      });
    },
    onNeedRefresh() {
      void updateSW(true);
    },
  });
}
