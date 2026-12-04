import { PhoneIncoming, PhoneMissed, PhoneOutgoing, Video } from 'lucide-react';
import { formatDuration } from '@/utils/format';
import { cn } from '@/utils/cn';
import type { CallLogSummary } from '@/types/call';

function callLabel(call: CallLogSummary): { title: string; detail: string } {
  const typeLabel = call.type === 'video' ? 'Video call' : 'Audio call';
  const answered = Boolean(call.answeredAt);

  if (answered) {
    return {
      title: call.outcome === 'interrupted' ? 'Call interrupted' : typeLabel,
      detail: `${formatDuration(call.durationSeconds)} · ${call.direction}`,
    };
  }

  if (call.outcome === 'declined') {
    return {
      title: call.direction === 'outgoing' ? 'Call declined' : 'Declined call',
      detail: typeLabel,
    };
  }

  if (call.outcome === 'cancelled') {
    return {
      title: call.direction === 'outgoing' ? 'Call cancelled' : 'Missed call',
      detail: typeLabel,
    };
  }

  return {
    title: call.direction === 'outgoing' ? 'No answer' : 'Missed call',
    detail: typeLabel,
  };
}

export function CallLogMessage({ call, mine }: { call: CallLogSummary; mine: boolean }) {
  const { title, detail } = callLabel(call);
  const missed = !call.answeredAt && call.outcome !== 'declined';
  const Icon = missed
    ? PhoneMissed
    : call.type === 'video'
      ? Video
      : call.direction === 'outgoing'
        ? PhoneOutgoing
        : PhoneIncoming;

  return (
    <div
      className={cn(
        'flex w-[230px] items-center gap-3 rounded-2xl border px-3 py-2.5 sm:w-[250px]',
        mine ? 'border-brand/25 bg-brand/10' : 'border-line bg-surface',
      )}
    >
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
          missed ? 'bg-danger/10 text-danger' : 'bg-brand/10 text-brand',
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            'block text-[13px] font-bold',
            missed ? 'text-danger' : 'text-ink',
          )}
        >
          {title}
        </span>
        <span className="mt-0.5 block text-[11px] capitalize text-muted">{detail}</span>
      </span>
    </div>
  );
}
