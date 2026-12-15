'use client';

import { useMutation } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { PremiumButton } from '@/components/premium/Button';
import { PremiumFormField } from '@/components/premium/FormField';
import { PremiumInput } from '@/components/premium/Input';
import type { BazaarShowcaseLot, GuestClaimInput } from '@/features/bazaar/types';
import { startGuestBid } from '@/features/bonus/api';
import { formatNaira } from '@/lib/currency';
import { getErrorMessage } from '@/lib/error-message';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?\d{10,14}$/;
const ACCOUNT_PATTERN = /^\d{10}$/;

const EMPTY_DETAILS: GuestClaimInput = {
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

const DETAIL_FIELDS: Array<{
  key: keyof GuestClaimInput;
  label: string;
  autoComplete?: string;
  numeric?: boolean;
  placeholder?: string;
  wide?: boolean;
}> = [
  { key: 'fullName', label: 'Full name', autoComplete: 'name' },
  { key: 'phone', label: 'Phone number', autoComplete: 'tel', numeric: true, placeholder: '+2348012345678' },
  { key: 'addressLine', label: 'Delivery address', autoComplete: 'street-address', wide: true },
  { key: 'city', label: 'City', autoComplete: 'address-level2' },
  { key: 'state', label: 'State', autoComplete: 'address-level1' },
  { key: 'nearestBusStop', label: 'Nearest bus stop', wide: true },
  { key: 'bankName', label: 'Bank name' },
  { key: 'accountNumber', label: 'Account number', numeric: true, placeholder: '10 digits' },
  { key: 'accountName', label: 'Account name', wide: true },
];

function detailError(key: keyof GuestClaimInput, value: string): string | undefined {
  const v = value.trim();
  if (key === 'phone') return PHONE_PATTERN.test(v.replace(/\s/g, '')) ? undefined : 'Enter a valid phone number';
  if (key === 'accountNumber') return ACCOUNT_PATTERN.test(v) ? undefined : 'Account number must be 10 digits';
  if (key === 'addressLine') return v.length >= 5 ? undefined : 'Enter your full address';
  return v.length >= 2 ? undefined : 'Required';
}

/**
 * Bid on a live item without an account. A guest gives their email, contact, delivery and
 * bank details up front (so a win can be delivered, or a cash prize paid, without chasing
 * them), then pays the bid amount through Paystack. Guests have no wallet, so an outbid
 * guest bid is forfeited in full — the checkbox says so in plain words before anything is paid.
 */
export function GuestBidForm({
  lot,
  memberRefundPercent,
  onCancel,
}: {
  lot: BazaarShowcaseLot;
  /** What a member gets back when outbid — shown so the guest sees the difference. */
  memberRefundPercent: number;
  onCancel: () => void;
}) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [details, setDetails] = useState<GuestClaimInput>(EMPTY_DETAILS);
  // Empty means "the current minimum", so the amount follows the price while others bid.
  const [draft, setDraft] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [touched, setTouched] = useState(false);

  const typed = Number(draft.replace(/[^\d]/g, ''));
  const amount = typed > 0 ? typed : lot.minNextBid;
  const tooLow = amount < lot.minNextBid;
  const emailError = touched && !EMAIL_PATTERN.test(email.trim()) ? 'Enter a valid email address' : undefined;
  const detailsValid = DETAIL_FIELDS.every((f) => !detailError(f.key, details[f.key]));

  const mutation = useMutation({
    mutationFn: () =>
      startGuestBid({
        lotId: lot.id,
        email: email.trim(),
        amount,
        acceptGuestTerms: accepted,
        ...details,
        phone: details.phone.replace(/\s/g, ''),
      }),
    // Off to Paystack; they come back to /bazaar/guest/<reference> once they've paid.
    onSuccess: ({ authorizationUrl }) => window.location.assign(authorizationUrl),
  });

  return (
    <form
      className="mt-4 flex flex-col gap-3 border-t border-hairline pt-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (!EMAIL_PATTERN.test(email.trim()) || !detailsValid || tooLow || !accepted) return;
        mutation.mutate();
      }}
    >
      <PremiumFormField label="Your email" htmlFor={`${id}-email`} error={emailError}>
        <PremiumInput
          id={`${id}-email`}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          hasError={Boolean(emailError)}
          placeholder="you@example.com"
        />
      </PremiumFormField>
      <PremiumFormField
        label="Your bid"
        htmlFor={`${id}-amount`}
        error={tooLow ? `Bid at least ${formatNaira(lot.minNextBid)}` : undefined}
        hint="You pay exactly this amount now."
      >
        <PremiumInput
          id={`${id}-amount`}
          inputMode="numeric"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          hasError={tooLow}
          placeholder={`${formatNaira(lot.minNextBid)} or more`}
        />
      </PremiumFormField>

      <fieldset className="mt-1">
        <legend className="mb-1 text-[13px] font-semibold text-pd-text">Delivery and payout details</legend>
        <p className="mb-3 text-[12px] text-pd-text-faint">
          If you win, we deliver to this address and contact you on this number. Cash prizes are paid into this
          bank account.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DETAIL_FIELDS.map((field) => {
            const error = touched ? detailError(field.key, details[field.key]) : undefined;
            return (
              <div key={field.key} className={field.wide ? 'sm:col-span-2' : undefined}>
                <PremiumFormField label={field.label} htmlFor={`${id}-${field.key}`} error={error}>
                  <PremiumInput
                    id={`${id}-${field.key}`}
                    autoComplete={field.autoComplete}
                    inputMode={field.numeric ? 'numeric' : undefined}
                    placeholder={field.placeholder}
                    value={details[field.key]}
                    hasError={Boolean(error)}
                    onChange={(e) => setDetails((d) => ({ ...d, [field.key]: e.target.value }))}
                  />
                </PremiumFormField>
              </div>
            );
          })}
        </div>
      </fieldset>

      <label className="flex items-start gap-2.5 text-[12.5px] leading-snug text-pd-text-muted">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--pd-accent,#0a7)]"
        />
        <span>
          I understand that as a guest, if anyone bids higher before the countdown ends — or the price has moved
          on by the time my payment is confirmed — I lose the <strong className="text-pd-text">whole{' '}
          {formatNaira(amount)}</strong>. Nothing is refunded
          {memberRefundPercent > 0 ? ` (members get ${memberRefundPercent}% back; guests don't)` : ''}.
        </span>
      </label>
      {touched && !accepted && <p className="text-[12.5px] text-red-600">Tick the box to continue.</p>}

      {mutation.isError && (
        <p className="rounded-pd-md bg-red-50 px-3 py-2 text-[13px] text-red-700" role="alert">
          {getErrorMessage(mutation.error)}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <PremiumButton type="submit" size="sm" isLoading={mutation.isPending || mutation.isSuccess} disabled={tooLow}>
          Pay {formatNaira(amount)} &amp; bid
        </PremiumButton>
        <PremiumButton type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </PremiumButton>
      </div>
      <p className="text-[11.5px] text-pd-text-faint">
        Secure card, bank or USSD payment by Paystack. We email you a link to follow your bid.
      </p>
    </form>
  );
}
