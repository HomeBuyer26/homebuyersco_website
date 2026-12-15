import { createHmac } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { handleFacebookLeadWebhook, handleFacebookVmHeartbeat, handlePlanning, handleWebsiteQuestion } from '../functions/api/planning.js';
import { facebookEnrichment } from '../functions/api/planning-facebook-enrichment.js';
import { facebookInsight } from '../functions/api/planning-facebook-insights.js';
import { facebookLeadEdits } from '../functions/api/planning-facebook-workspace.js';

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


const facebookSecret = 'test-7!'; // Existing short secrets must still authenticate.
const facebookEnv = { ...env, ONE_STOP_SOCIAL_WEBHOOK_SECRET: facebookSecret };
const facebookSample = {
  post_url: 'https://m.facebook.com/groups/example/posts/123456/?mibextid=tracking&comment_id=654',
  post_text: 'Looking to sell my house as-is in Waco. Need to sell this week.',
  comment_text: 'Closing by Friday would be ideal.',
  market: 'Waco, TX'
};
const facebookRequest = (body, secret) => new Request(origin + '/api/one-stop-social', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secret },
  body: JSON.stringify(body)
});

test('Facebook webhook authenticates before writing, deduplicates and preserves the comment link', async () => {
  const reject = () => assert.fail('Invalid webhook attempted to write');
  assert.equal((await handleFacebookLeadWebhook(facebookRequest(facebookSample, 'incorrect'), facebookEnv, reject)).status, 401);
  assert.equal((await handleFacebookLeadWebhook(facebookRequest({ ...facebookSample, post_url: 'https://facebook.com.evil.test/groups/example/posts/123456/' }, facebookSecret), facebookEnv, reject)).status, 400);
  assert.equal((await handleFacebookLeadWebhook(facebookRequest({ ...facebookSample, post_url: 'https://www.facebook.com/l.php?u=https://evil.test' }, facebookSecret), facebookEnv, reject)).status, 400);

  let firstRef;
  for (const post_url of [facebookSample.post_url, 'https://www.facebook.com/groups/example/posts/123456?comment_id=654']) {
    const response = await handleFacebookLeadWebhook(facebookRequest({ ...facebookSample, post_url }, facebookSecret), facebookEnv, async (url, options) => {
      assert.equal(url.pathname, '/rest/v1/planning_facebook_leads');
      assert.equal(url.searchParams.get('on_conflict'), 'source_ref');
      assert.equal(options.headers.Prefer, 'resolution=ignore-duplicates,return=minimal');
      const body = JSON.parse(options.body);
      assert.match(body.source_ref, /^[a-f0-9]{64}$/);
      if (firstRef) assert.equal(body.source_ref, firstRef);
      firstRef = body.source_ref;
      assert.equal(body.post_url, 'https://www.facebook.com/groups/example/posts/123456?comment_id=654');
      assert.equal(body.temperature, 'hot');
      assert.equal(body.comment_text, facebookSample.comment_text);
      assert.equal(body.status, undefined);
      return new Response(null, { status: 201 });
    });
    assert.deepEqual(await response.json(), { accepted: true });
  }
});

