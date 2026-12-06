import { registerSW } from 'virtual:pwa-register';

let initialized = false;

function safeCheckForUpdate(registration: ServiceWorkerRegistration): void {
  if (!navigator.onLine) return;
  // Avoid calling update() on an installing, unregistered, or redundant registration
  if (registration.installing || (!registration.active && !registration.waiting)) {
    return;
  }
  try {
    void registration.update().catch(() => {
      // Non-fatal if browser throttles or invalidates SW during preview restarts
    });
  } catch {
    // Non-fatal InvalidStateError guard
  }
}

export function initPWAUpdates(): void {
  if (initialized || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  initialized = true;

  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;

  // Automatically reload once when a newer service worker takes control after an update
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      // Check for fresh builds hourly and whenever returning to the app
      window.setInterval(() => {
        safeCheckForUpdate(registration);
      }, 60 * 60 * 1000);

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          safeCheckForUpdate(registration);
        }
      });
    },
    onNeedRefresh() {
      void updateSW(true);
    },
    onRegisterError() {
      // Ignore registration blocks inside restricted preview/private frames
    },
  });
}
