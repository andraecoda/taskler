'use client';

import { useQuery } from '@tanstack/react-query';
import { Reveal } from '@/components/kobo/Reveal';
import { PremiumPackageCard } from '@/components/premium/PackageCard';
import { SectionHeading } from '@/components/premium/SectionHeading';
import { fetchBonusItems } from '@/features/bonus/api';
import { categoryAccessForTier } from '@/features/bonus/constants';
import { usePublicPackages } from '@/features/landing/api';

/** Public pricing: the same package cards as the dashboard, from GET /packages. */
export function PackagesSection() {
  const { packages } = usePublicPackages();
  const itemsQuery = useQuery({ queryKey: ['bonus-items'], queryFn: fetchBonusItems });
  const middle = packages.length === 3 ? packages[1].tier : undefined;

  return (
    <section id="packages" className="px-6 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1120px]">
        <Reveal>
          <SectionHeading
            eyebrow="Packages"
            title="Your package sets your rate."
            description="Every package unlocks the same task types and grows what you can redeem in the bonus store. Upgrade any time."
          />
        </Reveal>
        <Reveal>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {packages.map((pkg) => (
              <PremiumPackageCard
                key={pkg.tier}
                pkg={pkg}
                badgeLabel={pkg.tier === middle ? 'Most popular' : undefined}
                cta={{ label: 'Get started', href: '/register' }}
                categories={itemsQuery.data ? categoryAccessForTier(pkg.tier, itemsQuery.data) : undefined}
              />
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