test('Facebook queue requires the owner password session and escapes untrusted post content', async () => {
  const path = '/planning/facebook/';
  const rejected = await handlePlanning(request(path, null, { Cookie: cookie('otp') }), env, () => assert.fail('Invalid session queried Supabase'));
  assert.equal(rejected.status, 303);
  const authorized = await handlePlanning(request(path + '?temperature=hot', null, { Cookie: cookie('password') }), env, async (url, options) => {
    if (url.pathname === '/auth/v1/user') return Response.json(user);
    assert.equal(url.pathname, '/rest/v1/planning_facebook_leads');
    assert.equal(url.searchParams.get('temperature'), 'eq.hot');
    assert.equal(url.searchParams.get('status'), 'eq.new');
    assert.equal(options.headers.Authorization, 'Bearer ' + token('password'));
    return Response.json([{
      id, post_url: facebookSample.post_url, post_text: '<script>attack()</script>',
      comment_text: facebookSample.comment_text, status: 'new', temperature: 'hot',
      temperature_reason: 'A test reason', group_name: 'Waco sellers'
    }], { headers: { 'Content-Range': '0-0/1' } });
  });
  assert.equal(authorized.status, 200);
  assert.match(authorized.headers.get('Cache-Control'), /private, no-store/);
  const html = await authorized.text();
  assert.match(html, /&lt;script&gt;attack\(\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>attack\(\)/);
  assert.match(html, /Copy reply &amp; open post/);
  assert.match(html, /Closing by Friday would be ideal/);
  assert.match(html, /Open Facebook post/);
  assert.match(html, /Mark contacted/);
});

test('Facebook lead status saves with the owner token and rejects cross-origin updates', async () => {
  const path = '/planning/facebook/' + id + '/';
  const blocked = await handlePlanning(request(path, { status: 'contacted' }, { Origin: 'https://other.test', Cookie: cookie('password') }), env, () => assert.fail('Cross-origin mutation'));
  assert.equal(blocked.status, 403);
  const updated = await handlePlanning(request(path, { status: 'contacted' }, { Cookie: cookie('password') }), env, async (url, options) => {
    if (url.pathname === '/auth/v1/user') return Response.json(user);
    assert.equal(url.pathname, '/rest/v1/planning_facebook_leads');
    assert.equal(url.searchParams.get('id'), 'eq.' + id);
    assert.equal(options.method, 'PATCH');
    assert.equal(options.headers.Authorization, 'Bearer ' + token('password'));
    assert.equal(JSON.parse(options.body).status, 'contacted');
    return Response.json([{ id }]);
  });
  assert.equal(updated.status, 303);
  assert.equal(updated.headers.get('Location'), '/planning/facebook/?status=all&saved=1#facebook-' + id);
});


test('One Stop Social signed batches map vendor fields and reject tampering before writing', async () => {
  const item = {
    post_id: '1000_2222', group_name: 'Fictional Waco Sellers', author: 'Synthetic Test',
    text: 'I own a house in Waco and want to sell as-is this week.',
    url: 'https://www.facebook.com/groups/1000/posts/2222/',
    created_at: '2026-12-14T01:00:00.000Z', intent: 'promotion'
  };
  const batch = { event: 'scan_completed', scan_id: 'synthetic-only', leads: [
    item, { ...item, url: item.url + '?mibextid=tracking' },
    { ...item, url: 'https://example.invalid/groups/1000/posts/2211/' }
  ] };
  const raw = JSON.stringify(batch);
  const sign = (body) => createHmac('sha256', facebookSecret).update(body).digest('hex');
  const signed = (body, signature) => new Request(origin + '/api/one-stop-social', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Webhook-Signature': signature }, body
  });
  const reject = () => assert.fail('Invalid webhook attempted to write');
  assert.equal((await handleFacebookLeadWebhook(signed(raw + ' ', sign(raw)), facebookEnv, reject)).status, 401);
  assert.equal((await handleFacebookLeadWebhook(signed(raw, 'not-a-signature'), facebookEnv, reject)).status, 401);
  const empty = JSON.stringify({ event: 'scan_completed', leads: [] });
  assert.deepEqual(await (await handleFacebookLeadWebhook(signed(empty, sign(empty)), facebookEnv, reject)).json(), { accepted: true, received: 0 });
  let calls = 0;
  const response = await handleFacebookLeadWebhook(signed(raw, 'sha256=' + sign(raw)), facebookEnv, async (url, options) => {
    calls++;
    if (url.pathname === '/rest/v1/planning_facebook_scan_events') {
      const scan = JSON.parse(options.body);
      assert.match(scan.scan_id, /^[a-f0-9]{64}$/);
      assert.equal(scan.matches, 3);
      assert.equal(scan.valid_leads, 1);
      assert.equal(scan.reporting_groups, 1);
      return new Response(null, { status: 201 });
    }
    assert.equal(url.pathname, '/rest/v1/planning_facebook_leads');
    const [row, ...rest] = JSON.parse(options.body);
    assert.equal(rest.length, 0);
    assert.equal(row.author_name, item.author);
    assert.equal(row.group_name, item.group_name);
    assert.equal(row.post_text, item.text);
    assert.equal(row.post_url, item.url.replace(/\/$/, ''));
    assert.equal(row.posted_at, item.created_at);
    assert.equal(row.status, undefined);
    assert.equal(options.headers.Prefer, 'resolution=ignore-duplicates,return=minimal');
    return new Response(null, { status: 201 });
  });
  assert.equal(calls, 2);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { accepted: true, received: 1, skipped: 1 });
});

