// Server-only config used by the /api/auth/* route handlers.
export const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://taskler-api.vercel.app/api';

/**
 * The visitor's IP, read only from where the hosting server put it — never from a header
 * the visitor could have written themselves. CLIENT_IP_SOURCE picks the place:
 *   x-real-ip         (default) the X-Real-IP header, when the host sets it
 *   x-forwarded-for   the LAST X-Forwarded-For entry: the one the host's proxy appended
 *                     (earlier entries are whatever the visitor sent)
 *   cf-connecting-ip  the CF-Connecting-IP header, when the site is behind Cloudflare
 * See /api/health/ip (with IP_DIAGNOSTICS=true) to check which one your host provides.
 */
export function clientIpFrom(request: Request): string | null {
  const source = process.env.CLIENT_IP_SOURCE?.trim().toLowerCase() || 'x-real-ip';
  if (source === 'x-forwarded-for') {
    const entries = request.headers.get('x-forwarded-for')?.split(',') ?? [];
    return entries[entries.length - 1]?.trim() || null;
  }
  if (source === 'cf-connecting-ip') return request.headers.get('cf-connecting-ip')?.trim() || null;
  return request.headers.get('x-real-ip')?.trim() || null;
}

/**
 * Sent with every proxied backend call so the backend rate-limits and audit-logs the real
 * user rather than this server (see backend/src/common/utils/client-ip.util.ts).
 */
export function proxyHeaders(request: Request): Record<string, string> {
  const secret = process.env.PROXY_SHARED_SECRET;
  const clientIp = clientIpFrom(request);
  if (!secret || !clientIp) return {};
  return { 'x-client-ip': clientIp, 'x-proxy-secret': secret };
}

export const REFRESH_TOKEN_COOKIE = 'refresh_token';

// Must stay in the same ballpark as the backend's REFRESH_TOKEN_TTL_DAYS (see
// backend/.env.example) — this only bounds how long the browser keeps the cookie, the
// backend independently enforces the token's real expiry.
export const REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
