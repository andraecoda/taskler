'use client';

import { Eyebrow } from '@/components/premium/SectionHeading';
import { PremiumButton } from '@/components/premium/Button';
import { TASK_TYPE_META, type TaskTypeKey } from '@/features/kobo/constants';
import { rateRange, usePublicPackages } from '@/features/landing/api';
import { formatNaira } from '@/lib/currency';

const TASK_ORDER: TaskTypeKey[] = ['subscribe', 'comment', 'like', 'follow', 'like_comment'];

export function Hero() {
  const { packages } = usePublicPackages();
  const cheapest = Math.min(...packages.map((pkg) => pkg.price));
  const top = packages[packages.length - 1];

  return (
    <section className="overflow-hidden px-6 pb-20 pt-16 sm:px-8 sm:pt-24">
      <div className="mx-auto grid max-w-[1120px] items-center gap-16 lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <Eyebrow>Paid social engagement</Eyebrow>
          <h1 className="mt-5 mb-6 font-pd-display text-[44px] font-semibold leading-[1.05] tracking-[-.03em] text-pd-text sm:text-[56px] lg:text-[68px]">
            Turn taps into
            <br />
            <span className="text-pd-accent">take-home.</span>
          </h1>
          <p className="mb-9 max-w-[460px] text-[18px] leading-relaxed text-pd-text-muted">
            Like a page, follow a creator, subscribe to a channel, drop a comment — earn a fixed amount for every
            task, paid to your wallet. Cash out to your bank or put it toward a Christmas hamper.
          </p>
          <div className="mb-12 flex flex-wrap gap-3.5">
            <PremiumButton href="/register">Start earning</PremiumButton>
            <PremiumButton href="/how-it-works" variant="secondary">
              See how payouts work
            </PremiumButton>
          </div>
          <ul className="flex flex-wrap gap-x-8 gap-y-3 text-[14px] text-pd-text-muted">
            <li>
              Packages from <strong className="font-semibold text-pd-text">{formatNaira(cheapest)}</strong>
            </li>
            <li>
              <strong className="font-semibold text-pd-text">Bi-weekly</strong> payouts to your bank
            </li>
            <li>
              <strong className="font-semibold text-pd-text">Live Bazaar</strong> every Wed &amp; Fri
            </li>
          </ul>
        </div>

        <div className="relative flex justify-center">
          <div
            aria-hidden
            className="absolute -inset-16 -z-10 rounded-full bg-gradient-to-br from-pd-accent/[.16] via-pd-gold/[.10] to-transparent blur-3xl"
          />
          <div className="w-full max-w-[380px] rounded-pd-xl border border-hairline bg-surface p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,.25)] sm:p-7">
            <div className="mb-6 flex items-center justify-between">
              <span className="text-[13px] font-medium text-pd-text-muted">What each task pays</span>
              <span className="rounded-full bg-pd-accent-soft px-2.5 py-1 text-[11px] font-semibold text-pd-accent">
                Per task
              </span>
            </div>
            <ul className="flex flex-col gap-4">
              {TASK_ORDER.map((key) => {
                const meta = TASK_TYPE_META[key];
                const { min, max } = rateRange(packages, key);
                return (
                  <li key={key} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-pd-text">
                        <meta.icon className="h-4 w-4" aria-hidden />
                      </div>
                      <span className="truncate text-[13.5px] font-medium text-pd-text">{meta.label}</span>
                    </div>
                    <div className="shrink-0 text-[13.5px] font-semibold text-pd-accent">
                      {min === max ? formatNaira(min) : `${formatNaira(min)} – ${formatNaira(max)}`}
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-5 border-t border-hairline pt-5 text-[12.5px] leading-relaxed text-pd-text-muted">
              Your rate depends on your package —{' '}
              {top ? (
                <>
                  <span className="font-medium text-pd-text">{top.name}</span> pays the most.{' '}
                </>
              ) : null}
              <a href="#packages" className="font-semibold text-pd-text hover:text-pd-accent">
                Compare packages →
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
