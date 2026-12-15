'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Circle, Gavel } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { BazaarDetailsForm } from '@/components/bazaar/BazaarDetailsForm';
import { LotCard } from '@/components/bazaar/LotCard';
import { DashboardTopBar } from '@/components/dashboard/DashboardTopBar';
import { FundWalletCard } from '@/components/kobo/FundWalletCard';
import { KoboButton } from '@/components/kobo/KoboButton';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import type {
  BazaarMyActivity,
  BazaarOverview,
  BazaarParticipant,
  BazaarSession,
  PlaceBidResponse,
} from '@/features/bazaar/types';
import { formatCountdown, newIdempotencyKey, useServerClock } from '@/features/bazaar/use-server-clock';
import { ApiRequestError } from '@/lib/api-types';
import { formatNaira } from '@/lib/currency';
import { getErrorMessage } from '@/lib/error-message';
import { useAuth } from '@/lib/auth-context';

const SUBTITLE = 'Bid live for Christmas essentials, gadgets and cash prizes.';

const BID_STATUS_LABELS = {
  leading: { label: 'Leading', tone: 'text-money' },
  outbid: { label: 'Outbid', tone: 'text-text-dark-muted' },
  won: { label: 'Won', tone: 'text-gold' },
  refunded: { label: 'Refunded', tone: 'text-text-dark-muted' },
} as const;

function bidStatusLabel(bid: BazaarMyActivity['bids'][number]): string {
  if (bid.status === 'outbid' && bid.refundedAmount !== null) {
    return `Outbid · ${formatNaira(bid.refundedAmount)} returned`;
  }
  return BID_STATUS_LABELS[bid.status].label;
}

const FULFILMENT_LABELS = {
  pending: 'Delivery being arranged',
  delivered: 'Delivered',
  cancelled: 'Cancelled — bid refunded',
} as const;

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

