import assert from 'node:assert/strict';
import test from 'node:test';
import { computeWorkspaceAnalytics } from '../server/insights.js';
import {
  buildLeadsCsv,
  escapeCsvCell,
  formatCurrency,
  getFollowUpStatus,
  toLocalDateISO,
} from '../src/lib/format.js';

test('formatCurrency supports USD, INR, and EUR cleanly', () => {
  assert.equal(formatCurrency(12500, 'USD'), '$12,500');
  assert.equal(formatCurrency(125000, 'INR'), '₹1,25,000');
  assert.equal(formatCurrency(12500, 'EUR'), '€12,500');
  assert.equal(formatCurrency(0, 'USD'), '$0');
  assert.equal(formatCurrency(null, 'USD'), '$0');
});

test('escapeCsvCell defends against CSV formula injection and quotes', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('+cmd'), "'+cmd");
  assert.equal(escapeCsvCell('Hello, "World"'), '"Hello, ""World"""');
  assert.equal(escapeCsvCell('Plain text'), 'Plain text');
});

test('buildLeadsCsv includes notes, owner name, and currency', () => {
  const csv = buildLeadsCsv(
    [
      {
        id: 1,
        name: 'Priya Nair',
        email: 'priya@example.com',
        company: 'BrightCraft, Inc.',
        phone: '555-1234',
        status: 'Qualified',
        value: 14500,
        source: 'Website Demo',
        ownerId: 2,
        followUpDate: '2026-12-01',
        notes: 'Needs quote',
        createdAt: '2026-11-20T00:00:00.000Z',
      },
    ],
    [{ id: 2, name: 'Ananya Sharma' }],
    'USD'
  );

  assert.match(csv, /^Name,Email,Company/);
  assert.match(csv, /"BrightCraft, Inc\."/);
  assert.match(csv, /Ananya Sharma/);
  assert.match(csv, /Needs quote/);
});

test('getFollowUpStatus flags overdue, today, upcoming, and ignores closed deals', () => {
  const now = new Date(2026, 10, 30, 10, 0, 0); // 2026-11-30
  assert.equal(toLocalDateISO(now), '2026-11-30');
  assert.equal(getFollowUpStatus('2026-11-28', 'Qualified', now).kind, 'overdue');
  assert.equal(getFollowUpStatus('2026-11-30', 'Contacted', now).kind, 'today');
  assert.equal(getFollowUpStatus('2026-12-02', 'New', now).kind, 'upcoming');
  assert.equal(getFollowUpStatus('2026-11-28', 'Converted', now), null);
  assert.equal(getFollowUpStatus('2026-11-28', 'Lost', now), null);
});

test('computeWorkspaceAnalytics separates wonRevenue from openPipelineValue and generates smart insights', () => {
  const now = new Date(2026, 10, 30, 12, 0, 0);
  const leads = [
    {
      id: 1,
      name: 'Overdue Lead',
      company: 'Acme Co',
      status: 'Qualified',
      value: 9000,
      source: 'Referral',
      ownerId: 1,
      followUpDate: '2026-11-25',
      createdAt: '2026-11-15T00:00:00.000Z',
      updatedAt: '2026-11-20T00:00:00.000Z',
    },
    {
      id: 2,
      name: 'Unassigned Web Lead',
      company: 'Beta LLC',
      status: 'New',
      value: 4000,
      source: 'Website Demo',
      ownerId: null,
      followUpDate: '2026-11-30',
      createdAt: '2026-11-29T00:00:00.000Z',
      updatedAt: '2026-11-29T00:00:00.000Z',
    },
    {
      id: 3,
      name: 'Won Client',
      company: 'Gamma Studio',
      status: 'Converted',
      value: 15000,
      source: 'Referral',
      ownerId: 1,
      followUpDate: null,
      createdAt: '2026-11-10T00:00:00.000Z',
      updatedAt: '2026-11-28T00:00:00.000Z',
    },
  ];
  const members = [{ id: 1, name: 'Alex Rivera', role: 'Manager', email: 'a@b.com' }];

  const result = computeWorkspaceAnalytics(leads, members, [], now);

  assert.equal(result.summary.wonRevenue, 15000);
  assert.equal(result.summary.openPipelineValue, 13000);
  assert.equal(result.summary.overdueCount, 1);
  assert.equal(result.summary.dueTodayCount, 1);
  assert.equal(result.summary.unassignedCount, 1);
  assert.equal(result.summary.conversionRate, 33);

  // Monotonic funnel
  assert.deepEqual(
    result.funnel.map((s) => s.count),
    [3, 2, 2, 1]
  );

  const insightIds = result.insights.map((i) => i.id);
  assert.ok(insightIds.includes('overdue-followups'));
  assert.ok(insightIds.includes('due-today'));
  assert.ok(insightIds.includes('unassigned-leads'));
  assert.ok(insightIds.includes('top-channel'));
});

test('computeWorkspaceAnalytics handles 0 leads gracefully', () => {
  const result = computeWorkspaceAnalytics([], [], []);
  assert.equal(result.summary.totalLeads, 0);
  assert.equal(result.summary.wonRevenue, 0);
  assert.equal(result.summary.conversionRate, 0);
  assert.equal(result.insights[0].id, 'empty-pipeline');
});

test('overdue insights select genuinely oldest followUpDate regardless of lead updatedAt order', () => {
  const now = new Date(2026, 10, 30, 12, 0, 0);
  const leads = [
    {
      id: 1,
      name: 'Newer Overdue',
      company: 'Recent Co',
      status: 'Contacted',
      value: 5000,
      source: 'Referral',
      ownerId: 1,
      followUpDate: '2026-11-29',
      createdAt: '2026-11-20T00:00:00.000Z',
      updatedAt: '2026-11-29T10:00:00.000Z',
    },
    {
      id: 2,
      name: 'Older Overdue',
      company: 'Older Co',
      status: 'Qualified',
      value: 8000,
      source: 'Website Demo',
      ownerId: 1,
      followUpDate: '2026-11-24',
      createdAt: '2026-11-18T00:00:00.000Z',
      updatedAt: '2026-11-24T10:00:00.000Z',
    },
  ];
  const result = computeWorkspaceAnalytics(leads, [], [], now);
  const overdueInsight = result.insights.find((i) => i.id === 'overdue-followups');
  assert.ok(overdueInsight);
  assert.match(overdueInsight.description, /Older Overdue.*2026-11-24/);
});
