import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function toLocalDateISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysDateISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateISO(d);
}

function hoursAgoISO(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysAgoISO(days) {
  return new Date(Date.now() - days * 86400 * 1000).toISOString();
}

export function openDatabase(dbPath = path.resolve('data/leadflow.db')) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      company_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      notifications_enabled INTEGER NOT NULL DEFAULT 1,
      passcode_enabled INTEGER NOT NULL DEFAULT 0,
      passcode_hash TEXT,
      passcode_version INTEGER NOT NULL DEFAULT 1,
      active_member_id INTEGER,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS team_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      company TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'New',
      value REAL NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT 'Manual',
      owner_id INTEGER REFERENCES team_members(id) ON DELETE SET NULL,
      follow_up_date TEXT,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      converted_at TEXT
    );

    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER REFERENCES leads(id) ON DELETE SET NULL,
      member_id INTEGER REFERENCES team_members(id) ON DELETE SET NULL,
      text TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'lead',
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );
  `);

  ensureSessionSecret(db);
  seedDatabase(db, { forceReset: false });
  return db;
}

export function ensureSessionSecret(db) {
  const existing = db
    .prepare('SELECT value FROM meta WHERE key = ?')
    .get('session_secret');
  if (existing?.value) {
    return existing.value;
  }
  const secret = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').run(
    'session_secret',
    secret
  );
  return secret;
}

export function seedDatabase(db, { forceReset = false } = {}) {
  const seededFlag = db
    .prepare('SELECT value FROM meta WHERE key = ?')
    .get('seeded');

  if (!forceReset && seededFlag?.value === '1') {
    return;
  }

  db.exec('BEGIN');
  try {
    if (forceReset) {
      db.exec(`
        DELETE FROM activities;
        DELETE FROM leads;
        DELETE FROM team_members;
        DELETE FROM settings;
        DELETE FROM meta WHERE key = 'acknowledged_overdue_keys';
        DELETE FROM sqlite_sequence WHERE name IN ('activities', 'leads', 'team_members');
      `);
    }

    const now = new Date().toISOString();

    const memberStmt = db.prepare(`
      INSERT INTO team_members (name, email, role, phone, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const members = [
      ['Alex Rivera', 'alex@leadflow.app', 'Sales Manager', '+1 (555) 201-4410'],
      ['Ananya Sharma', 'ananya@leadflow.app', 'Account Executive', '+1 (555) 201-4422'],
      ['Maya Lin', 'maya@leadflow.app', 'Sales Rep', '+1 (555) 201-4435'],
      ['Samir Patel', 'samir@leadflow.app', 'Sales Rep', '+1 (555) 201-4448'],
    ];

    const memberIds = [];
    for (const [name, email, role, phone] of members) {
      const info = memberStmt.run(name, email, role, phone, daysAgoISO(30), now);
      memberIds.push(Number(info.lastInsertRowid));
    }

    db.prepare(`
      INSERT INTO settings (
        id, company_name, email, phone, currency,
        notifications_enabled, passcode_enabled, passcode_hash, passcode_version,
        active_member_id, updated_at
      ) VALUES (1, ?, ?, ?, ?, 1, 0, NULL, 1, ?, ?)
    `).run(
      'LeadFlow Studio',
      'hello@leadflow.app',
      '+1 (555) 248-8100',
      'USD',
      memberIds[0],
      now
    );

    const leadStmt = db.prepare(`
      INSERT INTO leads (
        name, email, company, phone, status, value, source,
        owner_id, follow_up_date, notes, created_at, updated_at, converted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedLeads = [
      [
        'Priya Nair',
        'priya@brightcraft.co',
        'BrightCraft Goods',
        '+1 (555) 340-1920',
        'Qualified',
        14500,
        'Website Demo',
        memberIds[1],
        addDaysDateISO(-2),
        'Requested multi-user inventory sync walkthrough. Waiting on revised quote approval.',
        daysAgoISO(12),
        daysAgoISO(6),
        null,
      ],
      [
        'Marcus Vance',
        'marcus@oakridgebakery.com',
        'Oakridge Wholesale',
        '+1 (555) 482-7712',
        'Contacted',
        6800,
        'Referral',
        memberIds[2],
        addDaysDateISO(-1),
        'Spoke on Tuesday; needs Q2 delivery schedule and wholesale pricing sheet.',
        daysAgoISO(9),
        daysAgoISO(4),
        null,
      ],
      [
        'Elena Rostova',
        'elena@harbordesign.studio',
        'Harbor Design Studio',
        '+1 (555) 614-9032',
        'Qualified',
        18200,
        'LinkedIn',
        memberIds[0],
        addDaysDateISO(0),
        'High-priority studio retainer. Send final scope of work before 4 PM.',
        daysAgoISO(6),
        daysAgoISO(1),
        null,
      ],
      [
        'David Okafor',
        'david@greenlinefreight.com',
        'Greenline Freight',
        '+1 (555) 790-3345',
        'New',
        9400,
        'Website Contact',
        null,
        null,
        'Submitted inquiry via website for a 6-person regional dispatch team.',
        hoursAgoISO(3),
        hoursAgoISO(3),
        null,
      ],
      [
        'Claire Bennett',
        'claire@vervewellness.co',
        'Verve Wellness',
        '+1 (555) 529-1180',
        'Converted',
        12000,
        'Referral',
        memberIds[1],
        null,
        'Signed annual workspace agreement. Kickoff call completed.',
        daysAgoISO(16),
        daysAgoISO(2),
        daysAgoISO(2),
      ],
      [
        'Rohan Mehta',
        'rohan@kinetixparts.io',
        'Kinetix Parts',
        '+1 (555) 812-6604',
        'Converted',
        8500,
        'Website Demo',
        memberIds[0],
        null,
        'Migrated 180 contacts from spreadsheets into LeadFlow.',
        daysAgoISO(14),
        daysAgoISO(5),
        daysAgoISO(5),
      ],
      [
        'Hannah Brooks',
        'hannah@sunridgecoffee.com',
        'Sunridge Roasters',
        '+1 (555) 903-2241',
        'Contacted',
        11200,
        'Cold Outreach',
        memberIds[3],
        null,
        'Intro call went well; evaluating budget for next quarter.',
        daysAgoISO(11),
        daysAgoISO(8),
        null,
      ],
      [
        'Lucas Meyer',
        'lucas@northbayprint.com',
        'Northbay Print',
        '+1 (555) 298-4519',
        'Lost',
        4200,
        'LinkedIn',
        memberIds[2],
        null,
        'Postponed CRM switch until autumn inventory audit.',
        daysAgoISO(18),
        daysAgoISO(10),
        null,
      ],
    ];

    const leadIds = [];
    for (const row of seedLeads) {
      const info = leadStmt.run(...row);
      leadIds.push(Number(info.lastInsertRowid));
    }

    const actStmt = db.prepare(`
      INSERT INTO activities (lead_id, member_id, text, type, read, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const seedActivities = [
      [leadIds[3], null, 'New website inquiry from David Okafor (Greenline Freight)', 'inquiry', 0, hoursAgoISO(3)],
      [leadIds[2], memberIds[0], 'Alex Rivera moved Elena Rostova to Qualified', 'status', 0, hoursAgoISO(20)],
      [leadIds[4], memberIds[1], 'Ananya Sharma closed Verve Wellness ($12,000)', 'conversion', 1, daysAgoISO(2)],
      [leadIds[5], memberIds[0], 'Alex Rivera closed Kinetix Parts ($8,500)', 'conversion', 1, daysAgoISO(5)],
      [leadIds[0], memberIds[1], 'Ananya Sharma updated notes for BrightCraft Goods', 'note', 1, daysAgoISO(6)],
    ];

    for (const row of seedActivities) {
      actStmt.run(...row);
    }

    db.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').run(
      'seeded',
      '1'
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function mapLeadRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    company: row.company,
    phone: row.phone || '',
    status: row.status,
    value: Number(row.value) || 0,
    source: row.source || 'Manual',
    ownerId: row.owner_id ?? null,
    followUpDate: row.follow_up_date || null,
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    convertedAt: row.converted_at || null,
  };
}

export function mapTeamRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapSettingsRow(row) {
  if (!row) return null;
  return {
    companyName: row.company_name,
    email: row.email,
    phone: row.phone,
    currency: row.currency,
    notificationsEnabled: Boolean(row.notifications_enabled),
    passcodeEnabled: Boolean(row.passcode_enabled),
    hasPasscode: Boolean(row.passcode_hash),
    activeMemberId: row.active_member_id ?? null,
    updatedAt: row.updated_at,
  };
}

export function mapActivityRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    leadId: row.lead_id ?? null,
    memberId: row.member_id ?? null,
    text: row.text,
    type: row.type,
    read: Boolean(row.read),
    createdAt: row.created_at,
  };
}
