/* ═══════════════════════════════════════════════════════════════
   LeadFlow Admin Panel - JavaScript
   ═══════════════════════════════════════════════════════════════ */

// ─────────────────────────────────────────────────────────────────
// DATA MANAGEMENT
// ─────────────────────────────────────────────────────────────────

const defaultLeads = [
  {
    id: 1,
    name: "Ananya Sharma",
    email: "ananya@techcorp.in",
    company: "TechCorp India",
    status: "Qualified",
    value: 50000,
    phone: "9876543210",
    notes: ""
  },
  {
    id: 2,
    name: "Rohan Mehta",
    email: "rohan@startuphub.io",
    company: "StartupHub",
    status: "Contacted",
    value: 35000,
    phone: "9123456789",
    notes: ""
  },
  {
    id: 3,
    name: "Priya Nair",
    email: "priya@designstudio.co",
    company: "Design Studio",
    status: "New",
    value: 25000,
    phone: "8899001122",
    notes: ""
  },
  {
    id: 4,
    name: "Vikram Singh",
    email: "vikram@logisticspro.com",
    company: "LogisticsPro",
    status: "Converted",
    value: 75000,
    phone: "7766554433",
    notes: ""
  },
  {
    id: 5,
    name: "Sneha Banerjee",
    email: "sneha@retailmart.in",
    company: "RetailMart",
    status: "Converted",
    value: 60000,
    phone: "9988776655",
    notes: ""
  }
];

const defaultTeamMembers = [
  { id: 1, name: "John Smith", email: "john@leadflow.com", role: "Sales Manager", phone: "+1 555-1234", leadsCount: 28, conversionRate: "12%" },
  { id: 2, name: "Sarah Johnson", email: "sarah@leadflow.com", role: "Sales Rep", phone: "+1 555-5678", leadsCount: 24, conversionRate: "10%" },
  { id: 3, name: "Mike Davis", email: "mike@leadflow.com", role: "Sales Rep", phone: "+1 555-9012", leadsCount: 22, conversionRate: "9%" }
];

const defaultActivities = [
  { id: 1, text: "Ananya Sharma moved to Qualified", time: "2 hours ago", type: "lead" },
  { id: 2, text: "New lead added: Vikram Singh", time: "4 hours ago", type: "lead" },
  { id: 3, text: "John Smith closed deal with LogisticsPro", time: "1 day ago", type: "conversion" },
  { id: 4, text: "Sarah Johnson contacted Design Studio", time: "2 days ago", type: "contact" }
];

const defaultSettings = {
  company: "LeadFlow Inc",
  email: "admin@leadflow.com",
  phone: "+1 (555) 123-4567",
  notifications: true,
  darkMode: false,
  twoFactor: false
};

function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return structuredClone(fallback);
    const parsed = JSON.parse(raw);
    return parsed ?? structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

let leads = loadStored('leadflow_leads', defaultLeads);
let teamMembers = loadStored('leadflow_team', defaultTeamMembers);
let activities = loadStored('leadflow_activities', defaultActivities);
let settings = loadStored('leadflow_settings', defaultSettings);

let editingLeadId = null;
let editingTeamId = null;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function addActivity(text, type = 'lead') {
  const nextId = Math.max(...activities.map(a => a.id), 0) + 1;
  activities.unshift({ id: nextId, text, time: 'Just now', type });
  activities = activities.slice(0, 20);
  saveStored('leadflow_activities', activities);
}

function mergePendingPublicLeads() {
  try {
    const raw = localStorage.getItem('leadflow_pending_leads');
    if (!raw) return;
    const pending = JSON.parse(raw);
    if (!Array.isArray(pending) || pending.length === 0) return;

    pending.forEach(item => {
      const nextId = Math.max(...leads.map(l => l.id), 0) + 1;
      leads.unshift({
        id: nextId,
        name: item.name || '',
        email: item.email || '',
        company: item.company || '',
        phone: item.phone || '',
        status: item.status || 'New',
        value: Number(item.value) || 0,
        notes: item.notes || ''
      });
      if (item.activityText) {
        addActivity(item.activityText, 'lead');
      }
    });

    saveStored('leadflow_leads', leads);
    localStorage.removeItem('leadflow_pending_leads');
  } catch {
    // Ignore storage errors
  }
}