test('One Stop Social can preflight and deliver signed JSON from its Chrome extension', async () => {
  const extension = 'chrome-extension://nkjdoilemjalabebiilamikinbnkaddg';
  const endpoint = origin + '/api/one-stop-social';
  const preflight = (source) => new Request(endpoint, { method: 'OPTIONS', headers: {
    Origin: source, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'x-webhook-signature'
  } });
  const noWrite = () => assert.fail('A request without real leads attempted a write');
  const allowed = await handleFacebookLeadWebhook(preflight(extension), {}, noWrite);
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), extension);
  assert.equal(allowed.headers.get('Access-Control-Allow-Methods'), 'POST');
  assert.match(allowed.headers.get('Access-Control-Allow-Headers'), /x-webhook-signature/i);
  const denied = await handleFacebookLeadWebhook(preflight('https://example.invalid'), facebookEnv, noWrite);
  assert.equal(denied.status, 405);
  assert.equal(denied.headers.get('Access-Control-Allow-Origin'), null);

  const leads = [{
    url: 'https://www.facebook.com/groups/1000/posts/2222', text: 'Synthetic test lead'
  }];
  const sign = (body) => createHmac('sha256', facebookSecret).update(body).digest('hex');
  const deliver = (body, value = sign(body)) => new Request(endpoint, {
    method: 'POST', headers: { Origin: extension, 'X-Webhook-Signature': value }, body
  });
  const testEvent = JSON.stringify({ event: 'test', scan_id: 'test_1', leads });
  const testDelivery = await handleFacebookLeadWebhook(deliver(testEvent), facebookEnv, noWrite);
  assert.equal(testDelivery.status, 200);
  assert.deepEqual(await testDelivery.json(), { accepted: true, received: 0 });
  const invalid = await handleFacebookLeadWebhook(deliver(testEvent, '0'.repeat(64)), facebookEnv, noWrite);
  assert.equal(invalid.status, 401);
  const unsupported = await handleFacebookLeadWebhook(deliver(JSON.stringify({ event: 'unknown', leads })), facebookEnv, noWrite);
  assert.equal(unsupported.status, 400);
  const scan = JSON.stringify({ event: 'scan_completed', leads });
  const accepted = await handleFacebookLeadWebhook(deliver(scan), facebookEnv, async (url, options) => {
    if (url.pathname === '/rest/v1/planning_facebook_scan_events') return new Response(null, { status: 201 });
    assert.equal(JSON.parse(options.body)[0].post_text, 'Synthetic test lead');
    return new Response(null, { status: 201 });
  });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.headers.get('Access-Control-Allow-Origin'), extension);
  assert.equal((await accepted.json()).received, 1);
});

