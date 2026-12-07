import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const modules = await Promise.all(['seller-resources', 'planning', 'chris-inbox', 'chris-chat'].map(name =>
  readFile(new URL('../functions/api/' + name + '.js', import.meta.url), 'utf8')));
const { handleChrisChat, handleChrisInbox } = await import('data:text/javascript;base64,' + Buffer.from(
  modules.join('\n') + '\nexport { handleChrisChat, handleChrisInbox };'
).toString('base64'));

const home = 'https://homebuyersco.com';
const id = '19b65019-5e6f-42f7-b620-5571ff5b1126';
const token = 'a'.repeat(32);
const owner = { email: 'thehomebuyerscompany@gmail.com', email_confirmed_at: '2026-12-07', app_metadata: { planning_owner: true } };
const access = 'header.' + Buffer.from(JSON.stringify({ amr: [{ method: 'password' }] })).toString('base64url') + '.signature';
const prefs = { timezone: 'America/Chicago', duration_minutes: 30, booking_enabled: false, weekly_hours: {}, public_context: 'Public staging example.' };
const env = { SUPABASE_SECRET_KEY: 'sb_secret_test', OPENAI_API_KEY: 'key-fixture', RESEND_API_KEY: 'resend-fixture', RESOURCE_FROM_EMAIL: 'Chris <hello@example.test>' };

function chat(action, fields = {}, origin = home) {
  return new Request(home + '/api/chris-chat', {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.12' },
    body: JSON.stringify({ action, ...fields })
  });
}
function inbox(path = '', cookie, body) {
  return new Request(home + '/chris-inbox/' + path, {
    method: body ? 'POST' : 'GET', headers: { Origin: home, ...(cookie ? { Cookie: cookie } : {}) },
    ...(body ? { body: new URLSearchParams(body) } : {})
  });
}

test('the public chat uses only approved facts and caps provider calls', async () => {
  const seen = [];
  const send = async (input, options) => {
    const url = new URL(input);
    seen.push(url.pathname);
    if (url.pathname === '/rest/v1/rpc/claim_chris_chat_rate') return Response.json(true);
    if (url.pathname === '/rest/v1/chris_inbox_preferences') return Response.json([prefs]);
    assert.equal(url.origin, 'https://api.openai.com');
    const payload = JSON.parse(options.body);
    assert.equal(payload.store, false);
    assert.equal(payload.input.at(-1).content, 'How do cash offers work?');
    assert.match(payload.instructions, /Public staging example/);
    return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: 'A cash offer starts with your property details.' }] }] });
  };
  const result = await handleChrisChat(chat('ask', { message: 'How do cash offers work?' }), env, send);
  assert.equal(result.status, 200);
  assert.match((await result.json()).message, /property details/);
  assert.deepEqual(seen, ['/rest/v1/rpc/claim_chris_chat_rate', '/rest/v1/rpc/claim_chris_chat_rate', '/rest/v1/chris_inbox_preferences', '/v1/responses']);
  const limited = await handleChrisChat(chat('ask', { message: 'A question' }), env, () => Response.json(false));
  assert.equal(limited.status, 429);
  const fallback = await handleChrisChat(chat('ask', { message: 'Can I sell as-is?' }), {}, () => assert.fail('No external requests without a key'));
  assert.equal(fallback.status, 503);
  const availability = await handleChrisChat(chat('availability'), {}, () => assert.fail('Availability should not call upstream services'));
  assert.deepEqual(await availability.json(), { assistant: false });
  const blocked = await handleChrisChat(chat('ask', { message: 'Wrong origin' }, 'https://example.test'), env, () => assert.fail('Cross-origin request'));
  assert.equal(blocked.status, 403);
});

test('a follow-up reaches the inbox first, then forwards the question to Chris with a visitor Reply-To', async () => {
  const request = () => chat('follow-up', { id, email: ' visitor@example.test ', message: 'How can we sell a rental?' });
  const send = async (input, options) => {
    const url = new URL(input);
    if (url.pathname.endsWith('/claim_chris_chat_rate')) return Response.json(true);
    const body = JSON.parse(options.body);
    if (url.pathname.endsWith('/website_questions') && options.method === 'POST') {
      assert.equal(body.request_kind, 'follow_up');
      assert.equal(body.email, 'visitor@example.test');
      assert.match(body.question, /How can we sell a rental/);
      return Response.json([{ id }]);
    }
    if (url.pathname.endsWith('/website_questions')) {
      assert.equal(options.method, 'PATCH');
      assert.equal(body.owner_alert_id, 'follow-up-alert');
      return Response.json([{ id }]);
    }
    assert.equal(url.origin, 'https://api.resend.com');
    assert.deepEqual(body.to, [owner.email]);
    assert.equal(body.reply_to, 'visitor@example.test');
    assert.match(body.text, /How can we sell a rental/);
    assert.match(body.text, /homebuyersco\.com\/chris-inbox/);
    assert.equal(options.headers['Idempotency-Key'], 'website-follow-up/' + id);
    return Response.json({ id: 'follow-up-alert' });
  };
  const response = await handleChrisChat(request(), env, send);
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { saved: true });
  const failure = await handleChrisChat(request(), env, (input, options) => {
    if (new URL(input).origin === 'https://api.resend.com') return new Response(null, { status: 503 });
    return send(input, options);
  });
  assert.deepEqual(await failure.json(), { saved: true });
});

