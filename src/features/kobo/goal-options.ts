import { Gift, Wallet, type LucideIcon } from 'lucide-react';

/** Must match the backend's Item.category for hampers (CHRISTMAS_HAMPER_CATEGORY). */
export const CHRISTMAS_HAMPER_CATEGORY = 'Christmas hampers';

export const GOAL_OPTIONS: Array<{
  key: 'funds_withdrawal' | 'christmas_hamper';
  icon: LucideIcon;
  title: string;
  description: string;
}> = [
  {
    key: 'funds_withdrawal',
    icon: Wallet,
    title: 'Cash withdrawal',
    description: "Earn toward a payout to your bank account once you're eligible.",
  },
  {
    key: 'christmas_hamper',
    icon: Gift,
    title: 'Christmas hamper',
    description: 'Earn toward a Christmas hamper for your home — or gift one to family.',
  },
];
