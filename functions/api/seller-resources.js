const consentVersion = 'seller-guide-one-email-v1';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uuidPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const liveSite = 'https://homebuyersco.com';
const downloadPath = '/api/seller-guide';
const encoder = new TextEncoder();

function json(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

async function smallJson(request, maxBytes = 1024) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    size += value.byteLength;
    if (size > maxBytes) {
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

function signingKey(secret) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

function downloadMessage(id) {
  return encoder.encode('homebuyersco/seller-guide/download/' + id);
}

async function downloadUrl(id, secret, site) {
  const signature = await crypto.subtle.sign('HMAC', await signingKey(secret), downloadMessage(id));
  const url = new URL(downloadPath, site);
  url.searchParams.set('token', `${id}.${Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('')}`);
  return url.href;
}

export async function downloadGuide({ request, env }, pdfBase64) {
  if (!['GET', 'HEAD'].includes(request.method)) return json({ error: 'Use GET.' }, 405, { Allow: 'GET, HEAD' });
  const [id = '', signature = '', ...extra] = (new URL(request.url).searchParams.get('token') || '').split('.');
  const secret = env.SUPABASE_SECRET_KEY;
  const denied = () => new Response('Request your download at /seller-resources/.', {
    status: 404, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' }
  });
  if (!secret?.startsWith('sb_secret_') || extra.length || !uuidPattern.test(id) || !/^[a-f0-9]{64}$/.test(signature)) return denied();
  const bytes = Uint8Array.from(signature.match(/../g), (byte) => Number.parseInt(byte, 16));
  if (!await crypto.subtle.verify('HMAC', await signingKey(secret), bytes, downloadMessage(id))) return denied();

  return new Response(request.method === 'HEAD' ? null : Uint8Array.from(atob(pdfBase64), (byte) => byte.charCodeAt(0)), {
    headers: {
      'Cache-Control': 'private, no-store', 'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="Home-Buyers-CO-Seller-Prep-Guide.pdf"',
      'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'
    }
  });
}

function sellerEmail(email, from, site, download) {
  const offer = new URL('/get-my-offer/', site).href;
  const logo = new URL('/assets/home-buyers-wordmark-clean.png', site).href;
  const intro = 'Thanks for asking for the seller prep guide. If your house has been sitting on the market, or you’re just starting to think about selling, you don’t have to sort everything out at once. Here are three things you can do this week.';
  const sections = [
    {
      title: 'Start with your timeline',
      copy: 'Write down when you’d like to move and when you could hand over the keys. Make a note of any co-owners or tenants who may need time to plan. Those dates are useful when you start comparing offers.'
    },
    {
      title: 'Make a quick property checklist',
      copy: 'Pull together the address, a few recent photos, and a short list of repairs or improvements you know about. Keep your latest tax bill and any HOA or lease paperwork handy for later. Before paying for major work, ask how selling as-is would affect the offer.'
    },
    {
      title: 'Compare what you’d actually take home',
      copy: 'Ask for the offer in writing, including who pays which closing costs, what could change the price, and when you’d need to move out. Put those details side by side with the amount you’d keep after costs.'
    }
  ];
  const close = 'If you’re unsure where to start, reply with what’s holding up the sale. A couple of sentences is plenty.';
  return {
    from,
    to: [email],
    subject: 'Your Home Buyers CO seller prep guide',
    reply_to: 'info@homebuyersco.com',
    text: [
      'Hi there,', intro, ...sections.map(({ title, copy }) => `${title}\n${copy}`), close,
      'Download the full PDF checklist: ' + download,
      'Inside the PDF you’ll find a timeline worksheet, a walkthrough checklist, and room to compare two offers side by side.',
      'Talk through your options: ' + offer,
      'The Home Buyers CO team\n(855) 936-0175\ninfo@homebuyersco.com',
      'You received this one-time email because you requested the seller prep guide.'
    ].join('\n\n'),
    html: `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>Your seller prep guide</title></head>
<body style="margin:0;padding:0;background:#edf3f8;color:#142b44;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;visibility:hidden;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;">A few things to get ready, plus what to ask before you accept an offer.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#edf3f8"><tr><td align="center" style="padding:24px 12px;">
    <!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#ffffff" style="max-width:600px;border:1px solid #d9e4ee;border-radius:12px;">
      <tr><td bgcolor="#163e69" style="padding:24px 24px 28px;background-color:#163e69;border-top:5px solid #f6ca45;color:#ffffff;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td bgcolor="#ffffff" style="padding:10px 11px;background-color:#ffffff;border-radius:5px;"><img src="${logo}" width="156" height="19" alt="Home Buyers CO" style="display:block;border:0;color:#163e69;font-size:14px;"></td></tr></table>
        <h1 style="margin:18px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:32px;line-height:1.13;font-weight:normal;color:#ffffff;">Get ready to sell on your timeline.</h1>
      </td></tr>
      <tr><td bgcolor="#ffffff" style="padding:24px 24px 28px;background-color:#ffffff;font-size:16px;line-height:25px;color:#253e58;">
        <p style="margin:0 0 12px;">Hi there,</p><p style="margin:0 0 21px;">${intro}</p>
        ${sections.map(({ title, copy }) => `<h2 style="margin:0;padding-top:13px;border-top:1px solid #dbe6ef;font-size:18px;line-height:24px;color:#163e69;">${title}</h2><p style="margin:5px 0 16px;">${copy}</p>`).join('\n        ')}
        <p style="margin:21px 0 14px;">The full guide has a timeline worksheet, a checklist you can take to a walkthrough, and space to compare two offers side by side.</p>
        <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td bgcolor="#f6ca45" style="border-radius:6px;background-color:#f6ca45;"><a href="${download}" style="display:inline-block;padding:11px 16px;border:1px solid #f6ca45;border-radius:6px;font-size:15px;line-height:20px;font-weight:bold;text-decoration:none;color:#142b44;">Download the full PDF checklist</a></td></tr></table>
        <p style="margin:21px 0 0;">${close} You can also <a href="${offer}" style="color:#225488;text-decoration:underline;">talk through your options</a> online.</p>
        <p style="margin:18px 0 0;">The Home Buyers CO team<br><a href="tel:+18559360175" style="color:#225488;text-decoration:underline;">(855) 936-0175</a></p>
      </td></tr>
      <tr><td bgcolor="#f3f7fa" style="padding:14px 24px;border-top:1px solid #dbe6ef;background-color:#f3f7fa;color:#4d6277;font-size:13px;line-height:19px;">You received this one-time email because you requested the seller prep guide.</td></tr>
    </table>
    <!--[if mso]></td></tr></table><![endif]-->
  </td></tr></table>
</body></html>`
  };
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405, { Allow: 'POST' });
  const requestOrigin = new URL(request.url).origin;
  if (request.headers.get('Origin') !== requestOrigin) {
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
  if (input.website) return json({ error: 'Please submit a valid email address.' }, 400);

  const supabase = configuredUrl(env.SUPABASE_URL);
  const isLive = requestOrigin === liveSite;
  const site = isLive ? liveSite : configuredUrl(env.RESOURCE_SITE_URL);
  const { SUPABASE_SECRET_KEY: databaseKey, RESEND_API_KEY: resendKey, RESOURCE_FROM_EMAIL: from } = env;
  const testEmail = isLive ? null : env.RESOURCE_TEST_EMAIL?.trim().toLowerCase();
  const sharedSender = /(?:^|<)[^<>\s@]+@resend\.dev>?$/i.test(from?.trim() ?? '');
  if (!supabase || !databaseKey?.startsWith('sb_secret_') || !resendKey || !from || !site) {
    return json({ error: 'Email signup is not available yet. Please try again later.' }, 503);
  }
  if ((sharedSender && !testEmail) || (testEmail && email !== testEmail)
      || (!isLive && new URL(request.url).hostname.endsWith('.pages.dev') && !testEmail)) {
    return json({ error: 'Email signup is not available for this address.' }, 503);
  }

  const dbHeaders = { apikey: databaseKey, 'Content-Type': 'application/json' };
  const day = new Date().toISOString().slice(0, 10);
  const address = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const rateBucket = await crypto.subtle.digest('SHA-256', encoder.encode(databaseKey + '\n' + day + '\n' + address));
  const signupBucket = Array.from(new Uint8Array(rateBucket), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const errorResponse = () => json({ error: 'The email service is unavailable. Please try again shortly.' }, 503);
  const fetchWithTimeout = (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(8000) });

  try {
    const register = await fetchWithTimeout(supabase + '/rest/v1/rpc/register_seller_resource_signup', {
      method: 'POST',
      headers: dbHeaders,
      body: JSON.stringify({ signup_email: email, signup_consent: consentVersion, signup_bucket: signupBucket })
    });
    if (!register.ok) return errorResponse();
    const [signup] = await register.json();
    if (signup?.state === 'limited') return json({ error: 'Too many requests. Please try again tomorrow.' }, 429);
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
      body: JSON.stringify(sellerEmail(email, from, site, await downloadUrl(signup.signup_id, databaseKey, site)))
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
