/**
 * Registers the Word Wanderer offline-first Service Worker in production builds.
 */
export function registerServiceWorker() {
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', () => {
    const base = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
    const swUrl = `${base}/sw.js`;
    const scope = `${base}/`;

    navigator.serviceWorker
      .register(swUrl, { scope })
      .catch((err) => {
        console.warn('Service worker registration failed:', err);
      });
  });
}
