import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Mail,
  Pencil,
  Phone,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import CopyButton from '../components/CopyButton.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  formatCurrency,
  formatRelativeTime,
  getFollowUpStatus,
} from '../lib/format.js';

const STAGE_FLOW = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];

export default function LeadDrawer({
  lead,
  teamMembers,
  activities,
  currency,
  hasModalOpen = false,
  onClose,
  onQuickPatch,
  onEditFull,
  onDelete,
}) {
  const sourceKey = lead ? `${lead.id}:${lead.notes || ''}` : '';
  const [draft, setDraft] = useState({ key: sourceKey, text: lead?.notes || '' });
  const [savingNotes, setSavingNotes] = useState(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const notes = draft.key === sourceKey ? draft.text : lead?.notes || '';
  const isOpen = Boolean(lead);

  useEffect(() => {
    if (!isOpen || hasModalOpen) return undefined;
    function handleKey(e) {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        onCloseRef.current();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, hasModalOpen]);

  if (!lead) return null;

  const followUp = getFollowUpStatus(lead.followUpDate, lead.status);
  const leadActivities = (activities || []).filter((a) => a.leadId === lead.id);
  const notesDirty = notes.trim() !== (lead.notes || '').trim();

  async function saveNotes() {
    setSavingNotes(true);
    try {
      await onQuickPatch(lead.id, { notes: notes.trim() }, 'Notes saved');
    } finally {
      setSavingNotes(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-stone-950/30 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Lead details for ${lead.name}`}
        className="flex h-full w-full max-w-lg flex-col border-l border-[#E7E5E0] bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E7E5E0] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold text-[#1C1917]">
                {lead.name}
              </h2>
              <StatusBadge status={lead.status} />
            </div>
            <p className="mt-0.5 text-sm text-[#57534E]">
              {lead.company} · {lead.source}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-[#F3F1EC] hover:text-[#1C1917]"
            aria-label="Close lead details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Deal value + Contact */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-[#78716C] uppercase">
                Deal Value
              </p>
              <p className="mt-1 text-xl font-bold text-[#1C1917] tabular-nums">
                {formatCurrency(lead.value, currency)}
              </p>
            </div>
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-1.5">
                <a
                  href={`mailto:${lead.email}`}
                  className="flex min-w-0 items-center gap-2 text-[#065F46] hover:underline"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{lead.email}</span>
                </a>
                <CopyButton value={lead.email} label="email" />
              </div>
              {lead.phone ? (
                <div className="flex items-center justify-between gap-1.5">
                  <a
                    href={`tel:${lead.phone}`}
                    className="flex min-w-0 items-center gap-2 text-[#57534E] hover:text-[#1C1917]"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{lead.phone}</span>
                  </a>
                  <CopyButton value={lead.phone} label="phone" />
                </div>
              ) : (
                <p className="flex items-center gap-2 text-xs text-[#78716C]">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  No phone recorded
                </p>
              )}
            </div>
          </div>

          {/* Stage Selector */}
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#78716C] uppercase">
              Pipeline Stage
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {STAGE_FLOW.map((stage) => {
                const active = lead.status === stage;
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => {
                      if (!active) {
                        onQuickPatch(
                          lead.id,
                          { status: stage },
                          `Moved ${lead.name} to ${stage}`
                        );
                      }
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#065F46] bg-[#065F46] text-white'
                        : 'border-[#E7E5E0] bg-white text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#1C1917]'
                    }`}
                  >
                    {stage}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Owner & Follow-Up */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
                <UserCheck className="h-3.5 w-3.5 text-[#78716C]" />
                Assigned Owner
              </label>
              <select
                value={lead.ownerId ? String(lead.ownerId) : ''}
                onChange={(e) =>
                  onQuickPatch(
                    lead.id,
                    { ownerId: e.target.value ? Number(e.target.value) : null },
                    'Lead owner updated'
                  )
                }
                className="mt-1.5 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
              >
                <option value="">Unassigned</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={String(m.id)}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-[#57534E]">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#78716C]" />
                  Follow-Up Date
                </span>
                {followUp && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                      followUp.kind === 'overdue'
                        ? 'bg-red-100 text-red-800'
                        : followUp.kind === 'today'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-[#F3F1EC] text-[#57534E]'
                    }`}
                  >
                    {followUp.label}
                  </span>
                )}
              </label>
              <input
                type="date"
                value={lead.followUpDate || ''}
                onChange={(e) =>
                  onQuickPatch(
                    lead.id,
                    { followUpDate: e.target.value || null },
                    'Follow-up date updated'
                  )
                }
                className="mt-1.5 w-full rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:outline-none"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="drawer-notes"
                className="text-xs font-semibold tracking-wide text-[#78716C] uppercase"
              >
                Notes
              </label>
              {notesDirty && (
                <button
                  type="button"
                  onClick={saveNotes}
                  disabled={savingNotes}
                  className="rounded-md bg-[#065F46] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
                >
                  {savingNotes ? 'Saving...' : 'Save Notes'}
                </button>
              )}
            </div>
            <textarea
              id="drawer-notes"
              rows={4}
              value={notes}
              onChange={(e) => setDraft({ key: sourceKey, text: e.target.value })}
              placeholder="Write call summaries, pricing requests, or next steps..."
              className="mt-1.5 w-full rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#065F46] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Activity History */}
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#78716C] uppercase">
              Lead Activity
            </p>
            <div className="mt-2 divide-y divide-[#F0EEE8] rounded-xl border border-[#E7E5E0]">
              {leadActivities.length === 0 ? (
                <p className="px-4 py-3 text-xs text-[#78716C]">
                  Created {formatRelativeTime(lead.createdAt)}
                </p>
              ) : (
                leadActivities.map((act) => (
                  <div key={act.id} className="px-4 py-2.5">
                    <p className="text-xs font-medium text-[#1C1917]">{act.text}</p>
                    <p className="mt-0.5 text-[11px] text-[#78716C]">
                      {formatRelativeTime(act.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#E7E5E0] bg-[#FAF9F6] px-6 py-4">
          <button
            type="button"
            onClick={() => onDelete(lead)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>

          <button
            type="button"
            onClick={() => onEditFull(lead)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#065F46] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#047857]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Full Details
          </button>
        </div>
      </aside>
    </div>
  );
}
