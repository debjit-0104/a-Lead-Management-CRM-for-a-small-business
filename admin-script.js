/* ═══════════════════════════════════════════════════════════════
   LeadFlow Admin CRM — Pipeline, Automation & Due-Date Engine
   ═══════════════════════════════════════════════════════════════ */

const STAGES = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];
const PRIORITY_RANK = { Hot: 0, Warm: 1, Normal: 2 };
const CURRENCY_CONFIG = {
  USD: { locale: 'en-US', currency: 'USD', symbol: '$' },
  INR: { locale: 'en-IN', currency: 'INR', symbol: '₹' },
  EUR: { locale: 'de-DE', currency: 'EUR', symbol: '€' }
};

function getLocalDateOffset(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseLocalDateMs(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

function getDueInfo(lead) {
  if (lead.status === 'Converted' || lead.status === 'Lost') {
    return { key: 'closed', label: lead.status, badgeClass: 'due-closed', diffDays: 999, sortOrder: 4 };
  }
  const dueMs = parseLocalDateMs(lead.dueDate);
  if (dueMs === null) {
    return { key: 'none', label: 'No due date', badgeClass: 'due-none', diffDays: 998, sortOrder: 3 };
  }
  const todayMs = parseLocalDateMs(getLocalDateOffset(0));
  const diffDays = Math.round((dueMs - todayMs) / 86400000);
  if (diffDays < 0) {
    return {
      key: 'overdue',
      label: `Overdue ${Math.abs(diffDays)}d`,
      badgeClass: 'due-overdue',
      diffDays,
      sortOrder: 0
    };
  }
  if (diffDays === 0) {
    return { key: 'today', label: 'Due Today', badgeClass: 'due-today', diffDays: 0, sortOrder: 1 };
  }
  return {
    key: 'upcoming',
    label: diffDays === 1 ? 'Tomorrow' : `In ${diffDays}d`,
    badgeClass: 'due-upcoming',
    diffDays,
    sortOrder: 2
  };
}

function getDefaultLeads() {
  return [
    {
      id: 1,
      name: 'Ananya Sharma',
      email: 'ananya@techcorp.in',
      company: 'TechCorp India',
      phone: '9876543210',
      source: 'LinkedIn',
      ownerId: 1,
      status: 'Qualified',
      priority: 'Hot',
      value: 50000,
      dueDate: getLocalDateOffset(0),
      notes: 'Requested tailored pricing deck for 15 seats.'
    },
    {
      id: 2,
      name: 'Rohan Mehta',
      email: 'rohan@startuphub.io',
      company: 'StartupHub',
      phone: '9123456789',
      source: 'Demo Booking',
      ownerId: 2,
      status: 'Contacted',
      priority: 'Hot',
      value: 35000,
      dueDate: getLocalDateOffset(-2),
      notes: 'Missed follow-up call; send revised timeline.'
    },
    {
      id: 3,
      name: 'Priya Nair',
      email: 'priya@designstudio.co',
      company: 'Design Studio',
      phone: '8899001122',
      source: 'Website Form',
      ownerId: 3,
      status: 'New',
      priority: 'Normal',
      value: 25000,
      dueDate: getLocalDateOffset(1),
      notes: 'Looking for Kanban pipeline and CSV backup.'
    },
    {
      id: 4,
      name: 'Vikram Singh',
      email: 'vikram@logisticspro.com',
      company: 'LogisticsPro',
      phone: '7766554433',
      source: 'Referral',
      ownerId: 1,
      status: 'Converted',
      priority: 'Normal',
      value: 75000,
      dueDate: '',
      notes: 'Annual contract signed and onboarded.'
    },
    {
      id: 5,
      name: 'Sneha Banerjee',
      email: 'sneha@retailmart.in',
      company: 'RetailMart',
      phone: '9988776655',
      source: 'Cold Email',
      ownerId: 2,
      status: 'Converted',
      priority: 'Normal',
      value: 60000,
      dueDate: '',
      notes: 'Upgraded to multi-team workspace.'
    },
    {
      id: 6,
      name: 'Kabir Verma',
      email: 'kabir@vertexcloud.io',
      company: 'VertexCloud',
      phone: '9811223344',
      source: 'Website Form',
      ownerId: null,
      status: 'New',
      priority: 'Warm',
      value: 45000,
      dueDate: getLocalDateOffset(3),
      notes: 'Inbound pricing request awaiting owner assignment.'
    }
  ];
}

const DEFAULT_TEAM = [
  { id: 1, name: 'John Smith', email: 'john@leadflow.com', role: 'Sales Manager', phone: '+1 555-1234' },
  { id: 2, name: 'Sarah Johnson', email: 'sarah@leadflow.com', role: 'Sales Rep', phone: '+1 555-5678' },
  { id: 3, name: 'Mike Davis', email: 'mike@leadflow.com', role: 'Sales Rep', phone: '+1 555-9012' }
];

const DEFAULT_ACTIVITIES = [
  { id: 1, text: 'Ananya Sharma due today for proposal review', time: '2 hours ago', type: 'due' },
  { id: 2, text: 'Rohan Mehta follow-up became overdue', time: '4 hours ago', type: 'due' },
  { id: 3, text: 'John Smith closed deal with LogisticsPro', time: '1 day ago', type: 'conversion' },
  { id: 4, text: 'Automation prioritized Ananya Sharma as Hot', time: '2 days ago', type: 'automation' }
];

const DEFAULT_SETTINGS = {
  company: 'LeadFlow Inc',
  email: 'admin@leadflow.com',
  phone: '+1 (555) 123-4567',
  currency: 'USD',
  notifications: true,
  dueAlerts: true,
  darkMode: false,
  twoFactor: false
};

const DEFAULT_AUTOMATION = {
  autoDueOnStage: true,
  stageDays: { New: 1, Contacted: 3, Qualified: 5 },
  clearDueOnClosed: true,
  autoAssign: true,
  autoPriority: true,
  hotThreshold: 40000,
  escalateOverdue: true,
  roundRobinIndex: 0
};

function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return cloneData(fallback);
    const parsed = JSON.parse(raw);
    return parsed ?? cloneData(fallback);
  } catch {
    return cloneData(fallback);
  }
}

function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function normalizeLead(raw, index = 0) {
  const status = STAGES.includes(raw.status) ? raw.status : 'New';
  const priority = ['Hot', 'Warm', 'Normal'].includes(raw.priority) ? raw.priority : 'Normal';
  return {
    id: Number(raw.id) || index + 1,
    name: String(raw.name || '').trim(),
    email: String(raw.email || '').trim(),
    company: String(raw.company || '').trim(),
    phone: String(raw.phone || '').trim(),
    source: String(raw.source || 'Website Form').trim(),
    ownerId: raw.ownerId ? Number(raw.ownerId) : null,
    status,
    priority,
    value: Math.max(0, Number(raw.value) || 0),
    dueDate: typeof raw.dueDate === 'string' ? raw.dueDate : '',
    notes: String(raw.notes || '').trim()
  };
}

