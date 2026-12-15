'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, Crown, Gavel, XCircle } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { PremiumButton } from '@/components/premium/Button';
import { Card } from '@/components/premium/Card';
import { PremiumFormField } from '@/components/premium/FormField';
import { PremiumInput } from '@/components/premium/Input';
import { Eyebrow } from '@/components/premium/SectionHeading';
import { Alert } from '@/components/ui/Alert';
import type { GuestBid, GuestClaimInput } from '@/features/bazaar/types';
import { formatCountdown, useServerClock } from '@/features/bazaar/use-server-clock';
import { claimGuestWin, fetchGuestBid } from '@/features/bonus/api';
import { formatNaira } from '@/lib/currency';
import { getErrorMessage } from '@/lib/error-message';

/** Statuses that can still change on their own — keep polling while in one of these. */
const ACTIVE = new Set<GuestBid['status']>(['pending_payment', 'leading']);

/**
 * Where a guest lands after paying on Paystack (and the link in every email we send them).
 * The reference in the URL is the only key to it, so it shows nothing beyond this one bid.
 */
export default function GuestBidPage() {
  const { reference } = useParams<{ reference: string }>();
  const query = useQuery({
    queryKey: ['bazaar', 'guest-bid', reference],
    queryFn: () => fetchGuestBid(reference),
    refetchInterval: (q) => {
      const status = q.state.data?.status;
      if (!status) return 5_000;
      return ACTIVE.has(status) ? (status === 'pending_payment' ? 3_000 : 5_000) : false;
    },
    retry: 1,
  });
  const now = useServerClock(query.data?.serverTime, query.dataUpdatedAt);
  const bid = query.data;

  return (
    <section className="px-6 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-[720px]">
        <Eyebrow>Live Bazaar · guest bid</Eyebrow>
        {query.isLoading ? (
          <div className="mt-6 h-56 animate-pulse rounded-pd-lg border border-hairline bg-surface-2" />
        ) : !bid ? (
          <div className="mt-6">
            <Alert variant="error">
              {query.error ? getErrorMessage(query.error) : 'We couldn’t find this bid.'} Check the link in your email.
            </Alert>
          </div>
        ) : (
          <GuestBidView bid={bid} now={now} />
        )}
      </div>
    </section>
  );
}

function GuestBidView({ bid, now }: { bid: GuestBid; now: number }) {
  const lot = bid.lot;
  const msLeft = lot ? new Date(lot.endsAt).getTime() - now : 0;
  const itemName = lot?.itemName ?? 'the item';

  return (
    <>
      <h1 className="mt-3.5 font-pd-display text-[30px] font-semibold leading-[1.1] tracking-[-.02em] text-pd-text sm:text-[38px]">
        {itemName}
      </h1>
      <p className="mt-3 text-[14.5px] text-pd-text-muted">
        Your bid: <strong className="text-pd-text">{formatNaira(bid.amount)}</strong> · {bid.email}
      </p>

      <Card className="mt-8">
        <StatusPanel bid={bid} msLeft={msLeft} />

        {lot && (bid.status === 'leading' || bid.status === 'outbid' || bid.status === 'pending_payment') && (
          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-hairline pt-5 sm:grid-cols-3">
            <Stat label="Highest bid">{formatNaira(lot.currentBid ?? 0)}</Stat>
            <Stat label="Bids">{lot.bidCount}</Stat>
            <Stat label={lot.status === 'live' && msLeft > 0 ? 'Countdown' : 'Bidding'}>
              {lot.status === 'live' && msLeft > 0 ? formatCountdown(msLeft) : 'Closed'}
            </Stat>
          </dl>
        )}
      </Card>

      {bid.status === 'won' && (
        <Card className="mt-6">
          {bid.deliverySubmitted ? (
            <Alert variant="success">
              Thanks — we have your details and will contact you to arrange delivery
              {/cash/i.test(itemName) ? ' (cash prizes are paid by bank transfer to the account you gave)' : ''}.
            </Alert>
          ) : (
            <ClaimForm reference={bid.reference} isCash={/cash/i.test(itemName)} />
          )}
        </Card>
      )}

      {(bid.status === 'outbid' || bid.status === 'not_placed') && (
        <div className="mt-8 flex flex-wrap gap-3">
          <PremiumButton href="/bonus#live-bazaar">
            <Gavel className="h-4 w-4" aria-hidden />
            Back to the Live Bazaar
          </PremiumButton>
          <PremiumButton href="/register" variant="secondary">
            Create an account — get part of it back next time
          </PremiumButton>
        </div>
      )}
    </>
  );
}

