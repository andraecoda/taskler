'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Tabs between closely related dashboard pages, e.g. "Available" and "My submissions". */
export function SubNav({ items }: { items: Array<{ href: string; label: string }> }) {
  const pathname = usePathname();
  return (
    <nav className="mb-6 flex gap-1 border-b border-white/[.08]" aria-label="Section">
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`-mb-px border-b-2 px-3.5 py-2.5 text-[14px] font-medium transition-colors ${
              active
                ? 'border-money text-text-dark'
                : 'border-transparent text-text-dark-muted hover:text-text-dark'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export const TASKS_NAV = [
  { href: '/dashboard/tasks', label: 'Available tasks' },
  { href: '/dashboard/tasks/submissions', label: 'My submissions' },
];

export const POST_TASK_NAV = [
  { href: '/dashboard/post-task', label: 'New task' },
  { href: '/dashboard/post-task/mine', label: 'My posted tasks' },
];
