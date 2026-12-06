import test from 'node:test';
import assert from 'node:assert/strict';
import { handlePlanning } from '../functions/api/planning.js';

const origin = 'https://homebuyersco.com';
const owner = 'thehomebuyerscompany@gmail.com';
const env = { SUPABASE_SECRET_KEY: 'sb_secret_test', RESEND_API_KEY: 're_test', RESOURCE_FROM_EMAIL: 'Chris <guide@updates.homebuyersco.com>' };
const id = '12a751ce-b24d-4ec7-8600-dde39eb63913';
const token = (method) => 'header.' + Buffer.from(JSON.stringify({ amr: [{ method }] })).toString('base64url') + '.signature';
const user = { email: owner, email_confirmed_at: '2026-12-05', id, app_metadata: { planning_owner: true } };
const cookie = (method) => '__Host-homebuyers-planning=' + token(method);
const request = (path, values, overrides) => new Request(origin + path, values ? {
  method: 'POST', headers: { Origin: origin, ...overrides }, body: new URLSearchParams(values)
} : { headers: overrides });

test('serves a private login screen and denies lead content without a password session', async () => {
  const handler = () => assert.fail('Public requests should not query the database');
  const login = await handlePlanning(request('/planning'), env, handler);
  assert.equal(login.status, 200);
  assert.match(await login.text(), /Email me a password link/);
  assert.match(login.headers.get('Cache-Control'), /no-store/);
  assert.equal(login.headers.get('Referrer-Policy'), 'same-origin');
  assert.match(login.headers.get('X-Robots-Tag'), /noindex/);
  const blocked = await handlePlanning(request('/planning/leads/', null, { Cookie: cookie('otp') }), env, handler);
  assert.equal(blocked.status, 303);
  assert.equal(blocked.headers.get('Location'), '/planning/');
});

test('a different identity cannot gain a dashboard session', async () => {
  const result = await handlePlanning(request('/planning/leads/', null, { Cookie: cookie('password') }), env, async (url) => {
    assert.equal(url.pathname, '/auth/v1/user');
    return Response.json({ ...user, email: 'another@example.test' });
  });
  assert.equal(result.status, 303);
});

test('authenticated lead edits verify the live Dot deal before saving the planner overlay', async () => {
  const form = { stage: 'offer', owner_notes: 'Follow up soon.', next_action: 'Call' };
  const editUrl = '/planning/leads/' + id + '/';
  const values = await handlePlanning(request(editUrl, form, { Origin: 'https://example.test', Cookie: cookie('password') }), env, () => assert.fail('Cross-origin mutation'));
  assert.equal(values.status, 403);
  const response = await handlePlanning(request(editUrl, form, { Cookie: cookie('password') }), env, async (url, options) => {
    if (url.pathname === '/auth/v1/user') return Response.json(user);
    if (url.pathname === '/rest/v1/planning_dot_deals') {
      assert.equal(url.searchParams.get('id'), 'eq.' + id);
      assert.equal(options.headers.Authorization, 'Bearer ' + token('password'));
      return Response.json([{ id, source_ref: 'deals.example', title: 'Sample deal' }]);
    }
    assert.equal(url.pathname, '/rest/v1/planning_leads');
    assert.equal(url.searchParams.get('on_conflict'), 'source,source_ref');
    assert.match(options.headers.Prefer, /resolution=merge-duplicates/);
    assert.equal(options.headers.apikey, 'sb_secret_test');
    const edit = JSON.parse(options.body);
    assert.equal(edit.id, id);
    assert.equal(edit.source_ref, 'deals.example');
    assert.equal(edit.planner_stage, 'offer');
    assert.equal(edit.owner_notes, 'Follow up soon.');
    return Response.json([{ id }]);
  });
  assert.equal(response.headers.get('Location'), editUrl + '?saved=1');
});

test('older same-origin forms with an opaque Origin still submit, while cross-site forms are denied', async () => {
  const values = { email: 'other@example.test' };
  const path = '/planning/password-email/';
  const handler = () => assert.fail('No email should be sent for the test address');
  const sameOrigin = await handlePlanning(request(path, values, { Origin: 'null', 'Sec-Fetch-Site': 'same-origin' }), env, handler);
  assert.equal(sameOrigin.status, 200);
  assert.match(await sameOrigin.text(), /If this is the approved email address/);
  for (const headers of [{ Origin: 'null' }, { Origin: 'null', 'Sec-Fetch-Site': 'cross-site' }]) {
    const blocked = await handlePlanning(request(path, values, headers), env, handler);
    assert.equal(blocked.status, 403);
  }
});

test('password setup messages use only the approved recipient, with the token in the URL fragment', async () => {
  const path = '/planning/password-email/';
  let result = await handlePlanning(request(path, { email: 'other@example.test' }), env, () => assert.fail('Email for an unapproved account'));
  assert.equal(result.status, 200);
  const hash = '8'.repeat(64);
  result = await handlePlanning(request(path, { email: owner }), env, async (url, options) => {
    const endpoint = new URL(url);
    if (endpoint.pathname === '/rest/v1/rpc/claim_planning_setup_email') return Response.json(true);
    if (endpoint.pathname === '/auth/v1/admin/generate_link') {
      assert.deepEqual(JSON.parse(options.body).email, owner);
      return Response.json({ hashed_token: hash, verification_type: 'signup' });
    }
    const body = JSON.parse(options.body);
    assert.deepEqual(body.to, [owner]);
    assert.match(body.text, new RegExp('/planning/set-password/#token=' + hash));
    return Response.json({ id });
  });
  assert.equal(result.status, 200);
  assert.doesNotMatch(await result.text(), new RegExp(hash));
});

test('password reset never issues a dashboard cookie and binds the account after proof', async () => {
  const value = 'test-strong-password!';
  const calls = [];
  const response = await handlePlanning(request('/planning/set-password/', { token: '8'.repeat(64), type: 'signup', password: value, confirm: value }), env, async (url, options) => {
    calls.push(url.pathname);
    if (url.pathname === '/auth/v1/verify') return Response.json({ access_token: token('otp'), user });
    if (url.pathname === '/auth/v1/user') assert.equal(JSON.parse(options.body).password, value);
    if (url.pathname.startsWith('/auth/v1/admin/users/')) assert.deepEqual(JSON.parse(options.body), { app_metadata: { planning_owner: true } });
    return Response.json({});
  });
  assert.deepEqual(calls, ['/auth/v1/verify','/auth/v1/user','/auth/v1/logout','/auth/v1/admin/users/' + id]);
  assert.equal(response.headers.get('Location'), '/planning/?password=set');
  assert.match(response.headers.get('Set-Cookie'), /Max-Age=0/);
});
