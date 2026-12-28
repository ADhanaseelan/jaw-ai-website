// Secure same-origin API hosting is the default. A separately configured API must
// use HTTPS, except for explicit loopback development with an HTTP page.
export function resolveApiOrigin(configured, pageOrigin) {
  try {
    const page = new URL(pageOrigin);
    const loopback = url => ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    const secure = url => url.protocol === 'https:' || (url.protocol === 'http:' && loopback(url));
    if (!secure(page)) return '';
    const target = new URL((configured || '').trim() || page.origin);
    if (!secure(target) || target.username || target.password || target.pathname !== '/' || target.search || target.hash) return '';
    if (page.protocol === 'https:' && target.protocol !== 'https:') return '';
    return target.origin;
  } catch {
    return '';
  }
}
export const PUBLIC_PAGES = ['dashboard', 'plants', 'reports', 'alerts', 'settings'];
export const ADMIN_PAGES = ['registry', 'users'];
export function allowedPage(page, role) {
  return PUBLIC_PAGES.includes(page) || (role === 'admin' && ADMIN_PAGES.includes(page)) ? page : 'dashboard';
}
