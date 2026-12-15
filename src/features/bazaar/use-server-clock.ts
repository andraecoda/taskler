'use client';

import { useEffect, useState } from 'react';

/**
 * Current time on the server's clock, ticking once a second. Countdowns use this so a
 * phone whose clock is a few minutes off still shows the right time left on a lot.
 */
export function useServerClock(serverTime: string | undefined, receivedAt: number): number {
  const [now, setNow] = useState(() => Date.now());
  // receivedAt is react-query's dataUpdatedAt: the local time the server's answer arrived.
  const offset = serverTime && receivedAt ? new Date(serverTime).getTime() - receivedAt : 0;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return now + offset;
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return '0:00';
  const total = Math.floor(ms / 1000);
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** A fresh key per bid attempt; a retry of the same attempt reuses it. */
export function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
