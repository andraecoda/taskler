'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { BankTransferCard } from '@/components/kobo/BankTransferCard';
import { PaystackCheckoutCard } from '@/components/kobo/PaystackCheckoutCard';
import { goToCheckout, usePaystackEnabled, type CheckoutResponse } from '@/features/payments/api';
import { KoboButton } from '@/components/kobo/KoboButton';
import { Alert } from '@/components/ui/Alert';
import { Input } from '@/components/ui/Input';
import type { BankDetails, CreateDepositResponse, WalletDeposit } from '@/features/kobo/types';
import { formatNaira } from '@/lib/currency';
import { getErrorMessage } from '@/lib/error-message';
import { useAuth } from '@/lib/auth-context';

const QUICK_AMOUNTS = [10_000, 20_000, 50_000];

const STATUS_LABELS: Record<WalletDeposit['status'], { label: string; tone: string }> = {
  pending_transfer: { label: 'Waiting for your transfer', tone: 'text-gold' },
  awaiting_confirmation: { label: 'Checking your transfer', tone: 'text-gold' },
  confirmed: { label: 'Added to wallet', tone: 'text-money' },
  rejected: { label: 'Not received', tone: 'text-stamp' },
};

/** Bank-transfer wallet top-up: pick an amount, transfer with the narration, tell us it's sent. */
export function FundWalletCard({ suggestedAmount }: { suggestedAmount?: number }) {
  const { fetchWithAuth } = useAuth();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState(String(suggestedAmount ?? QUICK_AMOUNTS[0]));
  const [error, setError] = useState<string | null>(null);
  const [otherAmount, setOtherAmount] = useState(false);

  const depositsQuery = useQuery({
    queryKey: ['wallet', 'deposits'],
    queryFn: () => fetchWithAuth<WalletDeposit[]>('/wallet/deposits'),
  });
  const bankQuery = useQuery({
    queryKey: ['wallet', 'deposits', 'bank-details'],
    queryFn: () => fetchWithAuth<BankDetails>('/wallet/deposits/bank-details'),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['wallet', 'deposits'] });
  const paystack = usePaystackEnabled();

  const checkoutMutation = useMutation({
    mutationFn: (depositId: string) =>
      fetchWithAuth<CheckoutResponse>(`/wallet/deposits/${depositId}/checkout`, { method: 'POST' }),
    onSuccess: goToCheckout,
    onError: (err) => setError(getErrorMessage(err)),
  });

  const createMutation = useMutation({
    mutationFn: (value: number) =>
      fetchWithAuth<CreateDepositResponse>('/wallet/deposits', {
        method: 'POST',
        body: JSON.stringify({ amount: value }),
      }),
    onSuccess: (response) => {
      setError(null);
      refresh();
      // Online payments on: straight to Paystack — the wallet is credited on return.
      if (paystack.enabled) checkoutMutation.mutate(response.deposit.id);
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const markPaidMutation = useMutation({
    mutationFn: (id: string) => fetchWithAuth(`/wallet/deposits/${id}/mark-paid`, { method: 'POST' }),
    onSuccess: refresh,
    onError: (err) => setError(getErrorMessage(err)),
  });

  const open = depositsQuery.data?.find(
    (d) => d.status === 'pending_transfer' || d.status === 'awaiting_confirmation',
  );
  const recent = depositsQuery.data?.filter((d) => d.id !== open?.id).slice(0, 4) ?? [];
  const parsed = Number(amount.replace(/[^\d]/g, ''));

  return (
    <div className="rounded-kobo-md border border-white/[.09] bg-ink-2 p-6">
      <h2 className="mb-1 font-display text-[17px] font-semibold text-text-dark">Fund your wallet</h2>
      <p className="mb-4 text-[13.5px] text-text-dark-muted">
        {paystack.enabled
          ? 'Pay by card, bank transfer or USSD through Paystack. Your balance updates as soon as the payment confirms.'
          : 'Top up by bank transfer. Your balance updates once we confirm the transfer — usually within a few hours.'}
      </p>

      {error && (
        <div className="mb-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      {open && paystack.enabled && open.status === 'pending_transfer' && !otherAmount ? (
        <div className="flex flex-col gap-3">
          <PaystackCheckoutCard
            title={`Top-up ${open.reference}`}
            amount={open.amount}
            onPay={() => checkoutMutation.mutate(open.id)}
            isPaying={checkoutMutation.isPending || checkoutMutation.isSuccess}
            outcome="Your wallet is credited as soon as the payment confirms."
          />
          <button
            type="button"
            onClick={() => setOtherAmount(true)}
            className="self-center text-[13px] text-text-dark-muted underline-offset-2 hover:text-text-dark hover:underline"
          >
            Top up a different amount
          </button>
        </div>
      ) : open && !paystack.enabled && bankQuery.data ? (
        <BankTransferCard
          title="Top-up"
          amount={open.amount}
          bankDetails={bankQuery.data}
          reference={open.reference}
          awaitingConfirmation={open.status === 'awaiting_confirmation'}
          onMarkPaid={() => markPaidMutation.mutate(open.id)}
          isMarkingPaid={markPaidMutation.isPending}
        />
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (parsed > 0) createMutation.mutate(parsed);
          }}
        >
          <div className="flex flex-wrap gap-2">
            {QUICK_AMOUNTS.map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => setAmount(String(quick))}
                className={`rounded-full border px-3.5 py-1.5 font-kobo-mono text-[12.5px] transition-colors ${
                  parsed === quick
                    ? 'border-money bg-money/[.12] text-text-dark'
                    : 'border-white/15 text-text-dark-muted hover:text-text-dark'
                }`}
              >
                {formatNaira(quick)}
              </button>
            ))}
          </div>
          <label htmlFor="topup-amount" className="sr-only">
            Amount in naira
          </label>
          <Input
            id="topup-amount"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount (₦)"
          />
          <KoboButton
            type="submit"
            disabled={!parsed || createMutation.isPending || checkoutMutation.isPending || paystack.isLoading}
            className="justify-center"
          >
            {createMutation.isPending || checkoutMutation.isPending
              ? 'Preparing…'
              : `Top up ${parsed ? formatNaira(parsed) : ''}`}
          </KoboButton>
        </form>
      )}

      {recent.length > 0 && (
        <ul className="mt-5 flex flex-col gap-2 border-t border-white/[.08] pt-4">
          {recent.map((deposit) => (
            <li key={deposit.id} className="flex items-center justify-between gap-3 text-[13px]">
              <span className="font-kobo-mono text-text-dark">{formatNaira(deposit.amount)}</span>
              <span className={`font-kobo-mono text-[12px] ${STATUS_LABELS[deposit.status].tone}`}>
                {STATUS_LABELS[deposit.status].label}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