// ─────────────────────────────────────────────────────────────────
// INITIALIZATION
// ─────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  mergePendingPublicLeads();
  applySettingsToUI();
  initializeDashboard();
  renderAllContent();
});

function initializeDashboard() {
  updateStats();
  renderPipeline();
  renderActivity();
  renderLeadsTable();
  renderAnalytics();
  renderTeamGrid();
}

// ─────────────────────────────────────────────────────────────────
// TAB SWITCHING
// ─────────────────────────────────────────────────────────────────

function switchTab(event, tabName) {
  if (event) event.preventDefault();

  // Hide all tabs
  document.querySelectorAll('.tab-content').forEach(tab => {
    tab.classList.remove('active');
  });

  // Remove active class from all nav items
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });

  // Show selected tab
  const targetTab = document.getElementById(tabName);
  if (targetTab) targetTab.classList.add('active');
  const activeNav = document.querySelector(`.sidebar-nav .nav-item[href="#${tabName}"]`);
  if (activeNav) activeNav.classList.add('active');

  // Update page title
  const titles = {
    dashboard: 'Dashboard',
    leads: 'Leads Management',
    analytics: 'Analytics',
    team: 'Team',
    settings: 'Settings'
  };
  document.getElementById('page-title').textContent = titles[tabName] || 'Dashboard';

  // Close dropdown and mobile menu if open
  const dropdown = document.querySelector('.user-dropdown');
  if (dropdown) dropdown.style.display = 'none';
  if (window.innerWidth <= 768) {
    closeSidebar();
  }
}

// ─────────────────────────────────────────────────────────────────
// SIDEBAR
// ─────────────────────────────────────────────────────────────────

function toggleSidebar() {
  const nav = document.querySelector('.sidebar-nav');
  nav.classList.toggle('show');
}

function closeSidebar() {
  const nav = document.querySelector('.sidebar-nav');
  nav.classList.remove('show');
}

// ─────────────────────────────────────────────────────────────────
// USER MENU
// ─────────────────────────────────────────────────────────────────

function toggleUserMenu() {
  const dropdown = document.querySelector('.user-dropdown');
  dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.user-menu')) {
    document.querySelector('.user-dropdown').style.display = 'none';
  }
});

// ─────────────────────────────────────────────────────────────────
// DASHBOARD STATS
// ─────────────────────────────────────────────────────────────────

function updateStats() {
  const totalLeads = leads.length;
  const qualifiedLeads = leads.filter(l => l.status === 'Qualified' || l.status === 'Converted').length;
  const convertedLeads = leads.filter(l => l.status === 'Converted').length;
  const conversionRate = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0;
  const revenue = leads.reduce((sum, l) => sum + l.value, 0);

  document.getElementById('stat-total-leads').textContent = totalLeads;
  document.getElementById('stat-qualified-leads').textContent = qualifiedLeads;
  document.getElementById('stat-conversion').textContent = conversionRate + '%';
  document.getElementById('stat-revenue').textContent = '$' + revenue.toLocaleString();
}

// ─────────────────────────────────────────────────────────────────
// PIPELINE CHART
// ─────────────────────────────────────────────────────────────────

function renderPipeline() {
  const statusCounts = {
    'New': leads.filter(l => l.status === 'New').length,
    'Contacted': leads.filter(l => l.status === 'Contacted').length,
    'Qualified': leads.filter(l => l.status === 'Qualified').length,
    'Converted': leads.filter(l => l.status === 'Converted').length
  };

  const total = leads.length;
  let html = '';

  for (const [status, count] of Object.entries(statusCounts)) {
    const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
    html += `
      <div class="pipeline-item">
        <div class="pipeline-label">${status}</div>
        <div class="pipeline-bar">
          <div class="pipeline-fill" style="width: ${percentage}%">${count}</div>
        </div>
      </div>
    `;
  }

  document.getElementById('pipeline-chart').innerHTML = html;
}

