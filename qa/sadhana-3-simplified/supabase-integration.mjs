import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { request } from '@playwright/test';

const origin = 'http://127.0.0.1:3000';
const mailbox = 'http://127.0.0.1:54324';
const password = 'Sadhana-only-runner-account-42';
const privateNote = 'Private test reflection';

assert.equal(process.env.SADHANA_ORIGIN, origin);
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, 'http://127.0.0.1:54321');

async function json(response, status = 200) {
  assert.equal(response.status(), status, new URL(response.url()).pathname);
  return response.json();
}

async function verificationUrl(email) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const response = await fetch(mailbox + '/api/v1/messages');
    assert.ok(response.ok, 'The local mail service must be reachable');
    const { messages } = await response.json();
    const message = messages.find(item => item.To.some(to => to.Address === email));
    if (message) {
      const result = await fetch(mailbox + '/api/v1/message/' + message.ID);
      assert.ok(result.ok);
      const { HTML } = await result.json();
      const href = HTML.match(/href="([^"]+\/auth\/v1\/verify\?[^"]+)"/i)?.[1];
      assert.ok(href, 'Signup email must contain an Auth verification link');
      const url = new URL(href.replaceAll('&amp;', '&'));
      assert.equal(url.origin, process.env.NEXT_PUBLIC_SUPABASE_URL);
      return url.href;
    }
    await wait(500);
  }
  assert.fail('No local signup confirmation email arrived');
}

const contexts = [];
async function session() {
  const client = await request.newContext({ baseURL: origin, extraHTTPHeaders: { Origin: origin } });
  contexts.push(client);
  return client;
}

async function register(email, name) {
  const client = await session();
  const registration = await json(await client.post('/api/auth', {
    data: { action: 'register', email, password, name },
  }));
  assert.equal(registration.authenticated, false);
  assert.equal((await client.get('/api/workspace')).status(), 401);
  const verification = await client.get(await verificationUrl(email), { maxRedirects: 0 });
  const callbackUrl = new URL(verification.headers().location);
  assert.equal(callbackUrl.origin, origin);
  assert.equal(callbackUrl.pathname, '/auth/callback');
  const callback = await client.get(callbackUrl.href, { maxRedirects: 0 });
  assert.equal(callback.headers().location, origin + '/#onboarding');
  const { user } = await json(await client.get('/api/auth'));
  assert.equal(user?.email, email);
  return { client, user };
}

async function sync(client, key, value) {
  const result = await json(await client.post('/api/workspace', { data: { key, value, revision: 0 } }));
  assert.equal(result.revision, 1);
}

async function connected(client, action, args = {}, status = 200) {
  return json(await client.post('/api/connected', { data: { action, args } }), status);
}

try {
  const memberEmail = 'member@sadhana.example';
  const member = await register(memberEmail, 'Release Test Member');
  const admin = await register('admin@sadhana.example', 'Release Test Admin');
  assert.match(admin.user.id, /^[a-f0-9-]{36}$/i);
  execFileSync('npx', ['--yes', 'supabase@3.7.0', 'db', 'query',
    "insert into public.sadhana_roles(user_id, role, display_name) values ('" +
    admin.user.id + "', 'admin', 'Release Test Admin')"], { encoding: 'utf8' });
  console.log('Real Auth sent verification email, verified PKCE callback and opened onboarding.');

  const day = new Date().toISOString().slice(0, 10);
  await sync(member.client, 'prefs:main', { zone: 'UTC', mode: 'simple' });
  await sync(member.client, 'day:' + day, { arati: 'Attended', reading: 12, notes: privateNote });
  await sync(member.client, 'round:ci-round', { date: day, count: 3, period: 'Morning' });

  const second = await session();
  const login = await json(await second.post('/api/auth', { data: { action: 'login', email: memberEmail, password } }));
  assert.equal(login.authenticated, true);
  const { documents } = await json(await second.get('/api/workspace'));
  assert.equal(documents.find(document => document.key === 'day:' + day)?.value.arati, 'Attended');
  assert.equal(documents.find(document => document.key === 'round:ci-round')?.value.count, 3);
  assert.deepEqual((await json(await admin.client.get('/api/workspace'))).documents, []);
  await connected(second, 'admin-practice-report', { id: member.user.id }, 403);
  console.log('Separate sessions synced the same records. The second account could not read the workspace.');

  for (const days of [7, 30]) {
    const report = await connected(admin.client, 'admin-practice-report', { id: member.user.id, days });
    assert.equal(report.rows.length, days);
    const entry = report.rows.find(row => row.date === day);
    assert.equal(entry?.aratiStatus, 'Attended');
    assert.equal(entry.count, 3);
    assert.equal(entry.reading, 12);
    assert.ok(!JSON.stringify(report).includes(privateNote));
  }
  console.log('Admin reports included generic attendance in both ranges and withheld private notes.');
} finally {
  await Promise.all(contexts.map(client => client.dispose()));
}
