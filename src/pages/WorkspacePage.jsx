import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  ChevronDown,
  LayoutDashboard,
  Lock,
  Menu,
  Settings,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import BrandMark from '../components/BrandMark.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { useToast } from '../components/toastContext.js';
import {
  ApiError,
  getStoredActiveMemberId,
  setStoredActiveMemberId,
  setStoredToken,
  workspaceApi,
} from '../lib/api.js';
import { getInitials, toLocalDateISO } from '../lib/format.js';
import AnalyticsView from '../workspace/AnalyticsView.jsx';
import DashboardView from '../workspace/DashboardView.jsx';
import LeadDrawer from '../workspace/LeadDrawer.jsx';
import LeadModal from '../workspace/LeadModal.jsx';
import LeadsView from '../workspace/LeadsView.jsx';
import NotificationsPopover from '../workspace/NotificationsPopover.jsx';
import PasscodeGate from '../workspace/PasscodeGate.jsx';
import SettingsView from '../workspace/SettingsView.jsx';
import TeamModal from '../workspace/TeamModal.jsx';
import TeamView from '../workspace/TeamView.jsx';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', title: 'Dashboard', icon: LayoutDashboard },
  { id: 'leads', label: 'Leads', title: 'Leads Management', icon: Users },
  { id: 'analytics', label: 'Analytics', title: 'Analytics', icon: BarChart3 },
  { id: 'team', label: 'Team', title: 'Team', icon: UserCheck },
  { id: 'settings', label: 'Settings', title: 'Settings', icon: Settings },
];

