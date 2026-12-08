const SW_UPDATE_EVENT = 'bodark-sw-update-ready';
const SW_RELOAD_FLAG = 'bodark-sw-reload-on-controllerchange';

function notifyUpdateReady(): void {
  window.dispatchEvent(new Event(SW_UPDATE_EVENT));
}

export function onServiceWorkerUpdateReady(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener(SW_UPDATE_EVENT, handler);
  return () => window.removeEventListener(SW_UPDATE_EVENT, handler);
}

export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then((registration) => {
        if (registration.waiting) {
          notifyUpdateReady();
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;

          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              notifyUpdateReady();
            }
          });
        });
      })
      .catch((error: unknown) => {
        console.error('Service worker registration failed:', error);
      });
  });

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (sessionStorage.getItem(SW_RELOAD_FLAG) === 'true') {
      sessionStorage.removeItem(SW_RELOAD_FLAG);
      window.location.reload();
    }
  });
}

export async function activateServiceWorkerUpdate(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;

  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.waiting) return;

  sessionStorage.setItem(SW_RELOAD_FLAG, 'true');
  registration.waiting.postMessage({ type: 'SKIP_WAITING' });
}