test('a live conversation requires a matching visitor token and returns only public transcript fields', async () => {
  let verifiedHash;
  const started = await handleChrisChat(chat('live-start', { id, token, message: 'Hi Chris' }), env, async (url, options) => {
    if (url.pathname.endsWith('claim_chris_chat_rate')) return Response.json(true);
    const data = JSON.parse(options.body);
    verifiedHash = data.visitor_hash;
    assert.notEqual(verifiedHash, token);
    assert.match(verifiedHash, /^[a-f0-9]{64}$/);
    assert.equal(data.email, null);
    return Response.json([{ id }]);
  });
  assert.equal(started.status, 201);
  const denied = await handleChrisChat(chat('live-read', { id, token: 'b'.repeat(32) }), env, (url) => {
    assert.notEqual(url.searchParams.get('visitor_hash'), 'eq.' + verifiedHash);
    return Response.json([]);
  });
  assert.equal(denied.status, 404);
  const read = await handleChrisChat(chat('live-read', { id, token }), env, (url) => {
    if (url.pathname === '/rest/v1/website_questions') {
      assert.equal(url.searchParams.get('visitor_hash'), 'eq.' + verifiedHash);
      return Response.json([{ question: 'Hi Chris', inbox_status: 'replied', email: 'private@example.test' }]);
    }
    if (url.pathname.endsWith('chris_inbox_replies')) {
      assert.equal(url.searchParams.get('channel'), 'eq.web');
      return Response.json([{ message: 'Hello!', created_at: '2026-12-07T23:15:00Z', resend_id: 'private' }]);
    }
    return Response.json([]);
  });
  assert.deepEqual((await read.json()).messages, [{ role: 'user', message: 'Hi Chris' }, { role: 'chris', message: 'Hello!' }]);
});

test('the inbox signs in with Planning credentials and uses an HttpOnly refresh cookie', async () => {
  const publicInbox = await handleChrisInbox(inbox(), env, () => assert.fail('Unauthenticated data fetch'));
  assert.match(await publicInbox.text(), /Sign in to your inbox/);
  const login = await handleChrisInbox(inbox('sign-in/', null, { email: owner.email, password: 'fixture-password', remember: 'on' }), env, (url) => {
    assert.equal(url.searchParams.get('grant_type'), 'password');
    return Response.json({ user: owner, access_token: access, refresh_token: 'refresh-fixture', expires_in: 3600 });
  });
  assert.equal(login.status, 303);
  assert.equal(login.headers.getSetCookie().length, 2);
  assert.match(login.headers.getSetCookie()[1], /Path=\/chris-inbox\/.*Secure; HttpOnly/);
  const settings = await handleChrisInbox(inbox('settings/', '__Secure-homebuyers-inbox-refresh=refresh-fixture'), env, (url, options) => {
    if (url.pathname === '/auth/v1/token') {
      assert.equal(url.searchParams.get('grant_type'), 'refresh_token');
      return Response.json({ user: owner, access_token: access, refresh_token: 'new-refresh-fixture' });
    }
    assert.equal(options.headers.Authorization, 'Bearer ' + access);
    assert.notEqual(options.headers.apikey, env.SUPABASE_SECRET_KEY);
    return Response.json([prefs]);
  });
  const html = await settings.text();
  assert.match(html, /Approved public knowledge/);
  assert.match(html, /Public staging example/);
  assert.equal(settings.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(settings.headers.getSetCookie().length, 2);
});

test('bookings are confirmed only after the database reserves the slot', async () => {
  const start = '2026-12-10T16:00:00.000Z';
  const booking = chat('book', { id, start, phone: '202 555 0100', email: 'visitor@example.test' });
  const result = await handleChrisChat(booking, env, (url, options) => {
    if (url.pathname.endsWith('claim_chris_chat_rate')) return Response.json(true);
    assert.equal(url.pathname, '/rest/v1/rpc/book_chris_appointment');
    assert.match(JSON.parse(options.body).guest_note, /Phone: 202 555 0100/);
    return Response.json(null);
  });
  assert.equal(result.status, 409);
  const fallback = await handleChrisChat(chat('slots'), env, () => Response.json([prefs]));
  assert.deepEqual(await fallback.json(), { slots: [], timezone: prefs.timezone });
});

test('an authenticated owner reply uses the Home Buyers CO Resend binding and stable idempotency key', async () => {
  const seen = [];
  const result = await handleChrisInbox(inbox('reply/', '__Host-homebuyers-planning=' + access, {
    question_id: id, reply_id: id, channel: 'email', message: 'Thanks for your question.'
  }), env, async (input, options) => {
    const url = new URL(input);
    const body = options.body ? JSON.parse(options.body) : null;
    if (url.pathname === '/auth/v1/user') return Response.json(owner);
    if (url.pathname === '/rest/v1/website_questions') {
      return Response.json([{ id, email: 'visitor@example.test', request_kind: 'question', inbox_status: 'waiting' }]);
    }
    if (url.pathname === '/rest/v1/chris_inbox_replies') {
      if (options.method === 'POST') return Response.json([{ ...body, created_at: new Date().toISOString() }]);
      if (options.method === 'PATCH') {
        assert.equal(body.resend_id, 'mail-test');
        return Response.json([{ id }]);
      }
      return Response.json([]);
    }
    assert.equal(url.origin, 'https://api.resend.com');
    assert.equal(options.headers['Idempotency-Key'], 'chris-chat/' + id);
    assert.equal(body.from, env.RESOURCE_FROM_EMAIL);
    assert.deepEqual(body.to, ['visitor@example.test']);
    seen.push(body.text);
    return Response.json({ id: 'mail-test' });
  });
  assert.match(result.headers.get('Location'), /notice=sent/);
  assert.deepEqual(seen, ['Thanks for your question.']);
});
