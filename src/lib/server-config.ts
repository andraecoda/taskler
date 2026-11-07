// Server-only config used by the /api/auth/* route handlers.
export const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api';

/**
 * Sent with every proxied backend call so the backend rate-limits and audit-logs the real
 * user rather than this server (see backend/src/common/utils/client-ip.util.ts). Vercel
 * sets x-real-ip itself, so a client can't choose the IP that gets forwarded.
 */
export function proxyHeaders(request: Request): Record<string, string> {
  const secret = process.env.PROXY_SHARED_SECRET;
  const clientIp =
    request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (!secret || !clientIp) return {};
  return { 'x-client-ip': clientIp, 'x-proxy-secret': secret };
}

export const REFRESH_TOKEN_COOKIE = 'refresh_token';

// Must stay in the same ballpark as the backend's REFRESH_TOKEN_TTL_DAYS (see
// backend/.env.example) — this only bounds how long the browser keeps the cookie, the
// backend independently enforces the token's real expiry.
export const REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
