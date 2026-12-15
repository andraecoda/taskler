'use client';

import { Crown, Timer } from 'lucide-react';
import { useState } from 'react';
import { KoboButton } from '@/components/kobo/KoboButton';
import { Input } from '@/components/ui/Input';
import type { BazaarLot } from '@/features/bazaar/types';
import { formatCountdown } from '@/features/bazaar/use-server-clock';
import { formatNaira } from '@/lib/currency';

interface LotCardProps {
  lot: BazaarLot;
  now: number;
  canBid: boolean;
  minIncrement: number;
  /** Share of a bid returned if it's outbid (the rest is forfeited). */
  outbidRefundPercent: number;
  pending: boolean;
  onBid: (amount: number) => void;
}

export function LotCard({ lot, now, canBid, minIncrement, outbidRefundPercent, pending, onBid }: LotCardProps) {
  // Empty means "use the current minimum", so the field follows the price while someone else bids.
  const [draft, setDraft] = useState('');
  const typed = Number(draft.replace(/[^\d]/g, ''));
  const amount = typed > 0 ? typed : lot.minNextBid;
  const tooLow = amount < lot.minNextBid;

  const msLeft = new Date(lot.endsAt).getTime() - now;
  const isLive = lot.status === 'live' && msLeft > 0;
  const urgent = isLive && msLeft < 60_000;

  return (
    <div
      className={`flex flex-col rounded-kobo-md border bg-ink-2 p-4 ${
        lot.leadingIsMe || lot.wonByMe ? 'border-money/50' : 'border-white/10'
      }`}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <div>
          <div className="text-[14px] font-semibold text-text-dark">{lot.itemName}</div>
          <div className="font-kobo-mono text-[11px] uppercase tracking-[.06em] text-text-dark-muted">
            {lot.category}
          </div>
        </div>
        <LotStatusPill lot={lot} isLive={isLive} />
      </div>

      <div className="mt-2 font-kobo-mono text-[11px] uppercase tracking-[.06em] text-text-dark-muted">
        {lot.status === 'sold' ? 'Winning bid' : lot.currentBid === null ? 'Starting bid' : 'Current bid'}
      </div>
      <div className="font-display text-[24px] font-bold text-gold">
        {formatNaira(lot.status === 'sold' ? (lot.winningBid ?? 0) : (lot.currentBid ?? lot.startingBid))}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-kobo-mono text-[12px] text-text-dark-muted">
        <span>{lot.bidCount} bid{lot.bidCount === 1 ? '' : 's'}</span>
        {(lot.leaderSeat !== null || lot.leaderIsGuest || lot.leadingIsMe || lot.wonByMe) && (
          <span className="inline-flex items-center gap-1">
            <Crown className="h-3 w-3" aria-hidden />
            {lot.leadingIsMe || lot.wonByMe ? 'You' : lot.leaderIsGuest ? 'Guest bidder' : `Seat #${lot.leaderSeat}`}
          </span>
        )}
        {isLive && (
          <span className={`inline-flex items-center gap-1 ${urgent ? 'text-stamp' : ''}`}>
            <Timer className="h-3 w-3" aria-hidden />
            {lot.bidCount === 0 ? 'Closes in ' : 'Goes in '}
            {formatCountdown(msLeft)}
          </span>
        )}
      </div>

      {isLive && (
        <div className="mt-auto">
          {lot.leadingIsMe ? (
            <div className="rounded-kobo-md bg-money/[.12] px-3 py-2.5 text-[13px] text-text-dark">
              You&apos;re leading. If nobody bids higher before the timer ends, it&apos;s yours.
            </div>
          ) : canBid ? (
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!tooLow) onBid(amount);
              }}
            >
              <div className="flex flex-wrap gap-1.5">
                {[0, minIncrement, minIncrement * 4].map((extra) => (
                  <button
                    key={extra}
                    type="button"
                    onClick={() => setDraft(extra === 0 ? '' : String(lot.minNextBid + extra))}
                    className="rounded-full border border-white/15 px-2.5 py-1 font-kobo-mono text-[11.5px] text-text-dark-muted hover:text-text-dark"
                  >
                    {formatNaira(lot.minNextBid + extra)}
                  </button>
                ))}
              </div>
              <label htmlFor={`bid-${lot.id}`} className="sr-only">
                Your bid for {lot.itemName}
              </label>
              <Input
                id={`bid-${lot.id}`}
                inputMode="numeric"
                value={draft}
                placeholder={`${formatNaira(lot.minNextBid)} or more`}
                onChange={(e) => setDraft(e.target.value)}
                hasError={tooLow}
              />
              {tooLow && (
                <p className="text-[12px] text-stamp">Bid at least {formatNaira(lot.minNextBid)}.</p>
              )}
              <KoboButton type="submit" size="sm" disabled={pending || tooLow} className="justify-center">
                {pending ? 'Placing bid…' : `Bid ${formatNaira(amount)}`}
              </KoboButton>
              <p className="text-[11.5px] leading-snug text-text-dark-muted">
                If you&apos;re outbid, {formatNaira(Math.floor(amount * outbidRefundPercent) / 100)} comes back to your
                wallet and {formatNaira(amount - Math.floor(amount * outbidRefundPercent) / 100)} is forfeited.
              </p>
            </form>
          ) : null}
        </div>
      )}
    </div>
  );
}

function LotStatusPill({ lot, isLive }: { lot: BazaarLot; isLive: boolean }) {
  const [label, classes] = lot.wonByMe
    ? ['You won', 'bg-money/[.18] text-money']
    : lot.status === 'sold'
      ? ['Sold', 'bg-white/10 text-text-dark-muted']
      : lot.status === 'unsold' || lot.status === 'cancelled'
        ? ['No sale', 'bg-white/10 text-text-dark-muted']
        : isLive
          ? ['Live', 'bg-stamp/[.18] text-stamp']
          : ['Closing…', 'bg-gold/[.18] text-gold'];
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 font-kobo-mono text-[10.5px] font-semibold uppercase tracking-[.06em] ${classes}`}
    >
      {label}
    </span>
  );
}
