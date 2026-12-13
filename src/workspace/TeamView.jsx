import { CheckCircle2, Mail, Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import CopyButton from '../components/CopyButton.jsx';
import { formatCurrency, getInitials } from '../lib/format.js';

export default function TeamView({
  teamMembers,
  teamPerformance,
  activeMemberId,
  currency,
  onSwitchActiveMember,
  onOpenAddMember,
  onEditMember,
  onDeleteMember,
}) {
  const perfMap = new Map((teamPerformance || []).map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[#57534E]">
            Manage team profiles, switch the active workspace rep, and monitor real deal ownership.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAddMember}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#065F46] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
        >
          <Plus className="h-4 w-4" />
          Add Team Member
        </button>
      </div>

      {teamMembers.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E5E0] bg-white p-12 text-center">
          <p className="text-sm font-medium text-[#1C1917]">No team members yet.</p>
          <p className="mt-1 text-xs text-[#78716C]">
            Add your first team member to assign leads and track performance.
          </p>
          <button
            type="button"
            onClick={onOpenAddMember}
            className="mt-4 rounded-lg bg-[#065F46] px-4 py-2 text-xs font-semibold text-white"
          >
            Add Team Member
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {teamMembers.map((member) => {
            const stats = perfMap.get(member.id) || {
              assignedLeads: 0,
              convertedLeads: 0,
              conversionRate: 0,
              wonRevenue: 0,
            };
            const isActive = member.id === activeMemberId;

            return (
              <div
                key={member.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition-colors ${
                  isActive
                    ? 'border-[#065F46] ring-1 ring-[#065F46]/20'
                    : 'border-[#E7E5E0]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#065F46] text-sm font-bold text-white">
                        {getInitials(member.name)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold text-[#1C1917]">
                          {member.name}
                        </h3>
                        <p className="text-xs font-medium text-[#065F46]">
                          {member.role}
                        </p>
                      </div>
                    </div>

                    {isActive ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#065F46]">
                        <CheckCircle2 className="h-3 w-3" />
                        Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSwitchActiveMember(member.id)}
                        className="rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F3F1EC]"
                      >
                        Switch to
                      </button>
                    )}
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-[#57534E]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-[#78716C]" />
                        <span className="truncate">{member.email}</span>
                      </div>
                      <CopyButton value={member.email} label="email" />
                    </div>
                    {member.phone && (
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-[#78716C]" />
                          <span className="truncate">{member.phone}</span>
                        </div>
                        <CopyButton value={member.phone} label="phone" />
                      </div>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[#F0EEE8] bg-[#FAF9F6] p-3 text-center">
                    <div>
                      <p className="text-base font-bold text-[#1C1917] tabular-nums">
                        {stats.assignedLeads}
                      </p>
                      <p className="text-[11px] text-[#78716C]">Leads</p>
                    </div>
                    <div>
                      <p className="text-base font-bold text-[#1C1917] tabular-nums">
                        {stats.conversionRate}%
                      </p>
                      <p className="text-[11px] text-[#78716C]">Win Rate</p>
                    </div>
                    <div>
                      <p
                        title={formatCurrency(stats.wonRevenue, currency)}
                        className="truncate text-sm font-bold text-[#065F46] tabular-nums sm:text-base"
                      >
                        {formatCurrency(stats.wonRevenue, currency)}
                      </p>
                      <p className="text-[11px] text-[#78716C]">Won</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#F0EEE8] pt-3">
                  <button
                    type="button"
                    onClick={() => onEditMember(member)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#F3F1EC]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMember(member)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E0] bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:border-red-200 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
