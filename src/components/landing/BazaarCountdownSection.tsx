'use client';

import Link from 'next/link';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Gavel, Trophy } from 'lucide-react';
import { Reveal } from '@/components/kobo/Reveal';
import { BAZAAR_TIME_ZONE, nextBazaarStart, runningBazaarStart } from '@/features/bazaar/schedule';
import type { BazaarDayResults, BazaarLineupItem, BazaarShowcase } from '@/features/bazaar/types';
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

function formatTime(iso: string, timeZone: string) {
  return new Date(iso).toLocaleString('en-NG', { hour: 'numeric', minute: '2-digit', timeZone });
}

/** True after the first client render — the countdown depends on the visitor's clock. */
const noSubscription = () => () => {};
function useMounted() {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}

/**
 * Home-page feature, always shown:
 * - while a session is on: that it's live now;
 * - for the rest of a bazaar day: the day's winners, what they won and for how much;
 * - always (outside a live session): a countdown to the next session and what's up for grabs.
 * Times come from the server when it has answered, otherwise from the fixed timetable.
 */
export function BazaarCountdownSection() {
  // Same key as the bonus page's showcase, so both share one cached answer.
  const query = useQuery({
    queryKey: ['bazaar', 'showcase'],
    queryFn: fetchBazaarShowcase,
    refetchInterval: (q) => (q.state.data?.live ? 15_000 : 60_000),
  });
  const mounted = useMounted();
  const now = useServerClock(query.data?.serverTime, query.dataUpdatedAt);
  const data = query.data;
  const timeZone = data?.schedule.timeZone ?? BAZAAR_TIME_ZONE;

  const nextStartsAt = data?.next?.startsAt ?? new Date(nextBazaarStart(now)).toISOString();
  const msLeft = new Date(nextStartsAt).getTime() - now;

  // When the countdown reaches zero, ask the server again so the section flips to "live now".
  const refetchedFor = useRef<string | null>(null);
  const { refetch } = query;
  useEffect(() => {
    if (msLeft <= 0 && refetchedFor.current !== nextStartsAt) {
      refetchedFor.current = nextStartsAt;
      void refetch();
    }
  }, [msLeft, nextStartsAt, refetch]);

  const results = data?.todaysResults ?? [];
  // Without the server's answer, go by the timetable.
  const liveByTimetable = !data && mounted && runningBazaarStart(now) !== null;

  return (
    <section className="px-6 pt-16 sm:px-8 sm:pt-20">
      <div className="mx-auto max-w-[1120px]">
        <Reveal>
          <div className="overflow-hidden rounded-pd-xl bg-pd-text px-7 py-10 sm:px-12 sm:py-14">
            {data?.live ? (
              <LiveNow data={data} />
            ) : liveByTimetable ? (
              <LiveNowFallback />
            ) : (
              <Upcoming
                data={data}
                startsAt={nextStartsAt}
                timeZone={timeZone}
                msLeft={mounted ? msLeft : null}
                afterResults={results.length > 0}
              />
            )}
            {results.length > 0 && <TodaysWinners results={results} timeZone={timeZone} />}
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

function Countdown({ msLeft }: { msLeft: number | null }) {
  return (
    <div className="mt-7 grid max-w-[420px] grid-cols-4 gap-2.5" role="timer" aria-live="off">
      {splitCountdown(msLeft ?? 0).map((part) => (
        <div key={part.label} className="rounded-pd-lg bg-surface/10 px-2 py-3 text-center">
          <div className="font-pd-display text-[28px] font-semibold tabular-nums text-surface sm:text-[34px]">
            {msLeft === null ? '--' : String(part.value).padStart(2, '0')}
          </div>
          <div className="mt-0.5 text-[11px] uppercase tracking-[.08em] text-surface/60">{part.label}</div>
        </div>
      ))}
    </div>
  );
}

function Upcoming({
  data,
  startsAt,
  timeZone,
  msLeft,
  afterResults,
}: {
  data: BazaarShowcase | undefined;
  startsAt: string;
  timeZone: string;
  msLeft: number | null;
  /** Today's session has finished and its winners are shown below. */
  afterResults: boolean;
}) {
  // The lineup is only known once the server has created the session.
  const next = data?.next && data.next.startsAt === startsAt ? data.next : null;
  const lineup: BazaarLineupItem[] = next?.lineup ?? [];
  const items = [...lineup].sort((a, b) => b.startingBid - a.startingBid).slice(0, PREVIEW_ITEMS);
  const more = lineup.length - items.length;
  const rules = data?.rules;

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
      <div>
        <Eyebrow live={false} />
        <h2 className="max-w-[460px] font-pd-display text-[28px] font-semibold leading-tight text-surface sm:text-[34px]">
          {afterResults ? 'Missed today? Bid in the next one.' : 'Bid live for your Christmas.'}
        </h2>
        <p className="mt-3 max-w-[460px] text-[15px] text-surface/70">
          Next session:{' '}
          {/* msLeft is null until the page runs in the browser; dates are formatted there only. */}
          <span className="font-medium text-surface">{msLeft === null ? '…' : formatSlot(startsAt, timeZone)}</span>{' '}
          (Lagos time).{' '}
          {rules ? (
            <>
              {rules.itemsPerSession} items, picked at random, go to the highest bidder when the{' '}
              {Math.round(rules.bidTimeoutSeconds / 60)}-minute countdown runs out. Have{' '}
              {formatNaira(rules.minEntryBalance)} in your wallet to take
              {next && next.capacity > 0 ? ` one of ${next.capacity} seats` : ' a seat'}.
            </>
          ) : (
            <>Items go to the highest bidder.</>
          )}
        </p>

        <Countdown msLeft={msLeft} />

        {data && <GuestNote data={data} />}
        <Actions primary="Sign up to bid" guest={Boolean(data?.guestBidding?.enabled)} />
      </div>

      <div>
        <div className="mb-3 text-[12px] font-medium uppercase tracking-[.08em] text-surface/60">
          Up for bidding next session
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

/** Winners of the sessions that finished earlier today — shown until midnight, Lagos time. */
function TodaysWinners({ results, timeZone }: { results: BazaarDayResults[]; timeZone: string }) {
  const several = results.length > 1;
  return (
    <div className="mt-10 border-t border-surface/15 pt-8">
      <div className="mb-4 flex items-center gap-2 text-[12px] font-medium uppercase tracking-[.08em] text-surface/60">
        <Trophy className="h-3.5 w-3.5" aria-hidden />
        Today&apos;s winners
      </div>
      <div className="flex flex-col gap-6">
        {results.map((session) => (
          <div key={session.sessionId}>
            {several && (
              <div className="mb-2 text-[13px] text-surface/60">
                {formatTime(session.startsAt, timeZone)} session
              </div>
            )}
            {session.winners.length === 0 ? (
              <p className="text-[14px] text-surface/70">No winning bids in this session.</p>
            ) : (
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {session.winners.map((winner) => (
                  <li
                    key={winner.lotId}
                    className="flex items-center justify-between gap-4 rounded-pd-lg bg-surface/[.06] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[14.5px] font-medium text-surface">{winner.itemName}</div>
                      <div className="truncate text-[12.5px] text-surface/60">
                        Won by {winner.winnerName}
                        {winner.isGuest ? ' (guest)' : ''}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-[10.5px] uppercase tracking-[.06em] text-surface/50">Winning bid</div>
                      <div className="text-[15px] font-semibold text-surface">{formatNaira(winner.winningBid)}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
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
        The Live Bazaar is on right now.
      </h2>
      <p className="mt-3 max-w-[560px] text-[15px] text-surface/70">
        {open > 0 ? `${open} item${open === 1 ? '' : 's'} still open` : 'Items are being put up'} ·{' '}
        {live.capacity > 0
          ? `${live.participantCount} of ${live.capacity} seats taken`
          : `${live.participantCount} bidder${live.participantCount === 1 ? '' : 's'} seated`}
        . Sign up, fund your wallet with {formatNaira(data.rules.minEntryBalance)} and grab a seat while they last.
      </p>
      <GuestNote data={data} />
      <Actions primary="Sign up to bid" guest={Boolean(data.guestBidding?.enabled)} />
    </div>
  );
}

/** The timetable says a session is on, but the server hasn't answered yet. */
function LiveNowFallback() {
  return (
    <div>
      <Eyebrow live />
      <h2 className="max-w-[560px] font-pd-display text-[28px] font-semibold leading-tight text-surface sm:text-[34px]">
        The Live Bazaar is on right now.
      </h2>
      <p className="mt-3 max-w-[560px] text-[15px] text-surface/70">
        Items are going to the highest bidder. Sign up and fund your wallet to grab a seat.
      </p>
      <Actions primary="Sign up to bid" guest={false} />
    </div>
  );
}