test('Facebook workspace exports all stages for the owner and neutralizes spreadsheet formulas', async () => {
  const path = '/planning/facebook/export.csv';
  const unauthenticated = await handlePlanning(request(path), env, () => assert.fail('Export was fetched without sign-in'));
  assert.equal(unauthenticated.status, 303);
  const response = await handlePlanning(request(path, null, { Cookie: cookie('password') }), env, async (url) => {
    if (url.pathname === '/auth/v1/user') return Response.json(user);
    assert.equal(url.searchParams.has('status'), false);
    return Response.json([{ id, contact_name: '=1+2', status: 'under_contract', post_text: 'Original, with comma',
      resale_value: 130000, repair_budget: 20000, deal_costs: 10000, target_profit: 26000 }]);
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('Content-Disposition'), /attachment; filename=/);
  const csv = await response.text();
  assert.match(csv, /"'=1\+2"/);
  assert.match(csv, /"Under contract"/);
  assert.match(csv, /"74000"/);
  assert.match(csv, /"Original, with comma"/);
});

test('Lead edits validate contacts and preserve explicit zero deal costs', () => {
  const allowed = new URLSearchParams({
    edit: 'details', status: 'evaluating', owner_grade: 'B', deal_costs: '0', follow_up_on: '2026-12-22',
    contact_profile_url: 'https://m.facebook.com/profile.php?id=123&ref=example'
  });
  assert.equal(facebookLeadEdits(allowed).deal_costs, 0);
  assert.equal(facebookLeadEdits(allowed).contact_profile_url, 'https://www.facebook.com/profile.php?id=123');
  allowed.set('follow_up_on', '2026-02-30');
  assert.equal(facebookLeadEdits(allowed), null);
  assert.equal(facebookInsight({ post_text: 'I own a house and want to sell as-is this week' }).grade, 'A');
  assert.equal(facebookInsight({ post_text: 'Assignment fee for off-market house under contract, $150k asking' }).grade, 'D');
});

test('VM heartbeat validates a short-lived signature before writing state', async () => {
  const { privateKey, publicKey } = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true, ['sign', 'verify']
  );
  const key = Buffer.from(await crypto.subtle.exportKey('spki', publicKey)).toString('base64');
  const time = String(Math.floor(Date.now() / 1000));
  const bytes = new TextEncoder().encode('homebuyersco-vm-v1\n' + time + '\n1');
  const signature = Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, bytes)).toString('base64');
  const ping = (chrome) => new Request(origin + '/api/facebook-vm-health', {
    method: 'POST', headers: { 'X-Heartbeat-Time': time, 'X-Heartbeat-Chrome': chrome, 'X-Heartbeat-Signature': signature }
  });
  const config = { ...env, FACEBOOK_VM_PUBLIC_KEY: key };
  assert.equal((await handleFacebookVmHeartbeat(ping('0'), config, () => assert.fail('Tampered ping wrote data'))).status, 401);
  const accepted = await handleFacebookVmHeartbeat(ping('1'), config, async (url, options) => {
    assert.equal(url.pathname, '/rest/v1/planning_facebook_vm');
    assert.equal(JSON.parse(options.body).chrome_running, true);
    return new Response(null, { status: 201 });
  });
  assert.equal(accepted.status, 204);
});

test('OpenAI enrichment extracts all workflow categories with a separate credential and omits direct contact details', async () => {
  const lead = { author_name: 'Test Seller', post_text: 'Test Seller is asking $150k, needs repairs. Call 254-555-0100, seller@example.test.' };
  const expected = { summary: 'Fixer listing', property: 'House', seller: 'Ownership unknown',
    terms: '$150k asking', repairs: 'Repairs mentioned', risks: 'Verify comparable sales', next_step: 'Confirm assignment rights' };
  assert.equal(await facebookEnrichment(lead, {}, () => assert.fail('OpenAI called with no key')), null);
  const enriched = await facebookEnrichment(lead, { FACEBOOK_ENRICHMENT_OPENAI_API_KEY: 'test-key' }, async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'gpt-5.4-mini');
    assert.equal(body.reasoning.effort, 'none');
    assert.equal(body.store, false);
    assert.doesNotMatch(body.input, /254-555-0100|seller@example.test|Test Seller/);
    return Response.json({ status: 'completed', output: [{ content: [{ type: 'output_text', text: JSON.stringify(expected) }] }] });
  });
  assert.deepEqual(enriched, expected);
});
