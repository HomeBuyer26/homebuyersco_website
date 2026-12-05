const consentVersion = 'seller-guide-one-email-v1';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uuidPattern = /^[a-f0-9-]{36}$/i;

function json(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

async function smallJson(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    size += value.byteLength;
    if (size > 1024) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

function configuredUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.origin : null;
  } catch {
    return null;
  }
}

function sellerEmail(email, from, site) {
  const guide = new URL('/seller-resources/', site).href;
  return {
    from,
    to: [email],
    subject: 'Your Home Buyers CO seller prep guide',
    reply_to: 'info@homebuyersco.com',
    text: [
      'Thanks for requesting the Home Buyers CO seller prep guide.',
      '',
      '1. Get your house and records ready: ' + guide + '#get-ready',
      '2. Gather the details a buyer will ask for: ' + guide + '#property-details',
      '3. Know what to ask before accepting an offer: ' + guide + '#compare-offers',
      '',
      'If you have a question about your property, reply to this email or call 855-936-0175.',
      'Home Buyers CO'
    ].join('\n')
  };
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405, { Allow: 'POST' });
  if (request.headers.get('Origin') !== new URL(request.url).origin) {
    return json({ error: 'Use the signup form on this site.' }, 403);
  }

  const contentType = request.headers.get('Content-Type')?.split(';', 1)[0].trim();
  if (contentType !== 'application/json') return json({ error: 'Use the signup form on this site.' }, 415);

  let input;
  try {
    input = await smallJson(request);
  } catch {
    return json({ error: 'Check your email address and try again.' }, 400);
  }
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (input?.consent !== true || email.length > 254 || !emailPattern.test(email)) {
    return json({ error: 'Enter a valid email address to request the guide.' }, 400);
  }
  if (input.website) return json({ error: 'Open the seller prep guide below.' }, 400);

  const supabase = configuredUrl(env.SUPABASE_URL);
  const site = configuredUrl(env.RESOURCE_SITE_URL);
  const { SUPABASE_SECRET_KEY: databaseKey, RESEND_API_KEY: resendKey, RESOURCE_FROM_EMAIL: from } = env;
  const testEmail = env.RESOURCE_TEST_EMAIL?.trim().toLowerCase();
  const sharedSender = /(?:^|<)[^<>\s@]+@resend\.dev>?$/i.test(from?.trim() ?? '');
  if (!supabase || !databaseKey?.startsWith('sb_secret_') || !resendKey || !from || !site) {
    return json({ error: 'Email signup is not available yet. You can read the guide below.' }, 503);
  }
  if ((sharedSender && !testEmail) || (testEmail && email !== testEmail)) {
    return json({ error: 'Email signup is not available for this address. You can read the guide below.' }, 503);
  }

  const dbHeaders = { apikey: databaseKey, 'Content-Type': 'application/json' };
  const day = new Date().toISOString().slice(0, 10);
  const address = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const rateBucket = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(databaseKey + '\n' + day + '\n' + address));
  const signupBucket = Array.from(new Uint8Array(rateBucket), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const errorResponse = () => json({ error: 'The email service is unavailable. Try again shortly or read the guide below.' }, 503);
  const fetchWithTimeout = (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(8000) });

  try {
    const register = await fetchWithTimeout(supabase + '/rest/v1/rpc/register_seller_resource_signup', {
      method: 'POST',
      headers: dbHeaders,
      body: JSON.stringify({ signup_email: email, signup_consent: consentVersion, signup_bucket: signupBucket })
    });
    if (!register.ok) return errorResponse();
    const [signup] = await register.json();
    if (signup?.state === 'limited') return json({ error: 'Too many requests. You can read the guide below.' }, 429);
    if (signup?.state === 'sent') return json({ status: 'ready' });
    if (signup?.state === 'pending') return json({ error: 'That request is already being processed. Check your inbox shortly.' }, 409);
    if (signup?.state !== 'send' || !uuidPattern.test(signup.signup_id)) return errorResponse();

    const delivery = await fetchWithTimeout('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + resendKey,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'seller-guide/' + signup.signup_id
      },
      body: JSON.stringify(sellerEmail(email, from, site))
    });
    if (!delivery.ok) return errorResponse();
    const { id } = await delivery.json();
    if (typeof id !== 'string' || !id) return errorResponse();

    const persisted = await fetchWithTimeout(supabase + '/rest/v1/seller_resource_signups?id=eq.' + signup.signup_id, {
      method: 'PATCH',
      headers: { ...dbHeaders, Prefer: 'return=representation' },
      body: JSON.stringify({ resend_id: id, sent_at: new Date().toISOString() })
    });
    if (!persisted.ok || (await persisted.json()).length !== 1) return errorResponse();
    return json({ status: 'ready' });
  } catch {
    return errorResponse();
  }
}
