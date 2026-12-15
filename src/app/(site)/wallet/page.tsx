import { redirect } from 'next/navigation';

/** The wallet explainer now lives on the How it works page; old links land on it there. */
export default function WalletInfoPage() {
  redirect('/how-it-works#wallet');
}