export default function BazaarPage() {
  const { fetchWithAuth } = useAuth();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string; needsFunds?: boolean } | null>(
    null,
  );
  const [editingDetails, setEditingDetails] = useState(false);
  const [showFund, setShowFund] = useState(false);

  const overviewQuery = useQuery({
    queryKey: ['bazaar', 'overview'],
    queryFn: () => fetchWithAuth<BazaarOverview>('/bazaar'),
    // Poll fast while a session is live (or about to open); slowly otherwise.
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 30_000;
      if (data.live) return 2_000;
      const startsIn = data.next ? new Date(data.next.startsAt).getTime() - Date.now() : Infinity;
      return startsIn < 90_000 ? 2_000 : 30_000;
    },
    refetchIntervalInBackground: false,
  });
  const profileQuery = useQuery({
    queryKey: ['bazaar', 'profile'],
    queryFn: () => fetchWithAuth<BazaarParticipant | null>('/bazaar/profile'),
  });
  const activityQuery = useQuery({
    queryKey: ['bazaar', 'me'],
    queryFn: () => fetchWithAuth<BazaarMyActivity>('/bazaar/me'),
    refetchInterval: overviewQuery.data?.live ? 10_000 : false,
  });

  const now = useServerClock(overviewQuery.data?.serverTime, overviewQuery.dataUpdatedAt);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['bazaar'] });
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
  };

  const showError = (err: unknown) => {
    const needsFunds = err instanceof ApiRequestError && typeof err.meta?.requiredBalance === 'number';
    setMessage({ tone: 'error', text: getErrorMessage(err), needsFunds });
  };

  const joinMutation = useMutation({
    mutationFn: (sessionId: string) => fetchWithAuth(`/bazaar/sessions/${sessionId}/join`, { method: 'POST' }),
    onSuccess: () => {
      setMessage({ tone: 'success', text: 'You have a seat. Bidding opens when the session goes live.' });
      refresh();
    },
    onError: (err) => {
      showError(err);
      refresh();
    },
  });

  const bidMutation = useMutation({
    // The key is made once per click and travels with the variables, so a network retry of
    // the same attempt can never take money twice.
    mutationFn: ({ lotId, amount, key }: { lotId: string; amount: number; key: string }) =>
      fetchWithAuth<PlaceBidResponse>(`/bazaar/lots/${lotId}/bids`, {
        method: 'POST',
        headers: { 'Idempotency-Key': key },
        body: JSON.stringify({ amount }),
      }),
    onSuccess: (result) => {
      setMessage({
        tone: 'success',
        text: `You're leading ${result.lot.itemName} at ${formatNaira(result.lot.currentBid ?? 0)}.`,
      });
      refresh();
    },
    onError: (err) => {
      showError(err);
      refresh();
    },
  });

  const data = overviewQuery.data;

  if (overviewQuery.isLoading) {
    return (
      <div>
        <DashboardTopBar title="Live Bazaar" subtitle={SUBTITLE} />
        <div className="flex justify-center py-16">
          <Spinner className="h-6 w-6 text-money" />
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      <div>
        <DashboardTopBar title="Live Bazaar" subtitle={SUBTITLE} />
        <Alert variant="error">{getErrorMessage(overviewQuery.error)}</Alert>
      </div>
    );
  }

  const { rules, wallet, live, next, recent } = data;
  const target = live ?? next;
  const hasFunds = wallet.balance >= rules.minEntryBalance;
  const seated = target?.mySeat != null;
  const seatsFull = target ? target.capacity > 0 && target.participantCount >= target.capacity : false;
  const canBid = !!live && live.mySeat !== null && !wallet.frozen && wallet.balance >= rules.minBidBalance;
  const bidLotId = bidMutation.isPending ? bidMutation.variables?.lotId : undefined;

  return (
    <div>
      <DashboardTopBar title="Live Bazaar" subtitle={`${data.schedule.description} (Lagos time).`} />

      {message && (
        <div className="mb-5">
          <Alert variant={message.tone}>
            {message.text}
            {message.needsFunds && (
              <button
                type="button"
                onClick={() => setShowFund(true)}
                className="ml-2 font-semibold underline underline-offset-2"
              >
                Fund wallet
              </button>
            )}
          </Alert>
        </div>
      )}

      {wallet.frozen && (
        <div className="mb-5">
          <Alert variant="error">Your wallet is frozen, so you can&apos;t join or bid. Contact support.</Alert>
        </div>
      )}

      {/* How it works */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <RuleTile label="To join a session" value={`${formatNaira(rules.minEntryBalance)}+ in wallet`} />
        <RuleTile label="To keep bidding" value={`${formatNaira(rules.minBidBalance)}+ in wallet`} />
        <RuleTile label="Each new bid" value={`+${formatNaira(rules.minIncrement)} or more`} />
        <RuleTile
          label="No counter-bid for"
          value={`${Math.round(rules.bidTimeoutSeconds / 60)} min → last bidder wins`}
        />
      </div>
      <div className="mb-4">
        <Alert variant="info">
          <strong>If you&apos;re outbid, you get {rules.outbidRefundPercent}% of your bid back.</strong> Your bid is
          taken from your wallet the moment you place it. If someone bids higher before your countdown runs out,{' '}
          {rules.outbidRefundPercent}% goes straight back to your wallet and the other{' '}
          {100 - rules.outbidRefundPercent}% is forfeited. Only bid what you&apos;re prepared to lose half of.
        </Alert>
      </div>
      <p className="mb-8 text-[13.5px] text-text-dark-muted">
        Each session puts up {rules.itemsPerSession} items picked at random. Seats are first come, first served
        {rules.maxParticipants > 0 ? ` (${rules.maxParticipants} per session)` : ''}, and only one bid on an item
        can win at a time — if two people bid together, the first to land wins and the other is told to bid higher.
      </p>

      {/* Setup checklist */}
      {target && !(seated && profileQuery.data && !editingDetails) && (
        <Section title={live ? 'Get a seat in the live session' : 'Get ready for the next session'}>
          <div className="flex flex-col gap-4 rounded-kobo-md border border-white/[.09] bg-ink-2 p-6">
            <Step
              done={data.profileComplete && !editingDetails}
              title={data.termsUpdated ? 'Accept the updated terms' : 'Delivery details and terms'}
            >
              {data.termsUpdated && !editingDetails && (
                <p className="mb-3 text-[13.5px] text-text-dark-muted">
                  The Live Bazaar terms have changed — most importantly, an outbid bidder now gets{' '}
                  {rules.outbidRefundPercent}% of their bid back. Check your details and accept the new terms to take
                  part.
                </p>
              )}
              {!data.profileComplete || editingDetails ? (
                profileQuery.isLoading ? (
                  <Spinner className="h-5 w-5 text-money" />
                ) : (
                  <BazaarDetailsForm existing={profileQuery.data ?? null} onSaved={() => setEditingDetails(false)} />
                )
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingDetails(true)}
                  className="text-[13px] text-text-dark-muted underline underline-offset-2 hover:text-text-dark"
                >
                  Edit bank or delivery details
                </button>
              )}
            </Step>

            <Step done={hasFunds} title={`At least ${formatNaira(rules.minEntryBalance)} in your wallet`}>
              <p className="text-[13.5px] text-text-dark-muted">
                Your balance: <span className="font-kobo-mono text-text-dark">{formatNaira(wallet.balance)}</span>
              </p>
              {!hasFunds && !showFund && (
                <KoboButton size="sm" variant="ghost" className="mt-2" onClick={() => setShowFund(true)}>
                  Fund wallet
                </KoboButton>
              )}
            </Step>

            <Step done={seated} title="Take your seat">
              {seated ? (
                <p className="text-[13.5px] text-text-dark-muted">You&apos;re in seat #{target.mySeat}.</p>
              ) : (
                <>
                  <p className="mb-2 text-[13.5px] text-text-dark-muted">
                    {target.participantCount}
                    {target.capacity > 0 ? ` of ${target.capacity}` : ''} seats taken for{' '}
                    {formatSlot(target.startsAt, data.schedule.timeZone)}.
                  </p>
                  <KoboButton
                    size="sm"
                    disabled={!data.profileComplete || !hasFunds || wallet.frozen || seatsFull || joinMutation.isPending}
                    onClick={() => joinMutation.mutate(target.id)}
                  >
                    {seatsFull ? 'Session full' : joinMutation.isPending ? 'Joining…' : 'Take a seat'}
                  </KoboButton>
                </>
              )}
            </Step>
          </div>
        </Section>
      )}

      {showFund && (
        <div className="mb-8">
          <FundWalletCard suggestedAmount={Math.max(rules.minEntryBalance - wallet.balance, 1000)} />
        </div>
      )}

      {/* Live now */}
      {live && (
        <Section
          title={
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-stamp" aria-hidden /> Live now
            </span>
          }
          aside={live.mySeat !== null ? `Seat #${live.mySeat} · ${formatNaira(wallet.balance)} in wallet` : undefined}
        >
          {live.mySeat !== null && !canBid && !wallet.frozen && (
            <div className="mb-4">
              <Alert variant="error">
                You need at least {formatNaira(rules.minBidBalance)} in your wallet to bid.
              </Alert>
            </div>
          )}
          {live.lots.length === 0 ? (
            <Empty>Items are being put up — this refreshes on its own.</Empty>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {live.lots.map((lot) => (
                <LotCard
                  key={lot.id}
                  lot={lot}
                  now={now}
                  canBid={canBid}
                  minIncrement={rules.minIncrement}
                  outbidRefundPercent={rules.outbidRefundPercent}
                  pending={bidLotId === lot.id}
                  onBid={(amount) => {
                    setMessage(null);
                    bidMutation.mutate({ lotId: lot.id, amount, key: newIdempotencyKey() });
                  }}
                />
              ))}
            </div>
          )}
        </Section>
      )}

      {/* Next session */}
      {next && (
        <Section
          title="Next session"
          aside={`${formatSlot(next.startsAt, data.schedule.timeZone)} · starts in ${formatCountdown(
            new Date(next.startsAt).getTime() - now,
          )}`}
        >
          <Lineup session={next} />
        </Section>
      )}

      {!live && !next && <Empty>No session is scheduled right now. Check back soon.</Empty>}

      {/* Recent results */}
      {recent && recent.lots.length > 0 && (
        <Section title="Last session's results" aside={formatSlot(recent.startsAt, data.schedule.timeZone)}>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {recent.lots.map((lot) => (
              <LotCard
                key={lot.id}
                lot={lot}
                now={now}
                canBid={false}
                minIncrement={rules.minIncrement}
                outbidRefundPercent={rules.outbidRefundPercent}
                pending={false}
                onBid={() => undefined}
              />
            ))}
          </div>
        </Section>
      )}

      {/* My activity */}
      {activityQuery.data && (activityQuery.data.wins.length > 0 || activityQuery.data.bids.length > 0) && (
        <Section title="My bazaar activity">
          {activityQuery.data.wins.length > 0 && (
            <div className="mb-4 rounded-kobo-md border border-money/30 bg-money/[.06] p-5">
              <div className="mb-3 font-display text-[15px] font-semibold text-text-dark">Items you&apos;ve won</div>
              <ul className="flex flex-col gap-2">
                {activityQuery.data.wins.map((win) => (
                  <li key={win.id} className="flex flex-wrap items-center justify-between gap-2 text-[13.5px]">
                    <span className="text-text-dark">
                      {win.itemName} · <span className="font-kobo-mono">{formatNaira(win.winningBid ?? 0)}</span>
                    </span>
                    <span className="font-kobo-mono text-[12px] text-text-dark-muted">
                      {FULFILMENT_LABELS[win.fulfilmentStatus]}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[12.5px] text-text-dark-muted">
                We deliver to the address and bus stop in your bazaar details — keep them up to date.
              </p>
            </div>
          )}
          {activityQuery.data.bids.length > 0 && (
            <div className="overflow-x-auto rounded-kobo-md border border-white/[.09] bg-ink-2 p-5">
              <table className="w-full min-w-[420px] border-collapse text-[13.5px]">
                <thead>
                  <tr className="text-left font-kobo-mono text-[11px] uppercase tracking-[.06em] text-text-dark-muted">
                    <th className="border-b border-white/10 pb-2">Item</th>
                    <th className="border-b border-white/10 pb-2">When</th>
                    <th className="border-b border-white/10 pb-2 text-right">Bid</th>
                    <th className="border-b border-white/10 pb-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {activityQuery.data.bids.slice(0, 20).map((bid) => (
                    <tr key={bid.id}>
                      <td className="border-b border-white/5 py-2.5 text-text-dark">{bid.itemName}</td>
                      <td className="border-b border-white/5 py-2.5 font-kobo-mono text-[12px] text-text-dark-muted">
                        {new Date(bid.createdAt).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="border-b border-white/5 py-2.5 text-right font-kobo-mono text-text-dark">
                        {formatNaira(bid.amount)}
                      </td>
                      <td
                        className={`border-b border-white/5 py-2.5 text-right font-kobo-mono text-[12px] ${BID_STATUS_LABELS[bid.status].tone}`}
                      >
                        {bidStatusLabel(bid)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

function Section({ title, aside, children }: { title: ReactNode; aside?: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-[17px] font-semibold text-text-dark">{title}</h2>
        {aside && <span className="font-kobo-mono text-[12px] text-text-dark-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function RuleTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-kobo-md border border-white/[.09] bg-ink-2 p-4">
      <div className="font-kobo-mono text-[10.5px] uppercase tracking-[.08em] text-text-dark-muted">{label}</div>
      <div className="mt-1 text-[14px] font-semibold text-text-dark">{value}</div>
    </div>
  );
}

function Step({ done, title, children }: { done: boolean; title: string; children: ReactNode }) {
  const Icon = done ? CheckCircle2 : Circle;
  return (
    <div className="flex gap-3">
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${done ? 'text-money' : 'text-text-dark-muted'}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 text-[14.5px] font-semibold text-text-dark">{title}</div>
        {children}
      </div>
    </div>
  );
}

function Lineup({ session }: { session: BazaarSession }) {
  if (session.lineup.length === 0) return <Empty>The lineup for this session will be announced soon.</Empty>;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {session.lineup.map((item) => (
        <div key={item.name} className="flex items-center gap-3 rounded-kobo-md border border-white/10 bg-ink-2 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/10 text-gold">
            <Gavel className="h-[18px] w-[18px]" aria-hidden />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[14px] font-semibold text-text-dark">
              {item.name}
              {item.units > 1 ? ` ×${item.units}` : ''}
            </div>
            <div className="font-kobo-mono text-[12px] text-text-dark-muted">
              Opens at {formatNaira(item.startingBid)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-kobo-md border border-dashed border-white/15 p-6 text-center text-[13.5px] text-text-dark-muted">
      {children}
    </div>
  );
}
