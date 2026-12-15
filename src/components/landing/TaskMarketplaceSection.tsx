'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Reveal } from '@/components/kobo/Reveal';
import { SectionHeading } from '@/components/premium/SectionHeading';
import { PLATFORM_LABELS, TASK_TYPE_META, type TaskTypeKey } from '@/features/kobo/constants';
import { usePublicPackages } from '@/features/landing/api';
import { formatNaira } from '@/lib/currency';

const TASK_ORDER: TaskTypeKey[] = ['like', 'follow', 'subscribe', 'comment', 'like_comment'];

/** Where each task type usually comes from — matches the platforms advertisers can post to. */
const TASK_PLATFORMS: Record<TaskTypeKey, string> = {
  like: `${PLATFORM_LABELS.instagram} · ${PLATFORM_LABELS.facebook} · ${PLATFORM_LABELS.tiktok}`,
  follow: `${PLATFORM_LABELS.instagram} · ${PLATFORM_LABELS.x} · ${PLATFORM_LABELS.tiktok}`,
  subscribe: PLATFORM_LABELS.youtube,
  comment: `${PLATFORM_LABELS.instagram} · ${PLATFORM_LABELS.youtube} · ${PLATFORM_LABELS.facebook}`,
  like_comment: `${PLATFORM_LABELS.instagram} · ${PLATFORM_LABELS.facebook}`,
};

export function TaskMarketplaceSection() {
  const { packages } = usePublicPackages();

  return (
    <section id="tasks" className="px-6 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1120px]">
        <Reveal>
          <SectionHeading
            eyebrow="Task rates"
            title="Every task, priced up front."
            description="You know what a task pays before you start it. Advertisers post new tasks around the clock, and your package sets your rate."
          />
        </Reveal>
        <Reveal>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TASK_ORDER.map((key) => {
              const meta = TASK_TYPE_META[key];
              return (
                <div
                  key={key}
                  className="rounded-pd-lg border border-hairline bg-surface p-6 shadow-[0_1px_2px_rgba(0,0,0,.03)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,.25)] motion-reduce:hover:translate-y-0"
                >
                  <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-full bg-pd-accent-soft text-pd-accent">
                    <meta.icon className="h-[18px] w-[18px]" aria-hidden />
                  </div>
                  <h3 className="mb-1.5 font-pd-display text-[16px] font-semibold text-pd-text">{meta.label}</h3>
                  <div className="mb-4 text-[12px] uppercase tracking-[.06em] text-pd-text-faint">
                    {TASK_PLATFORMS[key]}
                  </div>
                  <dl className="grid grid-cols-3 gap-2 border-t border-hairline pt-3.5">
                    {packages.map((pkg) => (
                      <div key={pkg.tier}>
                        <dt className="text-[11px] text-pd-text-faint">{pkg.name}</dt>
                        <dd className="text-[14px] font-semibold text-pd-text">{formatNaira(pkg.rates[key])}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })}
            <Link
              href="/register"
              className="group flex flex-col justify-between rounded-pd-lg bg-pd-text p-6 text-surface transition-transform duration-200 hover:-translate-y-1 motion-reduce:hover:translate-y-0"
            >
              <div>
                <h3 className="mb-1.5 font-pd-display text-[18px] font-semibold">Ready to start?</h3>
                <p className="text-[13.5px] text-surface/70">
                  Create an account, pick a package and the open tasks appear in your dashboard.
                </p>
              </div>
              <div className="mt-6 flex items-center gap-1.5 text-[14px] font-semibold">
                Create your account{' '}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </div>
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
