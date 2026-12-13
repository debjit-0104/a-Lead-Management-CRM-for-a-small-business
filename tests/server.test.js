import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApp } from '../server/app.js';

function startTestServer(dbPath = ':memory:') {
  const app = createApp({ dbPath });
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () =>
          new Promise((done) => {
            server.close(() => {
              app.close();
              done();
            });
          }),
      });
    });
  });
}

test('seeded bootstrap computes converted revenue properly and preserves notes', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/workspace/bootstrap`);
    assert.equal(res.status, 200);
    const data = await res.json();

    assert.equal(data.settings.currency, 'USD');
    assert.equal(data.settings.passcodeEnabled, false);
    assert.equal('passcodeHash' in data.settings, false);
    assert.equal('passcode_hash' in data.settings, false);

    assert.equal(data.leads.length, 8);
    assert.equal(data.teamMembers.length, 4);
    // Only Converted leads: 12000 + 8500 = 20500
    assert.equal(data.analytics.summary.wonRevenue, 20500);
    assert.equal(data.analytics.summary.openPipelineValue, 60100);
    assert.ok(data.insights.some((i) => i.id === 'overdue-followups'));
  } finally {
    await srv.close();
  }
});

test('public contact, demo, and newsletter endpoints persist into CRM safely', async () => {
  const srv = await startTestServer();
  try {
    const demoRes = await fetch(`${srv.baseUrl}/api/public/demo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Taylor Brooks',
        email: 'taylor@northwood.co',
        company: 'Northwood Bakery',
        date: '2026-12-15',
      }),
    });
    assert.equal(demoRes.status, 201);

    const contactRes = await fetch(`${srv.baseUrl}/api/public/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Samira Ali',
        email: 'samira@craftline.io',
        company: 'Craftline Studio',
        plan: 'Team Cloud',
        message: 'Looking for 4 seats in INR.',
      }),
    });
    assert.equal(contactRes.status, 201);

    const news1 = await fetch(`${srv.baseUrl}/api/public/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'reader@example.com' }),
    });
    assert.equal(news1.status, 201);

    const newsDup = await fetch(`${srv.baseUrl}/api/public/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'reader@example.com' }),
    });
    assert.equal(newsDup.status, 200);
    const dupBody = await newsDup.json();
    assert.equal(dupBody.alreadySubscribed, true);

    const wsRes = await fetch(`${srv.baseUrl}/api/workspace/bootstrap`);
    const ws = await wsRes.json();
    const taylor = ws.leads.find((l) => l.email === 'taylor@northwood.co');
    const samira = ws.leads.find((l) => l.email === 'samira@craftline.io');
    assert.ok(taylor);
    assert.equal(taylor.source, 'Website Demo');
    assert.equal(taylor.followUpDate, '2026-12-15');
    assert.ok(samira);
    assert.match(samira.notes, /Team Cloud/);
    assert.match(samira.notes, /Looking for 4 seats/);
  } finally {
    await srv.close();
  }
});

test('lead validation rejects negative values and preserves notes on edit', async () => {
  const srv = await startTestServer();
  try {
    const badRes = await fetch(`${srv.baseUrl}/api/workspace/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Neg Value',
        email: 'neg@test.com',
        company: 'TestCo',
        status: 'New',
        value: -500,
      }),
    });
    assert.equal(badRes.status, 400);

    const createRes = await fetch(`${srv.baseUrl}/api/workspace/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Morgan Shaw',
        email: 'morgan@shaw.co',
        company: 'Shaw Logistics',
        status: 'Qualified',
        value: 7500,
        notes: 'Initial note kept safe',
      }),
    });
    assert.equal(createRes.status, 201);
    const { lead } = await createRes.json();
    assert.equal(lead.notes, 'Initial note kept safe');

    const editRes = await fetch(`${srv.baseUrl}/api/workspace/leads/${lead.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Morgan Shaw',
        email: 'morgan@shaw.co',
        company: 'Shaw Logistics',
        status: 'Converted',
        value: 7500,
        notes: 'Initial note kept safe + signed contract',
      }),
    });
    assert.equal(editRes.status, 200);
    const edited = await editRes.json();
    assert.equal(edited.lead.notes, 'Initial note kept safe + signed contract');
    assert.ok(edited.lead.convertedAt);
    assert.equal(edited.workspace.analytics.summary.wonRevenue, 20500 + 7500);
  } finally {
    await srv.close();
  }
});

