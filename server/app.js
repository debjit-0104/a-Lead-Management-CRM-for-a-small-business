import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  createSessionToken,
  hashPasscode,
  parseCookieHeader,
  verifyPasscode,
  verifySessionToken,
} from './auth.js';
import {
  ensureSessionSecret,
  mapActivityRow,
  mapLeadRow,
  mapSettingsRow,
  mapTeamRow,
  openDatabase,
  seedDatabase,
} from './db.js';
import { computeWorkspaceAnalytics } from './insights.js';
import {
  validateLeadInput,
  validateNewsletterInput,
  validatePublicInquiryInput,
  validateSettingsInput,
  validateTeamMemberInput,
} from './validation.js';

function getSettingsRow(db) {
  return db.prepare('SELECT * FROM settings WHERE id = 1').get();
}

function getActorName(db, req, settingsRow) {
  const headerMemberId = req.get('x-active-member-id');
  const memberId = headerMemberId ? Number(headerMemberId) : settingsRow?.active_member_id;
  if (Number.isInteger(memberId) && memberId > 0) {
    const member = db.prepare('SELECT id, name FROM team_members WHERE id = ?').get(memberId);
    if (member) return { id: member.id, name: member.name };
  }
  return { id: null, name: 'Workspace' };
}

function getAcknowledgedOverdueKeys(db) {
  const row = db
    .prepare('SELECT value FROM meta WHERE key = ?')
    .get('acknowledged_overdue_keys');
  if (!row?.value) return [];
  try {
    const parsed = JSON.parse(row.value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildWorkspacePayload(db) {
  const settingsRow = getSettingsRow(db);
  const leadRows = db
    .prepare('SELECT * FROM leads ORDER BY updated_at DESC, id DESC')
    .all();
  const teamRows = db
    .prepare('SELECT * FROM team_members ORDER BY id ASC')
    .all();
  const activityRows = db
    .prepare('SELECT * FROM activities ORDER BY created_at DESC, id DESC LIMIT 50')
    .all();

  const settings = mapSettingsRow(settingsRow);
  const leads = leadRows.map(mapLeadRow);
  const teamMembers = teamRows.map(mapTeamRow);
  const activities = activityRows.map(mapActivityRow);
  const acknowledgedOverdueKeys = getAcknowledgedOverdueKeys(db);

  const computed = computeWorkspaceAnalytics(leads, teamMembers, activities, new Date(), {
    acknowledgedOverdueKeys,
  });

  return {
    settings,
    leads,
    teamMembers,
    activities,
    analytics: {
      summary: computed.summary,
      pipeline: computed.pipeline,
      funnel: computed.funnel,
      sources: computed.sources,
      teamPerformance: computed.teamPerformance,
    },
    insights: computed.insights,
    notifications: computed.notifications,
  };
}

function extractToken(req) {
  const headerToken = req.get('x-workspace-token');
  if (headerToken) return headerToken.trim();
  const cookies = parseCookieHeader(req.get('cookie') || '');
  return cookies.leadflow_ws || '';
}

function isWorkspaceUnlocked(db, req, settingsRow) {
  if (!settingsRow?.passcode_enabled) return true;
  const secret = ensureSessionSecret(db);
  const token = extractToken(req);
  return verifySessionToken(token, secret, settingsRow.passcode_version || 1);
}

export function createApp({ dbPath, staticDir, setupFrontend } = {}) {
  const db = openDatabase(dbPath);
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  app.use((err, _req, res, next) => {
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    return next(err);
  });

  // Health & public endpoints
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'leadflow-crm' });
  });

  app.get('/api/public/summary', (_req, res) => {
    const settingsRow = getSettingsRow(db);
    res.json({
      companyName: settingsRow?.company_name || 'LeadFlow',
      defaultCurrency: settingsRow?.currency || 'USD',
      supportedCurrencies: ['USD', 'INR', 'EUR'],
    });
  });

  function handlePublicLead(kind, req, res) {
    const parsed = validatePublicInquiryInput(req.body, kind);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error, errors: parsed.errors });
    }

    const { name, email, company, phone, source, followUpDate, notes } = parsed.data;
    const now = new Date().toISOString();

    const info = db
      .prepare(
        `INSERT INTO leads (
          name, email, company, phone, status, value, source,
          owner_id, follow_up_date, notes, created_at, updated_at, converted_at
        ) VALUES (?, ?, ?, ?, 'New', 0, ?, NULL, ?, ?, ?, ?, NULL)`
      )
      .run(name, email, company, phone, source, followUpDate, notes, now, now);

    const leadId = Number(info.lastInsertRowid);
    const actText =
      kind === 'demo'
        ? `New demo request from ${name} (${company})`
        : `New website inquiry from ${name} (${company})`;

    db.prepare(
      `INSERT INTO activities (lead_id, member_id, text, type, read, created_at)
       VALUES (?, NULL, ?, 'inquiry', 0, ?)`
    ).run(leadId, actText, now);

    return res.status(201).json({
      ok: true,
      leadId,
      message:
        kind === 'demo'
          ? 'Demo request saved directly into your CRM workspace.'
          : 'Inquiry saved directly into your CRM workspace.',
    });
  }

  app.post('/api/public/demo', (req, res) => handlePublicLead('demo', req, res));
  app.post('/api/public/contact', (req, res) => handlePublicLead('contact', req, res));

  app.post('/api/public/newsletter', (req, res) => {
    const parsed = validateNewsletterInput(req.body);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error });
    }

    const { email } = parsed.data;
    const existing = db
      .prepare('SELECT id FROM newsletter_subscribers WHERE email = ?')
      .get(email);

    if (existing) {
      return res.json({
        ok: true,
        alreadySubscribed: true,
        message: "You're already on the list for LeadFlow updates.",
      });
    }

    const now = new Date().toISOString();
    db.prepare('INSERT INTO newsletter_subscribers (email, created_at) VALUES (?, ?)').run(
      email,
      now
    );

    return res.status(201).json({
      ok: true,
      alreadySubscribed: false,
      message: 'Subscribed! Thanks for following LeadFlow updates.',
    });
  });

  // Workspace lock status & unlock/lock
  app.get('/api/workspace/status', (req, res) => {
    const settingsRow = getSettingsRow(db);
    const unlocked = isWorkspaceUnlocked(db, req, settingsRow);
    res.json({
      passcodeEnabled: Boolean(settingsRow?.passcode_enabled),
      unlocked,
      companyName: settingsRow?.company_name || 'LeadFlow Studio',
    });
  });

  app.post('/api/workspace/unlock', (req, res) => {
    const settingsRow = getSettingsRow(db);
    if (!settingsRow?.passcode_enabled) {
      return res.json({ ok: true, unlocked: true, token: '' });
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!verifyPasscode(passcode, settingsRow.passcode_hash)) {
      return res.status(401).json({ error: 'Incorrect passcode. Please try again.' });
    }

    const secret = ensureSessionSecret(db);
    const token = createSessionToken(secret, settingsRow.passcode_version || 1);
    res.cookie('leadflow_ws', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.json({ ok: true, unlocked: true, token });
  });

  app.post('/api/workspace/lock', (_req, res) => {
    res.clearCookie('leadflow_ws', { path: '/' });
    res.json({ ok: true });
  });

  // Protected Workspace Middleware (active only when passcode_enabled = 1)
  app.use('/api/workspace', (req, res, next) => {
    const settingsRow = getSettingsRow(db);
    if (!isWorkspaceUnlocked(db, req, settingsRow)) {
      return res.status(401).json({
        error: 'Workspace is locked. Enter your passcode to continue.',
        code: 'WORKSPACE_LOCKED',
      });
    }
    return next();
  });

  app.get('/api/workspace/bootstrap', (_req, res) => {
    res.json(buildWorkspacePayload(db));
  });

  // Leads CRUD
  app.post('/api/workspace/leads', (req, res) => {
    const parsed = validateLeadInput(req.body);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error, errors: parsed.errors });
    }

    const { name, email, company, phone, status, value, source, ownerId, followUpDate, notes } =
      parsed.data;

    if (ownerId !== null) {
      const ownerExists = db.prepare('SELECT id FROM team_members WHERE id = ?').get(ownerId);
      if (!ownerExists) {
        return res.status(400).json({ error: 'Selected owner does not exist.' });
      }
    }

    const now = new Date().toISOString();
    const convertedAt = status === 'Converted' ? now : null;
    const settingsRow = getSettingsRow(db);
    const actor = getActorName(db, req, settingsRow);

    const info = db
      .prepare(
        `INSERT INTO leads (
          name, email, company, phone, status, value, source,
          owner_id, follow_up_date, notes, created_at, updated_at, converted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        name,
        email,
        company,
        phone,
        status,
        value,
        source,
        ownerId,
        followUpDate,
        notes,
        now,
        now,
        convertedAt
      );

    const leadId = Number(info.lastInsertRowid);
    db.prepare(
      `INSERT INTO activities (lead_id, member_id, text, type, read, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`
    ).run(
      leadId,
      actor.id,
      `${actor.name} added lead ${name} (${company})`,
      status === 'Converted' ? 'conversion' : 'lead',
      now
    );

    const created = mapLeadRow(db.prepare('SELECT * FROM leads WHERE id = ?').get(leadId));
    return res.status(201).json({ lead: created, workspace: buildWorkspacePayload(db) });
  });

  function updateLeadHandler(req, res, isPartial) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid lead id.' });
    }

    const existingRow = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
    if (!existingRow) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    const existing = mapLeadRow(existingRow);
    const mergedPayload = isPartial ? { ...existing, ...req.body } : req.body;

    const parsed = validateLeadInput(mergedPayload);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error, errors: parsed.errors });
    }

    const { name, email, company, phone, status, value, source, ownerId, followUpDate, notes } =
      parsed.data;

    if (ownerId !== null) {
      const ownerExists = db.prepare('SELECT id FROM team_members WHERE id = ?').get(ownerId);
      if (!ownerExists) {
        return res.status(400).json({ error: 'Selected owner does not exist.' });
      }
    }

    const now = new Date().toISOString();
    let convertedAt = existing.convertedAt;
    if (status === 'Converted' && existing.status !== 'Converted') {
      convertedAt = now;
    } else if (status !== 'Converted') {
      convertedAt = null;
    }

    db.prepare(
      `UPDATE leads SET
        name = ?, email = ?, company = ?, phone = ?, status = ?, value = ?,
        source = ?, owner_id = ?, follow_up_date = ?, notes = ?,
        updated_at = ?, converted_at = ?
       WHERE id = ?`
    ).run(
      name,
      email,
      company,
      phone,
      status,
      value,
      source,
      ownerId,
      followUpDate,
      notes,
      now,
      convertedAt,
      id
    );

    const settingsRow = getSettingsRow(db);
    const actor = getActorName(db, req, settingsRow);
    let actText = `${actor.name} updated ${name} (${company})`;
    let actType = 'lead';

    if (status !== existing.status) {
      actText =
        status === 'Converted'
          ? `${actor.name} closed deal with ${company}`
          : `${actor.name} moved ${name} to ${status}`;
      actType = status === 'Converted' ? 'conversion' : 'status';
    } else if (ownerId !== existing.ownerId && ownerId !== null) {
      const newOwner = db.prepare('SELECT name FROM team_members WHERE id = ?').get(ownerId);
      if (newOwner) {
        actText = `${actor.name} assigned ${name} to ${newOwner.name}`;
      }
    } else if (notes !== existing.notes) {
      actText = `${actor.name} updated notes for ${name}`;
      actType = 'note';
    }

    db.prepare(
      `INSERT INTO activities (lead_id, member_id, text, type, read, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`
    ).run(id, actor.id, actText, actType, now);

    const updated = mapLeadRow(db.prepare('SELECT * FROM leads WHERE id = ?').get(id));
    return res.json({ lead: updated, workspace: buildWorkspacePayload(db) });
  }

  app.put('/api/workspace/leads/:id', (req, res) => updateLeadHandler(req, res, false));
  app.patch('/api/workspace/leads/:id', (req, res) => updateLeadHandler(req, res, true));

  app.delete('/api/workspace/leads/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid lead id.' });
    }

    const existing = db.prepare('SELECT id, name, company FROM leads WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    const now = new Date().toISOString();
    const settingsRow = getSettingsRow(db);
    const actor = getActorName(db, req, settingsRow);

    db.prepare('DELETE FROM leads WHERE id = ?').run(id);
    db.prepare(
      `INSERT INTO activities (lead_id, member_id, text, type, read, created_at)
       VALUES (NULL, ?, ?, 'lead', 1, ?)`
    ).run(actor.id, `${actor.name} removed lead ${existing.name} (${existing.company})`, now);

    return res.json({ ok: true, workspace: buildWorkspacePayload(db) });
  });

  // Team CRUD (edit updates existing member in place — never duplicates!)
  app.post('/api/workspace/team', (req, res) => {
    const parsed = validateTeamMemberInput(req.body);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error, errors: parsed.errors });
    }

    const { name, email, role, phone } = parsed.data;
    const duplicate = db.prepare('SELECT id FROM team_members WHERE email = ?').get(email);
    if (duplicate) {
      return res.status(409).json({ error: 'A team member with this email already exists.' });
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO team_members (name, email, role, phone, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(name, email, role, phone, now, now);

    const memberId = Number(info.lastInsertRowid);
    const settingsRow = getSettingsRow(db);
    const actor = getActorName(db, req, settingsRow);
    db.prepare(
      `INSERT INTO activities (lead_id, member_id, text, type, read, created_at)
       VALUES (NULL, ?, ?, 'team', 1, ?)`
    ).run(actor.id, `${actor.name} added team member ${name} (${role})`, now);

    const member = mapTeamRow(
      db.prepare('SELECT * FROM team_members WHERE id = ?').get(memberId)
    );
    return res.status(201).json({ member, workspace: buildWorkspacePayload(db) });
  });

  app.put('/api/workspace/team/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid team member id.' });
    }

    const existing = db.prepare('SELECT * FROM team_members WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Team member not found.' });
    }

    const parsed = validateTeamMemberInput(req.body);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error, errors: parsed.errors });
    }

    const { name, email, role, phone } = parsed.data;
    const duplicate = db
      .prepare('SELECT id FROM team_members WHERE email = ? AND id != ?')
      .get(email, id);
    if (duplicate) {
      return res.status(409).json({ error: 'Another team member already uses this email.' });
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE team_members SET name = ?, email = ?, role = ?, phone = ?, updated_at = ?
       WHERE id = ?`
    ).run(name, email, role, phone, now, id);

    const member = mapTeamRow(db.prepare('SELECT * FROM team_members WHERE id = ?').get(id));
    return res.json({ member, workspace: buildWorkspacePayload(db) });
  });

  app.delete('/api/workspace/team/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid team member id.' });
    }

    const existing = db.prepare('SELECT * FROM team_members WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Team member not found.' });
    }

    const settingsRow = getSettingsRow(db);
    db.prepare('DELETE FROM team_members WHERE id = ?').run(id);

    if (settingsRow?.active_member_id === id) {
      const nextMember = db.prepare('SELECT id FROM team_members ORDER BY id ASC LIMIT 1').get();
      db.prepare('UPDATE settings SET active_member_id = ? WHERE id = 1').run(
        nextMember ? nextMember.id : null
      );
    }

    return res.json({ ok: true, workspace: buildWorkspacePayload(db) });
  });

  // Settings
  app.put('/api/workspace/settings', (req, res) => {
    const existingSettings = getSettingsRow(db);
    const parsed = validateSettingsInput(req.body, existingSettings);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error, errors: parsed.errors });
    }

    const {
      companyName,
      email,
      phone,
      currency,
      notificationsEnabled,
      passcodeEnabled,
      newPasscode,
      activeMemberId,
    } = parsed.data;

    if (activeMemberId !== null) {
      const exists = db.prepare('SELECT id FROM team_members WHERE id = ?').get(activeMemberId);
      if (!exists) {
        return res.status(400).json({ error: 'Selected active team member does not exist.' });
      }
    }

    let passcodeHash = existingSettings.passcode_hash;
    let passcodeVersion = existingSettings.passcode_version || 1;
    let issuedToken = null;

    if (newPasscode) {
      passcodeHash = hashPasscode(newPasscode);
      passcodeVersion += 1;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE settings SET
        company_name = ?, email = ?, phone = ?, currency = ?,
        notifications_enabled = ?, passcode_enabled = ?, passcode_hash = ?,
        passcode_version = ?, active_member_id = ?, updated_at = ?
       WHERE id = 1`
    ).run(
      companyName,
      email,
      phone,
      currency,
      notificationsEnabled ? 1 : 0,
      passcodeEnabled ? 1 : 0,
      passcodeHash,
      passcodeVersion,
      activeMemberId,
      now
    );

    if (passcodeEnabled && (newPasscode || !existingSettings.passcode_enabled)) {
      const secret = ensureSessionSecret(db);
      issuedToken = createSessionToken(secret, passcodeVersion);
      res.cookie('leadflow_ws', issuedToken, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
    } else if (!passcodeEnabled && existingSettings.passcode_enabled) {
      res.clearCookie('leadflow_ws', { path: '/' });
    }

    return res.json({
      ok: true,
      token: issuedToken,
      workspace: buildWorkspacePayload(db),
    });
  });

  app.patch('/api/workspace/active-member', (req, res) => {
    const rawId = req.body?.activeMemberId;
    let activeMemberId = null;
    if (rawId !== null && rawId !== undefined && rawId !== '') {
      const parsed = Number(rawId);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        return res.status(400).json({ error: 'Invalid active team member.' });
      }
      const exists = db.prepare('SELECT id FROM team_members WHERE id = ?').get(parsed);
      if (!exists) {
        return res.status(400).json({ error: 'Selected active team member does not exist.' });
      }
      activeMemberId = parsed;
    }

    db.prepare('UPDATE settings SET active_member_id = ? WHERE id = 1').run(activeMemberId);
    return res.json({ ok: true, workspace: buildWorkspacePayload(db) });
  });

  app.post('/api/workspace/notifications/read', (_req, res) => {
    db.prepare('UPDATE activities SET read = 1 WHERE read = 0').run();
    const current = buildWorkspacePayload(db);
    const activeOverdueKeys = current.notifications.items
      .filter((item) => item.type === 'overdue' && item.overdueKey)
      .map((item) => item.overdueKey);

    const existingKeys = new Set(getAcknowledgedOverdueKeys(db));
    const currentKeySet = new Set(activeOverdueKeys);
    const merged = [...new Set([...Array.from(existingKeys).filter((k) => currentKeySet.has(k)), ...activeOverdueKeys])];

    db.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').run(
      'acknowledged_overdue_keys',
      JSON.stringify(merged)
    );

    res.json({ ok: true, workspace: buildWorkspacePayload(db) });
  });

  app.post('/api/workspace/reset-sample', (_req, res) => {
    seedDatabase(db, { forceReset: true });
    res.clearCookie('leadflow_ws', { path: '/' });
    res.json({ ok: true, workspace: buildWorkspacePayload(db) });
  });

  app.get('/api/workspace/export', (_req, res) => {
    const payload = buildWorkspacePayload(db);
    const subscribers = db
      .prepare('SELECT email, created_at as createdAt FROM newsletter_subscribers ORDER BY id DESC')
      .all();
    res.json({
      exportedAt: new Date().toISOString(),
      ...payload,
      newsletterSubscribers: subscribers,
    });
  });

  // Legacy path convenience redirect
  app.get('/admin.html', (_req, res) => {
    res.redirect(301, '/workspace');
  });

  if (typeof setupFrontend === 'function') {
    setupFrontend(app);
  }

  // Production static SPA fallback when built `dist/` exists
  const resolvedStaticDir = staticDir ? path.resolve(staticDir) : null;
  if (resolvedStaticDir && fs.existsSync(resolvedStaticDir)) {
    app.use(express.static(resolvedStaticDir));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api/')) {
        return res.sendFile(path.join(resolvedStaticDir, 'index.html'));
      }
      return next();
    });
  }

  // Fallback 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err, _req, res, _next) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  app.locals.db = db;
  app.close = () => db.close();

  return app;
}
