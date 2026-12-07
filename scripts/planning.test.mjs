import test from 'node:test';
import assert from 'node:assert/strict';
import { handlePlanning, handleWebsiteQuestion } from '../functions/api/planning.js';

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
  const hash = '8'.repeat(56);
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
  const response = await handlePlanning(request('/planning/set-password/', { token: '8'.repeat(56), type: 'signup', password: value, confirm: value }), env, async (url, options) => {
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

test('a public question is delivered to Supabase with a private rate bucket', async () => {
  const values = { id, email: ' Visitor@example.test ', question: ' Can I sell as-is? ' };
  const path = '/api/website-questions';
  const headers = { 'CF-Connecting-IP': '203.0.113.12' };
  const submitted = request(path, values, headers);
  const response = await handleWebsiteQuestion(submitted, env, async (url, options) => {
    assert.equal(url.pathname, '/rest/v1/rpc/submit_website_question');
    assert.equal(options.headers.apikey, env.SUPABASE_SECRET_KEY);
    const { question_id, reply_email, message, request_bucket } = JSON.parse(options.body);
    assert.deepEqual([question_id, reply_email, message], [id, 'visitor@example.test', 'Can I sell as-is?']);
    assert.match(request_bucket, /^[0-9a-f]{64}$/);
    return Response.json('saved');
  });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { sent: true });
  for (const invalid of [
    request(path, values, { ...headers, Origin: 'https://example.test' }),
    request(path, { ...values, question: '😀'.repeat(1200) }, headers),
    request(path, { ...values, website: 'spam' }, headers)
  ]) {
    assert.equal((await handleWebsiteQuestion(invalid, env, () => assert.fail('Invalid submission reached Supabase'))).status, 400);
  }
  const limited = await handleWebsiteQuestion(request(path, values, headers), env, () => Response.json('limited'));
  assert.equal(limited.status, 429);
  const unavailable = await handleWebsiteQuestion(request(path, values, headers), env, () => new Response(null, { status: 500 }));
  assert.equal(unavailable.status, 503);
});

test('only the authenticated Planning owner can see website questions, rendered as plain text', async () => {
  const path = '/planning/questions/';
  const denied = await handlePlanning(request(path), env, () => assert.fail('Public request reached Supabase'));
  assert.equal(denied.status, 303);
  const questions = await handlePlanning(request(path, null, { Cookie: cookie('password') }), env, async (url, options) => {
    if (url.pathname === '/auth/v1/user') return Response.json(user);
    assert.equal(url.pathname, '/rest/v1/website_questions');
    assert.equal(options.headers.Authorization, 'Bearer ' + token('password'));
    assert.notEqual(options.headers.apikey, env.SUPABASE_SECRET_KEY);
    return Response.json([{ email: 'visitor@example.test', question: '<b>Sell as-is?</b>', created_at: '2026-12-07T23:10:00Z' }]);
  });
  assert.equal(questions.status, 200);
  const html = await questions.text();
  assert.match(html, /mailto:visitor@example\.test/);
  assert.match(html, /&lt;b&gt;Sell as-is\?&lt;\/b&gt;/);
  assert.doesNotMatch(html, /<b>Sell as-is/);
});
