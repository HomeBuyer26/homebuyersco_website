import assert from 'node:assert/strict';
import { test } from 'node:test';
import { downloadGuide, onRequest } from '../functions/api/seller-resources.js';

const url = 'https://review.example.com/api/seller-resources';
const valid = { email: ' Seller@example.com ', consent: true };
const env = {
  SUPABASE_URL: 'https://supabase.example.com',
  SUPABASE_SECRET_KEY: 'sb_secret_fixture',
  RESEND_API_KEY: 'fixture',
  RESOURCE_FROM_EMAIL: 'Home Buyers CO <resources@example.com>',
  RESOURCE_SITE_URL: 'https://review.example.com'
};
const id = '12345678-1234-1234-1234-123456789abc';

const submit = (body = valid, bindings = env, headers = {}) => onRequest({
  env: bindings,
  request: new Request(url, {
    method: 'POST',
    headers: { Origin: 'https://review.example.com', 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body)
  })
});

test('validates requests and reports missing configuration without making provider calls', async () => {
  assert.equal((await submit({ ...valid, consent: false })).status, 400);
  assert.equal((await submit({ ...valid, email: 'invalid' })).status, 400);
  assert.equal((await submit({ ...valid, website: 'spam' })).status, 400);
  assert.equal((await submit({ ...valid, website: 'x'.repeat(1400) })).status, 400);
  assert.equal((await submit(valid, env, { Origin: 'https://elsewhere.example.com' })).status, 403);
  assert.equal((await submit(valid, {})).status, 503);
});

test('registers consent, sends the requested guide, then stores the delivery receipt', async (t) => {
  let download;
  const mock = t.mock.method(globalThis, 'fetch', async (target, options) => {
    const body = JSON.parse(options.body);
    if (target.endsWith('/rpc/register_seller_resource_signup')) {
      assert.equal(options.headers.apikey, env.SUPABASE_SECRET_KEY);
      assert.equal(body.signup_email, 'seller@example.com');
      assert.equal(body.signup_consent, 'seller-guide-one-email-v1');
      assert.match(body.signup_bucket, /^[0-9a-f]{64}$/);
      return Response.json([{ signup_id: id, state: 'send' }]);
    }
    if (target === 'https://api.resend.com/emails') {
      assert.equal(options.headers['Idempotency-Key'], 'seller-guide/' + id);
      assert.deepEqual(body.to, ['seller@example.com']);
      assert.equal(body.reply_to, 'info@homebuyersco.com');
      for (const content of [body.text, body.html]) {
        assert.match(content, /\(855\) 936-0175/);
        assert.match(content, /Start with your timeline/);
        assert.match(content, /Keep your latest tax bill/);
        assert.match(content, /Talk through your options/i);
        assert.match(content, /https:\/\/review\.example\.com\/get-my-offer\//);
        assert.doesNotMatch(content, /\/seller-resources\//);
      }
      assert.match(body.html, /role="presentation"/);
      assert.match(body.html, /https:\/\/review\.example\.com\/assets\/home-buyers-wordmark-clean\.png/);
      assert.match(body.html, /href="tel:\+18559360175"/);
      assert.match(body.html, /Download the full PDF checklist/);
      download = body.html.match(/href="(https:\/\/review\.example\.com\/api\/seller-guide\?token=[a-f0-9.-]+)"/)[1];
      assert.ok(body.text.includes(download));
      return Response.json({ id: 'message-id' });
    }
    assert.ok(target.endsWith('/seller_resource_signups?id=eq.' + id));
    assert.equal(options.method, 'PATCH');
    assert.equal(body.resend_id, 'message-id');
    assert.ok(Date.parse(body.sent_at));
    return Response.json([{ id }]);
  });
  const result = await submit();
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { status: 'ready' });
  assert.equal(mock.mock.callCount(), 3);
  const fixture = Buffer.from('%PDF-test').toString('base64');
  const fetchDownload = (url, method = 'GET') => downloadGuide({ request: new Request(url, { method }), env }, fixture);
  const file = await fetchDownload(download);
  assert.equal(file.headers.get('content-type'), 'application/pdf');
  assert.match(file.headers.get('content-disposition'), /^attachment/);
  assert.equal(await file.text(), '%PDF-test');
  assert.equal(await (await fetchDownload(download, 'HEAD')).text(), '');
  assert.equal((await fetchDownload(download + '0')).status, 404);
  assert.equal((await fetchDownload('https://review.example.com/api/seller-guide')).status, 404);
});

test('returns truthful results for duplicate, pending, throttled and rejected requests', async (t) => {
  let state = 'sent';
  const mock = t.mock.method(globalThis, 'fetch', async (target) =>
    target.includes('/rpc/')
      ? Response.json([{ signup_id: id, state }])
      : new Response('Rejected', { status: 403 })
  );
  assert.equal((await submit()).status, 200);
  assert.equal(mock.mock.callCount(), 1);
  state = 'pending';
  assert.equal((await submit()).status, 409);
  state = 'limited';
  assert.equal((await submit()).status, 429);
  state = 'send';
  assert.equal((await submit()).status, 503);
  assert.equal(mock.mock.callCount(), 5);
});

test('the shared test sender allows only the configured inbox before contacting either provider', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json([{ signup_id: id, state: 'sent' }])
  );
  const testEnv = { ...env, RESOURCE_FROM_EMAIL: 'Home Buyers CO <onboarding@resend.dev>' };
  assert.equal((await submit(valid, testEnv)).status, 503);
  testEnv.RESOURCE_TEST_EMAIL = 'Seller@example.com ';
  assert.equal((await submit({ ...valid, email: 'other@example.com' }, testEnv)).status, 503);
  assert.equal(mock.mock.callCount(), 0);
  assert.equal((await submit(valid, testEnv)).status, 200);
  assert.equal(mock.mock.callCount(), 1);
});
