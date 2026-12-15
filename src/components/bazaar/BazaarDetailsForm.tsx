'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { KoboButton } from '@/components/kobo/KoboButton';
import { Alert } from '@/components/ui/Alert';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import type { BazaarParticipant, BazaarParticipantInput, LegalDocument } from '@/features/bazaar/types';
import { getErrorMessage } from '@/lib/error-message';
import { useAuth } from '@/lib/auth-context';

type Details = Omit<BazaarParticipantInput, 'acceptTerms'>;

const EMPTY: Details = {
  bankName: '',
  accountNumber: '',
  accountName: '',
  addressLine: '',
  city: '',
  state: '',
  nearestBusStop: '',
  deliveryPhone: '',
  contactEmail: '',
};

const FIELDS: Array<{
  key: keyof Details;
  label: string;
  hint?: string;
  inputMode?: 'numeric' | 'tel' | 'email';
  type?: string;
}> = [
  {
    key: 'contactEmail',
    label: 'Email address',
    hint: 'Where we send your seat confirmations and results',
    inputMode: 'email',
    type: 'email',
  },
  { key: 'bankName', label: 'Bank name' },
  { key: 'accountNumber', label: 'Account number', hint: '10-digit NUBAN', inputMode: 'numeric' },
  { key: 'accountName', label: 'Account name' },
  { key: 'deliveryPhone', label: 'Delivery phone', hint: 'e.g. +2348012345678', inputMode: 'tel' },
  { key: 'addressLine', label: 'Delivery address' },
  { key: 'nearestBusStop', label: 'Nearest bus stop', hint: 'Helps our rider find you' },
  { key: 'city', label: 'City / town' },
  { key: 'state', label: 'State' },
];

/** Bank, address and nearest-bus-stop details plus terms acceptance — required before taking a seat. */
export function BazaarDetailsForm({ existing, onSaved }: { existing: BazaarParticipant | null; onSaved?: () => void }) {
  const { fetchWithAuth, user } = useAuth();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Details>(() =>
    existing
      ? { ...pickDetails(existing), contactEmail: existing.contactEmail ?? user?.email ?? '' }
      : { ...EMPTY, contactEmail: user?.email ?? '' },
  );
  const [accepted, setAccepted] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (body: BazaarParticipantInput) =>
      fetchWithAuth<BazaarParticipant>('/bazaar/profile', { method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['bazaar'] });
      onSaved?.();
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        saveMutation.mutate({ ...values, acceptTerms: accepted });
      }}
    >
      {error && <Alert variant="error">{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <FormField key={field.key} label={field.label} htmlFor={`bazaar-${field.key}`} hint={field.hint}>
            <Input
              id={`bazaar-${field.key}`}
              required
              type={field.type}
              inputMode={field.inputMode}
              value={values[field.key]}
              onChange={(e) => setValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
            />
          </FormField>
        ))}
      </div>

      <div className="rounded-kobo-md border border-white/10 bg-ink-3 p-4">
        <button
          type="button"
          onClick={() => setShowTerms((v) => !v)}
          className="text-[13.5px] font-medium text-money hover:text-money/80"
        >
          {showTerms ? 'Hide' : 'Read'} the Live Bazaar terms
        </button>
        {showTerms && <BazaarTerms />}
        <label className="mt-3 flex items-start gap-2.5 text-[13.5px] text-text-dark">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--color-money,#22c55e)]"
          />
          <span>
            I accept the Live Bazaar terms. I understand each bid is taken from my wallet at once, that if
            someone outbids me only half of my bid is returned and the other half is forfeited, and that a
            winning bid is final.
          </span>
        </label>
      </div>

      <KoboButton type="submit" disabled={!accepted || saveMutation.isPending} className="justify-center">
        {saveMutation.isPending ? 'Saving…' : existing ? 'Update my details' : 'Save details and accept terms'}
      </KoboButton>
    </form>
  );
}

function pickDetails(p: BazaarParticipant): Details {
  return {
    bankName: p.bankName,
    accountNumber: p.accountNumber,
    accountName: p.accountName,
    addressLine: p.addressLine,
    city: p.city,
    state: p.state,
    nearestBusStop: p.nearestBusStop,
    deliveryPhone: p.deliveryPhone,
    contactEmail: p.contactEmail ?? '',
  };
}

/** Renders the admin-managed terms as plain text — headings and paragraphs only, no injected HTML. */
function BazaarTerms() {
  const { fetchWithAuth } = useAuth();
  const termsQuery = useQuery({
    queryKey: ['legal', 'bazaar-terms'],
    queryFn: () => fetchWithAuth<LegalDocument>('/legal/bazaar-terms'),
    staleTime: 10 * 60_000,
  });

  const blocks = useMemo(() => {
    if (!termsQuery.data) return [];
    const doc = new DOMParser().parseFromString(termsQuery.data.bodyHtml, 'text/html');
    return Array.from(doc.body.querySelectorAll('h1, h2, h3, p, li')).map((el) => ({
      heading: /^H\d$/.test(el.tagName),
      text: el.textContent?.trim() ?? '',
    }));
  }, [termsQuery.data]);

  if (termsQuery.isLoading) return <p className="mt-3 text-[13px] text-text-dark-muted">Loading terms…</p>;
  if (termsQuery.isError || blocks.length === 0) {
    return <p className="mt-3 text-[13px] text-text-dark-muted">The terms aren&apos;t available right now.</p>;
  }
  return (
    <div className="mt-3 max-h-72 overflow-y-auto pr-2">
      {blocks.map((block, i) =>
        block.heading ? (
          <h4 key={i} className="mb-1 mt-3 text-[13.5px] font-semibold text-text-dark first:mt-0">
            {block.text}
          </h4>
        ) : (
          <p key={i} className="text-[13px] leading-relaxed text-text-dark-muted">
            {block.text}
          </p>
        ),
      )}
    </div>
  );
}