let teamMembers = loadStored('leadflow_team', DEFAULT_TEAM).map((m, i) => ({
  id: Number(m.id) || i + 1,
  name: String(m.name || ''),
  email: String(m.email || ''),
  role: String(m.role || 'Sales Rep'),
  phone: String(m.phone || '')
}));

let leads = loadStored('leadflow_leads', getDefaultLeads()).map(normalizeLead);
let activities = loadStored('leadflow_activities', DEFAULT_ACTIVITIES);
let automationLog = loadStored('leadflow_automation_log', [
  { id: 1, text: 'Auto-scheduled +5d due date for Ananya Sharma (Qualified)', time: 'Today' }
]);
let settings = { ...DEFAULT_SETTINGS, ...loadStored('leadflow_settings', DEFAULT_SETTINGS) };
let automationRules = {
  ...DEFAULT_AUTOMATION,
  ...loadStored('leadflow_automation', DEFAULT_AUTOMATION),
  stageDays: {
    ...DEFAULT_AUTOMATION.stageDays,
    ...(loadStored('leadflow_automation', DEFAULT_AUTOMATION).stageDays || {})
  }
};

let editingLeadId = null;
let editingTeamId = null;
let activeDrawerLeadId = null;
let draggedLeadId = null;
let leadsViewMode = 'table';
const leadFilters = {
  search: '',
  stage: 'All',
  due: 'All',
  sort: 'dueAsc'
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(value) {
  const cfg = CURRENCY_CONFIG[settings.currency] || CURRENCY_CONFIG.USD;
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.currency,
      maximumFractionDigits: 0
    }).format(Number(value) || 0);
  } catch {
    return `${cfg.symbol}${(Number(value) || 0).toLocaleString()}`;
  }
}

function getOwnerName(ownerId) {
  const owner = teamMembers.find((m) => m.id === Number(ownerId));
  return owner ? owner.name : 'Unassigned';
}

function addActivity(text, type = 'lead') {
  const nextId = Math.max(...activities.map((a) => a.id), 0) + 1;
  activities.unshift({ id: nextId, text, time: 'Just now', type });
  activities = activities.slice(0, 25);
  saveStored('leadflow_activities', activities);
}

function addAutomationLog(text) {
  const nextId = Math.max(...automationLog.map((a) => a.id), 0) + 1;
  automationLog.unshift({ id: nextId, text, time: 'Just now' });
  automationLog = automationLog.slice(0, 25);
  saveStored('leadflow_automation_log', automationLog);
}

// ─────────────────────────────────────────────────────────────────
// AUTOMATION ENGINE
// ─────────────────────────────────────────────────────────────────

function getAutomatedDueDateForStage(stage) {
  if (stage === 'Converted' || stage === 'Lost') {
    return automationRules.clearDueOnClosed ? '' : null;
  }
  const days = Number(automationRules.stageDays?.[stage]);
  if (Number.isNaN(days)) return null;
  return getLocalDateOffset(days);
}

function applyAutomationToLead(lead, options = {}) {
  const changes = [];
  const isClosed = lead.status === 'Converted' || lead.status === 'Lost';

  if (automationRules.autoAssign && !lead.ownerId && teamMembers.length > 0 && !isClosed) {
    const idx = automationRules.roundRobinIndex % teamMembers.length;
    const assigned = teamMembers[idx];
    lead.ownerId = assigned.id;
    automationRules.roundRobinIndex = (idx + 1) % teamMembers.length;
    saveStored('leadflow_automation', automationRules);
    changes.push(`auto-assigned to ${assigned.name}`);
  }

  if (automationRules.autoDueOnStage) {
    const nextDate = getAutomatedDueDateForStage(lead.status);
    if (isClosed && automationRules.clearDueOnClosed && lead.dueDate) {
      lead.dueDate = '';
      changes.push('cleared due date on close');
    } else if (!isClosed && nextDate !== null && (options.stageChanged || options.forceDue || !lead.dueDate)) {
      if (lead.dueDate !== nextDate) {
        lead.dueDate = nextDate;
        changes.push(`scheduled due ${nextDate}`);
      }
    }
  }

  const dueInfo = getDueInfo(lead);
  const allowPriority = options.allowPriority !== false;
  if (!isClosed && allowPriority) {
    if (automationRules.autoPriority && lead.value >= Number(automationRules.hotThreshold || 0)) {
      if (lead.priority !== 'Hot') {
        lead.priority = 'Hot';
        changes.push('promoted to Hot (high value)');
      }
    } else if (automationRules.escalateOverdue && dueInfo.key === 'overdue' && lead.priority !== 'Hot') {
      lead.priority = 'Hot';
      changes.push('escalated to Hot (overdue)');
    } else if (automationRules.autoPriority && dueInfo.key === 'today' && lead.priority === 'Normal') {
      lead.priority = 'Warm';
      changes.push('marked Warm (due today)');
    }
  }

  return changes;
}

function runAutomationSweep(showFeedback = false) {
  let updatedCount = 0;
  leads.forEach((lead) => {
    const changes = applyAutomationToLead(lead, { stageChanged: false, forceDue: false });
    if (changes.length > 0) {
      updatedCount += 1;
      addAutomationLog(`${lead.name}: ${changes.join(', ')}`);
    }
  });

  if (updatedCount > 0) {
    saveStored('leadflow_leads', leads);
    addActivity(`Automation updated ${updatedCount} lead${updatedCount === 1 ? '' : 's'}`, 'automation');
  }

  renderAllContent();
  if (showFeedback) {
    showToast(
      updatedCount > 0
        ? `⚡ Automation updated ${updatedCount} lead${updatedCount === 1 ? '' : 's'}`
        : '⚡ All leads are already up to date with automation rules',
      'success'
    );
  }
}

function mergePendingPublicLeads() {
  try {
    const raw = localStorage.getItem('leadflow_pending_leads');
    if (!raw) return;
    const pending = JSON.parse(raw);
    if (!Array.isArray(pending) || pending.length === 0) return;

    pending.forEach((item) => {
      const nextId = Math.max(...leads.map((l) => l.id), 0) + 1;
      const newLead = normalizeLead(
        {
          id: nextId,
          name: item.name,
          email: item.email,
          company: item.company,
          phone: item.phone,
          source: item.source || 'Website Form',
          status: 'New',
          priority: 'Normal',
          value: item.value || 0,
          dueDate: item.dueDate || '',
          notes: item.notes || ''
        },
        nextId
      );
      const changes = applyAutomationToLead(newLead, { isNew: true });
      leads.unshift(newLead);
      if (item.activityText) {
        addActivity(item.activityText, 'lead');
      }
      if (changes.length > 0) {
        addAutomationLog(`Inbound lead ${newLead.name}: ${changes.join(', ')}`);
      }
    });

    saveStored('leadflow_leads', leads);
    localStorage.removeItem('leadflow_pending_leads');
  } catch {
    // Ignore storage errors
  }
}

