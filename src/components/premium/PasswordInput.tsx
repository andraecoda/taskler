'use client';

import { Eye, EyeOff } from 'lucide-react';
import { InputHTMLAttributes, forwardRef, useState } from 'react';
import { PremiumInput } from './Input';

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  hasError?: boolean;
}

/** A password field with an eye button that shows or hides what was typed. */
export const PremiumPasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PremiumPasswordInput(
  { className = '', ...rest },
  ref,
) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <PremiumInput ref={ref} type={visible ? 'text' : 'password'} className={`pr-11 ${className}`} {...rest} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        aria-controls={rest.id}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-pd-md text-pd-text-faint transition-colors hover:text-pd-text-muted focus-visible:text-pd-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pd-accent/25"
      >
        {visible ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
      </button>
    </div>
  );
});
