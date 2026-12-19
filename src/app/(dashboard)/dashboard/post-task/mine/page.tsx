'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { DashboardTopBar } from '@/components/dashboard/DashboardTopBar';
import { Pager } from '@/components/dashboard/Pager';
import { POST_TASK_NAV, SubNav } from '@/components/dashboard/SubNav';
import { KoboButton } from '@/components/kobo/KoboButton';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { PLATFORM_LABELS, TASK_TYPE_META } from '@/features/kobo/constants';
import type { Paginated, PostedTask, TaskStatus } from '@/features/kobo/types';
import { goToCheckout, usePaystackEnabled, type CheckoutResponse } from '@/features/payments/api';
import { formatNaira } from '@/lib/currency';
import { formatDay } from '@/lib/format-date';
import { getErrorMessage } from '@/lib/error-message';
import { useAuth } from '@/lib/auth-context';

const PAGE_SIZE = 20;

const STATUS: Record<TaskStatus, { label: string; pill: string }> = {
  draft: { label: 'Not paid', pill: 'bg-white/[.08] text-text-dark-muted' },
  pending_payment: { label: 'Awaiting payment', pill: 'bg-gold/[.14] text-gold' },
  live: { label: 'Live', pill: 'bg-money/[.14] text-money' },
  completed: { label: 'Completed', pill: 'bg-money/[.14] text-money' },
  expired: { label: 'Ended', pill: 'bg-white/[.08] text-text-dark-muted' },
};

function Progress({ task }: { task: PostedTask }) {
  const done = Math.min(task.completedCount, task.targetCount);
  const pending = Math.min(task.pendingReviewCount, task.targetCount - done);
  const pct = (n: number) => `${(n / Math.max(1, task.targetCount)) * 100}%`;
  return (
    <div>
      <div className="flex h-2 overflow-hidden rounded-full bg-white/[.08]" aria-hidden>
        <div className="h-full bg-money" style={{ width: pct(done) }} />
        <div className="h-full bg-gold/70" style={{ width: pct(pending) }} />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-text-dark-muted">
        <span>
          <b className="font-kobo-mono text-text-dark">{done.toLocaleString('en-NG')}</b> of{' '}
          {task.targetCount.toLocaleString('en-NG')} done
        </span>
        {pending > 0 && (
          <span>
            <b className="font-kobo-mono text-gold">{pending.toLocaleString('en-NG')}</b> awaiting review
          </span>
        )}
      </div>
    </div>
  );
}

function PostedTaskCard({ task, canPayOnline }: { task: PostedTask; canPayOnline: boolean }) {
  const { fetchWithAuth } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const meta = TASK_TYPE_META[task.taskType];
  const Icon = meta.icon;
  const status = STATUS[task.status];
  const unpaid = task.status === 'draft' || task.status === 'pending_payment';

  const payMutation = useMutation({
    mutationFn: () => fetchWithAuth<CheckoutResponse>(`/tasks/${task.id}/checkout`, { method: 'POST' }),
    onSuccess: (checkout) => goToCheckout(checkout),
    onError: (err) => setError(getErrorMessage(err)),
  });

  let timing: string | null = null;
  if (task.status === 'live' && task.endsAt) timing = `Runs until ${formatDay(task.endsAt)}`;
  else if (task.status === 'expired' && task.endsAt) timing = `Ended ${formatDay(task.endsAt)}`;
  else if (task.status === 'completed') timing = 'Target reached';
  else if (unpaid) timing = `${task.durationDays} day${task.durationDays === 1 ? '' : 's'} once paid`;

  return (
    <li className="rounded-kobo-md border border-white/[.09] bg-ink-2 p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-white/[.06]">
          <Icon className="h-[18px] w-[18px] text-text-dark-muted" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold text-text-dark">{meta.label}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-kobo-mono text-[10.5px] font-semibold uppercase tracking-[.05em] ${status.pill}`}
            >
              {status.label}
            </span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-text-dark-muted">
            <span>{PLATFORM_LABELS[task.platform]}</span>
            <span aria-hidden>·</span>
            <a
              href={task.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-[260px] items-center gap-1 truncate hover:text-text-dark"
            >
              <span className="truncate">{task.url.replace(/^https?:\/\//, '')}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
            </a>
          </div>
        </div>
        <div className="text-right">
          <div className="font-kobo-mono text-[14px] font-semibold text-text-dark">{formatNaira(task.totalCost)}</div>
          <div className="text-[11.5px] text-text-dark-muted">{formatNaira(task.costPerAction)} each</div>
        </div>
      </div>

      {!unpaid && (
        <div className="mt-4">
          <Progress task={task} />
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[12.5px] text-text-dark-muted">{timing}</span>
        {unpaid && canPayOnline && (
          <KoboButton size="sm" disabled={payMutation.isPending} onClick={() => payMutation.mutate()}>
            {payMutation.isPending ? 'Opening payment…' : `Pay ${formatNaira(task.totalCost)}`}
          </KoboButton>
        )}
        {unpaid && !canPayOnline && task.userMarkedPaidAt && (
          <span className="text-[12.5px] text-gold">Transfer sent — waiting for confirmation</span>
        )}
      </div>
      {error && (
        <div className="mt-3">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
    </li>
  );
}

export default function MyPostedTasksPage() {
  const { fetchWithAuth } = useAuth();
  const paystack = usePaystackEnabled();
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ['tasks', 'mine', page],
    queryFn: () => fetchWithAuth<Paginated<PostedTask>>(`/tasks/mine?page=${page}&pageSize=${PAGE_SIZE}`),
    placeholderData: keepPreviousData,
  });
  const data = query.data;

  return (
    <div>
      <DashboardTopBar title="My posted tasks" subtitle="How each of your campaigns is doing." />
      <SubNav items={POST_TASK_NAV} />

      {query.isLoading && (
        <div className="flex justify-center py-10">
          <Spinner className="h-6 w-6 text-money" />
        </div>
      )}

      {query.isError && <Alert variant="error">{getErrorMessage(query.error)}</Alert>}

      {data &&
        (data.items.length === 0 ? (
          <div className="rounded-kobo-md border border-white/[.09] bg-ink-2 p-8 text-center">
            <p className="mb-4 text-[14.5px] text-text-dark-muted">
              You haven&apos;t posted a task yet. Get real people to like, follow or subscribe to your page.
            </p>
            <KoboButton href="/dashboard/post-task">Post a task</KoboButton>
          </div>
        ) : (
          <>
            <ul className="flex flex-col gap-4">
              {data.items.map((task) => (
                <PostedTaskCard key={task.id} task={task} canPayOnline={paystack.enabled} />
              ))}
            </ul>
            <Pager page={page} pageSize={PAGE_SIZE} total={data.total} onPage={setPage} busy={query.isFetching} />
          </>
        ))}
    </div>
  );
}
