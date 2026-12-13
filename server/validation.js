export const VALID_STATUSES = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];
export const VALID_CURRENCIES = ['USD', 'INR', 'EUR'];
export const VALID_ROLES = ['Sales Rep', 'Account Executive', 'Sales Manager', 'Admin'];
export const VALID_SOURCES = [
  'Manual',
  'Website Demo',
  'Website Contact',
  'Referral',
  'LinkedIn',
  'Cold Outreach',
  'Other',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function cleanText(val, maxLen = 200) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidDateISO(dateStr) {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function validateLeadInput(body = {}) {
  const errors = [];

  const name = cleanText(body.name, 120);
  if (!name) errors.push({ field: 'name', message: 'Full name is required.' });

  const email = cleanText(body.email, 160).toLowerCase();
  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }

  const company = cleanText(body.company, 120);
  if (!company) errors.push({ field: 'company', message: 'Company name is required.' });

  const phone = cleanText(body.phone || '', 40);

  const status = cleanText(body.status || 'New', 30);
  if (!VALID_STATUSES.includes(status)) {
    errors.push({
      field: 'status',
      message: `Status must be one of: ${VALID_STATUSES.join(', ')}.`,
    });
  }

  const rawValue = body.value === '' || body.value === null || body.value === undefined ? 0 : Number(body.value);
  if (!Number.isFinite(rawValue) || rawValue < 0) {
    errors.push({
      field: 'value',
      message: 'Deal value must be a non-negative number.',
    });
  }

  const source = cleanText(body.source || 'Manual', 40) || 'Manual';
  const normalizedSource = VALID_SOURCES.includes(source) ? source : 'Other';

  let ownerId = null;
  if (body.ownerId !== null && body.ownerId !== undefined && body.ownerId !== '') {
    const parsedOwner = Number(body.ownerId);
    if (!Number.isInteger(parsedOwner) || parsedOwner <= 0) {
      errors.push({ field: 'ownerId', message: 'Invalid team owner selected.' });
    } else {
      ownerId = parsedOwner;
    }
  }

  let followUpDate = null;
  if (body.followUpDate !== null && body.followUpDate !== undefined && String(body.followUpDate).trim() !== '') {
    const dtStr = String(body.followUpDate).trim();
    if (!isValidDateISO(dtStr)) {
      errors.push({ field: 'followUpDate', message: 'Follow-up date must be YYYY-MM-DD.' });
    } else {
      followUpDate = dtStr;
    }
  }

  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 4000) : '';

  if (errors.length > 0) {
    return { ok: false, error: errors[0].message, errors };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      company,
      phone,
      status,
      value: Math.round(rawValue * 100) / 100,
      source: normalizedSource,
      ownerId,
      followUpDate,
      notes,
    },
  };
}

export function validateTeamMemberInput(body = {}) {
  const errors = [];

  const name = cleanText(body.name, 120);
  if (!name) errors.push({ field: 'name', message: 'Full name is required.' });

  const email = cleanText(body.email, 160).toLowerCase();
  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }

  const role = cleanText(body.role || 'Sales Rep', 40);
  if (!VALID_ROLES.includes(role)) {
    errors.push({
      field: 'role',
      message: `Role must be one of: ${VALID_ROLES.join(', ')}.`,
    });
  }

  const phone = cleanText(body.phone || '', 40);

  if (errors.length > 0) {
    return { ok: false, error: errors[0].message, errors };
  }

  return { ok: true, data: { name, email, role, phone } };
}

export function validatePublicInquiryInput(body = {}, kind = 'contact') {
  const errors = [];

  const name = cleanText(body.name, 120);
  if (!name) errors.push({ field: 'name', message: 'Full name is required.' });

  const email = cleanText(body.email, 160).toLowerCase();
  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }

  const company = cleanText(body.company, 120);
  if (!company) errors.push({ field: 'company', message: 'Company name is required.' });

  const phone = cleanText(body.phone || '', 40);
  const plan = cleanText(body.plan || '', 60);
  const preferredDate = cleanText(body.date || '', 20);
  const message = cleanText(body.message || '', 2000);

  if (kind === 'demo' && preferredDate && !isValidDateISO(preferredDate)) {
    errors.push({ field: 'date', message: 'Preferred demo date must be a valid date.' });
  }
  if (kind === 'contact' && !message) {
    errors.push({ field: 'message', message: 'Please tell us briefly what your team needs.' });
  }

  if (errors.length > 0) {
    return { ok: false, error: errors[0].message, errors };
  }

  const noteParts = [];
  if (plan) noteParts.push(`Interested plan: ${plan}`);
  if (preferredDate) noteParts.push(`Requested demo date: ${preferredDate}`);
  if (message) noteParts.push(message);

  return {
    ok: true,
    data: {
      name,
      email,
      company,
      phone,
      source: kind === 'demo' ? 'Website Demo' : 'Website Contact',
      followUpDate: preferredDate || null,
      notes: noteParts.join('\n'),
    },
  };
}

export function validateNewsletterInput(body = {}) {
  const email = cleanText(body.email, 160).toLowerCase();
  if (!email || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  return { ok: true, data: { email } };
}

export function validateSettingsInput(body = {}, existingSettings = null) {
  const errors = [];

  const companyName = cleanText(body.companyName ?? existingSettings?.company_name ?? '', 120);
  if (!companyName) {
    errors.push({ field: 'companyName', message: 'Company name is required.' });
  }

  const email = cleanText(body.email ?? existingSettings?.email ?? '', 160).toLowerCase();
  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'A valid workspace email is required.' });
  }

  const phone = cleanText(body.phone ?? existingSettings?.phone ?? '', 40);

  const currency = cleanText(body.currency ?? existingSettings?.currency ?? 'USD', 10).toUpperCase();
  if (!VALID_CURRENCIES.includes(currency)) {
    errors.push({ field: 'currency', message: 'Currency must be USD, INR, or EUR.' });
  }

  const notificationsEnabled =
    body.notificationsEnabled !== undefined
      ? Boolean(body.notificationsEnabled)
      : Boolean(existingSettings?.notifications_enabled ?? true);

  const passcodeEnabled =
    body.passcodeEnabled !== undefined
      ? Boolean(body.passcodeEnabled)
      : Boolean(existingSettings?.passcode_enabled ?? false);

  const newPasscode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
  if (newPasscode) {
    if (newPasscode.length < 4 || newPasscode.length > 24) {
      errors.push({
        field: 'passcode',
        message: 'Workspace passcode must be between 4 and 24 characters.',
      });
    }
  } else if (passcodeEnabled && !existingSettings?.passcode_hash) {
    errors.push({
      field: 'passcode',
      message: 'Please set a passcode (at least 4 characters) before enabling Workspace Lock.',
    });
  }

  let activeMemberId = existingSettings?.active_member_id ?? null;
  if (body.activeMemberId !== undefined) {
    if (body.activeMemberId === null || body.activeMemberId === '') {
      activeMemberId = null;
    } else {
      const parsed = Number(body.activeMemberId);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        errors.push({ field: 'activeMemberId', message: 'Invalid active team member.' });
      } else {
        activeMemberId = parsed;
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, error: errors[0].message, errors };
  }

  return {
    ok: true,
    data: {
      companyName,
      email,
      phone,
      currency,
      notificationsEnabled,
      passcodeEnabled,
      newPasscode: newPasscode || null,
      activeMemberId,
    },
  };
}
