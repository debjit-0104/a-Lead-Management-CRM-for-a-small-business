import {
  AlertCircle,
  ArrowRight,
  Clock,
  Info,
  Sparkles,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { STATUS_STYLES } from '../lib/statusStyles.js';
import { formatCurrency, formatRelativeTime } from '../lib/format.js';

function InsightIcon({ severity }) {
  if (severity === 'urgent') {
    return <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />;
  }
  if (severity === 'attention') {
    return <Clock className="h-4 w-4 shrink-0 text-amber-700" />;
  }
  if (severity === 'positive') {
    return <TrendingUp className="h-4 w-4 shrink-0 text-[#065F46]" />;
  }
  return <Info className="h-4 w-4 shrink-0 text-stone-600" />;
}

function insightTone(severity) {
  if (severity === 'urgent') return 'border-red-200 bg-red-50/50';
  if (severity === 'attention') return 'border-amber-200 bg-amber-50/50';
  if (severity === 'positive') return 'border-emerald-200 bg-emerald-50/50';
  return 'border-[#E7E5E0] bg-[#FAF9F6]';
}

export default function DashboardView({
  analytics,
  insights,
  activities,
  currency,
  onNavigateTab,
  onApplyLeadFilter,
  onOpenStageFilter,
  onOpenLeadById,
  onOpenNewLead,
}) {
  const summary = analytics?.summary || {};
  const pipeline = analytics?.pipeline || [];

  const kpis = [
    {
      label: 'Total Leads',
      value: String(summary.totalLeads ?? 0),
      caption: `${summary.recentLeadsCount ?? 0} added in last 7 days`,
    },
    {
      label: 'Qualified Deals',
      value: String(summary.qualifiedLeads ?? 0),
      caption: `${summary.activeLeads ?? 0} open across all stages`,
    },
    {
      label: 'Conversion Rate',
      value: `${summary.conversionRate ?? 0}%`,
      caption: `${summary.convertedLeads ?? 0} deals converted`,
    },
    {
      label: 'Converted Revenue',
      value: formatCurrency(summary.wonRevenue ?? 0, currency),
      caption: `Open pipeline: ${formatCurrency(summary.openPipelineValue ?? 0, currency)}`,
      highlight: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[#E7E5E0] bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
          >
            <p className="text-xs font-semibold tracking-wide text-[#78716C] uppercase">
              {kpi.label}
            </p>
            <p
              className={`mt-2 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${
                kpi.highlight ? 'text-[#065F46]' : 'text-[#1C1917]'
              }`}
            >
              {kpi.value}
            </p>
            <p className="mt-1.5 text-xs text-[#57534E] tabular-nums">{kpi.caption}</p>
          </div>
        ))}
      </div>

      {/* Local Rule-Based Smart Insights */}
      <section className="rounded-2xl border border-[#E7E5E0] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-[#065F46]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">
                Next-Action Insights
              </h2>
              <p className="text-xs text-[#78716C]">
                Rule-based checks across follow-up dates, deal age, and owner assignment
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenNewLead}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#065F46] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#047857]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add Lead
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {(insights || []).map((item, idx, arr) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border p-4 ${insightTone(item.severity)} ${
                arr.length % 2 === 1 && idx === arr.length - 1 ? 'md:col-span-2' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  <InsightIcon severity={item.severity} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#1C1917]">
                      {item.title}
                    </h3>
                    {item.metricType === 'currency' && item.metricValue > 0 && (
                      <span className="rounded-md bg-white/80 px-2 py-0.5 text-xs font-semibold text-[#1C1917] tabular-nums ring-1 ring-[#E7E5E0]">
                        {formatCurrency(item.metricValue, currency)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (item.targetTab === 'analytics') {
                      onNavigateTab('analytics');
                    } else if (item.id === 'empty-pipeline') {
                      onOpenNewLead();
                    } else {
                      onApplyLeadFilter(item.filterKey || 'all');
                    }
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#065F46] transition-colors hover:text-[#047857]"
                >
                  {item.actionLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pipeline Distribution & Activity Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-[#E7E5E0] bg-white p-5 sm:p-6 lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">
                Pipeline Breakdown
              </h2>
              <p className="text-xs text-[#78716C]">
                Lead distribution and value by stage
              </p>
            </div>
            <button
              type="button"
              onClick={() => onApplyLeadFilter('all')}
              className="text-xs font-semibold text-[#065F46] hover:underline"
            >
              Open Leads →
            </button>
          </div>

          <div className="mt-5 space-y-2">
            {pipeline.map((stage) => {
              const style = STATUS_STYLES[stage.status] || STATUS_STYLES.New;
              return (
                <button
                  key={stage.status}
                  type="button"
                  onClick={() => onOpenStageFilter?.(stage.status)}
                  className="group block w-full cursor-pointer space-y-1.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[#FAF9F6]"
                  title={`View ${stage.status} leads`}
                >
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                      <span className="font-medium text-[#1C1917] transition-colors group-hover:text-[#065F46]">
                        {stage.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[#57534E] tabular-nums">
                      <span>{formatCurrency(stage.value, currency)}</span>
                      <span className="font-semibold text-[#1C1917]">
                        {stage.count} ({stage.percentage}%)
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3F1EC]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                      style={{
                        width: stage.count > 0 ? `${Math.max(stage.percentage, 4)}%` : '0%',
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[#E7E5E0] bg-white p-5 sm:p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-[#1C1917]">
            Recent Activity
          </h2>
          <p className="text-xs text-[#78716C]">
            Latest updates across leads and team
          </p>

          <div className="mt-4 divide-y divide-[#F0EEE8]">
            {(activities || []).length === 0 ? (
              <p className="py-8 text-center text-sm text-[#78716C]">
                No activity recorded yet.
              </p>
            ) : (
              activities.slice(0, 7).map((act) => (
                <div key={act.id} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-start justify-between gap-2">
                    {act.leadId ? (
                      <button
                        type="button"
                        onClick={() => onOpenLeadById(act.leadId)}
                        className="text-left text-sm font-medium text-[#1C1917] transition-colors hover:text-[#065F46]"
                      >
                        {act.text}
                      </button>
                    ) : (
                      <p className="text-sm text-[#1C1917]">{act.text}</p>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#78716C]">
                    {formatRelativeTime(act.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
