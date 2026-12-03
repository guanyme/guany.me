// Cloudflare's public browser beacon identifier for guany.me. Reports go to this site, because the
// shared endpoint on cloudflareinsights.com answers 404 for proxied sites.
const siteToken = '7b201591e18842ee988692fc4b66e6ba'

export const idleWebAnalytics = `(() => {
  if (location.hostname !== 'guany.me') return;
  const load = () => {
    const beacon = document.createElement('script');
    beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    beacon.dataset.cfBeacon = '{"token":"${siteToken}","send":{"to":"/cdn-cgi/rum"}}';
    document.head.append(beacon);
  };
  const idle = () => {
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 3000 });
    else setTimeout(load, 1000);
  };
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
})();`
