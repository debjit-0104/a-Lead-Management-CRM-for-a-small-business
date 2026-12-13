import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  GripVertical,
  Kanban,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import CopyButton from '../components/CopyButton.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../components/toastContext.js';
import {
  buildLeadsCsv,
  formatCurrency,
  getFollowUpStatus,
  getInitials,
  toLocalDateISO,
} from '../lib/format.js';

const BOARD_STAGES = ['New', 'Contacted', 'Qualified', 'Converted'];
const ALL_STATUSES = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];

export default function LeadsView({
  leads,
  teamMembers,
  insights,
  activeMemberId,
  currency,
  smartFilter,
  onSmartFilterChange,
  statusFilter: controlledStatusFilter,
  onStatusFilterChange,
  ownerFilter: controlledOwnerFilter,
  onOwnerFilterChange,
  viewMode: controlledViewMode,
  onViewModeChange,
  onOpenNewLead,
  onEditLead,
  onDeleteLead,
  onSelectLead,
  onQuickPatch,
}) {
  const { showToast } = useToast();
  const [localViewMode, setLocalViewMode] = useState('table');
  const viewMode = controlledViewMode ?? localViewMode;
  const setViewMode = onViewModeChange ?? setLocalViewMode;
  const [searchQuery, setSearchQuery] = useState('');
  const [localStatusFilter, setLocalStatusFilter] = useState('ALL');
  const statusFilter = controlledStatusFilter ?? localStatusFilter;
  const setStatusFilter = onStatusFilterChange ?? setLocalStatusFilter;
  const [localOwnerFilter, setLocalOwnerFilter] = useState('ALL');
  const ownerFilter = controlledOwnerFilter ?? localOwnerFilter;
  const setOwnerFilter = onOwnerFilterChange ?? setLocalOwnerFilter;
  const [showLostInBoard, setShowLostInBoard] = useState(false);
  const [draggedLeadId, setDraggedLeadId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);

  const memberMap = useMemo(
    () => new Map(teamMembers.map((m) => [m.id, m])),
    [teamMembers]
  );

  const staleLeadIds = useMemo(() => {
    const staleInsight = (insights || []).find((i) => i.id === 'stale-high-value');
    return new Set(staleInsight?.leadIds || []);
  }, [insights]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const todayISO = toLocalDateISO(new Date());

    return leads.filter((lead) => {
      if (q) {
        const hay = `${lead.name} ${lead.email} ${lead.company} ${lead.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (statusFilter !== 'ALL' && lead.status !== statusFilter) {
        return false;
      }

      if (ownerFilter === 'UNASSIGNED' && lead.ownerId) return false;
      if (ownerFilter === 'MINE' && lead.ownerId !== activeMemberId) return false;
      if (
        ownerFilter !== 'ALL' &&
        ownerFilter !== 'UNASSIGNED' &&
        ownerFilter !== 'MINE' &&
        String(lead.ownerId) !== ownerFilter
      ) {
        return false;
      }

      if (smartFilter === 'overdue') {
        const isActive = lead.status !== 'Converted' && lead.status !== 'Lost';
        if (!isActive || !lead.followUpDate || lead.followUpDate >= todayISO) {
          return false;
        }
      } else if (smartFilter === 'due-today') {
        const isActive = lead.status !== 'Converted' && lead.status !== 'Lost';
        if (!isActive || lead.followUpDate !== todayISO) return false;
      } else if (smartFilter === 'unassigned') {
        const isActive = lead.status !== 'Converted' && lead.status !== 'Lost';
        if (!isActive || lead.ownerId) return false;
      } else if (smartFilter === 'stale') {
        if (!staleLeadIds.has(lead.id)) return false;
      }

      return true;
    });
  }, [leads, searchQuery, statusFilter, ownerFilter, activeMemberId, smartFilter, staleLeadIds]);

  function handleExportCsv() {
    if (filteredLeads.length === 0) {
      showToast('No matching leads to export.', 'info');
      return;
    }
    const csv = buildLeadsCsv(filteredLeads, teamMembers, currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leadflow-leads-${toLocalDateISO(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredLeads.length} leads to CSV`, 'success');
  }

  function clearAllFilters() {
    setSearchQuery('');
    setStatusFilter('ALL');
    setOwnerFilter('ALL');
    onSmartFilterChange('all');
  }

  const hasFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'ALL' ||
    ownerFilter !== 'ALL' ||
    smartFilter !== 'all';

  const boardColumns = showLostInBoard ? ALL_STATUSES : BOARD_STAGES;

  return (
    <div className="space-y-5">
      {/* Action Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenNewLead}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#065F46] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
          >
            <Plus className="h-4 w-4" />
            Add New Lead
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E0] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F3F1EC]"
          >
            <Download className="h-4 w-4 text-[#57534E]" />
            Export CSV
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E7E5E0] bg-[#F3F1EC] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'table'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'board'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Board
            </button>
          </div>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="rounded-2xl border border-[#E7E5E0] bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <input
              type="text"
              aria-label="Search leads"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, company, email, or notes..."
              className="w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] py-2 pr-8 pl-9 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#065F46] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-stone-400 hover:text-stone-700"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:bg-white focus:outline-none"
            >
              <option value="ALL">All stages</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <select
              aria-label="Filter by owner"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:bg-white focus:outline-none"
            >
              <option value="ALL">All owners</option>
              {activeMemberId && <option value="MINE">Assigned to me</option>}
              <option value="UNASSIGNED">Unassigned only</option>
              {teamMembers.map((m) => (
                <option key={m.id} value={String(m.id)}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Smart Insight Filter Chips */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EEE8] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'All leads' },
              { id: 'overdue', label: 'Overdue follow-up' },
              { id: 'due-today', label: 'Due today' },
              { id: 'unassigned', label: 'Unassigned' },
              { id: 'stale', label: 'Stale high-value' },
            ].map((chip) => {
              const active = smartFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => onSmartFilterChange(chip.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#065F46] bg-[#ECFDF5] text-[#065F46]'
                      : 'border-[#E7E5E0] bg-white text-[#57534E] hover:bg-[#FAF9F6]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-[#78716C] tabular-nums">
            <span>
              Showing <strong className="text-[#1C1917]">{filteredLeads.length}</strong> of{' '}
              {leads.length}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="font-semibold text-[#065F46] hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table View */}
      {viewMode === 'table' ? (
        <div className="overflow-hidden rounded-2xl border border-[#E7E5E0] bg-white">
          {filteredLeads.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-[#1C1917]">
                No leads match the current view.
              </p>
              <p className="mt-1 text-xs text-[#78716C]">
                Try clearing filters or add a new lead to your pipeline.
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-4 rounded-lg border border-[#E7E5E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#FAF9F6]"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop/Tablet Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E7E5E0] bg-[#FAF9F6] text-xs font-semibold tracking-wide text-[#78716C] uppercase">
                      <th className="px-4 py-3">Lead</th>
                      <th className="px-4 py-3">Company</th>
                      <th className="px-4 py-3">Stage</th>
                      <th className="px-4 py-3">Owner</th>
                      <th className="px-4 py-3">Follow-Up</th>
                      <th className="px-4 py-3 text-right">Value</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EEE8]">
                    {filteredLeads.map((lead) => {
                      const owner = lead.ownerId ? memberMap.get(lead.ownerId) : null;
                      const followUp = getFollowUpStatus(lead.followUpDate, lead.status);

                      return (
                        <tr
                          key={lead.id}
                          onClick={() => onSelectLead(lead)}
                          className="group cursor-pointer transition-colors hover:bg-[#FAF9F6]"
                        >
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-[#1C1917]">{lead.name}</div>
                            <div className="mt-0.5 flex items-center gap-1 text-xs text-[#78716C]">
                              <span className="truncate">{lead.email}</span>
                              <CopyButton
                                value={lead.email}
                                label="email"
                                className="opacity-60 group-hover:opacity-100"
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="text-[#1C1917]">{lead.company}</div>
                            <div className="text-xs text-[#78716C]">{lead.source}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={lead.status} />
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#57534E]">
                            {owner ? (
                              <span className="inline-flex items-center gap-2">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F3F1EC] text-[11px] font-semibold text-[#1C1917]">
                                  {getInitials(owner.name)}
                                </span>
                                {owner.name}
                              </span>
                            ) : (
                              <span className="text-amber-700 font-medium">Unassigned</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            {followUp ? (
                              <span
                                className={`inline-flex rounded-md px-2 py-0.5 font-semibold tabular-nums ${
                                  followUp.kind === 'overdue'
                                    ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                                    : followUp.kind === 'today'
                                      ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                                      : 'bg-[#FAF9F6] text-[#57534E] ring-1 ring-[#E7E5E0]'
                                }`}
                              >
                                {followUp.kind === 'overdue'
                                  ? `Overdue (${followUp.date})`
                                  : followUp.label}
                              </span>
                            ) : (
                              <span className="text-[#78716C]">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold text-[#1C1917] tabular-nums">
                            {formatCurrency(lead.value, currency)}
                          </td>
                          <td
                            className="px-4 py-3.5 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEditLead(lead)}
                                className="rounded-lg border border-[#E7E5E0] bg-white p-1.5 text-[#57534E] transition-colors hover:bg-[#F3F1EC] hover:text-[#1C1917]"
                                aria-label={`Edit ${lead.name}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteLead(lead)}
                                className="rounded-lg border border-[#E7E5E0] bg-white p-1.5 text-[#57534E] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                aria-label={`Delete ${lead.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View (< md) */}
              <div className="divide-y divide-[#F0EEE8] md:hidden">
                {filteredLeads.map((lead) => {
                  const owner = lead.ownerId ? memberMap.get(lead.ownerId) : null;
                  const followUp = getFollowUpStatus(lead.followUpDate, lead.status);

                  return (
                    <div
                      key={lead.id}
                      onClick={() => onSelectLead(lead)}
                      className="cursor-pointer space-y-2.5 p-4 transition-colors hover:bg-[#FAF9F6]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-[#1C1917]">
                            {lead.name}
                          </h3>
                          <p className="truncate text-xs text-[#57534E]">
                            {lead.company} · {lead.email}
                          </p>
                        </div>
                        <StatusBadge status={lead.status} />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#1C1917] tabular-nums">
                          {formatCurrency(lead.value, currency)}
                        </span>
                        <span className="text-[#57534E]">
                          {owner ? owner.name : 'Unassigned'}
                        </span>
                      </div>

                      <div
                        className="flex items-center justify-between gap-2 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div>
                          {followUp && (
                            <span
                              className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${
                                followUp.kind === 'overdue'
                                  ? 'bg-red-50 text-red-700'
                                  : followUp.kind === 'today'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-[#F3F1EC] text-[#57534E]'
                              }`}
                            >
                              {followUp.kind === 'overdue'
                                ? `Overdue (${followUp.date})`
                                : followUp.label}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditLead(lead)}
                            className="rounded-md border border-[#E7E5E0] px-2.5 py-1 text-xs font-medium text-[#1C1917]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteLead(lead)}
                            className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      ) : (
        /* Pipeline Board View */
        <div className="space-y-3">
          <div className="flex items-center justify-end">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#57534E]">
              <input
                type="checkbox"
                checked={showLostInBoard}
                onChange={(e) => setShowLostInBoard(e.target.checked)}
                className="rounded border-[#E7E5E0] accent-[#065F46]"
              />
              Show Lost column
            </label>
          </div>

          <div
            className={
              showLostInBoard
                ? 'grid grid-cols-1 gap-4 md:grid-cols-2 xl:flex xl:gap-4 xl:overflow-x-auto xl:pb-2'
                : 'grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4'
            }
          >
            {boardColumns.map((stage) => {
              const stageLeads = filteredLeads.filter((l) => l.status === stage);
              const stageValue = stageLeads.reduce(
                (s, l) => s + (Number(l.value) || 0),
                0
              );
              const stageIndex = BOARD_STAGES.indexOf(stage);

              return (
                <div
                  key={stage}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverStage !== stage) setDragOverStage(stage);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget) && dragOverStage === stage) {
                      setDragOverStage(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const rawId = Number(e.dataTransfer.getData('text/plain')) || draggedLeadId;
                    setDragOverStage(null);
                    setDraggedLeadId(null);
                    const moved = leads.find((l) => l.id === rawId);
                    if (moved && moved.status !== stage) {
                      onQuickPatch(moved.id, { status: stage }, `Moved ${moved.name} to ${stage}`);
                    }
                  }}
                  className={`flex flex-col rounded-2xl border p-3 transition-colors ${
                    dragOverStage === stage
                      ? 'border-[#065F46] bg-emerald-50/50 ring-2 ring-[#065F46]/25'
                      : 'border-[#E7E5E0] bg-[#F4F2EC]/70'
                  } ${showLostInBoard ? 'xl:min-w-[245px] xl:flex-1' : ''}`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2 px-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <StatusBadge status={stage} />
                      <span className="text-xs font-semibold text-[#57534E] tabular-nums">
                        {stageLeads.length}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#1C1917] tabular-nums">
                      {formatCurrency(stageValue, currency)}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {stageLeads.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#D6D3CD] px-3 py-6 text-center text-xs text-[#78716C]">
                        {dragOverStage === stage ? `Drop to move to ${stage}` : `No leads in ${stage}`}
                      </div>
                    ) : (
                      stageLeads.map((lead) => {
                        const owner = lead.ownerId ? memberMap.get(lead.ownerId) : null;
                        const followUp = getFollowUpStatus(lead.followUpDate, lead.status);
                        const isDragging = draggedLeadId === lead.id;

                        return (
                          <div
                            key={lead.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData('text/plain', String(lead.id));
                              e.dataTransfer.effectAllowed = 'move';
                              setDraggedLeadId(lead.id);
                            }}
                            onDragEnd={() => {
                              setDraggedLeadId(null);
                              setDragOverStage(null);
                            }}
                            onClick={() => onSelectLead(lead)}
                            className={`group cursor-grab active:cursor-grabbing rounded-xl border border-[#E7E5E0] bg-white p-3.5 shadow-[0_1px_2px_rgba(28,25,23,0.03)] transition-all hover:border-[#065F46]/40 ${
                              isDragging ? 'opacity-50 ring-2 ring-[#065F46]/30' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 items-start gap-1.5">
                                <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D6D3CD] transition-colors group-hover:text-[#78716C]" />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[#1C1917]">
                                    {lead.name}
                                  </p>
                                  <p className="truncate text-xs text-[#57534E]">
                                    {lead.company}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 text-xs font-bold text-[#1C1917] tabular-nums">
                                {formatCurrency(lead.value, currency)}
                              </span>
                            </div>

                            {followUp && (
                              <p
                                className={`mt-2 inline-flex rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                                  followUp.kind === 'overdue'
                                    ? 'bg-red-50 text-red-700'
                                    : followUp.kind === 'today'
                                      ? 'bg-amber-50 text-amber-800'
                                      : 'bg-[#FAF9F6] text-[#57534E]'
                                }`}
                              >
                                {followUp.kind === 'overdue'
                                  ? `Overdue: ${followUp.date}`
                                  : followUp.label}
                              </p>
                            )}

                            <div
                              className="mt-3 flex items-center justify-between border-t border-[#F0EEE8] pt-2.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="text-[11px] text-[#78716C]">
                                {owner ? owner.name : 'Unassigned'}
                              </span>
                              {stageIndex !== -1 ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={stageIndex === 0}
                                    onClick={() =>
                                      onQuickPatch(
                                        lead.id,
                                        { status: BOARD_STAGES[stageIndex - 1] },
                                        `Moved ${lead.name} to ${BOARD_STAGES[stageIndex - 1]}`
                                      )
                                    }
                                    className="rounded border border-[#E7E5E0] p-1 text-[#57534E] hover:bg-[#FAF9F6] disabled:opacity-30"
                                    aria-label={`Move ${lead.name} to previous stage`}
                                  >
                                    <ChevronLeft className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={stageIndex === BOARD_STAGES.length - 1}
                                    onClick={() =>
                                      onQuickPatch(
                                        lead.id,
                                        { status: BOARD_STAGES[stageIndex + 1] },
                                        `Moved ${lead.name} to ${BOARD_STAGES[stageIndex + 1]}`
                                      )
                                    }
                                    className="rounded border border-[#E7E5E0] p-1 text-[#57534E] hover:bg-[#FAF9F6] disabled:opacity-30"
                                    aria-label={`Move ${lead.name} to next stage`}
                                  >
                                    <ChevronRight className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onQuickPatch(
                                      lead.id,
                                      { status: 'Contacted' },
                                      `Reopened ${lead.name} to Contacted`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-[#E7E5E0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#065F46] hover:bg-emerald-50"
                                  aria-label={`Reopen ${lead.name}`}
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Reopen
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
