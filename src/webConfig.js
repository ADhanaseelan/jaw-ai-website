// Same-origin deployment by default. HTTP is permitted only on loopback for local testing.
export function resolveApiOrigin(configured, pageOrigin) {
  try {
    const page = new URL(pageOrigin);
    const loopback = u => ['localhost','127.0.0.1','[::1]'].includes(u.hostname);
    const secure = u => u.protocol === 'https:' || (u.protocol === 'http:' && loopback(u));
    if (!secure(page)) return '';
    const raw = (configured || '').trim();
    const target = new URL(raw || page.origin);
    if (!secure(target) || target.username || target.password || target.pathname !== '/' || target.search || target.hash) return '';
    if (page.protocol === 'https:' && target.protocol !== 'https:') return '';
    return target.origin;
  } catch { return ''; }
}
export const PUBLIC_PAGES=['dashboard','plants','reports','alerts','settings'];
export const ADMIN_PAGES=['registry','users'];
export function allowedPage(id, role) {
  return PUBLIC_PAGES.includes(id) || (role==='admin' && ADMIN_PAGES.includes(id)) ? id : 'dashboard';
}

// Temporary UI review, not authentication. Unknown flag values fail closed.
export function previewEnabled(value) {
  return value === undefined || value === '' || value === 'true';
}