function StatusPanel({ bid, msLeft }: { bid: GuestBid; msLeft: number }) {
  switch (bid.status) {
    case 'pending_payment':
      return (
        <Panel icon={<Clock className="h-5 w-5" />} tone="muted" title="Confirming your payment…">
          This usually takes a few seconds and the page updates by itself. If you closed the payment page without
          paying, nothing has been charged and no bid was placed.
        </Panel>
      );
    case 'leading':
      return (
        <Panel icon={<Crown className="h-5 w-5" />} tone="good" title="You’re the highest bidder">
          {msLeft > 0
            ? `If nobody bids higher in the next ${formatCountdown(msLeft)}, it’s yours. Every new bid restarts the countdown.`
            : 'The countdown has ended — confirming the result now.'}{' '}
          If someone outbids you, your {formatNaira(bid.amount)} is forfeited, as the guest terms state. Keep this page
          open or check your email.
        </Panel>
      );
    case 'won':
      return (
        <Panel icon={<CheckCircle2 className="h-5 w-5" />} tone="good" title="You won!">
          Nobody beat your {formatNaira(bid.amount)} bid.{' '}
          {bid.deliverySubmitted
            ? 'We’ll contact you on the phone number you gave to arrange delivery.'
            : 'Tell us where to deliver below and we’ll be in touch.'}
        </Panel>
      );
    case 'outbid':
      return (
        <Panel icon={<XCircle className="h-5 w-5" />} tone="bad" title="You were outbid">
          Someone bid higher before the countdown ended. As set out in the guest terms, your{' '}
          {formatNaira(bid.forfeitedAmount ?? bid.amount)} payment is forfeited.
        </Panel>
      );
    case 'not_placed':
      return (
        <Panel icon={<XCircle className="h-5 w-5" />} tone="bad" title="Your bid couldn’t be placed">
          By the time your payment was confirmed, someone had already bid higher (or bidding had closed). As set out in
          the guest terms, your {formatNaira(bid.forfeitedAmount ?? bid.amount)} payment is forfeited.
        </Panel>
      );
    case 'refunded':
      return (
        <Panel icon={<CheckCircle2 className="h-5 w-5" />} tone="muted" title="Refunded">
          We couldn&apos;t complete this win, so your {formatNaira(bid.amount)} payment has been refunded to the card or
          account you paid with. Refunds can take a few working days to show.
        </Panel>
      );
    case 'payment_mismatch':
      return (
        <Panel icon={<Clock className="h-5 w-5" />} tone="muted" title="We’re checking your payment">
          The amount we received doesn&apos;t match your bid, so the bid wasn&apos;t placed. Our team will review it
          and contact you by email.
        </Panel>
      );
  }
}

function Panel({
  icon,
  tone,
  title,
  children,
}: {
  icon: ReactNode;
  tone: 'good' | 'bad' | 'muted';
  title: string;
  children: ReactNode;
}) {
  const toneClasses = {
    good: 'bg-pd-accent/10 text-pd-accent',
    bad: 'bg-red-500/10 text-red-600',
    muted: 'bg-surface-2 text-pd-text-muted',
  }[tone];
  return (
    <div className="flex gap-4">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${toneClasses}`} aria-hidden>
        {icon}
      </div>
      <div>
        <h2 className="font-pd-display text-[19px] font-semibold text-pd-text">{title}</h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-pd-text-muted">{children}</p>
      </div>
    </div>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-[.06em] text-pd-text-faint">{label}</dt>
      <dd className="mt-1 font-pd-display text-[18px] font-semibold text-pd-text">{children}</dd>
    </div>
  );
}

const EMPTY_CLAIM: GuestClaimInput = {
  fullName: '',
  phone: '',
  addressLine: '',
  city: '',
  state: '',
  nearestBusStop: '',
  bankName: '',
  accountNumber: '',
  accountName: '',
};

const CLAIM_FIELDS: Array<{ key: keyof GuestClaimInput; label: string; autoComplete?: string; hint?: string }> = [
  { key: 'fullName', label: 'Full name', autoComplete: 'name' },
  { key: 'phone', label: 'Phone number', autoComplete: 'tel', hint: 'e.g. +2348012345678' },
  { key: 'addressLine', label: 'Delivery address', autoComplete: 'street-address' },
  { key: 'city', label: 'City', autoComplete: 'address-level2' },
  { key: 'state', label: 'State', autoComplete: 'address-level1' },
  { key: 'nearestBusStop', label: 'Nearest bus stop' },
  { key: 'bankName', label: 'Bank name' },
  { key: 'accountNumber', label: 'Account number', hint: '10 digits' },
  { key: 'accountName', label: 'Account name' },
];

function ClaimForm({ reference, isCash }: { reference: string; isCash: boolean }) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<GuestClaimInput>(EMPTY_CLAIM);
  const mutation = useMutation({
    mutationFn: () => claimGuestWin(reference, values),
    onSuccess: (updated) => queryClient.setQueryData(['bazaar', 'guest-bid', reference], updated),
  });
  const complete =
    Object.values(values).every((v) => v.trim().length >= 2) && /^\d{10}$/.test(values.accountNumber.trim());

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (complete) mutation.mutate();
      }}
    >
      <div>
        <h2 className="font-pd-display text-[19px] font-semibold text-pd-text">Claim your item</h2>
        <p className="mt-1 text-[13.5px] text-pd-text-muted">
          {isCash
            ? 'Cash prizes are paid by bank transfer — give the account to pay into, plus your contact details.'
            : 'Where should we deliver it, and how do we reach you? Your bank details are only used if we ever need to pay you anything.'}
        </p>
      </div>
      {mutation.isError && <Alert variant="error">{getErrorMessage(mutation.error)}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {CLAIM_FIELDS.map((field) => (
          <PremiumFormField key={field.key} label={field.label} htmlFor={`claim-${field.key}`} hint={field.hint}>
            <PremiumInput
              id={`claim-${field.key}`}
              autoComplete={field.autoComplete}
              inputMode={field.key === 'accountNumber' || field.key === 'phone' ? 'numeric' : undefined}
              value={values[field.key]}
              onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
            />
          </PremiumFormField>
        ))}
      </div>
      <PremiumButton type="submit" isLoading={mutation.isPending} disabled={!complete} className="w-full">
        Send my details
      </PremiumButton>
    </form>
  );
}
