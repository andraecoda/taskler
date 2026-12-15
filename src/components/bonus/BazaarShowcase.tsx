'use client';

import { useQuery } from '@tanstack/react-query';
import { CalendarClock, Gavel, ShieldCheck, Timer, Wallet } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { GuestBidForm } from '@/components/bonus/GuestBidForm';
import { Reveal } from '@/components/kobo/Reveal';
import { PremiumButton } from '@/components/premium/Button';
import { SectionHeading } from '@/components/premium/SectionHeading';
import type { BazaarShowcaseLot, BazaarShowcaseSession } from '@/features/bazaar/types';
import { formatCountdown, useServerClock } from '@/features/bazaar/use-server-clock';
import { fetchBazaarShowcase } from '@/features/bonus/api';
import { formatNaira } from '@/lib/currency';
import { useAuth } from '@/lib/auth-context';

function formatSlot(iso: string, timeZone: string) {
  return new Date(iso).toLocaleString('en-NG', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  });
}

/** The Live Bazaar on the public bonus page: how it works, the live board, and what's next. */
export function BazaarShowcase() {
  const { status } = useAuth();
  const query = useQuery({
    queryKey: ['bazaar', 'showcase'],
    queryFn: fetchBazaarShowcase,
    refetchInterval: (q) => (q.state.data?.live ? 5_000 : 60_000),
  });
  const now = useServerClock(query.data?.serverTime, query.dataUpdatedAt);
  const data = query.data;

  // Signed-in members bid from their dashboard (with their wallet); guest bidding is for
  // visitors without an account, and only when card payments are set up.
  const guestBidding = status !== 'authenticated' && Boolean(data?.guestBidding?.enabled);

  const cta =
    status === 'authenticated'
      ? { href: '/dashboard/bazaar', label: data?.live ? 'Bid now' : 'Get a seat' }
      : { href: '/register', label: 'Sign up to bid' };

  return (
    <section id="live-bazaar" className="scroll-mt-24 border-b border-hairline px-6 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1120px]">
        <Reveal>
          <SectionHeading
            eyebrow="Live Bazaar"
            title="Bid live for your Christmas."
            description={`Every session puts up ${data?.rules.itemsPerSession ?? 5} items picked at random — bags of rice, live goats and chickens, Christmas hampers, Android phones, Windows laptops and cash prizes of up to ₦100,000. If nobody beats your bid before the countdown ends, it's yours.`}
          />
        </Reveal>

        <Reveal>
          <div className="mb-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Fact icon={CalendarClock} title="Twice a week">
              {data?.schedule.description ?? 'Wednesdays and Fridays at 12:00 noon and 6:00pm'} (Lagos time).
            </Fact>
            <Fact icon={Wallet} title={`${formatNaira(data?.rules.minEntryBalance ?? 10_000)} to join`}>
              Seats are first come, first served. You need {formatNaira(data?.rules.minBidBalance ?? 5_000)} in your
              wallet to keep bidding.
            </Fact>
            <Fact icon={Timer} title={`${Math.round((data?.rules.bidTimeoutSeconds ?? 300) / 60)}-minute countdown`}>
              Every bid restarts the clock. When it runs out, the last bidder wins.
            </Fact>
            <Fact icon={ShieldCheck} title={`Outbid? ${data?.rules.outbidRefundPercent ?? 50}% back`}>
              Your bid comes out of your wallet when you place it. If someone outbids you before the countdown ends,{' '}
              {data?.rules.outbidRefundPercent ?? 50}% is returned straight away and the rest is forfeited.
            </Fact>
          </div>
        </Reveal>

        {query.isLoading ? (
          <div className="h-40 animate-pulse rounded-pd-lg border border-hairline bg-surface-2" />
        ) : !data ? (
          <p className="rounded-pd-lg border border-hairline bg-surface-2 p-6 text-[14px] text-pd-text-muted">
            The Live Bazaar board couldn&apos;t load right now. Try again shortly.
          </p>
        ) : (
          <Reveal>
            {data.live ? (
              <Board
                title={
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" aria-hidden /> Live now
                  </span>
                }
                aside={`${data.live.participantCount} bidder${data.live.participantCount === 1 ? '' : 's'} seated`}
              >
                <LotGrid
                  lots={data.live.lots}
                  now={now}
                  guestBidding={guestBidding}
                  memberRefundPercent={data.rules.outbidRefundPercent}
                />
              </Board>
            ) : data.next ? (
              <Board
                title="Next session"
                aside={`${formatSlot(data.next.startsAt, data.schedule.timeZone)} · starts in ${formatCountdown(
                  new Date(data.next.startsAt).getTime() - now,
                )}`}
              >
                <Lineup session={data.next} />
              </Board>
            ) : (
              <p className="rounded-pd-lg border border-hairline bg-surface-2 p-6 text-[14px] text-pd-text-muted">
                The next session will be announced soon.
              </p>
            )}

            {data.live && data.next && (
              <p className="mt-4 text-[13.5px] text-pd-text-faint">
                Next session: {formatSlot(data.next.startsAt, data.schedule.timeZone)}.
              </p>
            )}

            {guestBidding && (
              <p className="mt-6 max-w-[720px] text-[13.5px] leading-relaxed text-pd-text-muted">
                <strong className="text-pd-text">No account? Bid as a guest.</strong> Enter your email and pay your
                bid by card, bank transfer or USSD
                {data.live ? ' using “Bid as a guest” on any live item' : ' once the session goes live'}. Guests
                have no wallet, so if you&apos;re outbid you lose the whole amount you paid — members get{' '}
                {data.rules.outbidRefundPercent}% back.
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <PremiumButton href={cta.href}>
                <Gavel className="h-4 w-4" aria-hidden />
                {cta.label}
              </PremiumButton>
              {status === 'authenticated' && (
                <PremiumButton href="/dashboard/wallet" variant="secondary">
                  Fund wallet
                </PremiumButton>
              )}
            </div>

            {data.recent && data.recent.lots.some((lot) => lot.status === 'sold') && (
              <div className="mt-12">
                <h3 className="mb-4 font-pd-display text-[18px] font-semibold text-pd-text">
                  Last session&apos;s winning bids
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {data.recent.lots
                    .filter((lot) => lot.status === 'sold')
                    .map((lot) => (
                      <div
                        key={lot.id}
                        className="flex items-center justify-between gap-3 rounded-pd-lg border border-hairline bg-surface px-4 py-3 text-[13.5px]"
                      >
                        <span className="truncate text-pd-text">{lot.itemName}</span>
                        <span className="shrink-0 font-semibold text-pd-text">{formatNaira(lot.winningBid ?? 0)}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </Reveal>
        )}
      </div>
    </section>
  );
}

function Fact({ icon: Icon, title, children }: { icon: typeof Gavel; title: string; children: ReactNode }) {
  return (
    <div className="rounded-pd-lg border border-hairline bg-surface p-5">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-pd-gold/10 text-pd-gold">
        <Icon className="h-[18px] w-[18px]" aria-hidden />
      </div>
      <div className="mb-1 text-[14.5px] font-semibold text-pd-text">{title}</div>
      <p className="text-[13.5px] leading-relaxed text-pd-text-muted">{children}</p>
    </div>
  );
}

function Board({ title, aside, children }: { title: ReactNode; aside: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-pd-display text-[20px] font-semibold text-pd-text">{title}</h3>
        <span className="text-[13px] text-pd-text-faint">{aside}</span>
      </div>
      {children}
    </div>
  );
}

function LotGrid({
  lots,
  now,
  guestBidding,
  memberRefundPercent,
}: {
  lots: BazaarShowcaseLot[];
  now: number;
  /** Show "Bid as a guest" on open items (signed-out visitors, payments set up). */
  guestBidding: boolean;
  memberRefundPercent: number;
}) {
  const [guestLotId, setGuestLotId] = useState<string | null>(null);
  if (lots.length === 0) {
    return <p className="text-[14px] text-pd-text-muted">Items are being put up — this refreshes on its own.</p>;
  }
  return (
    <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {lots.map((lot) => {
        const msLeft = new Date(lot.endsAt).getTime() - now;
        const open = lot.status === 'live' && msLeft > 0;
        const bidding = guestBidding && open && guestLotId === lot.id;
        return (
          <div
            key={lot.id}
            className={`rounded-pd-lg border bg-surface p-4 ${bidding ? 'border-pd-accent/50 sm:col-span-2' : 'border-hairline'}`}
          >
            <div className="mb-1 text-[13.5px] font-semibold text-pd-text">{lot.itemName}</div>
            <div className="text-[11px] uppercase tracking-[.06em] text-pd-text-faint">{lot.category}</div>
            <div className="mt-3 text-[11px] uppercase tracking-[.06em] text-pd-text-faint">
              {lot.status === 'sold' ? 'Sold for' : lot.currentBid === null ? 'Opens at' : 'Current bid'}
            </div>
            <div className="font-pd-display text-[20px] font-semibold text-pd-text">
              {formatNaira(lot.status === 'sold' ? (lot.winningBid ?? 0) : (lot.currentBid ?? lot.startingBid))}
            </div>
            <div className="mt-1 text-[12px] text-pd-text-muted">
              {lot.bidCount} bid{lot.bidCount === 1 ? '' : 's'}
              {lot.leaderIsGuest && lot.bidCount > 0 ? ' · led by a guest' : ''}
              {open ? ` · ${formatCountdown(msLeft)} left` : lot.status === 'sold' ? ' · sold' : ' · closed'}
            </div>
            {guestBidding && open && !bidding && (
              <PremiumButton size="sm" variant="secondary" className="mt-3 w-full" onClick={() => setGuestLotId(lot.id)}>
                Bid {formatNaira(lot.minNextBid)}+ as a guest
              </PremiumButton>
            )}
            {bidding && (
              <GuestBidForm
                lot={lot}
                memberRefundPercent={memberRefundPercent}
                onCancel={() => setGuestLotId(null)}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Lineup({ session }: { session: BazaarShowcaseSession }) {
  if (session.lineup.length === 0) {
    return <p className="text-[14px] text-pd-text-muted">The lineup for this session will be announced soon.</p>;
  }
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {session.lineup.map((item) => (
        <div key={item.name} className="rounded-pd-lg border border-hairline bg-surface p-4">
          <div className="mb-1 text-[13.5px] font-semibold text-pd-text">
            {item.name}
            {item.units > 1 ? ` ×${item.units}` : ''}
          </div>
          <div className="text-[11px] uppercase tracking-[.06em] text-pd-text-faint">{item.category}</div>
          <div className="mt-3 text-[11px] uppercase tracking-[.06em] text-pd-text-faint">Opens at</div>
          <div className="font-pd-display text-[20px] font-semibold text-pd-text">{formatNaira(item.startingBid)}</div>
        </div>
      ))}
    </div>
  );
}
