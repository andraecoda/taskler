import type { Metadata } from 'next';
import { BazaarShowcase } from '@/components/bonus/BazaarShowcase';
import { BonusCatalog } from '@/components/bonus/BonusCatalog';

export const metadata: Metadata = {
  title: 'Bonus store · CleekTap',
  description:
    'Redeem your CleekTap wallet for Christmas hampers and food items, or bid live for rice, goats, phones, laptops and cash prizes in the Live Bazaar.',
};

export default function BonusPage() {
  return (
    <>
      <BazaarShowcase />
      <BonusCatalog />
    </>
  );
}