// ─────────────────────────────────────────────────────────────────
// ACTIVITY LIST
// ─────────────────────────────────────────────────────────────────

function renderActivity() {
  let html = '';
  activities.forEach(activity => {
    html += `
      <div class="activity-item">
        <div class="activity-time">${escapeHtml(activity.time)}</div>
        <div class="activity-text">${escapeHtml(activity.text)}</div>
      </div>
    `;
  });
  document.getElementById('activity-list').innerHTML = html;
}

function renderAnalytics() {
  const total = leads.length;
  const contacted = leads.filter(l => ['Contacted', 'Qualified', 'Converted'].includes(l.status)).length;
  const qualified = leads.filter(l => ['Qualified', 'Converted'].includes(l.status)).length;
  const converted = leads.filter(l => l.status === 'Converted').length;

  const pct = (count) => total > 0 ? Math.max(Math.round((count / total) * 100), count > 0 ? 18 : 0) : 0;

  const funnelEl = document.getElementById('analytics-funnel');
  if (funnelEl) {
    funnelEl.innerHTML = `
      <div class="funnel-step" style="width: ${total > 0 ? 100 : 0}%">
        <span>Total Leads: ${total}</span>
      </div>
      <div class="funnel-step" style="width: ${pct(contacted)}%">
        <span>Contacted+: ${contacted}</span>
      </div>
      <div class="funnel-step" style="width: ${pct(qualified)}%">
        <span>Qualified+: ${qualified}</span>
      </div>
      <div class="funnel-step" style="width: ${pct(converted)}%">
        <span>Converted: ${converted}</span>
      </div>
    `;
  }

  const teamStatsEl = document.getElementById('analytics-team-stats');
  if (teamStatsEl) {
    teamStatsEl.innerHTML = teamMembers.map(member => `
      <div class="team-member">
        <span class="name">${escapeHtml(member.name)}</span>
        <span class="score">${member.leadsCount} leads</span>
      </div>
    `).join('');
  }
}

// ─────────────────────────────────────────────────────────────────
// LEADS TABLE
// ─────────────────────────────────────────────────────────────────

function renderLeadsTable(filteredLeads = null) {
  const leadsToShow = filteredLeads || leads;
  let html = '';

  leadsToShow.forEach(lead => {
    const statusClass = 'status-' + lead.status.toLowerCase();
    html += `
      <tr>
        <td><strong>${escapeHtml(lead.name)}</strong></td>
        <td>${escapeHtml(lead.email)}</td>
        <td>${escapeHtml(lead.company)}</td>
        <td><span class="status-badge ${statusClass}">${escapeHtml(lead.status)}</span></td>
        <td>$${(Number(lead.value) || 0).toLocaleString()}</td>
        <td>
          <div class="action-buttons">
            <button class="btn-small btn-edit" onclick="editLead(${lead.id})">Edit</button>
            <button class="btn-small btn-delete" onclick="deleteLead(${lead.id})">Delete</button>
          </div>
        </td>
      </tr>
    `;
  });

  document.getElementById('leads-table-body').innerHTML = html || '<tr><td colspan="6" style="text-align:center; padding: 20px;">No leads found</td></tr>';
}

function filterLeads(searchTerm) {
  const filtered = leads.filter(lead =>
    lead.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lead.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lead.company.toLowerCase().includes(searchTerm.toLowerCase())
  );
  renderLeadsTable(filtered);
}

// ─────────────────────────────────────────────────────────────────
// LEAD MODALS
// ─────────────────────────────────────────────────────────────────

function openAddLeadModal() {
  editingLeadId = null;
  document.querySelector('#leadModal .modal-header h3').textContent = 'Add New Lead';
  document.querySelector('#leadModal button[type="submit"]').textContent = 'Add Lead';
  document.querySelector('#leadModal form').reset();
  openModal(null, 'leadModal');
}

