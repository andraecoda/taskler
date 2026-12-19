'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, type ReactNode } from 'react';
import { DashboardTopBar } from '@/components/dashboard/DashboardTopBar';
import { KoboButton } from '@/components/kobo/KoboButton';
import { Spinner } from '@/components/ui/Spinner';
import type { PaymentPurpose, PaymentResult } from '@/features/payments/api';
import { formatNaira } from '@/lib/currency';
import { getErrorMessage } from '@/lib/error-message';
import { useAuth } from '@/lib/auth-context';

const NEXT_STEP: Record<PaymentPurpose, { paid: string; href: string; label: string; retryHref: string }> = {
  package: {
    paid: 'Your package is active — you can start completing tasks now.',
    href: '/dashboard/tasks',
    label: 'Browse tasks',
    retryHref: '/dashboard/packages',
  },
  task: {
    paid: 'Your task is live and visible to earners.',
    href: '/dashboard/post-task/mine',
    label: 'Track your tasks',
    retryHref: '/dashboard/post-task',
  },
  deposit: {
    paid: 'Your wallet has been credited.',
    href: '/dashboard/wallet',
    label: 'Go to wallet',
    retryHref: '/dashboard/wallet',
  },
};

/** Where Paystack sends members back to: confirms the payment and says what happened. */
export default function PaymentReturnPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-10">
          <Spinner className="h-6 w-6 text-money" />
        </div>
      }
    >
      <PaymentReturn />
    </Suspense>
  );
}

function PaymentReturn() {
  const params = useSearchParams();
  // Paystack appends both ?trxref= and ?reference= to the callback URL.
  const reference = params.get('reference') ?? params.get('trxref') ?? '';
  const { fetchWithAuth } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['payments', reference],
    queryFn: () => fetchWithAuth<PaymentResult>(`/payments/${encodeURIComponent(reference)}`),
    enabled: reference.length > 0,
    // Keep asking while Paystack is still confirming; stop after ~2 minutes.
    refetchInterval: (q) =>
      q.state.data?.status === 'pending' && q.state.dataUpdateCount < 40 ? 3_000 : false,
    retry: 1,
  });
  const payment = query.data;

  // Once it's applied, refresh everything it changes (package, wallet, tasks).
  useEffect(() => {
    if (payment?.status === 'paid') {
      void queryClient.invalidateQueries();
    }
  }, [payment?.status, queryClient]);

  if (!reference) {
    return <Result tone="bad" title="No payment to show" body="This page is opened by the payment checkout." />;
  }
  if (query.isLoading) {
    return (
      <Result tone="wait" title="Confirming your payment…" body="This usually takes a few seconds." spinner />
    );
  }
  if (!payment) {
    return (
      <Result
        tone="bad"
        title="We couldn’t load this payment"
        body={`${query.error ? getErrorMessage(query.error) : ''} If you were charged, it will still be applied — check back shortly.`}
      />
    );
  }

  const step = NEXT_STEP[payment.purpose];
  switch (payment.status) {
    case 'paid':
      return (
        <Result tone="good" title={`Payment of ${formatNaira(payment.amount)} received`} body={step.paid}>
          <KoboButton href={step.href}>{step.label}</KoboButton>
        </Result>
      );
    case 'pending':
      return (
        <Result
          tone="wait"
          title="Waiting for your payment to confirm…"
          body="If you completed the payment, this updates by itself. If you closed the checkout without paying, nothing was charged."
          spinner={query.data !== undefined && query.isFetching}
        >
          <KoboButton href={step.retryHref} variant="ghost">
            Back
          </KoboButton>
        </Result>
      );
    case 'failed':
      return (
        <Result tone="bad" title="The payment didn’t go through" body="Nothing was charged. You can try again.">
          <KoboButton href={step.retryHref}>Try again</KoboButton>
        </Result>
      );
    case 'refunded':
      return (
        <Result
          tone="bad"
          title="Already paid — we’ve refunded this one"
          body={`This had already been paid for, so your ${formatNaira(payment.amount)} is being refunded to the card or account you paid with. Refunds can take a few working days.`}
        >
          <KoboButton href={step.href}>{step.label}</KoboButton>
        </Result>
      );
    default:
      return (
        <Result
          tone="bad"
          title="We’re checking this payment"
          body={`Something about this payment needs a closer look (reference ${payment.reference}). Our team will sort it out and contact you — you don’t need to pay again.`}
        />
      );
  }
}

function Result({
  tone,
  title,
  body,
  spinner,
  children,
}: {
  tone: 'good' | 'bad' | 'wait';
  title: string;
  body: string;
  spinner?: boolean;
  children?: ReactNode;
}) {
  const Icon = tone === 'good' ? CheckCircle2 : tone === 'bad' ? XCircle : Clock;
  const color = tone === 'good' ? 'text-money' : tone === 'bad' ? 'text-stamp' : 'text-gold';
  return (
    <div>
      <DashboardTopBar title="Payment" subtitle="Paystack checkout" />
      <div className="rounded-kobo-md border border-white/[.09] bg-ink-2 p-8 text-center">
        <div className="mb-4 flex justify-center">
          {spinner ? <Spinner className={`h-8 w-8 ${color}`} /> : <Icon className={`h-10 w-10 ${color}`} aria-hidden />}
        </div>
        <h2 className="font-display text-[20px] font-semibold text-text-dark">{title}</h2>
        <p className="mx-auto mt-2 max-w-[460px] text-[14px] text-text-dark-muted">{body}</p>
        {children && <div className="mt-6 flex justify-center gap-3">{children}</div>}
      </div>
    </div>
  );
}
