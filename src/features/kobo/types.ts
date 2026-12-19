import type { PackageTier, TaskTypeKey } from './constants';

export interface ApiPackage {
  id: string;
  tier: PackageTier;
  name: string;
  price: number;
  rates: Record<TaskTypeKey, number>;
}

export interface BankDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
}

export type PackageSubscriptionStatus =
  | 'pending_transfer'
  | 'awaiting_confirmation'
  | 'confirmed'
  | 'rejected';

export interface PackageSubscriptionRequest {
  id: string;
  userId: string;
  packageId: string;
  package?: ApiPackage;
  status: PackageSubscriptionStatus;
  userMarkedPaidAt: string | null;
  confirmedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

export interface SubscribeResponse {
  request: PackageSubscriptionRequest;
  bankDetails: BankDetails;
}

export interface TaskPaymentIntent {
  taskId: string;
  amount: number;
  bankDetails: BankDetails;
}

export interface EarnerRates {
  currentPackage: ApiPackage;
  nextPackage: ApiPackage | null;
}

export interface AdvertiserRate {
  id: string;
  taskType: TaskTypeKey;
  unitCost: number;
}

/** GET /tasks/pricing — % of the base cost added for each day a task runs. */
export interface TaskPricing {
  durationDailyPercent: number;
}

export type TaskStatus = 'draft' | 'pending_payment' | 'live' | 'completed' | 'expired';
export type Platform = 'instagram' | 'youtube' | 'x' | 'facebook' | 'tiktok' | 'linkedin';

export interface Task {
  id: string;
  posterId: string;
  poster?: { fullName: string } | null;
  platform: Platform;
  taskType: TaskTypeKey;
  targetCount: number;
  completedCount: number;
  durationDays: number;
  url: string;
  status: TaskStatus;
  costPerAction: number;
  totalCost: number;
  paidAt: string | null;
  startedAt: string | null;
  userMarkedPaidAt: string | null;
  createdAt?: string;
}

/** A task as its poster sees it, from GET /tasks/mine. */
export interface PostedTask extends Task {
  /** When it stops taking submissions; null until it goes live. */
  endsAt: string | null;
  /** Proofs submitted and waiting for an admin. */
  pendingReviewCount: number;
}

export type SubmissionStatus = 'pending' | 'verified' | 'rejected';

/** One of the earner's own proofs, from GET /tasks/submissions. */
export interface TaskSubmission {
  id: string;
  taskId: string;
  amountPaid: number;
  proofUrl: string | null;
  verificationStatus: SubmissionStatus;
  /** The reviewer's note when it was rejected. */
  rejectionReason?: string | null;
  completedAt: string;
  task: Pick<Task, 'id' | 'platform' | 'taskType' | 'url'> | null;
}

export interface SubmissionTotals {
  count: number;
  amount: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TaskSubmissionsPage extends Paginated<TaskSubmission> {
  summary: Record<SubmissionStatus, SubmissionTotals>;
}

export interface WalletSummary {
  balance: number;
  totalEarnings: number;
  minWithdrawalBalance: number;
  maxWithdrawable: number;
  maxItemSpend: number;
  eligibleForWithdrawal: boolean;
  nextPayoutDate: string;
  walletFrozen?: boolean;
}

export type WalletDepositStatus = 'pending_transfer' | 'awaiting_confirmation' | 'confirmed' | 'rejected';

export interface WalletDeposit {
  id: string;
  amount: number;
  reference: string;
  status: WalletDepositStatus;
  userMarkedPaidAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

export interface CreateDepositResponse {
  deposit: WalletDeposit;
  bankDetails: BankDetails;
}

export interface WeeklySummary {
  tasksCompleted: number;
  earned: number;
  referralEarned: number;
}

export type WalletTransactionType =
  | 'earning'
  | 'withdrawal'
  | 'referral'
  | 'redemption'
  | 'adjustment'
  | 'deposit'
  | 'bazaar_bid'
  | 'bazaar_refund';

/** Types that take money out of the wallet — everything else is a credit. */
export const DEBIT_TRANSACTION_TYPES: ReadonlySet<WalletTransactionType> = new Set([
  'withdrawal',
  'redemption',
  'bazaar_bid',
]);

export interface WalletTransaction {
  id: string;
  type: WalletTransactionType;
  amount: number;
  reference: string | null;
  createdAt: string;
}

export interface ReferralsOverview {
  referralCode: string;
  commissionRate: number;
  referralCount: number;
  successfulReferralThreshold: number;
  referredUsers: Array<{
    id: string;
    fullName: string;
    hasActivePackage: boolean;
    tasksCompleted: number;
    commissionEarned: number;
  }>;
}

export interface Item {
  id: string;
  name: string;
  price: number;
  category: string;
  imageUrl: string | null;
  /** Minimum package tier required to redeem — null means every subscribed tier can. */
  minPackageTier: PackageTier | null;
  /** Its category is suspended from the store (electronics, for now — they go through the Live Bazaar). */
  suspended?: boolean;
}
