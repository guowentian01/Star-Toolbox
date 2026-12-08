/* Baidu page-view integration. No file contents, form inputs or query strings are sent by this integration.
 * Use this manual page-view integration OR the Baidu console SPA switch, not both.
 * The provider may collect its standard browser, referrer and visit information.
 */
(() => {
  'use strict';
  const host = location.hostname;
  const local = !host || host === 'localhost' || host === '::1' || host === '[::1]' || host === '127.0.0.1' || /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host) || /\.local$/.test(host);
  if (local || !/^https?:$/.test(location.protocol)) return;
  if (window.__heidianAnalyticsInstalled) return;
  window.__heidianAnalyticsInstalled = true;
  window._hmt = window._hmt || [];
  window._hmt.push(['_setAutoPageview', false]);
  let lastPath = null;
  const track = (event) => {
    let path = event?.detail?.path || location.pathname;
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return;
    path = path.split(/[?#]/, 1)[0];
    if (path === lastPath) return;
    lastPath = path;
    window._hmt.push(['_trackPageview', path]);
  };
  window.addEventListener('toolkit:pageview', track);
  const script = document.createElement('script');
  script.src = 'https://hm.baidu.com/hm.js?e83a36880f7c30dfdc87d3607082d790';
  script.async = true;
  document.head.appendChild(script);
})();
