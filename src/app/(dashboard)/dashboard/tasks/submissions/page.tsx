'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ExternalLink, ImageIcon } from 'lucide-react';
import { useState } from 'react';
import { DashboardTopBar } from '@/components/dashboard/DashboardTopBar';
import { Pager } from '@/components/dashboard/Pager';
import { SubNav, TASKS_NAV } from '@/components/dashboard/SubNav';
import { KoboButton } from '@/components/kobo/KoboButton';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { PLATFORM_LABELS, TASK_TYPE_META } from '@/features/kobo/constants';
import type { SubmissionStatus, TaskSubmissionsPage } from '@/features/kobo/types';
import { formatNaira } from '@/lib/currency';
import { formatDay } from '@/lib/format-date';
import { getErrorMessage } from '@/lib/error-message';
import { useAuth } from '@/lib/auth-context';

const PAGE_SIZE = 20;

const STATUS: Record<SubmissionStatus, { label: string; tone: string; pill: string }> = {
  pending: { label: 'Awaiting review', tone: 'text-gold', pill: 'bg-gold/[.14] text-gold' },
  verified: { label: 'Paid', tone: 'text-money', pill: 'bg-money/[.14] text-money' },
  rejected: { label: 'Rejected', tone: 'text-stamp', pill: 'bg-stamp/[.14] text-stamp' },
};

function SummaryTile({ title, value, note, tone }: { title: string; value: string; note: string; tone: string }) {
  return (
    <div className="rounded-kobo-md border border-white/[.09] bg-ink-2 p-5">
      <div className="font-kobo-mono text-[10.5px] uppercase tracking-[.08em] text-text-dark-muted">{title}</div>
      <div className={`mt-1.5 font-display text-[22px] font-bold ${tone}`}>{value}</div>
      <div className="mt-0.5 text-[12.5px] text-text-dark-muted">{note}</div>
    </div>
  );
}

export default function MySubmissionsPage() {
  const { fetchWithAuth } = useAuth();
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ['tasks', 'submissions', page],
    queryFn: () =>
      fetchWithAuth<TaskSubmissionsPage>(`/tasks/submissions?page=${page}&pageSize=${PAGE_SIZE}`),
    placeholderData: keepPreviousData,
  });
  const data = query.data;

  return (
    <div>
      <DashboardTopBar title="My submissions" subtitle="Every proof you've sent in and where it stands." />
      <SubNav items={TASKS_NAV} />

      {query.isLoading && (
        <div className="flex justify-center py-10">
          <Spinner className="h-6 w-6 text-money" />
        </div>
      )}

      {query.isError && <Alert variant="error">{getErrorMessage(query.error)}</Alert>}

      {data && (
        <>
          <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SummaryTile
              title="Awaiting review"
              value={formatNaira(data.summary.pending.amount)}
              note={`${data.summary.pending.count} submission${data.summary.pending.count === 1 ? '' : 's'}`}
              tone="text-gold"
            />
            <SummaryTile
              title="Paid to your wallet"
              value={formatNaira(data.summary.verified.amount)}
              note={`${data.summary.verified.count} approved`}
              tone="text-money"
            />
            <SummaryTile
              title="Rejected"
              value={String(data.summary.rejected.count)}
              note="Not paid — see the reviewer's note on each"
              tone="text-text-dark"
            />
          </div>

          {data.items.length === 0 ? (
            <div className="rounded-kobo-md border border-white/[.09] bg-ink-2 p-8 text-center">
              <p className="mb-4 text-[14.5px] text-text-dark-muted">
                You haven&apos;t submitted any tasks yet. Pick one, do it, and upload a screenshot as proof.
              </p>
              <KoboButton href="/dashboard/tasks">Browse tasks</KoboButton>
            </div>
          ) : (
            <ul className="overflow-hidden rounded-kobo-md border border-white/[.09] bg-ink-2">
              {data.items.map((item) => {
                const meta = item.task ? TASK_TYPE_META[item.task.taskType] : null;
                const Icon = meta?.icon;
                const status = STATUS[item.verificationStatus];
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 border-b border-white/[.06] px-5 py-4 last:border-b-0 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white/[.06]">
                        {Icon && <Icon className="h-4 w-4 text-text-dark-muted" aria-hidden />}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[14.5px] font-medium text-text-dark">
                          {meta?.label ?? 'Task no longer available'}
                        </div>
                        <div className="text-[12.5px] text-text-dark-muted">
                          {item.task ? PLATFORM_LABELS[item.task.platform] : '—'} · Submitted{' '}
                          {formatDay(item.completedAt)}
                        </div>
                        {item.verificationStatus === 'rejected' && item.rejectionReason && (
                          <p className="mt-1.5 rounded-lg bg-stamp/[.08] px-2.5 py-1.5 text-[12.5px] text-text-dark">
                            <span className="font-semibold text-stamp">Reviewer&apos;s note: </span>
                            {item.rejectionReason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 sm:justify-end">
                      <div className="flex gap-3 text-[12.5px]">
                        {item.proofUrl && (
                          <a
                            href={item.proofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-text-dark-muted hover:text-text-dark"
                          >
                            <ImageIcon className="h-3.5 w-3.5" aria-hidden /> Proof
                          </a>
                        )}
                        {item.task && (
                          <a
                            href={item.task.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-text-dark-muted hover:text-text-dark"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Link
                          </a>
                        )}
                      </div>
                      <span
                        className={`font-kobo-mono text-[14px] font-semibold ${
                          item.verificationStatus === 'rejected' ? 'text-text-dark-muted line-through' : status.tone
                        }`}
                      >
                        {formatNaira(item.amountPaid)}
                      </span>
                      <span
                        className={`w-[118px] rounded-full px-2.5 py-1 text-center font-kobo-mono text-[11px] font-semibold uppercase tracking-[.05em] ${status.pill}`}
                      >
                        {status.label}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <Pager page={page} pageSize={PAGE_SIZE} total={data.total} onPage={setPage} busy={query.isFetching} />
        </>
      )}
    </div>
  );
}
