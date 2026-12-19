/** Formats an ISO date string (YYYY-MM-DD) as e.g. "Thu, 28 Aug" — matches the reference's payout-date style. */
export function formatShortDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return date.toLocaleDateString('en-NG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

/** Formats a full ISO timestamp in Lagos time, e.g. "18 Dec 2026". */
export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Lagos',
  });
}
