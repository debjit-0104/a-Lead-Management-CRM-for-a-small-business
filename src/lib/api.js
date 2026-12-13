const TOKEN_STORAGE_KEY = 'leadflow_workspace_token';
const ACTIVE_MEMBER_KEY = 'leadflow_active_member_id';

export class ApiError extends Error {
  constructor(message, { status = 500, code = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function getStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getStoredActiveMemberId() {
  try {
    return sessionStorage.getItem(ACTIVE_MEMBER_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredActiveMemberId(id) {
  try {
    if (id) {
      sessionStorage.setItem(ACTIVE_MEMBER_KEY, String(id));
    } else {
      sessionStorage.removeItem(ACTIVE_MEMBER_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function request(url, { method = 'GET', body, workspace = false } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (workspace) {
    const token = getStoredToken();
    if (token) headers['x-workspace-token'] = token;
    const activeMemberId = getStoredActiveMemberId();
    if (activeMemberId) headers['x-active-member-id'] = activeMemberId;
  }

  const res = await fetch(url, {
    method,
    headers,
    credentials: 'same-origin',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    throw new ApiError(data?.error || `Request failed (${res.status})`, {
      status: res.status,
      code: data?.code || null,
    });
  }

  return data;
}

export const publicApi = {
  getSummary: () => request('/api/public/summary'),
  submitDemo: (payload) => request('/api/public/demo', { method: 'POST', body: payload }),
  submitContact: (payload) => request('/api/public/contact', { method: 'POST', body: payload }),
  subscribeNewsletter: (email) =>
    request('/api/public/newsletter', { method: 'POST', body: { email } }),
};

export const workspaceApi = {
  getStatus: () => request('/api/workspace/status', { workspace: true }),
  unlock: async (passcode) => {
    const res = await request('/api/workspace/unlock', {
      method: 'POST',
      body: { passcode },
      workspace: true,
    });
    if (res?.token) setStoredToken(res.token);
    return res;
  },
  lock: async () => {
    setStoredToken('');
    return request('/api/workspace/lock', { method: 'POST', workspace: true });
  },
  bootstrap: () => request('/api/workspace/bootstrap', { workspace: true }),
  createLead: (payload) =>
    request('/api/workspace/leads', { method: 'POST', body: payload, workspace: true }),
  updateLead: (id, payload) =>
    request(`/api/workspace/leads/${id}`, { method: 'PUT', body: payload, workspace: true }),
  patchLead: (id, payload) =>
    request(`/api/workspace/leads/${id}`, { method: 'PATCH', body: payload, workspace: true }),
  deleteLead: (id) =>
    request(`/api/workspace/leads/${id}`, { method: 'DELETE', workspace: true }),
  createTeamMember: (payload) =>
    request('/api/workspace/team', { method: 'POST', body: payload, workspace: true }),
  updateTeamMember: (id, payload) =>
    request(`/api/workspace/team/${id}`, { method: 'PUT', body: payload, workspace: true }),
  deleteTeamMember: (id) =>
    request(`/api/workspace/team/${id}`, { method: 'DELETE', workspace: true }),
  updateSettings: async (payload) => {
    const res = await request('/api/workspace/settings', {
      method: 'PUT',
      body: payload,
      workspace: true,
    });
    if (res?.token) {
      setStoredToken(res.token);
    } else if (payload.passcodeEnabled === false) {
      setStoredToken('');
    }
    return res;
  },
  setActiveMember: (activeMemberId) =>
    request('/api/workspace/active-member', {
      method: 'PATCH',
      body: { activeMemberId },
      workspace: true,
    }),
  markNotificationsRead: () =>
    request('/api/workspace/notifications/read', { method: 'POST', workspace: true }),
  resetSampleData: () =>
    request('/api/workspace/reset-sample', { method: 'POST', workspace: true }),
  exportBackup: () => request('/api/workspace/export', { workspace: true }),
};
