'use client';

import { CountUp } from '@/components/kobo/CountUp';
import { Reveal } from '@/components/kobo/Reveal';
import { usePublicStats, type PublicStats } from '@/features/landing/api';

interface Stat {
  value: number;
  prefix: string;
  suffix: string;
  decimals: number;
  label: string;
}

/** 1,234,567 → { 1.2, 'M' } so big totals stay readable. */
function compact(value: number): { value: number; suffix: string; decimals: number } {
  if (value >= 1_000_000) return { value: value / 1_000_000, suffix: 'M', decimals: 1 };
  if (value >= 10_000) return { value: value / 1_000, suffix: 'K', decimals: 0 };
  return { value, suffix: '', decimals: 0 };
}

function toStats(data: PublicStats): Stat[] {
  const candidates: Array<{ raw: number; prefix?: string; label: string }> = [
    { raw: data.paidOut, prefix: '₦', label: 'Paid out to earners’ bank accounts' },
    { raw: data.earners, label: 'People earning on CleekTap' },
    { raw: data.tasksCompleted, label: 'Tasks completed and paid' },
    { raw: data.hampersDelivered, label: 'Christmas hampers delivered' },
    { raw: data.bazaarItemsWon, label: 'Items won in the Live Bazaar' },
  ];
  return candidates
    .filter((c) => c.raw > 0)
    .slice(0, 3)
    .map((c) => {
      const { value, suffix, decimals } = compact(c.raw);
      return { value, suffix, decimals, prefix: c.prefix ?? '', label: c.label };
    });
}

/**
 * Real platform totals from GET /stats. A figure that's still zero is left out rather than
 * shown, and the band disappears entirely until there's something to show.
 */
export function StatsBandSection() {
  const { data } = usePublicStats();
  const stats = data ? toStats(data) : [];
  if (stats.length === 0) return null;

  return (
    <div className="border-y border-hairline bg-surface-2">
      <div className="mx-auto max-w-[1120px] px-6 py-20 sm:px-8">
        <Reveal>
          <div
            className={`grid grid-cols-1 gap-8 sm:gap-10 ${stats.length === 3 ? 'sm:grid-cols-3' : stats.length === 2 ? 'sm:grid-cols-2' : ''}`}
          >
            {stats.map((stat) => (
              <div key={stat.label}>
                <CountUp
                  value={stat.value}
                  prefix={stat.prefix}
                  suffix={stat.suffix}
                  decimals={stat.decimals}
                  className="font-pd-display text-[36px] font-semibold tracking-[-.02em] text-pd-text sm:text-[44px] lg:text-[52px]"
                />
                <div className="mt-2 text-[14px] text-pd-text-muted">{stat.label}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
