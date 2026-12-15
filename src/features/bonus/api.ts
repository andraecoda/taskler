import { apiRequest } from '@/lib/api-client';
import type {
  BazaarShowcase,
  GuestBid,
  GuestClaimInput,
  StartGuestBidInput,
} from '@/features/bazaar/types';
import type { Item } from '@/features/kobo/types';

/** GET /items is public — the bonus catalog is browsable without an account. */
export function fetchBonusItems(): Promise<Item[]> {
  return apiRequest<Item[]>('/items');
}

/** GET /bazaar/showcase is public too — the Live Bazaar board, without bidder details. */
export function fetchBazaarShowcase(): Promise<BazaarShowcase> {
  return apiRequest<BazaarShowcase>('/bazaar/showcase');
}

/** Bid without an account: returns the Paystack checkout to send the guest to. */
export function startGuestBid(input: StartGuestBidInput): Promise<{ reference: string; authorizationUrl: string }> {
  return apiRequest('/bazaar/guest/bids', { method: 'POST', body: JSON.stringify(input) });
}

/** Also confirms the payment server-side if it still looks pending. */
export function fetchGuestBid(reference: string): Promise<GuestBid> {
  return apiRequest<GuestBid>(`/bazaar/guest/bids/${encodeURIComponent(reference)}`);
}

export function claimGuestWin(reference: string, input: GuestClaimInput): Promise<GuestBid> {
  return apiRequest<GuestBid>(`/bazaar/guest/bids/${encodeURIComponent(reference)}/claim`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

/** Storefront groups no longer offered on the bonus page. */
export const HIDDEN_BONUS_GROUP_KEYS: ReadonlySet<string> = new Set(['clothing', 'subscriptions']);
