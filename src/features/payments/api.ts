import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';

export interface CheckoutResponse {
  reference: string;
  authorizationUrl: string;
}

export type PaymentPurpose = 'package' | 'task' | 'deposit';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'refund_failed' | 'mismatch';

export interface PaymentResult {
  reference: string;
  purpose: PaymentPurpose;
  targetId: string;
  amount: number;
  status: PaymentStatus;
  paidAt: string | null;
}

/** Whether Paystack is switched on. When it isn't, the bank-transfer flow is shown instead. */
export function usePaystackEnabled(): { enabled: boolean; isLoading: boolean } {
  const query = useQuery({
    queryKey: ['payments', 'config'],
    queryFn: () => apiRequest<{ paystackEnabled: boolean }>('/payments/config'),
    staleTime: 5 * 60_000,
  });
  return { enabled: Boolean(query.data?.paystackEnabled), isLoading: query.isLoading };
}

/** Sends the browser to Paystack's checkout; it comes back to /dashboard/payment. */
export function goToCheckout(checkout: CheckoutResponse): void {
  window.location.assign(checkout.authorizationUrl);
}