function editLead(leadId) {
  const lead = leads.find(l => l.id === leadId);
  if (!lead) return;

  editingLeadId = leadId;
  document.querySelector('#leadModal .modal-header h3').textContent = 'Edit Lead';
  document.querySelector('#leadModal button[type="submit"]').textContent = 'Save Changes';

  const form = document.querySelector('#leadModal form');
  form.name.value = lead.name;
  form.email.value = lead.email;
  form.company.value = lead.company;
  form.phone.value = lead.phone || '';
  form.status.value = lead.status;
  form.value.value = lead.value;
  form.notes.value = lead.notes || '';

  openModal(null, 'leadModal');
}

function deleteLead(leadId) {
  const lead = leads.find(l => l.id === leadId);
  if (!lead) return;
  if (confirm('Are you sure you want to delete this lead?')) {
    leads = leads.filter(l => l.id !== leadId);
    saveStored('leadflow_leads', leads);
    addActivity(`Removed lead: ${lead.name}`, 'lead');
    renderLeadsTable();
    updateStats();
    renderPipeline();
    renderAnalytics();
    renderActivity();
    showToast('Lead deleted successfully', 'success');
  }
}

function submitLead(event) {
  event.preventDefault();

  const formData = new FormData(event.target);
  const newLead = {
    id: editingLeadId || Math.max(...leads.map(l => l.id), 0) + 1,
    name: formData.get('name').trim(),
    email: formData.get('email').trim(),
    company: formData.get('company').trim(),
    phone: (formData.get('phone') || '').trim(),
    status: formData.get('status'),
    value: Math.max(0, parseInt(formData.get('value'), 10) || 0),
    notes: (formData.get('notes') || '').trim()
  };

  if (editingLeadId) {
    const index = leads.findIndex(l => l.id === editingLeadId);
    leads[index] = newLead;
    addActivity(`Updated ${newLead.name} (${newLead.status})`, 'lead');
    showToast('Lead updated successfully', 'success');
  } else {
    leads.push(newLead);
    addActivity(`New lead added: ${newLead.name}`, 'lead');
    showToast('Lead added successfully', 'success');
  }

  saveStored('leadflow_leads', leads);
  editingLeadId = null;
  closeModal(null, 'leadModal');
  renderLeadsTable();
  updateStats();
  renderPipeline();
  renderAnalytics();
  renderActivity();
}

// ─────────────────────────────────────────────────────────────────
// TEAM MANAGEMENT
// ─────────────────────────────────────────────────────────────────

function renderTeamGrid() {
  let html = '';

  teamMembers.forEach(member => {
    const initials = member.name.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase();
    html += `
      <div class="team-card">
        <div class="team-avatar">${escapeHtml(initials)}</div>
        <div class="team-name">${escapeHtml(member.name)}</div>
        <div class="team-role">${escapeHtml(member.role)}</div>
        <div class="team-email" style="color: #6b7280; font-size: 0.9rem; margin-bottom: 12px;">${escapeHtml(member.email)}</div>
        <div class="team-stats-mini">
          <div class="stat-mini">
            <div class="stat-mini-value">${member.leadsCount}</div>
            <div class="stat-mini-label">Leads</div>
          </div>
          <div class="stat-mini">
            <div class="stat-mini-value">${escapeHtml(member.conversionRate)}</div>
            <div class="stat-mini-label">Conv. Rate</div>
          </div>
        </div>
        <button class="btn btn-small" style="width: 100%; justify-content: center;" onclick="editTeamMember(${member.id})">Edit</button>
      </div>
    `;
  });

  document.getElementById('team-grid').innerHTML = html;
}

function openAddTeamModal() {
  editingTeamId = null;
  document.querySelector('#teamModal .modal-header h3').textContent = 'Add Team Member';
  document.querySelector('#teamModal button[type="submit"]').textContent = 'Add Member';
  document.querySelector('#teamModal form').reset();
  openModal(null, 'teamModal');
}