export default function WorkspacePage() {
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [lockCompanyName, setLockCompanyName] = useState('LeadFlow Studio');
  const [loadError, setLoadError] = useState('');

  const [workspace, setWorkspace] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [smartFilter, setSmartFilter] = useState('all');
  const [leadsStatusFilter, setLeadsStatusFilter] = useState('ALL');
  const [leadsOwnerFilter, setLeadsOwnerFilter] = useState('ALL');
  const [leadsViewMode, setLeadsViewMode] = useState('table');
  const [selectedLeadId, setSelectedLeadId] = useState(null);

  const [leadModal, setLeadModal] = useState({ open: false, lead: null });
  const [teamModal, setTeamModal] = useState({ open: false, member: null });
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    tone: 'danger',
    onConfirm: null,
  });
  const [confirmLoading, setConfirmLoading] = useState(false);

  const userMenuRef = useRef(null);
  const notifRef = useRef(null);

  const applyWorkspacePayload = useCallback((payload) => {
    setWorkspace(payload);
    const serverActiveId = payload?.settings?.activeMemberId;
    setStoredActiveMemberId(serverActiveId || '');
  }, []);

  const loadInitialData = useCallback(async () => {
    const status = await workspaceApi.getStatus();
    if (status.passcodeEnabled && !status.unlocked) {
      return { locked: true, companyName: status.companyName || 'LeadFlow Studio', data: null };
    }
    const data = await workspaceApi.bootstrap();
    return { locked: false, companyName: status.companyName || 'LeadFlow Studio', data };
  }, []);

  const fetchWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await loadInitialData();
      setLockCompanyName(res.companyName);
      if (res.locked) {
        setLocked(true);
        setWorkspace(null);
      } else {
        setLocked(false);
        applyWorkspacePayload(res.data);
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === 'WORKSPACE_LOCKED') {
        setLocked(true);
      } else {
        setLoadError(err.message || 'Could not load workspace.');
      }
    } finally {
      setLoading(false);
    }
  }, [applyWorkspacePayload, loadInitialData]);

  useEffect(() => {
    let active = true;
    loadInitialData()
      .then((res) => {
        if (!active) return;
        setLockCompanyName(res.companyName);
        if (res.locked) {
          setLocked(true);
          setWorkspace(null);
        } else {
          setLocked(false);
          applyWorkspacePayload(res.data);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.code === 'WORKSPACE_LOCKED') {
          setLocked(true);
        } else {
          setLoadError(err.message || 'Could not load workspace.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyWorkspacePayload, loadInitialData]);

  // Close dropdowns / mobile drawer on outside click or Escape
  useEffect(() => {
    function handleOutsideClick(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setNotificationsOpen(false);
        setSidebarOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const closeHeaderMenus = useCallback(() => {
    setNotificationsOpen(false);
    setUserMenuOpen(false);
  }, []);

  async function handleUnlock(passcode) {
    await workspaceApi.unlock(passcode);
    const data = await workspaceApi.bootstrap();
    setLocked(false);
    applyWorkspacePayload(data);
    showToast('Workspace unlocked', 'success');
  }

  async function handleLockNow() {
    await workspaceApi.lock();
    setLocked(true);
    setWorkspace(null);
    setActiveTab('dashboard');
    setSelectedLeadId(null);
    setSidebarOpen(false);
    closeHeaderMenus();
    showToast('Workspace locked', 'info');
  }

  function handleTabChange(tabId) {
    setActiveTab(tabId);
    setSelectedLeadId(null);
    setSidebarOpen(false);
    closeHeaderMenus();
  }

  function openMobileSidebar() {
    closeHeaderMenus();
    setSidebarOpen(true);
  }

  function openLeadDrawer(leadId) {
    closeHeaderMenus();
    setSidebarOpen(false);
    setSelectedLeadId(leadId);
  }

  function openLeadModal(lead = null) {
    closeHeaderMenus();
    setSidebarOpen(false);
    setLeadModal({ open: true, lead });
  }

  function openTeamModal(member = null) {
    closeHeaderMenus();
    setSidebarOpen(false);
    setTeamModal({ open: true, member });
  }

  function handleApiError(err, fallback) {
    if (err instanceof ApiError && err.code === 'WORKSPACE_LOCKED') {
      closeHeaderMenus();
      setSidebarOpen(false);
      setLocked(true);
      setWorkspace(null);
      return;
    }
    showToast(err.message || fallback, 'error');
    throw err;
  }

  async function handleSaveLead(payload) {
    try {
      if (leadModal.lead) {
        const res = await workspaceApi.updateLead(leadModal.lead.id, payload);
        applyWorkspacePayload(res.workspace);
        showToast('Lead updated successfully', 'success');
      } else {
        const res = await workspaceApi.createLead(payload);
        applyWorkspacePayload(res.workspace);
        showToast('Lead added successfully', 'success');
      }
    } catch (err) {
      handleApiError(err, 'Failed to save lead.');
    }
  }

  async function handleQuickPatchLead(leadId, patch, toastMessage) {
    try {
      const res = await workspaceApi.patchLead(leadId, patch);
      applyWorkspacePayload(res.workspace);
      if (toastMessage) showToast(toastMessage, 'success');
    } catch (err) {
      handleApiError(err, 'Could not update lead.');
    }
  }

  function requestDeleteLead(lead) {
    closeHeaderMenus();
    setSidebarOpen(false);
    setConfirmState({
      open: true,
      title: 'Delete Lead',
      message: `Remove ${lead.name} (${lead.company}) from your pipeline? This cannot be undone.`,
      confirmLabel: 'Delete Lead',
      tone: 'danger',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          const res = await workspaceApi.deleteLead(lead.id);
          applyWorkspacePayload(res.workspace);
          if (selectedLeadId === lead.id) setSelectedLeadId(null);
          setConfirmState((prev) => ({ ...prev, open: false }));
          showToast('Lead deleted', 'success');
        } catch (err) {
          showToast(err.message || 'Could not delete lead.', 'error');
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  }

  async function handleSaveTeamMember(payload) {
    try {
      if (teamModal.member) {
        const res = await workspaceApi.updateTeamMember(teamModal.member.id, payload);
        applyWorkspacePayload(res.workspace);
        showToast('Team member updated', 'success');
      } else {
        const res = await workspaceApi.createTeamMember(payload);
        applyWorkspacePayload(res.workspace);
        showToast('Team member added', 'success');
      }
    } catch (err) {
      handleApiError(err, 'Could not save team member.');
    }
  }

  function requestDeleteTeamMember(member) {
    closeHeaderMenus();
    setSidebarOpen(false);
    setConfirmState({
      open: true,
      title: 'Remove Team Member',
      message: `Remove ${member.name} from the team? Any leads assigned to them will remain in your pipeline as unassigned.`,
      confirmLabel: 'Remove Member',
      tone: 'danger',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          const res = await workspaceApi.deleteTeamMember(member.id);
          applyWorkspacePayload(res.workspace);
          setConfirmState((prev) => ({ ...prev, open: false }));
          showToast('Team member removed', 'success');
        } catch (err) {
          showToast(err.message || 'Could not remove team member.', 'error');
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  }

  async function handleSwitchActiveMember(memberId) {
    setStoredActiveMemberId(memberId);
    closeHeaderMenus();
    try {
      const res = await workspaceApi.setActiveMember(memberId);
      applyWorkspacePayload(res.workspace);
      const member = res.workspace.teamMembers.find((m) => m.id === memberId);
      if (member) {
        showToast(`Switched active profile to ${member.name}`, 'info');
      }
    } catch (err) {
      handleApiError(err, 'Could not switch active team member.');
    }
  }

  async function handleSaveSettings(payload) {
    try {
      const res = await workspaceApi.updateSettings({
        ...payload,
        activeMemberId: workspace?.settings?.activeMemberId ?? null,
      });
      applyWorkspacePayload(res.workspace);
      showToast('Settings saved', 'success');
    } catch (err) {
      handleApiError(err, 'Could not save settings.');
    }
  }

  async function handleMarkNotificationsRead() {
    try {
      const res = await workspaceApi.markNotificationsRead();
      applyWorkspacePayload(res.workspace);
    } catch (err) {
      showToast(err.message || 'Could not mark notifications read.', 'error');
    }
  }

  async function handleExportBackup() {
    try {
      const data = await workspaceApi.exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leadflow-backup-${toLocalDateISO(new Date())}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Workspace JSON backup downloaded', 'success');
    } catch (err) {
      showToast(err.message || 'Backup export failed.', 'error');
    }
  }

  function requestResetSampleData() {
    closeHeaderMenus();
    setSidebarOpen(false);
    setConfirmState({
      open: true,
      title: 'Restore Sample Data',
      message:
        'This restores the default LeadFlow small-business sample leads, team members, activity feed, and workspace settings (including currency and passcode lock).',
      confirmLabel: 'Restore Sample Data',
      tone: 'primary',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          const res = await workspaceApi.resetSampleData();
          setStoredToken('');
          applyWorkspacePayload(res.workspace);
          setSelectedLeadId(null);
          setSmartFilter('all');
          setLeadsStatusFilter('ALL');
          setLeadsOwnerFilter('ALL');
          setConfirmState((prev) => ({ ...prev, open: false }));
          showToast('Sample data restored', 'success');
        } catch (err) {
          showToast(err.message || 'Could not restore sample data.', 'error');
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6]">
        <div className="flex items-center gap-3 rounded-xl border border-[#E7E5E0] bg-white px-5 py-3 text-sm font-medium text-[#57534E]">
          <BrandMark size={22} />
          Loading LeadFlow Workspace...
        </div>
      </div>
    );
  }

  if (locked) {
    return <PasscodeGate companyName={lockCompanyName} onUnlock={handleUnlock} />;
  }

  if (loadError || !workspace) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-4">
        <div className="max-w-md rounded-2xl border border-[#E7E5E0] bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#1C1917]">
            Workspace unavailable
          </p>
          <p className="mt-1 text-sm text-[#57534E]">
            {loadError || 'Unable to connect to the LeadFlow server.'}
          </p>
          <button
            type="button"
            onClick={fetchWorkspace}
            className="mt-4 rounded-lg bg-[#065F46] px-4 py-2 text-sm font-semibold text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { settings, leads, teamMembers, activities, analytics, insights, notifications } =
    workspace;
  const currency = settings?.currency || 'USD';
  const storedId = Number(getStoredActiveMemberId());
  const activeMemberId =
    teamMembers.find((m) => m.id === settings?.activeMemberId)?.id ||
    teamMembers.find((m) => m.id === storedId)?.id ||
    teamMembers[0]?.id ||
    null;
  const activeMember = teamMembers.find((m) => m.id === activeMemberId) || null;
  const selectedLead = leads.find((l) => l.id === selectedLeadId) || null;

  const currentTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];
  const unreadCount = settings?.notificationsEnabled
    ? notifications?.unreadCount || 0
    : 0;
  const urgentCount =
    (analytics?.summary?.overdueCount || 0) +
    (analytics?.summary?.unassignedCount || 0);

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-[#1C1917]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-stone-950/35 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#E7E5E0] bg-[#F4F2EC] transition-transform duration-200 lg:static lg:w-60 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#E7E5E0] px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark size={28} />
            <div className="min-w-0">
              <span className="block truncate text-sm font-bold text-[#1C1917]">
                {settings?.companyName || 'LeadFlow'}
              </span>
              <span className="block text-[11px] font-medium text-[#78716C]">
                CRM Workspace
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-[#E7E5E0] lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Workspace sections">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-white text-[#065F46] shadow-xs ring-1 ring-[#E7E5E0]'
                    : 'text-[#57534E] hover:bg-white/60 hover:text-[#1C1917]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${active ? 'text-[#065F46]' : 'text-[#78716C]'}`}
                  />
                  {tab.label}
                </span>
                {tab.id === 'leads' && urgentCount > 0 && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 tabular-nums">
                    {urgentCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#E7E5E0] p-3">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#57534E] transition-colors hover:bg-white/70 hover:text-[#1C1917]"
          >
            <ArrowLeft className="h-4 w-4" />
            Public Website
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E7E5E0] bg-[#FAF9F6]/95 px-4 py-3.5 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={openMobileSidebar}
              className="rounded-lg border border-[#E7E5E0] bg-white p-2 text-[#1C1917] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-[#1C1917] sm:text-xl">
                {currentTabMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((o) => !o);
                  setUserMenuOpen(false);
                  setSidebarOpen(false);
                }}
                aria-label="Toggle notifications"
                aria-expanded={notificationsOpen}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E5E0] bg-white text-[#57534E] transition-colors hover:bg-[#F3F1EC] hover:text-[#1C1917]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#065F46] px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <NotificationsPopover
                open={notificationsOpen}
                notifications={notifications}
                notificationsEnabled={settings?.notificationsEnabled}
                onMarkAllRead={handleMarkNotificationsRead}
                onClose={() => setNotificationsOpen(false)}
                onSelectNotification={(item) => {
                  closeHeaderMenus();
                  setSmartFilter('all');
                  setActiveTab('leads');
                  if (item.leadId && leads.some((l) => l.id === item.leadId)) {
                    setSelectedLeadId(item.leadId);
                  } else {
                    setSelectedLeadId(null);
                  }
                }}
              />
            </div>

            {/* Active Team-Member Switcher */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNotificationsOpen(false);
                  setSidebarOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-[#E7E5E0] bg-white px-2.5 py-1.5 text-left transition-colors hover:bg-[#F3F1EC]"
                aria-expanded={userMenuOpen}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#065F46] text-[11px] font-bold text-white">
                  {activeMember ? getInitials(activeMember.name) : 'WS'}
                </span>
                <span className="hidden max-w-32 truncate text-xs font-semibold text-[#1C1917] sm:inline">
                  {activeMember ? activeMember.name : 'Workspace'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#78716C]" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full z-40 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#E7E5E0] bg-white p-1.5 shadow-xl shadow-stone-900/10">
                  <div className="px-3 py-2">
                    <p className="text-[11px] font-semibold tracking-wide text-[#78716C] uppercase">
                      Active Team Member
                    </p>
                    <p className="text-xs text-[#57534E]">
                      {activeMember ? `${activeMember.name} · ${activeMember.role}` : 'No team member selected'}
                    </p>
                  </div>

                  {teamMembers.length > 0 && (
                    <div className="max-h-48 space-y-0.5 overflow-y-auto border-y border-[#F0EEE8] py-1">
                      {teamMembers.map((member) => {
                        const isCurrent = member.id === activeMemberId;
                        return (
                          <button
                            key={member.id}
                            type="button"
                            onClick={() => handleSwitchActiveMember(member.id)}
                            className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                              isCurrent
                                ? 'bg-emerald-50 font-semibold text-[#065F46]'
                                : 'text-[#1C1917] hover:bg-[#FAF9F6]'
                            }`}
                          >
                            <span className="truncate">{member.name}</span>
                            <span className="ml-2 shrink-0 text-[11px] text-[#78716C]">
                              {member.role}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="space-y-0.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleTabChange('team')}
                      className="flex w-full items-center rounded-lg px-3 py-1.5 text-left text-xs font-medium text-[#1C1917] hover:bg-[#FAF9F6]"
                    >
                      Manage Team
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTabChange('settings')}
                      className="flex w-full items-center rounded-lg px-3 py-1.5 text-left text-xs font-medium text-[#1C1917] hover:bg-[#FAF9F6]"
                    >
                      Workspace Settings
                    </button>
                    {settings?.passcodeEnabled && (
                      <button
                        type="button"
                        onClick={handleLockNow}
                        className="flex w-full items-center gap-1.5 rounded-lg px-3 py-1.5 text-left text-xs font-medium text-amber-800 hover:bg-amber-50"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Lock Workspace
                      </button>
                    )}
                    <Link
                      to="/"
                      className="flex w-full items-center rounded-lg px-3 py-1.5 text-left text-xs font-medium text-[#57534E] hover:bg-[#FAF9F6]"
                    >
                      Back to Public Site
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              analytics={analytics}
              insights={insights}
              activities={activities}
              currency={currency}
              onNavigateTab={handleTabChange}
              onApplyLeadFilter={(filterKey) => {
                closeHeaderMenus();
                setSidebarOpen(false);
                setSelectedLeadId(null);
                setLeadsStatusFilter('ALL');
                setLeadsOwnerFilter('ALL');
                setSmartFilter(filterKey || 'all');
                setActiveTab('leads');
              }}
              onOpenStageFilter={(stage) => {
                closeHeaderMenus();
                setSidebarOpen(false);
                setSelectedLeadId(null);
                setSmartFilter('all');
                setLeadsOwnerFilter('ALL');
                setLeadsStatusFilter(stage || 'ALL');
                setActiveTab('leads');
              }}
              onOpenLeadById={(id) => {
                setActiveTab('leads');
                openLeadDrawer(id);
              }}
              onOpenNewLead={() => openLeadModal(null)}
            />
          )}

          {activeTab === 'leads' && (
            <LeadsView
              leads={leads}
              teamMembers={teamMembers}
              insights={insights}
              activeMemberId={activeMemberId}
              currency={currency}
              smartFilter={smartFilter}
              onSmartFilterChange={setSmartFilter}
              statusFilter={leadsStatusFilter}
              onStatusFilterChange={setLeadsStatusFilter}
              ownerFilter={leadsOwnerFilter}
              onOwnerFilterChange={setLeadsOwnerFilter}
              viewMode={leadsViewMode}
              onViewModeChange={setLeadsViewMode}
              onOpenNewLead={() => openLeadModal(null)}
              onEditLead={(lead) => openLeadModal(lead)}
              onDeleteLead={requestDeleteLead}
              onSelectLead={(lead) => openLeadDrawer(lead.id)}
              onQuickPatch={handleQuickPatchLead}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              analytics={analytics}
              currency={currency}
              onOpenUnassigned={() => {
                closeHeaderMenus();
                setSidebarOpen(false);
                setSelectedLeadId(null);
                setLeadsStatusFilter('ALL');
                setLeadsOwnerFilter('ALL');
                setSmartFilter('unassigned');
                setActiveTab('leads');
              }}
            />
          )}

          {activeTab === 'team' && (
            <TeamView
              teamMembers={teamMembers}
              teamPerformance={analytics?.teamPerformance}
              activeMemberId={activeMemberId}
              currency={currency}
              onSwitchActiveMember={handleSwitchActiveMember}
              onOpenAddMember={() => openTeamModal(null)}
              onEditMember={(member) => openTeamModal(member)}
              onDeleteMember={requestDeleteTeamMember}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              key={settings?.updatedAt || 'settings'}
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onLockNow={handleLockNow}
              onExportBackup={handleExportBackup}
              onRequestResetSample={requestResetSampleData}
            />
          )}
        </main>
      </div>

      {/* Lead Slide-Over Detail Drawer */}
      {selectedLead && (
        <LeadDrawer
          lead={selectedLead}
          teamMembers={teamMembers}
          activities={activities}
          currency={currency}
          hasModalOpen={leadModal.open || teamModal.open || confirmState.open}
          onClose={() => setSelectedLeadId(null)}
          onQuickPatch={handleQuickPatchLead}
          onEditFull={(lead) => openLeadModal(lead)}
          onDelete={requestDeleteLead}
        />
      )}

      {/* Add/Edit Lead Modal */}
      {leadModal.open && (
        <LeadModal
          key={leadModal.lead ? `edit-${leadModal.lead.id}` : 'new-lead'}
          open={leadModal.open}
          lead={leadModal.lead}
          teamMembers={teamMembers}
          activeMemberId={activeMemberId}
          currency={currency}
          onClose={() => setLeadModal({ open: false, lead: null })}
          onSave={handleSaveLead}
        />
      )}

      {/* Add/Edit Team Modal */}
      {teamModal.open && (
        <TeamModal
          key={teamModal.member ? `edit-member-${teamModal.member.id}` : 'new-member'}
          open={teamModal.open}
          member={teamModal.member}
          onClose={() => setTeamModal({ open: false, member: null })}
          onSave={handleSaveTeamMember}
        />
      )}

      {/* Accessible Confirmation Dialog */}
      <ConfirmDialog
        open={confirmState.open}
        onClose={() => !confirmLoading && setConfirmState((prev) => ({ ...prev, open: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        tone={confirmState.tone}
        loading={confirmLoading}
      />
    </div>
  );
}
