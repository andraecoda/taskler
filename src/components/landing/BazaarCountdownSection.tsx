'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Gavel } from 'lucide-react';
import { Reveal } from '@/components/kobo/Reveal';
import type { BazaarShowcase } from '@/features/bazaar/types';
import { useServerClock } from '@/features/bazaar/use-server-clock';
import { fetchBazaarShowcase } from '@/features/bonus/api';
import { formatNaira } from '@/lib/currency';

const PREVIEW_ITEMS = 5;

function splitCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return [
    { label: 'Days', value: Math.floor(total / 86_400) },
    { label: 'Hours', value: Math.floor((total % 86_400) / 3600) },
    { label: 'Mins', value: Math.floor((total % 3600) / 60) },
    { label: 'Secs', value: total % 60 },
  ];
}

function formatSlot(iso: string, timeZone: string) {
  return new Date(iso).toLocaleString('en-NG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  });
}

/** Home-page feature: a live countdown to the next Live Bazaar session (or a "live now" banner). */
export function BazaarCountdownSection() {
  // Same key as the bonus page's showcase, so both share one cached answer.
  const query = useQuery({
    queryKey: ['bazaar', 'showcase'],
    queryFn: fetchBazaarShowcase,
    refetchInterval: (q) => (q.state.data?.live ? 15_000 : 60_000),
  });
  const now = useServerClock(query.data?.serverTime, query.dataUpdatedAt);
  const data = query.data;

  // When the countdown reaches zero, ask the server again so the banner flips to "live now".
  const msLeft = data?.next ? new Date(data.next.startsAt).getTime() - now : null;
  const refetchedFor = useRef<string | null>(null);
  const { refetch } = query;
  useEffect(() => {
    const startsAt = data?.next?.startsAt;
    if (!data?.live && startsAt && msLeft !== null && msLeft <= 0 && refetchedFor.current !== startsAt) {
      refetchedFor.current = startsAt;
      void refetch();
    }
  }, [data, msLeft, refetch]);

  // Nothing to feature (e.g. the API is unreachable): leave the home page as it was.
  if (!data || (!data.live && !data.next)) return null;

  return (
    <section className="px-6 pt-16 sm:px-8 sm:pt-20">
      <div className="mx-auto max-w-[1120px]">
        <Reveal>
          <div className="overflow-hidden rounded-pd-xl bg-pd-text px-7 py-10 sm:px-12 sm:py-14">
            {data.live ? <LiveNow data={data} /> : <Upcoming data={data} msLeft={msLeft ?? 0} />}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Eyebrow({ live }: { live: boolean }) {
  return (
    <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-surface/10 px-3 py-1 text-[12px] font-medium uppercase tracking-[.08em] text-surface">
      {live ? (
        <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" aria-hidden />
      ) : (
        <Gavel className="h-3.5 w-3.5" aria-hidden />
      )}
      {live ? 'Live Bazaar · live now' : 'Live Bazaar'}
    </div>
  );
}

function Actions({ primary, guest }: { primary: string; guest: boolean }) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <Link
        href="/register"
        className="inline-flex items-center justify-center gap-2 rounded-full bg-surface px-6 py-3 text-[15px] font-medium text-pd-text transition-transform hover:scale-[1.02]"
      >
        <Gavel className="h-4 w-4" aria-hidden />
        {primary}
      </Link>
      <Link
        href="/bonus#live-bazaar"
        className="inline-flex items-center justify-center rounded-full border border-surface/25 px-6 py-3 text-[15px] font-medium text-surface transition-colors hover:bg-surface/10"
      >
        {guest ? 'Bid as a guest' : 'How it works'}
      </Link>
    </div>
  );
}

/** One line on guest bidding, only when it's switched on. */
function GuestNote({ data }: { data: BazaarShowcase }) {
  if (!data.guestBidding?.enabled) return null;
  return (
    <p className="mt-3 max-w-[560px] text-[13.5px] text-surface/60">
      No account? Bid as a guest with just your email and a card or bank payment — but guests who are outbid lose the
      whole amount, while members get {data.rules.outbidRefundPercent}% back.
    </p>
  );
}

function Upcoming({ data, msLeft }: { data: BazaarShowcase; msLeft: number }) {
  const next = data.next!;
  const items = [...next.lineup].sort((a, b) => b.startingBid - a.startingBid).slice(0, PREVIEW_ITEMS);
  const more = next.lineup.length - items.length;

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
      <div>
        <Eyebrow live={false} />
        <h2 className="max-w-[460px] font-pd-display text-[28px] font-semibold leading-tight text-surface sm:text-[34px]">
          Bid live for your Christmas.
        </h2>
        <p className="mt-3 max-w-[460px] text-[15px] text-surface/70">
          Next session:{' '}
          <span className="font-medium text-surface">{formatSlot(next.startsAt, data.schedule.timeZone)}</span> (Lagos
          time). {data.rules.itemsPerSession} items, picked at random, go to the highest bidder when the{' '}
          {Math.round(data.rules.bidTimeoutSeconds / 60)}-minute countdown runs out. Have{' '}
          {formatNaira(data.rules.minEntryBalance)} in your wallet to take
          {next.capacity > 0 ? ` one of ${next.capacity} seats` : ' a seat'}.
        </p>

        <div className="mt-7 grid max-w-[420px] grid-cols-4 gap-2.5" role="timer" aria-live="off">
          {splitCountdown(msLeft).map((part) => (
            <div key={part.label} className="rounded-pd-lg bg-surface/10 px-2 py-3 text-center">
              <div className="font-pd-display text-[28px] font-semibold tabular-nums text-surface sm:text-[34px]">
                {String(part.value).padStart(2, '0')}
              </div>
              <div className="mt-0.5 text-[11px] uppercase tracking-[.08em] text-surface/60">{part.label}</div>
            </div>
          ))}
        </div>

        <GuestNote data={data} />
        <Actions primary="Sign up to bid" guest={Boolean(data.guestBidding?.enabled)} />
      </div>

      <div>
        <div className="mb-3 text-[12px] font-medium uppercase tracking-[.08em] text-surface/60">
          Up for bidding this session
        </div>
        {items.length === 0 ? (
          <p className="text-[14px] text-surface/70">The lineup will be announced soon.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li
                key={item.name}
                className="flex items-center justify-between gap-4 rounded-pd-lg bg-surface/[.06] px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-[14.5px] font-medium text-surface">{item.name}</div>
                  <div className="text-[11px] uppercase tracking-[.06em] text-surface/50">{item.category}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-[10.5px] uppercase tracking-[.06em] text-surface/50">Opens at</div>
                  <div className="text-[15px] font-semibold text-surface">{formatNaira(item.startingBid)}</div>
                </div>
              </li>
            ))}
            {more > 0 && (
              <li className="px-1 pt-1 text-[13px] text-surface/60">
                + {more} more item{more === 1 ? '' : 's'}
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}

function LiveNow({ data }: { data: BazaarShowcase }) {
  const live = data.live!;
  const open = live.lots.filter((lot) => lot.status === 'live').length;
  return (
    <div>
      <Eyebrow live />
      <h2 className="max-w-[560px] font-pd-display text-[28px] font-semibold leading-tight text-surface sm:text-[34px]">
        Bidding is happening right now.
      </h2>
      <p className="mt-3 max-w-[560px] text-[15px] text-surface/70">
        {open > 0 ? `${open} item${open === 1 ? '' : 's'} still open` : 'Items are being put up'} ·{' '}
        {live.capacity > 0
          ? `${live.participantCount} of ${live.capacity} seats taken`
          : `${live.participantCount} bidder${live.participantCount === 1 ? '' : 's'} seated`}
        . Sign up, fund your wallet with{' '}
        {formatNaira(data.rules.minEntryBalance)} and grab a seat while they last.
      </p>
      <GuestNote data={data} />
      <Actions primary="Sign up to bid" guest={Boolean(data.guestBidding?.enabled)} />
    </div>
  );
}