// ─────────────────────────────────────────────────────────────────
// INITIALIZATION & NAVIGATION
// ─────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  mergePendingPublicLeads();
  applySettingsToUI();
  applyAutomationToUI();
  populateOwnerSelects();
  renderAllContent();

  const initialTab = window.location.hash.replace('#', '');
  if (['dashboard', 'leads', 'automation', 'analytics', 'team', 'settings'].includes(initialTab)) {
    switchTab(null, initialTab);
  }
});

function switchTab(event, tabName) {
  if (event) event.preventDefault();

  document.querySelectorAll('.tab-content').forEach((tab) => tab.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach((item) => item.classList.remove('active'));

  const targetTab = document.getElementById(tabName);
  if (targetTab) targetTab.classList.add('active');
  const activeNav = document.querySelector(`.sidebar-nav .nav-item[href="#${tabName}"]`);
  if (activeNav) activeNav.classList.add('active');

  const titles = {
    dashboard: 'Dashboard',
    leads: 'Leads Management',
    automation: 'Automation & Due Dates',
    analytics: 'Analytics',
    team: 'Team',
    settings: 'Settings'
  };
  const pageTitle = document.getElementById('page-title');
  if (pageTitle) pageTitle.textContent = titles[tabName] || 'Dashboard';

  const dropdown = document.querySelector('.user-dropdown');
  if (dropdown) dropdown.style.display = 'none';
  if (window.innerWidth <= 768) closeSidebar();
}

function toggleSidebar() {
  const nav = document.querySelector('.sidebar-nav');
  if (nav) nav.classList.toggle('show');
}

function closeSidebar() {
  const nav = document.querySelector('.sidebar-nav');
  if (nav) nav.classList.remove('show');
}

function toggleUserMenu() {
  const dropdown = document.querySelector('.user-dropdown');
  if (!dropdown) return;
  dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
}

function toggleNotifications(event) {
  if (event) event.stopPropagation();
  const popover = document.getElementById('notifications-popover');
  if (!popover) return;
  popover.style.display = popover.style.display === 'none' ? 'block' : 'none';
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.user-menu')) {
    const dropdown = document.querySelector('.user-dropdown');
    if (dropdown) dropdown.style.display = 'none';
  }
  if (!e.target.closest('.notif-wrapper')) {
    const popover = document.getElementById('notifications-popover');
    if (popover) popover.style.display = 'none';
  }
  if (e.target.classList.contains('modal')) {
    e.target.style.display = 'none';
  }
});

// ─────────────────────────────────────────────────────────────────
// DASHBOARD, STATS & INSIGHTS
// ─────────────────────────────────────────────────────────────────

function updateStats() {
  const totalLeads = leads.length;
  const openLeads = leads.filter((l) => l.status !== 'Converted' && l.status !== 'Lost');
  const convertedLeads = leads.filter((l) => l.status === 'Converted');
  const conversionRate = totalLeads > 0 ? Math.round((convertedLeads.length / totalLeads) * 100) : 0;
  const convertedRevenue = convertedLeads.reduce((sum, l) => sum + l.value, 0);
  const openPipelineValue = openLeads.reduce((sum, l) => sum + l.value, 0);

  const overdueCount = openLeads.filter((l) => getDueInfo(l).key === 'overdue').length;
  const dueTodayCount = openLeads.filter((l) => getDueInfo(l).key === 'today').length;
  const urgentCount = overdueCount + dueTodayCount;

  document.getElementById('stat-total-leads').textContent = totalLeads;
  document.getElementById('stat-open-sub').textContent = `${openLeads.length} open opportunities`;
  document.getElementById('stat-due-urgent').textContent = urgentCount;
  document.getElementById('stat-due-sub').textContent = `${overdueCount} overdue · ${dueTodayCount} due today`;
  document.getElementById('stat-conversion').textContent = `${conversionRate}%`;
  document.getElementById('stat-converted-sub').textContent = `${convertedLeads.length} converted deals`;
  document.getElementById('stat-revenue').textContent = formatMoney(convertedRevenue);
  document.getElementById('stat-pipeline-sub').textContent = `${formatMoney(openPipelineValue)} open pipeline`;

  const currencyPill = document.getElementById('workspace-currency-pill');
  if (currencyPill) currencyPill.textContent = settings.currency;

  const navBadge = document.getElementById('nav-due-badge');
  if (navBadge) {
    navBadge.textContent = urgentCount;
    navBadge.style.display = settings.dueAlerts && urgentCount > 0 ? 'inline-block' : 'none';
  }

  const notifBadge = document.getElementById('notif-badge');
  const unassignedCount = openLeads.filter((l) => !l.ownerId).length;
  const alertCount = urgentCount + unassignedCount;
  if (notifBadge) {
    notifBadge.textContent = alertCount;
    notifBadge.style.display = settings.dueAlerts && alertCount > 0 ? 'inline-block' : 'none';
  }
}

function renderInsightsBanner() {
  const container = document.getElementById('dashboard-insights');
  if (!container) return;

  const openLeads = leads.filter((l) => l.status !== 'Converted' && l.status !== 'Lost');
  const overdue = openLeads
    .filter((l) => getDueInfo(l).key === 'overdue')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const dueToday = openLeads.filter((l) => getDueInfo(l).key === 'today');
  const unassigned = openLeads.filter((l) => !l.ownerId);

  const items = [];
  if (overdue.length > 0) {
    const oldest = overdue[0];
    items.push(`
      <div class="insight-row">
        <div>
          <strong>⚠ ${overdue.length} Overdue Follow-up${overdue.length > 1 ? 's' : ''}</strong>
          <div class="muted-text">Oldest: ${escapeHtml(oldest.name)} (${escapeHtml(oldest.company)}) — due ${escapeHtml(oldest.dueDate)}</div>
        </div>
        <button type="button" class="btn-small btn-edit" onclick="completeFollowUp(${oldest.id})">Complete (+3d)</button>
      </div>
    `);
  }
  if (dueToday.length > 0) {
    items.push(`
      <div class="insight-row">
        <div>
          <strong>📅 ${dueToday.length} Follow-up${dueToday.length > 1 ? 's' : ''} Due Today</strong>
          <div class="muted-text">Next: ${escapeHtml(dueToday[0].name)} (${escapeHtml(dueToday[0].status)})</div>
        </div>
        <button type="button" class="btn-small btn-edit" onclick="jumpToDueFilter('today')">View Due Today</button>
      </div>
    `);
  }
  if (unassigned.length > 0) {
    items.push(`
      <div class="insight-row">
        <div>
          <strong>👤 ${unassigned.length} Unassigned Open Lead${unassigned.length > 1 ? 's' : ''}</strong>
          <div class="muted-text">Run automation sweep to distribute leads via round-robin.</div>
        </div>
        <button type="button" class="btn-small btn-edit" onclick="runAutomationSweep(true)">Auto-Assign</button>
      </div>
    `);
  }

  if (items.length === 0) {
    items.push(`
      <div class="insight-row">
        <div>
          <strong>✓ Pipeline Caught Up</strong>
          <div class="muted-text">No overdue follow-ups or unassigned open leads right now.</div>
        </div>
        <button type="button" class="btn-small btn-edit" onclick="switchTab(null, 'automation')">Automation Rules</button>
      </div>
    `);
  }

  container.innerHTML = items.join('');
}