function editTeamMember(memberId) {
  const member = teamMembers.find(m => m.id === memberId);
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

function submitTeamMember(event) {
  event.preventDefault();

  const formData = new FormData(event.target);
  if (editingTeamId) {
    const index = teamMembers.findIndex(m => m.id === editingTeamId);
    if (index !== -1) {
      teamMembers[index] = {
        ...teamMembers[index],
        name: formData.get('name').trim(),
        email: formData.get('email').trim(),
        role: formData.get('role'),
        phone: (formData.get('phone') || '').trim()
      };
    }
    showToast('Team member updated successfully', 'success');
  } else {
    const newMember = {
      id: Math.max(...teamMembers.map(m => m.id), 0) + 1,
      name: formData.get('name').trim(),
      email: formData.get('email').trim(),
      role: formData.get('role'),
      phone: (formData.get('phone') || '').trim(),
      leadsCount: 0,
      conversionRate: '0%'
    };
    teamMembers.push(newMember);
    showToast('Team member added successfully', 'success');
  }

  saveStored('leadflow_team', teamMembers);
  editingTeamId = null;
  closeModal(null, 'teamModal');
  renderTeamGrid();
  renderAnalytics();
}

// ─────────────────────────────────────────────────────────────────
// SETTINGS
// ─────────────────────────────────────────────────────────────────

function toggleDarkMode(enabled) {
  document.documentElement.setAttribute('data-theme', enabled ? 'dark' : 'light');
  settings.darkMode = Boolean(enabled);
  saveStored('leadflow_settings', settings);
}

function applySettingsToUI() {
  const companyEl = document.getElementById('setting-company');
  const emailEl = document.getElementById('setting-email');
  const phoneEl = document.getElementById('setting-phone');
  const notifEl = document.getElementById('setting-notifications');
  const darkEl = document.getElementById('setting-dark-mode');
  const twoFactorEl = document.getElementById('setting-2fa');

  if (companyEl) companyEl.value = settings.company || defaultSettings.company;
  if (emailEl) emailEl.value = settings.email || defaultSettings.email;
  if (phoneEl) phoneEl.value = settings.phone || defaultSettings.phone;
  if (notifEl) notifEl.checked = Boolean(settings.notifications);
  if (darkEl) darkEl.checked = Boolean(settings.darkMode);
  if (twoFactorEl) twoFactorEl.checked = Boolean(settings.twoFactor);
  document.documentElement.setAttribute('data-theme', settings.darkMode ? 'dark' : 'light');
}

function saveSettings() {
  settings = {
    company: document.getElementById('setting-company')?.value.trim() || defaultSettings.company,
    email: document.getElementById('setting-email')?.value.trim() || defaultSettings.email,
    phone: document.getElementById('setting-phone')?.value.trim() || defaultSettings.phone,
    notifications: Boolean(document.getElementById('setting-notifications')?.checked),
    darkMode: Boolean(document.getElementById('setting-dark-mode')?.checked),
    twoFactor: Boolean(document.getElementById('setting-2fa')?.checked)
  };
  saveStored('leadflow_settings', settings);
  toggleDarkMode(settings.darkMode);
  showToast('Settings saved successfully', 'success');
}

function showDeleteConfirm() {
  if (confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
    showToast('Account deletion initiated', 'error');
  }
}

// ─────────────────────────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────────────────────────

function showNotifications() {
  alert('You have 3 new notifications:\n\n1. John Smith closed a deal worth $75,000\n2. New leads from LinkedIn: 5\n3. Sarah Johnson needs approval for discount');
}

// ─────────────────────────────────────────────────────────────────
// MODALS
// ─────────────────────────────────────────────────────────────────

function openModal(event, modalId) {
  document.getElementById(modalId).style.display = 'flex';
}

function closeModal(event, modalId) {
  if (event && event.target.id !== modalId) return;
  document.getElementById(modalId).style.display = 'none';
}

// Close modal when clicking outside
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal')) {
    e.target.style.display = 'none';
  }
});

// ─────────────────────────────────────────────────────────────────
// TOAST NOTIFICATIONS
// ─────────────────────────────────────────────────────────────────

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast show ${type}`;

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// ─────────────────────────────────────────────────────────────────
// UTILITY FUNCTIONS
// ─────────────────────────────────────────────────────────────────

function renderAllContent() {
  renderLeadsTable();
  renderTeamGrid();
}

// Responsive adjustments
window.addEventListener('resize', () => {
  if (window.innerWidth > 768) {
    document.querySelector('.sidebar-nav').classList.remove('show');
  }
});
