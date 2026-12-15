/**
 * تسجيل الـ Service Worker + اكتشاف التحديثات + زر التثبيت
 * (يعمل في نسخة الإنتاج فقط، أي بعد npm run build أو على Vercel/Netlify)
 */

export const SW_UPDATE_EVENT = 'khutti:sw-update';
export const INSTALLABLE_EVENT = 'khutti:installable';

let userRequestedUpdate = false;

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;

  window.addEventListener('load', async () => {
    try {
      const base = import.meta.env.BASE_URL; // './' ← يعمل في الجذر أو في مجلد فرعي
      const registration = await navigator.serviceWorker.register(`${base}sw.js`, { scope: base });

      const notify = (worker) =>
        window.dispatchEvent(new CustomEvent(SW_UPDATE_EVENT, { detail: worker }));

      if (registration.waiting && navigator.serviceWorker.controller) notify(registration.waiting);

      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) notify(worker);
        });
      });

      // التحقق من وجود نسخة جديدة كلما عدت للتطبيق
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    } catch (error) {
      console.warn('[sw] فشل تسجيل Service Worker', error);
    }
  });

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!userRequestedUpdate) return;
    userRequestedUpdate = false;
    window.location.reload();
  });
}

export function applyUpdate(worker) {
  if (!worker) return;
  userRequestedUpdate = true;
  worker.postMessage({ type: 'SKIP_WAITING' });
}

/* ---------------- التثبيت ---------------- */

let deferredPrompt = null;

export function listenForInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    window.dispatchEvent(new Event(INSTALLABLE_EVENT));
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    window.dispatchEvent(new Event(INSTALLABLE_EVENT));
  });
}

export function canPromptInstall() {
  return Boolean(deferredPrompt);
}

export async function promptInstall() {
  if (!deferredPrompt) return false;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  window.dispatchEvent(new Event(INSTALLABLE_EVENT));
  return outcome === 'accepted';
}

export function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
  );
}

export function isIOS() {
  return (
    /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
  );
}
