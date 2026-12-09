import { COMPLAINT_STATUSES, STATUS_LABELS } from '../utils/constants';
import { formatDate } from '../utils/format';
import { Check } from 'lucide-react';

export default function StatusTimeline({ currentStatus, history = [] }) {
  const currentIndex = COMPLAINT_STATUSES.indexOf(currentStatus);
  const historyByStatus = Object.fromEntries(history.map((h) => [h.status, h]));

  return (
    <ol className="relative ml-2">
      {COMPLAINT_STATUSES.map((status, i) => {
        const done = i <= currentIndex;
        const entry = historyByStatus[status];
        return (
          <li key={status} className="pb-6 last:pb-0 relative pl-6">
            {i !== COMPLAINT_STATUSES.length - 1 && (
              <span
                className="absolute left-[5px] top-3 w-px h-full"
                style={{ background: done && i < currentIndex ? 'var(--color-marigold-500)' : 'var(--color-paper-300)' }}
              />
            )}
            <span
              className={`status-dot absolute left-0 top-1 ${done ? '' : 'opacity-40'}`}
              style={{ background: done ? 'var(--color-marigold-500)' : 'var(--color-ink-300)' }}
            />
            <div className="flex items-center gap-2">
              <p className={`text-sm font-medium ${done ? 'text-ink-900' : 'text-ink-300'}`}>
                {STATUS_LABELS[status]}
              </p>
              {done && i === currentIndex && <Check size={13} className="text-marigold-600" />}
            </div>
            {entry && (
              <p className="text-xs text-ink-500 mt-0.5">
                {formatDate(entry.timestamp)}
                {entry.remarks ? ` — ${entry.remarks}` : ''}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
