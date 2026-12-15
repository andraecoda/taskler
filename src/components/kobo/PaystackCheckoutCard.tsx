import { CreditCard, ShieldCheck } from 'lucide-react';
import { KoboButton } from './KoboButton';
import { formatNaira } from '@/lib/currency';

interface PaystackCheckoutCardProps {
  title: string;
  amount: number;
  onPay: () => void;
  isPaying: boolean;
  /** What happens once payment confirms, e.g. "Your package activates immediately." */
  outcome: string;
}

/** Pay online through Paystack: card, bank transfer or USSD, confirmed automatically. */
export function PaystackCheckoutCard({ title, amount, onPay, isPaying, outcome }: PaystackCheckoutCardProps) {
  return (
    <div className="rounded-kobo-lg bg-paper p-6 text-text-paper sm:p-[30px]">
      <div className="mb-1 font-kobo-mono text-[12px] uppercase tracking-[.08em] text-text-paper-muted">{title}</div>
      <div className="mb-4 font-display text-[32px] font-extrabold">{formatNaira(amount)}</div>
      <p className="mb-5 text-[13.5px] text-text-paper-muted">
        Pay securely with your card, a bank transfer or USSD. {outcome}
      </p>
      <KoboButton onClick={onPay} disabled={isPaying} variant="dark" className="w-full justify-center">
        <CreditCard className="h-[18px] w-[18px]" aria-hidden />
        {isPaying ? 'Opening secure checkout…' : `Pay ${formatNaira(amount)}`}
      </KoboButton>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-text-paper-muted">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Payments are processed by Paystack
      </p>
    </div>
  );
}