test('team edit updates in place without duplicating and delete unassigns leads', async () => {
  const srv = await startTestServer();
  try {
    const init = await (await fetch(`${srv.baseUrl}/api/workspace/bootstrap`)).json();
    const targetMember = init.teamMembers[1];
    const initialCount = init.teamMembers.length;

    const editRes = await fetch(`${srv.baseUrl}/api/workspace/team/${targetMember.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ananya S. Updated',
        email: targetMember.email,
        role: 'Sales Manager',
        phone: '+1 555-9999',
      }),
    });
    assert.equal(editRes.status, 200);
    const edited = await editRes.json();
    assert.equal(edited.workspace.teamMembers.length, initialCount);
    assert.equal(edited.member.name, 'Ananya S. Updated');

    const delRes = await fetch(`${srv.baseUrl}/api/workspace/team/${targetMember.id}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
    const afterDel = await delRes.json();
    assert.equal(afterDel.workspace.teamMembers.length, initialCount - 1);
    assert.ok(afterDel.workspace.leads.every((l) => l.ownerId !== targetMember.id));
  } finally {
    await srv.close();
  }
});

test('optional passcode lock enforces workspace access while keeping public intake open', async () => {
  const srv = await startTestServer();
  try {
    // Cannot enable lock without setting a passcode first
    const invalidLockRes = await fetch(`${srv.baseUrl}/api/workspace/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName: 'LeadFlow Studio',
        email: 'hello@leadflow.app',
        phone: '+1 555-0000',
        currency: 'INR',
        notificationsEnabled: true,
        passcodeEnabled: true,
      }),
    });
    assert.equal(invalidLockRes.status, 400);

    // Enable lock with valid passcode
    const enableRes = await fetch(`${srv.baseUrl}/api/workspace/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName: 'LeadFlow Studio',
        email: 'hello@leadflow.app',
        phone: '+1 555-0000',
        currency: 'INR',
        notificationsEnabled: true,
        passcodeEnabled: true,
        passcode: '4820',
      }),
    });
    assert.equal(enableRes.status, 200);

    // Unauthenticated workspace request is now blocked
    const blockedRes = await fetch(`${srv.baseUrl}/api/workspace/bootstrap`);
    assert.equal(blockedRes.status, 401);

    // Public intake remains open
    const publicRes = await fetch(`${srv.baseUrl}/api/public/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Public Visitor',
        email: 'visitor@company.com',
        company: 'Visitor Co',
        message: 'Hello!',
      }),
    });
    assert.equal(publicRes.status, 201);

    // Wrong passcode rejected
    const wrongUnlock = await fetch(`${srv.baseUrl}/api/workspace/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: '0000' }),
    });
    assert.equal(wrongUnlock.status, 401);

    // Correct passcode grants token
    const goodUnlock = await fetch(`${srv.baseUrl}/api/workspace/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: '4820' }),
    });
    assert.equal(goodUnlock.status, 200);
    const { token } = await goodUnlock.json();
    assert.ok(token);

    const unlockedRes = await fetch(`${srv.baseUrl}/api/workspace/bootstrap`, {
      headers: { 'x-workspace-token': token },
    });
    assert.equal(unlockedRes.status, 200);
    const unlockedData = await unlockedRes.json();
    assert.equal(unlockedData.settings.currency, 'INR');
  } finally {
    await srv.close();
  }
});

test('deleting all leads persists empty state across server restarts', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'leadflow-test-'));
  const dbFile = path.join(tmpDir, 'test.db');

  const srv1 = await startTestServer(dbFile);
  try {
    const ws = await (await fetch(`${srv1.baseUrl}/api/workspace/bootstrap`)).json();
    for (const lead of ws.leads) {
      const del = await fetch(`${srv1.baseUrl}/api/workspace/leads/${lead.id}`, {
        method: 'DELETE',
      });
      assert.equal(del.status, 200);
    }
  } finally {
    await srv1.close();
  }

  // Reopen same file DB — should remain empty (not re-seed)
  const srv2 = await startTestServer(dbFile);
  try {
    const ws2 = await (await fetch(`${srv2.baseUrl}/api/workspace/bootstrap`)).json();
    assert.equal(ws2.leads.length, 0);

    // Explicit reset restores sample data
    const resetRes = await fetch(`${srv2.baseUrl}/api/workspace/reset-sample`, {
      method: 'POST',
    });
    assert.equal(resetRes.status, 200);
    const resetData = await resetRes.json();
    assert.equal(resetData.workspace.leads.length, 8);
  } finally {
    await srv2.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('mark notifications read clears overdue and activity unread badges and active-member switches cleanly', async () => {
  const srv = await startTestServer();
  try {
    const boot = await (await fetch(`${srv.baseUrl}/api/workspace/bootstrap`)).json();
    assert.ok(boot.notifications.unreadCount > 0);
    const initialUpdatedAt = boot.settings.updatedAt;

    // Switch active member via dedicated endpoint without altering settings.updatedAt
    const targetId = boot.teamMembers[2].id;
    const switchRes = await fetch(`${srv.baseUrl}/api/workspace/active-member`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activeMemberId: targetId }),
    });
    assert.equal(switchRes.status, 200);
    const switched = await switchRes.json();
    assert.equal(switched.workspace.settings.activeMemberId, targetId);
    assert.equal(switched.workspace.settings.updatedAt, initialUpdatedAt);

    // Mark all notifications read -> unreadCount drops to 0 (including overdue follow-up alerts)
    const readRes = await fetch(`${srv.baseUrl}/api/workspace/notifications/read`, {
      method: 'POST',
    });
    assert.equal(readRes.status, 200);
    const readPayload = await readRes.json();
    assert.equal(readPayload.workspace.notifications.unreadCount, 0);

    // Changing a lead follow-up date to a different overdue date raises a fresh alert
    const leadToUpdate = readPayload.workspace.leads[0];
    const patchRes = await fetch(`${srv.baseUrl}/api/workspace/leads/${leadToUpdate.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Qualified', followUpDate: '2020-01-15' }),
    });
    assert.equal(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.ok(patched.workspace.notifications.unreadCount >= 1);

    // Public summary reflects currency updates
    await fetch(`${srv.baseUrl}/api/workspace/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName: 'LeadFlow Studio',
        email: 'hello@leadflow.app',
        phone: '+1 555-0000',
        currency: 'EUR',
        notificationsEnabled: true,
        passcodeEnabled: false,
      }),
    });
    const summaryRes = await (await fetch(`${srv.baseUrl}/api/public/summary`)).json();
    assert.equal(summaryRes.defaultCurrency, 'EUR');
  } finally {
    await srv.close();
  }
});
