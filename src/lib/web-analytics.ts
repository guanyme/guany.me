// Cloudflare's public browser beacon identifier for guany.me.
const siteToken = '7b201591e18842ee988692fc4b66e6ba'

export const idleWebAnalytics = `(() => {
  if (location.hostname !== 'guany.me') return;
  const load = () => {
    const beacon = document.createElement('script');
    beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    beacon.dataset.cfBeacon = '{"token":"${siteToken}"}';
    document.head.append(beacon);
  };
  const idle = () => {
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 3000 });
    else setTimeout(load, 1000);
  };
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
})();`
