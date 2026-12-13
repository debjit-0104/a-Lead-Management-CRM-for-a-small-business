export const CURRENCY_CONFIG = {
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'US Dollar ($)' },
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'Indian Rupee (₹)' },
  EUR: { code: 'EUR', symbol: '€', locale: 'en-IE', label: 'Euro (€)' },
};

export function getCurrencySymbol(currency = 'USD') {
  return CURRENCY_CONFIG[currency]?.symbol || '$';
}

export function formatCurrency(amount, currency = 'USD') {
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.USD;
  const num = Number(amount);
  const safeValue = Number.isFinite(num) ? num : 0;
  const hasFraction = Math.abs(safeValue % 1) > 0.001;

  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.code,
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(safeValue);
}

export function toLocalDateISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatRelativeTime(isoString, now = new Date()) {
  if (!isoString) return '';
  const ts = Date.parse(isoString);
  if (!Number.isFinite(ts)) return isoString;

  const diffSeconds = Math.floor((now.getTime() - ts) / 1000);
  if (diffSeconds < 45) return 'Just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  const diffDays = Math.floor(diffSeconds / 86400);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(ts));
}

export function getFollowUpStatus(followUpDate, leadStatus, now = new Date()) {
  if (!followUpDate || leadStatus === 'Converted' || leadStatus === 'Lost') {
    return null;
  }
  const todayISO = toLocalDateISO(now);
  if (followUpDate < todayISO) {
    return { kind: 'overdue', label: 'Overdue', date: followUpDate };
  }
  if (followUpDate === todayISO) {
    return { kind: 'today', label: 'Due today', date: followUpDate };
  }
  return { kind: 'upcoming', label: followUpDate, date: followUpDate };
}

export function getInitials(name = '') {
  const parts = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'LF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

export function buildLeadsCsv(leads = [], teamMembers = [], currency = 'USD') {
  const memberMap = new Map(teamMembers.map((m) => [m.id, m.name]));
  const headers = [
    'Name',
    'Email',
    'Company',
    'Phone',
    'Status',
    'Deal Value',
    'Currency',
    'Source',
    'Owner',
    'Follow-Up Date',
    'Notes',
    'Created At',
  ];

  const rows = leads.map((lead) => [
    lead.name,
    lead.email,
    lead.company,
    lead.phone || '',
    lead.status,
    lead.value ?? 0,
    currency,
    lead.source || 'Manual',
    lead.ownerId ? memberMap.get(lead.ownerId) || 'Unknown' : 'Unassigned',
    lead.followUpDate || '',
    lead.notes || '',
    lead.createdAt || '',
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export async function copyText(value) {
  const text = String(value ?? '').trim();
  if (!text) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand on non-HTTPS LAN origins
    }
  }

  if (typeof document !== 'undefined') {
    const previousFocus = document.activeElement;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '0';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    try {
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus({ preventScroll: true });
      }
      return ok;
    } catch {
      document.body.removeChild(textarea);
    }
  }

  return false;
}
