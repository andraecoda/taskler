'use client';

import { useQuery } from '@tanstack/react-query';
import { PACKAGES, type PackageDef, type TaskTypeKey } from '@/features/kobo/constants';
import type { ApiPackage } from '@/features/kobo/types';
import { apiRequest } from '@/lib/api-client';

/** GET /stats — real platform totals (demo accounts are excluded server-side). */
export interface PublicStats {
  earners: number;
  paidOut: number;
  tasksCompleted: number;
  hampersDelivered: number;
  bazaarItemsWon: number;
  generatedAt: string;
}

export function usePublicStats() {
  return useQuery({
    queryKey: ['public-stats'],
    queryFn: () => apiRequest<PublicStats>('/stats'),
    staleTime: 5 * 60_000,
  });
}

/**
 * GET /packages is public. Packages come back from the server sorted however it likes, so
 * they're ordered by price here. Until the answer arrives (or if the API can't be reached)
 * the built-in table — the same prices the server is seeded with — keeps the page complete.
 */
export function usePublicPackages(): { packages: PackageDef[]; isLive: boolean } {
  const query = useQuery({
    queryKey: ['packages', 'public'],
    queryFn: () => apiRequest<ApiPackage[]>('/packages'),
    staleTime: 5 * 60_000,
  });
  if (!query.data || query.data.length === 0) return { packages: PACKAGES, isLive: false };
  const packages = [...query.data]
    .sort((a, b) => a.price - b.price)
    .map((pkg) => ({
      tier: pkg.tier,
      name: pkg.name,
      price: pkg.price,
      rates: pkg.rates as Record<TaskTypeKey, number>,
    }));
  return { packages, isLive: true };
}

/** Lowest and highest rate for a task type across all packages. */
export function rateRange(packages: PackageDef[], key: TaskTypeKey): { min: number; max: number } {
  const rates = packages.map((pkg) => pkg.rates[key]).filter((rate) => typeof rate === 'number');
  return { min: Math.min(...rates), max: Math.max(...rates) };
}
