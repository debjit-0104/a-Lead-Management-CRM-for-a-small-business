import { BellOff, CheckCheck, Clock, Inbox, Sparkles } from 'lucide-react';
import { formatRelativeTime } from '../lib/format.js';

export default function NotificationsPopover({
  open,
  notifications,
  notificationsEnabled,
  onMarkAllRead,
  onSelectNotification,
  onClose,
}) {
  if (!open) return null;

  const items = notifications?.items || [];

  return (
    <div
      role="region"
      aria-label="Workspace notifications"
      className="fixed top-[4.5rem] right-4 left-4 z-40 ml-auto flex max-h-[calc(100vh-5.5rem)] max-w-sm flex-col rounded-2xl border border-[#E7E5E0] bg-white shadow-xl shadow-stone-900/10 sm:absolute sm:top-full sm:right-0 sm:left-auto sm:mt-2 sm:ml-0 sm:w-96 sm:max-w-[calc(100vw-2rem)]"
    >
      <div className="flex items-center justify-between border-b border-[#E7E5E0] px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-[#1C1917]">Notifications</h3>
          <p className="text-xs text-[#78716C]">
            Follow-up alerts and recent workspace activity
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#065F46] transition-colors hover:bg-emerald-50"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark read
          </button>
        )}
      </div>

      {!notificationsEnabled ? (
        <div className="flex flex-col items-center px-6 py-8 text-center">
          <BellOff className="h-6 w-6 text-stone-400" />
          <p className="mt-2 text-sm font-medium text-[#1C1917]">Alerts are paused</p>
          <p className="mt-1 text-xs text-[#78716C]">
            Re-enable notifications in Settings to highlight unread activity.
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="px-6 py-8 text-center text-sm text-[#78716C]">
          You’re all caught up. No overdue follow-ups or recent alerts.
        </div>
      ) : (
        <div className="min-h-0 max-h-80 flex-1 divide-y divide-[#F0EEE8] overflow-y-auto">
          {items.map((item) => {
            const Icon =
              item.type === 'overdue'
                ? Clock
                : item.type === 'inquiry'
                  ? Inbox
                  : Sparkles;
            const iconStyle =
              item.type === 'overdue'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : item.type === 'inquiry'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-[#F4F2EC] text-[#57534E] border-[#E7E5E0]';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNotification(item);
                  onClose();
                }}
                className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAF9F6] ${
                  !item.read ? 'bg-emerald-50/30' : ''
                }`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${iconStyle}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold leading-snug text-[#1C1917]">
                      {item.title}
                    </p>
                    {!item.read && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#065F46]" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#57534E]">{item.detail}</p>
                  <p className="mt-1 text-[11px] text-[#78716C]">
                    {item.type === 'overdue'
                      ? item.createdAt
                      : formatRelativeTime(item.createdAt)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
