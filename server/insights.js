import { toLocalDateISO } from './db.js';
import { VALID_STATUSES } from './validation.js';

export function computeWorkspaceAnalytics(
  leads = [],
  teamMembers = [],
  activities = [],
  now = new Date(),
  options = {}
) {
  const todayISO = toLocalDateISO(now);
  const acknowledgedSet = new Set(options?.acknowledgedOverdueKeys || []);
  const fiveDaysAgoMs = now.getTime() - 5 * 86400 * 1000;
  const sevenDaysAgoMs = now.getTime() - 7 * 86400 * 1000;

  const totalLeads = leads.length;
  const activeLeads = leads.filter((l) => l.status !== 'Converted' && l.status !== 'Lost');
  const qualifiedLeads = leads.filter((l) => l.status === 'Qualified').length;
  const convertedLeadsList = leads.filter((l) => l.status === 'Converted');
  const convertedLeads = convertedLeadsList.length;
  const lostLeads = leads.filter((l) => l.status === 'Lost').length;

  // Revenue ONLY counts Converted leads! Open pipeline is tracked separately.
  const wonRevenue = convertedLeadsList.reduce((sum, l) => sum + (Number(l.value) || 0), 0);
  const openPipelineValue = activeLeads.reduce((sum, l) => sum + (Number(l.value) || 0), 0);

  const conversionRate =
    totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0;

  const recentLeadsCount = leads.filter((l) => {
    const t = Date.parse(l.createdAt);
    return Number.isFinite(t) && t >= sevenDaysAgoMs;
  }).length;

  const overdueLeads = activeLeads
    .filter((l) => Boolean(l.followUpDate) && l.followUpDate < todayISO)
    .sort(
      (a, b) =>
        a.followUpDate.localeCompare(b.followUpDate) ||
        (Number(b.value) || 0) - (Number(a.value) || 0)
    );
  const dueTodayLeads = activeLeads.filter(
    (l) => Boolean(l.followUpDate) && l.followUpDate === todayISO
  );
  const unassignedLeads = activeLeads.filter((l) => !l.ownerId);

  const avgActiveValue =
    activeLeads.length > 0
      ? openPipelineValue / activeLeads.length
      : 0;

  const staleHighValueLeads = activeLeads.filter((l) => {
    const updatedMs = Date.parse(l.updatedAt || l.createdAt);
    const isStale = Number.isFinite(updatedMs) && updatedMs < fiveDaysAgoMs;
    const isHighValue = (Number(l.value) || 0) >= Math.max(avgActiveValue, 5000);
    return isHighValue && (isStale || !l.followUpDate);
  });

  // Pipeline breakdown across all statuses
  const pipeline = VALID_STATUSES.map((status) => {
    const matching = leads.filter((l) => l.status === status);
    const count = matching.length;
    const value = matching.reduce((sum, l) => sum + (Number(l.value) || 0), 0);
    const percentage = totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0;
    return { status, count, percentage, value };
  });

  // Monotonic conversion funnel (excluding Lost from progressive stages)
  const reachedContactedPlus = leads.filter((l) =>
    ['Contacted', 'Qualified', 'Converted'].includes(l.status)
  ).length;
  const reachedQualifiedPlus = leads.filter((l) =>
    ['Qualified', 'Converted'].includes(l.status)
  ).length;

  const funnel = [
    {
      label: 'Total Captured',
      count: totalLeads,
      percentage: totalLeads > 0 ? 100 : 0,
    },
    {
      label: 'Contacted or Beyond',
      count: reachedContactedPlus,
      percentage: totalLeads > 0 ? Math.round((reachedContactedPlus / totalLeads) * 100) : 0,
    },
    {
      label: 'Qualified or Won',
      count: reachedQualifiedPlus,
      percentage: totalLeads > 0 ? Math.round((reachedQualifiedPlus / totalLeads) * 100) : 0,
    },
    {
      label: 'Converted',
      count: convertedLeads,
      percentage: totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0,
    },
  ];

  // Dynamic Lead Sources breakdown
  const sourceMap = new Map();
  for (const lead of leads) {
    const key = lead.source || 'Manual';
    if (!sourceMap.has(key)) {
      sourceMap.set(key, {
        source: key,
        count: 0,
        convertedCount: 0,
        wonRevenue: 0,
      });
    }
    const entry = sourceMap.get(key);
    entry.count += 1;
    if (lead.status === 'Converted') {
      entry.convertedCount += 1;
      entry.wonRevenue += Number(lead.value) || 0;
    }
  }

  const sources = Array.from(sourceMap.values())
    .map((item) => ({
      ...item,
      sharePercent: totalLeads > 0 ? Math.round((item.count / totalLeads) * 100) : 0,
      conversionRate: item.count > 0 ? Math.round((item.convertedCount / item.count) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || b.wonRevenue - a.wonRevenue);

  // Live Team Performance
  const teamPerformance = teamMembers.map((member) => {
    const owned = leads.filter((l) => l.ownerId === member.id);
    const activeOwned = owned.filter((l) => l.status !== 'Converted' && l.status !== 'Lost');
    const convertedOwned = owned.filter((l) => l.status === 'Converted');
    const memberWonRevenue = convertedOwned.reduce((s, l) => s + (Number(l.value) || 0), 0);
    const memberOpenValue = activeOwned.reduce((s, l) => s + (Number(l.value) || 0), 0);
    const memberRate = owned.length > 0 ? Math.round((convertedOwned.length / owned.length) * 100) : 0;

    return {
      id: member.id,
      name: member.name,
      role: member.role,
      email: member.email,
      assignedLeads: owned.length,
      activeLeads: activeOwned.length,
      convertedLeads: convertedOwned.length,
      wonRevenue: memberWonRevenue,
      openPipelineValue: memberOpenValue,
      conversionRate: memberRate,
    };
  });

  // Rule-Based Smart Insights (transparent local heuristics)
  const insights = [];

  if (overdueLeads.length > 0) {
    const atRiskValue = overdueLeads.reduce((s, l) => s + (Number(l.value) || 0), 0);
    const first = overdueLeads[0];
    insights.push({
      id: 'overdue-followups',
      severity: 'urgent',
      title: `${overdueLeads.length} overdue follow-${overdueLeads.length === 1 ? 'up' : 'ups'}`,
      description:
        overdueLeads.length === 1
          ? `${first.name} (${first.company}) passed follow-up date ${first.followUpDate}.`
          : `Oldest due: ${first.name} (${first.company}) on ${first.followUpDate}.`,
      metricValue: atRiskValue,
      metricType: 'currency',
      filterKey: 'overdue',
      leadIds: overdueLeads.map((l) => l.id),
      actionLabel: 'Review overdue',
    });
  }

  if (dueTodayLeads.length > 0) {
    const todayValue = dueTodayLeads.reduce((s, l) => s + (Number(l.value) || 0), 0);
    insights.push({
      id: 'due-today',
      severity: 'attention',
      title: `${dueTodayLeads.length} follow-${dueTodayLeads.length === 1 ? 'up' : 'ups'} scheduled today`,
      description: `Reach out to ${dueTodayLeads.map((l) => l.name).slice(0, 2).join(' and ')}${dueTodayLeads.length > 2 ? ` +${dueTodayLeads.length - 2} more` : ''}.`,
      metricValue: todayValue,
      metricType: 'currency',
      filterKey: 'due-today',
      leadIds: dueTodayLeads.map((l) => l.id),
      actionLabel: 'See today’s list',
    });
  }

  if (unassignedLeads.length > 0) {
    insights.push({
      id: 'unassigned-leads',
      severity: 'attention',
      title: `${unassignedLeads.length} unassigned ${unassignedLeads.length === 1 ? 'lead' : 'leads'} waiting`,
      description: `${unassignedLeads[0].name} (${unassignedLeads[0].source}) has no owner assigned yet.`,
      metricValue: unassignedLeads.length,
      metricType: 'count',
      filterKey: 'unassigned',
      leadIds: unassignedLeads.map((l) => l.id),
      actionLabel: 'Assign owners',
    });
  }

  if (staleHighValueLeads.length > 0) {
    const staleVal = staleHighValueLeads.reduce((s, l) => s + (Number(l.value) || 0), 0);
    insights.push({
      id: 'stale-high-value',
      severity: 'info',
      title: `${staleHighValueLeads.length} high-value ${staleHighValueLeads.length === 1 ? 'deal needs' : 'deals need'} a next step`,
      description: `${staleHighValueLeads[0].company} has no recent activity or scheduled follow-up.`,
      metricValue: staleVal,
      metricType: 'currency',
      filterKey: 'stale',
      leadIds: staleHighValueLeads.map((l) => l.id),
      actionLabel: 'Inspect deals',
    });
  }

  // Positive conversion / channel trend insight
  const topSourceMulti = [...sources]
    .filter((s) => s.count >= 2 && s.convertedCount > 0)
    .sort((a, b) => b.conversionRate - a.conversionRate || b.wonRevenue - a.wonRevenue)[0];
  const topSourceSingle =
    topSourceMulti ||
    [...sources]
      .filter((s) => s.convertedCount > 0)
      .sort((a, b) => b.wonRevenue - a.wonRevenue || b.conversionRate - a.conversionRate)[0];

  if (topSourceSingle) {
    insights.push({
      id: 'top-channel',
      severity: 'positive',
      title: `${topSourceSingle.source} leads convert at ${topSourceSingle.conversionRate}%`,
      description: `${topSourceSingle.convertedCount} of ${topSourceSingle.count} ${topSourceSingle.source} ${topSourceSingle.count === 1 ? 'lead' : 'leads'} closed cleanly.`,
      metricValue: topSourceSingle.wonRevenue,
      metricType: 'currency',
      filterKey: 'all',
      leadIds: [],
      actionLabel: 'Open analytics',
      targetTab: 'analytics',
    });
  } else if (totalLeads === 0) {
    insights.push({
      id: 'empty-pipeline',
      severity: 'info',
      title: 'Pipeline is empty',
      description: 'Add your first lead or submit the website demo form to start tracking follow-ups.',
      metricValue: 0,
      metricType: 'count',
      filterKey: 'all',
      leadIds: [],
      actionLabel: 'Add lead',
      targetTab: 'leads',
    });
  }

  // Real notifications derived from overdue/due-today leads + unread activities
  const notifications = [];
  for (const lead of overdueLeads.slice(0, 3)) {
    const overdueKey = `${lead.id}:${lead.followUpDate}`;
    notifications.push({
      id: `overdue-${lead.id}`,
      overdueKey,
      title: `Overdue follow-up: ${lead.name}`,
      detail: `${lead.company} was scheduled for ${lead.followUpDate}`,
      type: 'overdue',
      leadId: lead.id,
      read: acknowledgedSet.has(overdueKey),
      createdAt: lead.followUpDate,
    });
  }
  for (const act of activities.slice(0, 8)) {
    notifications.push({
      id: `act-${act.id}`,
      title: act.text,
      detail: act.type === 'inquiry' ? 'Website intake' : 'Workspace activity',
      type: act.type,
      leadId: act.leadId,
      read: Boolean(act.read),
      createdAt: act.createdAt,
    });
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return {
    summary: {
      totalLeads,
      activeLeads: activeLeads.length,
      qualifiedLeads,
      convertedLeads,
      lostLeads,
      conversionRate,
      wonRevenue,
      openPipelineValue,
      recentLeadsCount,
      overdueCount: overdueLeads.length,
      dueTodayCount: dueTodayLeads.length,
      unassignedCount: unassignedLeads.length,
      staleHighValueCount: staleHighValueLeads.length,
    },
    pipeline,
    funnel,
    sources,
    teamPerformance,
    insights,
    notifications: {
      unreadCount,
      items: notifications,
    },
  };
}
