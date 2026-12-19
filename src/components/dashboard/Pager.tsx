'use client';

import { KoboButton } from '@/components/kobo/KoboButton';

/** Previous / next for a paginated list; renders nothing when it all fits on one page. */
export function Pager({
  page,
  pageSize,
  total,
  onPage,
  busy = false,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  busy?: boolean;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <div className="mt-5 flex items-center justify-between gap-3">
      <KoboButton variant="ghost" size="sm" disabled={page <= 1 || busy} onClick={() => onPage(page - 1)}>
        Previous
      </KoboButton>
      <span className="font-kobo-mono text-[12px] text-text-dark-muted">
        Page {page} of {pages}
      </span>
      <KoboButton variant="ghost" size="sm" disabled={page >= pages || busy} onClick={() => onPage(page + 1)}>
        Next
      </KoboButton>
    </div>
  );
}