function renderPipeline() {
  const total = leads.length;
  let html = '';

  STAGES.forEach((stage) => {
    const count = leads.filter((l) => l.status === stage).length;
    const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
    html += `
      <div class="pipeline-item">
        <div class="pipeline-label">${stage}</div>
        <div class="pipeline-bar">
          <div class="pipeline-fill" style="width: ${Math.max(percentage, count > 0 ? 12 : 0)}%">${count}</div>
        </div>
      </div>
    `;
  });

  document.getElementById('pipeline-chart').innerHTML = html;
}

function renderDueQueue() {
  const container = document.getElementById('due-dates-list');
  if (!container) return;

  const urgent = leads
    .filter((l) => l.status !== 'Converted' && l.status !== 'Lost' && l.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  if (urgent.length === 0) {
    container.innerHTML = '<div class="muted-text">No upcoming follow-up due dates scheduled.</div>';
    return;
  }

  container.innerHTML = urgent
    .map((lead) => {
      const due = getDueInfo(lead);
      return `
        <div class="due-queue-item">
          <div>
            <button type="button" class="lead-cell-btn" onclick="openLeadDrawer(${lead.id})">
              <strong>${escapeHtml(lead.name)}</strong>
            </button>
            <div class="muted-text">${escapeHtml(lead.company)} · ${escapeHtml(lead.dueDate)}</div>
          </div>
          <div class="action-buttons">
            <span class="status-badge ${due.badgeClass}">${escapeHtml(due.label)}</span>
            <button type="button" class="btn-small btn-edit" onclick="completeFollowUp(${lead.id})">✓ +3d</button>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderNotifications() {
  const listEl = document.getElementById('notifications-list');
  if (!listEl) return;

  const openLeads = leads.filter((l) => l.status !== 'Converted' && l.status !== 'Lost');
  const urgent = openLeads
    .filter((l) => ['overdue', 'today'].includes(getDueInfo(l).key))
    .sort((a, b) => getDueInfo(a).sortOrder - getDueInfo(b).sortOrder);

  const items = urgent.map((lead) => {
    const due = getDueInfo(lead);
    return `
      <div class="notif-item" onclick="openLeadDrawer(${lead.id}); toggleNotifications();">
        <strong>${escapeHtml(due.label)}: ${escapeHtml(lead.name)}</strong>
        <div class="muted-text">${escapeHtml(lead.company)} · ${escapeHtml(lead.dueDate)}</div>
      </div>
    `;
  });

  if (items.length === 0) {
    items.push('<div class="muted-text" style="padding:8px;">All follow-ups are on track!</div>');
  }

  listEl.innerHTML = items.join('');
}

function renderActivity() {
  document.getElementById('activity-list').innerHTML = activities
    .slice(0, 8)
    .map(
      (activity) => `
      <div class="activity-item">
        <div class="activity-time">${escapeHtml(activity.time)}</div>
        <div class="activity-text">${escapeHtml(activity.text)}</div>
      </div>
    `
    )
    .join('');
}

function renderAutomationLog() {
  const logEl = document.getElementById('automation-log');
  if (!logEl) return;
  if (automationLog.length === 0) {
    logEl.innerHTML = '<div class="muted-text">No automated actions logged yet.</div>';
    return;
  }
  logEl.innerHTML = automationLog
    .slice(0, 10)
    .map(
      (entry) => `
      <div class="activity-item">
        <div class="activity-time">${escapeHtml(entry.time)}</div>
        <div class="activity-text">${escapeHtml(entry.text)}</div>
      </div>
    `
    )
    .join('');
}

// ─────────────────────────────────────────────────────────────────
// LEADS FILTERING, TABLE VIEW, KANBAN BOARD & CSV EXPORT
// ─────────────────────────────────────────────────────────────────

function setLeadsView(mode) {
  leadsViewMode = mode;
  document.getElementById('view-table-btn')?.classList.toggle('active', mode === 'table');
  document.getElementById('view-board-btn')?.classList.toggle('active', mode === 'board');

  const tableView = document.getElementById('leads-table-view');
  const boardView = document.getElementById('leads-board-view');
  if (tableView) tableView.style.display = mode === 'table' ? 'block' : 'none';
  if (boardView) boardView.style.display = mode === 'board' ? 'grid' : 'none';
  renderLeads();
}

function setLeadFilter(key, value) {
  leadFilters[key] = value;
  renderLeads();
}

function jumpToDueFilter(dueKey) {
  leadFilters.due = dueKey;
  const dueSelect = document.getElementById('filter-due');
  if (dueSelect) dueSelect.value = dueKey;
  switchTab(null, 'leads');
  renderLeads();
}

function getFilteredAndSortedLeads() {
  const q = leadFilters.search.trim().toLowerCase();
  const filtered = leads.filter((lead) => {
    if (leadFilters.stage !== 'All' && lead.status !== leadFilters.stage) return false;
    const dueKey = getDueInfo(lead).key;
    if (leadFilters.due === 'urgent' && dueKey !== 'overdue' && dueKey !== 'today') return false;
    if (['overdue', 'today', 'upcoming', 'none'].includes(leadFilters.due) && dueKey !== leadFilters.due) return false;

    if (q) {
      const haystack = `${lead.name} ${lead.email} ${lead.company} ${lead.notes} ${lead.source}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (leadFilters.sort === 'valueDesc') return b.value - a.value;
    if (leadFilters.sort === 'newest') return b.id - a.id;
    if (leadFilters.sort === 'priority') {
      const pDiff = (PRIORITY_RANK[a.priority] ?? 2) - (PRIORITY_RANK[b.priority] ?? 2);
      if (pDiff !== 0) return pDiff;
    }
    const dueDiff = getDueInfo(a).sortOrder - getDueInfo(b).sortOrder;
    if (dueDiff !== 0) return dueDiff;
    return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
  });

  return filtered;
}

function renderLeads() {
  const list = getFilteredAndSortedLeads();
  if (leadsViewMode === 'board') {
    renderLeadsBoard(list);
  } else {
    renderLeadsTable(list);
  }
}

function renderLeadsTable(filteredLeads = null) {
  const leadsToShow = filteredLeads || getFilteredAndSortedLeads();
  const body = document.getElementById('leads-table-body');
  if (!body) return;

  if (leadsToShow.length === 0) {
    body.innerHTML = '<tr><td colspan="8" style="text-align:center; padding: 24px;">No leads match current filters</td></tr>';
    return;
  }

  body.innerHTML = leadsToShow
    .map((lead) => {
      const statusClass = `status-${lead.status.toLowerCase()}`;
      const priorityClass = `priority-${lead.priority.toLowerCase()}`;
      const due = getDueInfo(lead);
      return `
        <tr>
          <td>
            <button type="button" class="lead-cell-btn" onclick="openLeadDrawer(${lead.id})">
              <strong>${escapeHtml(lead.name)}</strong>
              <div class="muted-text">${escapeHtml(lead.email)}</div>
            </button>
          </td>
          <td>
            <div>${escapeHtml(lead.company)}</div>
            <div class="muted-text">${escapeHtml(lead.source)}</div>
          </td>
          <td>${escapeHtml(getOwnerName(lead.ownerId))}</td>
          <td><span class="status-badge ${statusClass}">${escapeHtml(lead.status)}</span></td>
          <td><span class="status-badge ${priorityClass}">${escapeHtml(lead.priority)}</span></td>
          <td>${formatMoney(lead.value)}</td>
          <td>
            <span class="status-badge ${due.badgeClass}">${escapeHtml(due.label)}</span>
            ${lead.dueDate && due.key !== 'closed' ? `<div class="muted-text">${escapeHtml(lead.dueDate)}</div>` : ''}
          </td>
          <td>
            <div class="action-buttons">
              <button type="button" class="btn-small btn-edit" title="View Details" onclick="openLeadDrawer(${lead.id})">View</button>
              ${lead.status !== 'Converted' && lead.status !== 'Lost' ? `<button type="button" class="btn-small btn-edit" title="Complete & reschedule +3d" onclick="completeFollowUp(${lead.id})">✓ +3d</button>` : ''}
              <button type="button" class="btn-small btn-edit" onclick="editLead(${lead.id})">Edit</button>
              <button type="button" class="btn-small btn-delete" onclick="deleteLead(${lead.id})">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderLeadsBoard(list) {
  const board = document.getElementById('leads-board-view');
  if (!board) return;

  board.innerHTML = STAGES.map((stage) => {
    const cards = list.filter((l) => l.status === stage);
    const stageOptions = STAGES.map(
      (s) => `<option value="${s}" ${s === stage ? 'selected' : ''}>${s}</option>`
    ).join('');

    return `
      <div class="kanban-col"
           ondragover="onColumnDragOver(event)"
           ondragleave="onColumnDragLeave(event)"
           ondrop="onColumnDrop(event, '${stage}')">
        <div class="kanban-col-header">
          <strong>${stage}</strong>
          <span class="status-badge status-${stage.toLowerCase()}">${cards.length}</span>
        </div>
        ${cards
          .map((lead) => {
            const due = getDueInfo(lead);
            return `
              <article class="kanban-card" draggable="true" ondragstart="onLeadDragStart(event, ${lead.id})" onclick="openLeadDrawer(${lead.id})">
                <div class="kanban-card-top">
                  <div>
                    <strong>${escapeHtml(lead.name)}</strong>
                    <div class="muted-text">${escapeHtml(lead.company)}</div>
                  </div>
                  <span class="status-badge priority-${lead.priority.toLowerCase()}">${escapeHtml(lead.priority)}</span>
                </div>
                <div class="kanban-card-footer">
                  <span>${formatMoney(lead.value)}</span>
                  <span class="status-badge ${due.badgeClass}">${escapeHtml(due.label)}</span>
                </div>
                <div class="kanban-card-footer" onclick="event.stopPropagation()">
                  <small class="muted-text">${escapeHtml(getOwnerName(lead.ownerId))}</small>
                  <select class="kanban-stage-select" aria-label="Change stage" onchange="moveLeadToStage(${lead.id}, this.value)">
                    ${stageOptions}
                  </select>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }).join('');
}

function onLeadDragStart(event, leadId) {
  draggedLeadId = leadId;
  if (event.dataTransfer) {
    event.dataTransfer.setData('text/plain', String(leadId));
  }
}

function onColumnDragOver(event) {
  event.preventDefault();
  event.currentTarget.classList.add('drag-over');
}

function onColumnDragLeave(event) {
  event.currentTarget.classList.remove('drag-over');
}

function onColumnDrop(event, stage) {
  event.preventDefault();
  event.currentTarget.classList.remove('drag-over');
  const id = draggedLeadId || Number(event.dataTransfer?.getData('text/plain'));
  draggedLeadId = null;
  if (id) moveLeadToStage(id, stage);
}

function moveLeadToStage(leadId, newStage) {
  const lead = leads.find((l) => l.id === leadId);
  if (!lead || !STAGES.includes(newStage) || lead.status === newStage) return;

  lead.status = newStage;
  const changes = applyAutomationToLead(lead, { stageChanged: true });
  saveStored('leadflow_leads', leads);

  addActivity(`Moved ${lead.name} to ${newStage}`, newStage === 'Converted' ? 'conversion' : 'lead');
  if (changes.length > 0) {
    addAutomationLog(`${lead.name} → ${newStage}: ${changes.join(', ')}`);
  }

  renderAllContent();
  if (activeDrawerLeadId === leadId) openLeadDrawer(leadId);
  showToast(`Moved ${lead.name} to ${newStage}`, 'success');
}

function completeFollowUp(leadId) {
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) return;
  if (lead.status === 'New') lead.status = 'Contacted';
  const configuredDays = Number(automationRules.stageDays?.[lead.status] ?? 3);
  const offsetDays = Math.max(1, Number.isNaN(configuredDays) ? 3 : configuredDays);
  const nextDate = getLocalDateOffset(offsetDays);
  lead.dueDate = nextDate;
  applyAutomationToLead(lead, { stageChanged: false });
  saveStored('leadflow_leads', leads);
  addActivity(`Completed follow-up for ${lead.name}; next due ${nextDate}`, 'due');
  renderAllContent();
  if (activeDrawerLeadId === leadId) openLeadDrawer(leadId);
  showToast(`✓ Follow-up logged. Next due ${nextDate}`, 'success');
}

function exportLeadsCsv() {
  const list = getFilteredAndSortedLeads();
  const safeCell = (val) => {
    const str = String(val ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${neutralized.replace(/"/g, '""')}"`;
  };
  const headers = ['Name', 'Email', 'Company', 'Phone', 'Source', 'Owner', 'Status', 'Priority', 'Value', 'Due Date', 'Notes'];
  const rows = list.map((l) =>
    [
      l.name,
      l.email,
      l.company,
      l.phone,
      l.source,
      getOwnerName(l.ownerId),
      l.status,
      l.priority,
      l.value,
      l.dueDate,
      l.notes
    ]
      .map(safeCell)
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  downloadFile(`leadflow-leads-${getLocalDateOffset(0)}.csv`, csv, 'text/csv;charset=utf-8;');
  showToast(`Exported ${list.length} leads to CSV`, 'success');
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────────────────────────
// LEAD DRAWER & MODALS
// ─────────────────────────────────────────────────────────────────

function populateOwnerSelects() {
  const optionsHtml =
    '<option value="">Unassigned (Auto)</option>' +
    teamMembers.map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`).join('');

  const modalOwner = document.getElementById('lead-owner-select');
  const drawerOwner = document.getElementById('drawer-owner');
  if (modalOwner) modalOwner.innerHTML = optionsHtml;
  if (drawerOwner) drawerOwner.innerHTML = optionsHtml;
}

function openLeadDrawer(leadId) {
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) return;
  activeDrawerLeadId = leadId;

  const due = getDueInfo(lead);
  const pill = document.getElementById('drawer-due-pill');
  if (pill) {
    pill.textContent = due.label;
    pill.className = `status-badge ${due.badgeClass}`;
  }
  document.getElementById('drawer-lead-name').textContent = lead.name;
  document.getElementById('drawer-lead-meta').textContent = `${lead.company} · ${lead.source} · ${formatMoney(lead.value)}`;
  document.getElementById('drawer-lead-email').textContent = lead.email || '—';
  document.getElementById('drawer-lead-phone').textContent = lead.phone || '—';
  document.getElementById('drawer-status').value = lead.status;
  document.getElementById('drawer-priority').value = lead.priority;
  document.getElementById('drawer-owner').value = lead.ownerId ? String(lead.ownerId) : '';
  document.getElementById('drawer-due-date').value = lead.dueDate || '';
  document.getElementById('drawer-notes').value = lead.notes || '';

  const drawer = document.getElementById('leadDrawer');
  if (drawer) drawer.style.display = 'flex';
}

function closeDrawer(event) {
  const drawer = document.getElementById('leadDrawer');
  if (!drawer) return;
  if (event && event.target !== drawer) return;
  drawer.style.display = 'none';
  activeDrawerLeadId = null;
}

function updateDrawerField(field, value) {
  const lead = leads.find((l) => l.id === activeDrawerLeadId);
  if (!lead) return;

  if (field === 'status') {
    moveLeadToStage(lead.id, value);
    return;
  }
  if (field === 'ownerId') {
    lead.ownerId = value ? Number(value) : null;
  } else if (field === 'dueDate') {
    lead.dueDate = value;
  } else if (field === 'priority') {
    lead.priority = value;
  }
  saveStored('leadflow_leads', leads);
  renderAllContent();
  openLeadDrawer(lead.id);
  showToast('Lead updated', 'success');
}

function rescheduleDrawerLead(days) {
  updateDrawerField('dueDate', getLocalDateOffset(days));
}

function saveDrawerNotes() {
  const lead = leads.find((l) => l.id === activeDrawerLeadId);
  if (!lead) return;
  lead.notes = document.getElementById('drawer-notes')?.value.trim() || '';
  saveStored('leadflow_leads', leads);
  addActivity(`Updated notes for ${lead.name}`, 'lead');
  renderActivity();
  showToast('Notes saved', 'success');
}

function completeFollowUpFromDrawer() {
  if (activeDrawerLeadId) completeFollowUp(activeDrawerLeadId);
}

function copyDrawerField(field) {
  const lead = leads.find((l) => l.id === activeDrawerLeadId);
  if (!lead || !lead[field]) return;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(lead[field]).catch(() => {});
  }
  showToast(`Copied ${field}`, 'success');
}

function openAddLeadModal() {
  editingLeadId = null;
  populateOwnerSelects();
  document.querySelector('#leadModal .modal-header h3').textContent = 'Add New Lead';
  document.querySelector('#leadModal button[type="submit"]').textContent = 'Add Lead';
  const form = document.querySelector('#leadModal form');
  form.reset();
  if (automationRules.autoDueOnStage) {
    const newDays = Number(automationRules.stageDays?.New ?? 1);
    form.dueDate.value = getLocalDateOffset(Number.isNaN(newDays) ? 1 : newDays);
  }
  openModal(null, 'leadModal');
}

function editLead(leadId) {
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) return;

  editingLeadId = leadId;
  populateOwnerSelects();
  document.querySelector('#leadModal .modal-header h3').textContent = 'Edit Lead';
  document.querySelector('#leadModal button[type="submit"]').textContent = 'Save Changes';

  const form = document.querySelector('#leadModal form');
  form.name.value = lead.name;
  form.email.value = lead.email;
  form.company.value = lead.company;
  form.phone.value = lead.phone || '';
  form.status.value = lead.status;
  form.value.value = lead.value;
  form.dueDate.value = lead.dueDate || '';
  form.priority.value = lead.priority || 'Normal';
  form.source.value = lead.source || 'Website Form';
  form.ownerId.value = lead.ownerId ? String(lead.ownerId) : '';
  form.notes.value = lead.notes || '';

  openModal(null, 'leadModal');
}

function deleteLead(leadId) {
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) return;
  if (confirm('Are you sure you want to delete this lead?')) {
    leads = leads.filter((l) => l.id !== leadId);
    saveStored('leadflow_leads', leads);
    addActivity(`Removed lead: ${lead.name}`, 'lead');
    if (activeDrawerLeadId === leadId) closeDrawer();
    renderAllContent();
    showToast('Lead deleted successfully', 'success');
  }
}

function submitLead(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const chosenPriority = formData.get('priority');
  const prevLead = editingLeadId ? leads.find((l) => l.id === editingLeadId) : null;
  const nextStatus = formData.get('status');
  const stageChanged = prevLead ? prevLead.status !== nextStatus : true;

  const newLead = normalizeLead({
    id: editingLeadId || Math.max(...leads.map((l) => l.id), 0) + 1,
    name: formData.get('name'),
    email: formData.get('email'),
    company: formData.get('company'),
    phone: formData.get('phone'),
    status: nextStatus,
    value: formData.get('value'),
    dueDate: formData.get('dueDate'),
    priority: chosenPriority === 'Auto' ? 'Normal' : chosenPriority,
    source: formData.get('source'),
    ownerId: formData.get('ownerId'),
    notes: formData.get('notes')
  });

  if (chosenPriority === 'Auto' || !newLead.dueDate || !newLead.ownerId) {
    const changes = applyAutomationToLead(newLead, {
      stageChanged: stageChanged && !newLead.dueDate,
      isNew: !editingLeadId,
      allowPriority: chosenPriority === 'Auto'
    });
    if (changes.length > 0) {
      addAutomationLog(`${newLead.name}: ${changes.join(', ')}`);
    }
  }

  if (editingLeadId) {
    const index = leads.findIndex((l) => l.id === editingLeadId);
    leads[index] = newLead;
    addActivity(`Updated ${newLead.name} (${newLead.status})`, 'lead');
    showToast('Lead updated successfully', 'success');
  } else {
    leads.unshift(newLead);
    addActivity(`New lead added: ${newLead.name}`, 'lead');
    showToast('Lead added successfully', 'success');
  }

  saveStored('leadflow_leads', leads);
  editingLeadId = null;
  closeModal(null, 'leadModal');
  renderAllContent();
}

// ─────────────────────────────────────────────────────────────────
// ANALYTICS & TEAM MANAGEMENT
// ─────────────────────────────────────────────────────────────────

function renderAnalytics() {
  const total = leads.length;
  const contacted = leads.filter((l) => ['Contacted', 'Qualified', 'Converted'].includes(l.status)).length;
  const qualified = leads.filter((l) => ['Qualified', 'Converted'].includes(l.status)).length;
  const converted = leads.filter((l) => l.status === 'Converted').length;

  const pct = (count) => (total > 0 ? Math.max(Math.round((count / total) * 100), count > 0 ? 18 : 0) : 0);

  const funnelEl = document.getElementById('analytics-funnel');
  if (funnelEl) {
    funnelEl.innerHTML = `
      <div class="funnel-step" style="width: ${total > 0 ? 100 : 0}%"><span>Total Leads: ${total}</span></div>
      <div class="funnel-step" style="width: ${pct(contacted)}%"><span>Contacted+: ${contacted}</span></div>
      <div class="funnel-step" style="width: ${pct(qualified)}%"><span>Qualified+: ${qualified}</span></div>
      <div class="funnel-step" style="width: ${pct(converted)}%"><span>Converted: ${converted}</span></div>
    `;
  }

  const sourcesEl = document.getElementById('analytics-sources');
  if (sourcesEl) {
    const counts = {};
    leads.forEach((l) => {
      const src = l.source || 'Other';
      counts[src] = (counts[src] || 0) + 1;
    });
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    sourcesEl.innerHTML =
      entries.length > 0
        ? entries
            .map(([src, count]) => {
              const width = total > 0 ? Math.round((count / total) * 100) : 0;
              return `
                <div class="source-item">
                  <span>${escapeHtml(src)}</span>
                  <div class="progress-bar"><div class="progress" style="width: ${width}%"></div></div>
                  <span class="count">${count}</span>
                </div>
              `;
            })
            .join('')
        : '<div class="muted-text">No source data yet.</div>';
  }

  const dueHealthEl = document.getElementById('analytics-due-health');
  if (dueHealthEl) {
    const buckets = [
      ['Overdue', leads.filter((l) => getDueInfo(l).key === 'overdue').length],
      ['Due Today', leads.filter((l) => getDueInfo(l).key === 'today').length],
      ['Upcoming', leads.filter((l) => getDueInfo(l).key === 'upcoming').length],
      ['Closed / None', leads.filter((l) => ['closed', 'none'].includes(getDueInfo(l).key)).length]
    ];
    dueHealthEl.innerHTML = buckets
      .map(([label, count]) => {
        const width = total > 0 ? Math.round((count / total) * 100) : 0;
        return `
          <div class="source-item">
            <span>${label}</span>
            <div class="progress-bar"><div class="progress" style="width: ${width}%"></div></div>
            <span class="count">${count}</span>
          </div>
        `;
      })
      .join('');
  }

  const teamStatsEl = document.getElementById('analytics-team-stats');
  if (teamStatsEl) {
    teamStatsEl.innerHTML = teamMembers
      .map((member) => {
        const stats = getMemberMetrics(member.id);
        return `
          <div class="team-member">
            <span class="name">${escapeHtml(member.name)}</span>
            <span class="score">${stats.total} leads · ${formatMoney(stats.wonValue)}</span>
          </div>
        `;
      })
      .join('');
  }
}

function getMemberMetrics(memberId) {
  const assigned = leads.filter((l) => Number(l.ownerId) === Number(memberId));
  const converted = assigned.filter((l) => l.status === 'Converted');
  const conversionRate = assigned.length > 0 ? `${Math.round((converted.length / assigned.length) * 100)}%` : '0%';
  const wonValue = converted.reduce((sum, l) => sum + l.value, 0);
  return { total: assigned.length, converted: converted.length, conversionRate, wonValue };
}

function renderTeamGrid() {
  const grid = document.getElementById('team-grid');
  if (!grid) return;

  grid.innerHTML = teamMembers
    .map((member) => {
      const initials = member.name
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      const metrics = getMemberMetrics(member.id);

      return `
        <div class="team-card">
          <div class="team-avatar">${escapeHtml(initials)}</div>
          <div class="team-name">${escapeHtml(member.name)}</div>
          <div class="team-role">${escapeHtml(member.role)}</div>
          <div class="team-email" style="color: var(--muted); font-size: 0.9rem; margin-bottom: 12px;">${escapeHtml(member.email)}</div>
          <div class="team-stats-mini">
            <div class="stat-mini">
              <div class="stat-mini-value">${metrics.total}</div>
              <div class="stat-mini-label">Assigned</div>
            </div>
            <div class="stat-mini">
              <div class="stat-mini-value">${metrics.conversionRate}</div>
              <div class="stat-mini-label">Conv. Rate</div>
            </div>
          </div>
          <div class="team-actions-row">
            <button type="button" class="btn-small btn-edit" onclick="editTeamMember(${member.id})">Edit</button>
            <button type="button" class="btn-small btn-delete" onclick="deleteTeamMember(${member.id})">Remove</button>
          </div>
        </div>
      `;
    })
    .join('');
}

function openAddTeamModal() {
  editingTeamId = null;
  document.querySelector('#teamModal .modal-header h3').textContent = 'Add Team Member';
  document.querySelector('#teamModal button[type="submit"]').textContent = 'Add Member';
  document.querySelector('#teamModal form').reset();
  openModal(null, 'teamModal');
}

function editTeamMember(memberId) {
  const member = teamMembers.find((m) => m.id === memberId);
  if (!member) return;

  editingTeamId = memberId;
  document.querySelector('#teamModal .modal-header h3').textContent = 'Edit Team Member';
  document.querySelector('#teamModal button[type="submit"]').textContent = 'Save Changes';
  const form = document.querySelector('#teamModal form');
  form.name.value = member.name;
  form.email.value = member.email;
  form.role.value = member.role;
  form.phone.value = member.phone || '';

  openModal(null, 'teamModal');
}

function deleteTeamMember(memberId) {
  const member = teamMembers.find((m) => m.id === memberId);
  if (!member) return;
  if (confirm(`Remove ${member.name} from the team? Assigned leads will become unassigned.`)) {
    teamMembers = teamMembers.filter((m) => m.id !== memberId);
    leads.forEach((l) => {
      if (Number(l.ownerId) === Number(memberId)) l.ownerId = null;
    });
    saveStored('leadflow_team', teamMembers);
    saveStored('leadflow_leads', leads);
    populateOwnerSelects();
    renderAllContent();
    showToast('Team member removed', 'success');
  }
}

function submitTeamMember(event) {
  event.preventDefault();
  const formData = new FormData(event.target);

  if (editingTeamId) {
    const index = teamMembers.findIndex((m) => m.id === editingTeamId);
    if (index !== -1) {
      teamMembers[index] = {
        ...teamMembers[index],
        name: String(formData.get('name') || '').trim(),
        email: String(formData.get('email') || '').trim(),
        role: String(formData.get('role') || 'Sales Rep'),
        phone: String(formData.get('phone') || '').trim()
      };
    }
    showToast('Team member updated successfully', 'success');
  } else {
    teamMembers.push({
      id: Math.max(...teamMembers.map((m) => m.id), 0) + 1,
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      role: String(formData.get('role') || 'Sales Rep'),
      phone: String(formData.get('phone') || '').trim()
    });
    showToast('Team member added successfully', 'success');
  }

  saveStored('leadflow_team', teamMembers);
  editingTeamId = null;
  populateOwnerSelects();
  closeModal(null, 'teamModal');
  renderAllContent();
}

// ─────────────────────────────────────────────────────────────────
// AUTOMATION CONFIG & SETTINGS
// ─────────────────────────────────────────────────────────────────

function applyAutomationToUI() {
  const setChecked = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.checked = Boolean(val);
  };
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };

  setChecked('rule-auto-due', automationRules.autoDueOnStage);
  setVal('rule-days-new', automationRules.stageDays.New);
  setVal('rule-days-contacted', automationRules.stageDays.Contacted);
  setVal('rule-days-qualified', automationRules.stageDays.Qualified);
  setChecked('rule-clear-closed', automationRules.clearDueOnClosed);
  setChecked('rule-auto-assign', automationRules.autoAssign);
  setChecked('rule-auto-priority', automationRules.autoPriority);
  setVal('rule-hot-threshold', automationRules.hotThreshold);
  setChecked('rule-escalate-overdue', automationRules.escalateOverdue);
}

function updateAutomationDraft() {
  automationRules = {
    ...automationRules,
    autoDueOnStage: Boolean(document.getElementById('rule-auto-due')?.checked),
    stageDays: {
      New: Math.max(0, Number(document.getElementById('rule-days-new')?.value) || 0),
      Contacted: Math.max(0, Number(document.getElementById('rule-days-contacted')?.value) || 0),
      Qualified: Math.max(0, Number(document.getElementById('rule-days-qualified')?.value) || 0)
    },
    clearDueOnClosed: Boolean(document.getElementById('rule-clear-closed')?.checked),
    autoAssign: Boolean(document.getElementById('rule-auto-assign')?.checked),
    autoPriority: Boolean(document.getElementById('rule-auto-priority')?.checked),
    hotThreshold: Math.max(0, Number(document.getElementById('rule-hot-threshold')?.value) || 0),
    escalateOverdue: Boolean(document.getElementById('rule-escalate-overdue')?.checked)
  };
  saveStored('leadflow_automation', automationRules);
}

function saveAutomationRules() {
  updateAutomationDraft();
  addAutomationLog('Saved automation & due-date rules');
  renderAutomationLog();
  showToast('Automation rules saved', 'success');
}

function toggleDarkMode(enabled) {
  document.documentElement.setAttribute('data-theme', enabled ? 'dark' : 'light');
  settings.darkMode = Boolean(enabled);
  saveStored('leadflow_settings', settings);
}

function applySettingsToUI() {
  const companyEl = document.getElementById('setting-company');
  const emailEl = document.getElementById('setting-email');
  const phoneEl = document.getElementById('setting-phone');
  const currencyEl = document.getElementById('setting-currency');
  const notifEl = document.getElementById('setting-notifications');
  const dueAlertEl = document.getElementById('setting-due-alerts');
  const darkEl = document.getElementById('setting-dark-mode');
  const twoFactorEl = document.getElementById('setting-2fa');

  if (companyEl) companyEl.value = settings.company;
  if (emailEl) emailEl.value = settings.email;
  if (phoneEl) phoneEl.value = settings.phone;
  if (currencyEl) currencyEl.value = settings.currency;
  if (notifEl) notifEl.checked = Boolean(settings.notifications);
  if (dueAlertEl) dueAlertEl.checked = Boolean(settings.dueAlerts);
  if (darkEl) darkEl.checked = Boolean(settings.darkMode);
  if (twoFactorEl) twoFactorEl.checked = Boolean(settings.twoFactor);
  document.documentElement.setAttribute('data-theme', settings.darkMode ? 'dark' : 'light');
}

function saveSettings() {
  settings = {
    company: document.getElementById('setting-company')?.value.trim() || DEFAULT_SETTINGS.company,
    email: document.getElementById('setting-email')?.value.trim() || DEFAULT_SETTINGS.email,
    phone: document.getElementById('setting-phone')?.value.trim() || DEFAULT_SETTINGS.phone,
    currency: document.getElementById('setting-currency')?.value || 'USD',
    notifications: Boolean(document.getElementById('setting-notifications')?.checked),
    dueAlerts: Boolean(document.getElementById('setting-due-alerts')?.checked),
    darkMode: Boolean(document.getElementById('setting-dark-mode')?.checked),
    twoFactor: Boolean(document.getElementById('setting-2fa')?.checked)
  };
  saveStored('leadflow_settings', settings);
  toggleDarkMode(settings.darkMode);
  renderAllContent();
  showToast('Settings saved successfully', 'success');
}

function exportBackupJson() {
  const payload = {
    exportedAt: new Date().toISOString(),
    settings,
    automationRules,
    teamMembers,
    leads,
    activities
  };
  downloadFile(`leadflow-backup-${getLocalDateOffset(0)}.json`, JSON.stringify(payload, null, 2), 'application/json');
  showToast('Backup JSON exported', 'success');
}

function resetDemoData() {
  if (!confirm('Restore the default sample leads, team members, and automation rules?')) return;
  teamMembers = cloneData(DEFAULT_TEAM);
  leads = getDefaultLeads();
  activities = cloneData(DEFAULT_ACTIVITIES);
  automationRules = cloneData(DEFAULT_AUTOMATION);
  saveStored('leadflow_team', teamMembers);
  saveStored('leadflow_leads', leads);
  saveStored('leadflow_activities', activities);
  saveStored('leadflow_automation', automationRules);
  applyAutomationToUI();
  populateOwnerSelects();
  renderAllContent();
  showToast('Sample data restored', 'success');
}

function showDeleteConfirm() {
  if (confirm('Clear all leads from the CRM? This keeps your team and settings.')) {
    leads = [];
    saveStored('leadflow_leads', leads);
    addActivity('Cleared all leads from workspace', 'lead');
    renderAllContent();
    showToast('All leads cleared', 'error');
  }
}

// ─────────────────────────────────────────────────────────────────
// MODALS, TOAST & RENDER ORCHESTRATION
// ─────────────────────────────────────────────────────────────────

function openModal(event, modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.style.display = 'flex';
}

function closeModal(event, modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  if (event && event.target.id !== modalId) return;
  modal.style.display = 'none';
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}

function renderAllContent() {
  updateStats();
  renderInsightsBanner();
  renderPipeline();
  renderDueQueue();
  renderNotifications();
  renderActivity();
  renderAutomationLog();
  renderLeads();
  renderAnalytics();
  renderTeamGrid();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeDrawer();
    ['leadModal', 'teamModal'].forEach((id) => closeModal(null, id));
  }
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 768) {
    closeSidebar();
  }
});
