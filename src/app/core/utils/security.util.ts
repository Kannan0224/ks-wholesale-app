/**
 * Sanitizes an internal Angular returnUrl so open redirects (//evil.com, https://evil.com, javascript:, etc.)
 * are rejected and replaced with a safe internal fallback route.
 */
export function sanitizeReturnUrl(raw: unknown, fallback = '/shop'): string {
  if (typeof raw !== 'string') {
    return fallback;
  }
  const trimmed = raw.trim();
  if (!trimmed || !trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  // Reject ASCII control characters.
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed.charCodeAt(i) < 32) {
      return fallback;
    }
  }
  try {
    const parsed = new URL(trimmed, 'https://app.local');
    if (parsed.origin !== 'https://app.local') {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Verifies a request targets our configured backend API origin and /api/ path prefix
 * before attaching HttpOnly credentials and CSRF protection headers.
 */
export function isTrustedApiRequest(url: string, apiBaseUrl: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) {
    return false;
  }

  // Relative same-origin API call (used during local ng serve proxy / same-host deploys).
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && trimmed.startsWith('/api/');
  }

  try {
    const reqUrl = new URL(trimmed);
    const trustedBase = new URL(apiBaseUrl, 'https://app.local');
    return reqUrl.origin !== 'null' && reqUrl.origin === trustedBase.origin && reqUrl.pathname.startsWith('/api/');
  } catch {
    return false;
  }
}

/**
 * Restricts product/catalog image URLs to safe schemes (https, http, blob) or root-relative paths,
 * resolving /uploads/ paths against the configured API origin when hosted cross-origin.
 */
export function sanitizeImageUrl(raw: string | undefined, apiOrigin: string): string {
  if (!raw) {
    return '';
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) {
      return '';
    }
    if (trimmed.startsWith('/uploads/') && apiOrigin) {
      return `${apiOrigin}${trimmed}`;
    }
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'blob:') {
      return trimmed;
    }
  } catch {
    // Reject malformed URLs or unsafe schemes (e.g. javascript:, data:text/html).
  }
  return '';
}
