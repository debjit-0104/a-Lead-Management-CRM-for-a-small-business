import { formatCurrency } from '../lib/format.js';

export default function AnalyticsView({ analytics, currency, onOpenUnassigned }) {
  const funnel = analytics?.funnel || [];
  const sources = analytics?.sources || [];
  const teamPerformance = analytics?.teamPerformance || [];
  const summary = analytics?.summary || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Live Conversion Funnel */}
        <section className="rounded-2xl border border-[#E7E5E0] bg-white p-6">
          <h2 className="text-base font-semibold text-[#1C1917]">
            Conversion Funnel
          </h2>
          <p className="mt-0.5 text-xs text-[#78716C]">
            Cumulative stage progression computed live from {summary.totalLeads ?? 0} leads
          </p>

          <div className="mt-6 space-y-4">
            {funnel.map((step, idx) => {
              const barColors = [
                'bg-stone-700',
                'bg-amber-600',
                'bg-sky-700',
                'bg-[#065F46]',
              ];
              return (
                <div key={step.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#1C1917]">{step.label}</span>
                    <span className="font-semibold text-[#1C1917] tabular-nums">
                      {step.count}{' '}
                      <span className="text-xs font-normal text-[#78716C]">
                        ({step.percentage}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[#F3F1EC]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColors[idx] || 'bg-[#065F46]'}`}
                      style={{
                        width: step.count > 0 ? `${Math.max(step.percentage, 5)}%` : '0%',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Live Lead Sources */}
        <section className="rounded-2xl border border-[#E7E5E0] bg-white p-6">
          <h2 className="text-base font-semibold text-[#1C1917]">
            Lead Sources
          </h2>
          <p className="mt-0.5 text-xs text-[#78716C]">
            Acquisition channels ranked by lead volume and won revenue
          </p>

          <div className="mt-6 space-y-4">
            {sources.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#78716C]">
                Add leads to view source breakdown.
              </p>
            ) : (
              sources.map((src) => (
                <div key={src.source} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-[#1C1917]">{src.source}</span>
                    <div className="flex items-center gap-3 text-xs text-[#57534E] tabular-nums">
                      <span>{src.conversionRate}% win</span>
                      <span>{formatCurrency(src.wonRevenue, currency)}</span>
                      <span className="font-semibold text-[#1C1917]">
                        {src.count} ({src.sharePercent}%)
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3F1EC]">
                    <div
                      className="h-full rounded-full bg-[#065F46] transition-all duration-300"
                      style={{
                        width: src.count > 0 ? `${Math.max(src.sharePercent, 5)}%` : '0%',
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Live Team Performance */}
      <section className="rounded-2xl border border-[#E7E5E0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#1C1917]">
              Team Performance
            </h2>
            <p className="mt-0.5 text-xs text-[#78716C]">
              Live deal ownership, open pipeline, and converted revenue per rep
            </p>
          </div>
          {summary.unassignedCount > 0 && (
            <button
              type="button"
              onClick={() => onOpenUnassigned?.()}
              className="cursor-pointer rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100"
            >
              {summary.unassignedCount} unassigned{' '}
              {summary.unassignedCount === 1 ? 'lead' : 'leads'} →
            </button>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E5E0] text-xs font-semibold text-[#78716C] uppercase">
                <th className="py-3 pr-4">Team Member</th>
                <th className="px-4 py-3 text-right">Assigned</th>
                <th className="px-4 py-3 text-right">Active</th>
                <th className="px-4 py-3 text-right">Converted</th>
                <th className="px-4 py-3 text-right">Win Rate</th>
                <th className="px-4 py-3 text-right">Open Pipeline</th>
                <th className="py-3 pl-4 text-right">Won Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EEE8]">
              {teamPerformance.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#78716C]">
                    No team members yet.
                  </td>
                </tr>
              ) : (
                teamPerformance.map((member) => (
                  <tr key={member.id}>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-[#1C1917]">
                        {member.name}
                      </div>
                      <div className="text-xs text-[#78716C]">{member.role}</div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {member.assignedLeads}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {member.activeLeads}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {member.convertedLeads}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-[#1C1917] tabular-nums">
                      {member.conversionRate}%
                    </td>
                    <td className="px-4 py-3 text-right text-[#57534E] tabular-nums">
                      {formatCurrency(member.openPipelineValue, currency)}
                    </td>
                    <td className="py-3 pl-4 text-right font-semibold text-[#065F46] tabular-nums">
                      {formatCurrency(member.wonRevenue, currency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
