/** Mirrors backend/src/modules/bazaar — kept in sync by hand. */

export type BazaarSessionStatus = 'scheduled' | 'live' | 'closed';
export type BazaarLotStatus = 'live' | 'sold' | 'unsold' | 'cancelled';
export type BazaarBidStatus = 'leading' | 'outbid' | 'won' | 'refunded';
export type BazaarFulfilmentStatus = 'pending' | 'delivered' | 'cancelled';

export interface BazaarRules {
  minEntryBalance: number;
  minBidBalance: number;
  minIncrement: number;
  bidTimeoutSeconds: number;
  openWindowMinutes: number;
  maxParticipants: number;
  /** Different items each session puts up, picked at random. */
  itemsPerSession: number;
  /** Share of an outbid bid returned to the bidder (0–100); the rest is forfeited. */
  outbidRefundPercent: number;
}

export interface BazaarLot {
  id: string;
  sessionId: string;
  itemName: string;
  category: string;
  imageUrl: string | null;
  unitNumber: number;
  startingBid: number;
  status: BazaarLotStatus;
  currentBid: number | null;
  bidCount: number;
  endsAt: string;
  leaderSeat: number | null;
  leadingIsMe: boolean;
  minNextBid: number;
  winningBid: number | null;
  wonByMe: boolean;
  /** The leader (or winner) is a guest bidder, who has no seat. */
  leaderIsGuest: boolean;
}

export interface BazaarLineupItem {
  name: string;
  category: string;
  imageUrl: string | null;
  startingBid: number;
  units: number;
}

export interface BazaarSession {
  id: string;
  startsAt: string;
  closesAt: string;
  status: BazaarSessionStatus;
  participantCount: number;
  capacity: number;
  mySeat: number | null;
  lots: BazaarLot[];
  lineup: BazaarLineupItem[];
}

export interface BazaarOverview {
  serverTime: string;
  schedule: { timeZone: string; description: string };
  rules: BazaarRules;
  wallet: { balance: number; frozen: boolean };
  profileComplete: boolean;
  /** Details are on file, but the terms changed since they were accepted. */
  termsUpdated: boolean;
  live: BazaarSession | null;
  next: BazaarSession | null;
  recent: BazaarSession | null;
}

export interface BazaarParticipant {
  bankName: string;
  accountNumber: string;
  accountName: string;
  addressLine: string;
  city: string;
  state: string;
  nearestBusStop: string;
  deliveryPhone: string;
  /** Where bazaar notices go; null on details saved before it was asked (account email used). */
  contactEmail: string | null;
  termsAcceptedAt: string;
}

export type BazaarParticipantInput = Omit<BazaarParticipant, 'termsAcceptedAt' | 'contactEmail'> & {
  contactEmail: string;
  acceptTerms: boolean;
};

export interface BazaarLotBid {
  id: string;
  amount: number;
  seat: number | null;
  isGuest: boolean;
  isMine: boolean;
  createdAt: string;
}

export interface BazaarMyActivity {
  bids: Array<{
    id: string;
    lotId: string;
    itemName: string;
    amount: number;
    status: BazaarBidStatus;
    /** Returned to the wallet when outbid (half by default), or in full if a win was cancelled. */
    refundedAmount: number | null;
    /** Kept when outbid. */
    forfeitedAmount: number | null;
    createdAt: string;
  }>;
  wins: Array<BazaarLot & { soldAt: string | null; fulfilmentStatus: BazaarFulfilmentStatus }>;
}

export interface PlaceBidResponse {
  lot: BazaarLot;
  replayed: boolean;
}

/** GET /bazaar/showcase — the public view: prices and bid counts, never bidders. */
export interface BazaarShowcaseLot {
  id: string;
  itemName: string;
  category: string;
  imageUrl: string | null;
  unitNumber: number;
  status: BazaarLotStatus;
  startingBid: number;
  currentBid: number | null;
  bidCount: number;
  endsAt: string;
  winningBid: number | null;
  minNextBid: number;
  /** The current (or winning) bid came from a guest without an account. */
  leaderIsGuest: boolean;
}

export interface BazaarShowcaseSession {
  id: string;
  startsAt: string;
  closesAt: string;
  status: BazaarSessionStatus;
  participantCount: number;
  capacity: number;
  lots: BazaarShowcaseLot[];
  lineup: BazaarLineupItem[];
}

export interface BazaarPublicWinner {
  lotId: string;
  itemName: string;
  category: string;
  imageUrl: string | null;
  winningBid: number;
  /** First name and last initial, e.g. "Chinedu O." */
  winnerName: string;
  isGuest: boolean;
  soldAt: string | null;
}

export interface BazaarDayResults {
  sessionId: string;
  startsAt: string;
  closesAt: string;
  winners: BazaarPublicWinner[];
}

export interface BazaarShowcase {
  serverTime: string;
  schedule: { timeZone: string; description: string };
  rules: Pick<
    BazaarRules,
    | 'minEntryBalance'
    | 'minBidBalance'
    | 'minIncrement'
    | 'bidTimeoutSeconds'
    | 'maxParticipants'
    | 'itemsPerSession'
    | 'outbidRefundPercent'
  >;
  live: BazaarShowcaseSession | null;
  next: BazaarShowcaseSession | null;
  recent: BazaarShowcaseSession | null;
  /** Sessions that finished earlier today (Lagos time), with what was won and for how much. */
  todaysResults?: BazaarDayResults[];
  /** Bidding without an account (email + card payment). Off when payments aren't set up. */
  guestBidding: { enabled: boolean };
}

export type GuestBidStatus =
  | 'pending_payment'
  | 'leading'
  | 'outbid'
  | 'not_placed'
  | 'won'
  | 'refunded'
  | 'payment_mismatch';

/** GET /bazaar/guest/bids/:reference */
export interface GuestBid {
  reference: string;
  /** Masked, e.g. j***e@gmail.com. */
  email: string;
  amount: number;
  status: GuestBidStatus;
  paidAt: string | null;
  forfeitedAmount: number | null;
  deliverySubmitted: boolean;
  serverTime: string;
  lot: {
    id: string;
    itemName: string;
    category: string;
    status: BazaarLotStatus;
    currentBid: number | null;
    bidCount: number;
    endsAt: string;
    minNextBid: number;
  } | null;
}

export interface StartGuestBidInput extends GuestClaimInput {
  lotId: string;
  email: string;
  amount: number;
  acceptGuestTerms: boolean;
}

export interface GuestClaimInput {
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  nearestBusStop: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface LegalDocument {
  title: string;
  bodyHtml: string;
}
