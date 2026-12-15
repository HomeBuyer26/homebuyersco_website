import { facebookGrades, facebookInsight, facebookSourceContact } from './planning-facebook-insights.js';
import { facebookCsv, facebookFields, facebookLeadCard, facebookLeadEdits, facebookMonitorPage, facebookOptions, facebookStatuses, facebookTemperatures } from './planning-facebook-workspace.js';
import { facebookEnrichment } from './planning-facebook-enrichment.js';

const planningOrigin = 'https://homebuyersco.com';
const planningRoot = '/planning/';
const planningOwner = 'thehomebuyerscompany@gmail.com';
const planningName = 'Chris Beckman';
const planningProject = 'https://fqlyyqtopdpvfcutxppi.supabase.co';
const planningZone = 'e69d3a2831fa19ccaecc415cfa453454';
const planningPublicKey = 'sb_publishable_e-AVZ7Y_ngvb34WZFdopuQ_bmD_lzP_';
const planningCookie = '__Host-homebuyers-planning';
const planningStages = {
  new: 'New', pending_confirmation: 'Needs confirmation', contacted: 'Contacted',
  offer: 'Offer out', under_contract: 'Under contract', closed: 'Closed', passed: 'Passed'
};
const planningLeadPath = '/rest/v1/planning_dot_deals';
const planningEditPath = '/rest/v1/planning_leads';
const planningQuestionsPath = '/rest/v1/website_questions';
const planningFields = 'id,source_ref,title,source,source_status,market,stage,property_address,contact_name,contact_email,contact_phone,next_action,follow_up_on,notes,owner_notes,recorded_on,updated_at';

const planningEscape = (input) => String(input ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const planningUuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
// Supabase Auth encodes SHA-224 link hashes as 56 hexadecimal characters.
const planningLinkHash = /^[a-f0-9]{56}$/i;
const planningToken = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

function planningHeaders(extra = {}) {
  return new Headers({
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Referrer-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    ...extra
  });
}

function planningPage(title, content, { status = 200, screen = 'entry', script = false, facebook = false } = {}) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${planningEscape(title)} | Home Buyers CO Planning</title><link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/assets/planning.css?v=facebook-2">${script ? '<script src="/assets/planning-password.js?v=2" defer></script>' : ''}${facebook ? '<link rel="stylesheet" href="/assets/planning-facebook.css"><script src="/assets/planning-facebook.js?v=2" defer></script>' : ''}</head><body class="${screen}">${content}</body></html>`, {
    status, headers: planningHeaders({ 'Content-Type': 'text/html; charset=utf-8' })
  });
}

function planningRedirect(destination, cookie) {
  const headers = planningHeaders({ Location: destination });
  if (cookie) headers.set('Set-Cookie', cookie);
  return new Response(null, { status: 303, headers });
}

function planningSessionCookie(value, seconds) {
  return `${planningCookie}=${value}; Path=/; Max-Age=${seconds}; Secure; HttpOnly; SameSite=Lax`;
}

function planningEntry(title, hint, body, options) {
  return planningPage(title, `<main class="entry-grid"><section class="entry-brand"><a href="/" aria-label="Home Buyers CO"><img src="/assets/home-buyers-wordmark-clean.png" alt="Home Buyers CO"></a><div><p class="section-label">Home Buyers CO</p><p class="entry-title">Sales planning.</p><p class="entry-copy">A private workspace for leads, follow-ups, and deal notes.</p></div></section><section class="entry-content"><div class="login-panel"><p class="section-label"><span class="lock" aria-hidden="true"></span> Private workspace</p><h1>${planningEscape(title)}</h1><p class="hint">${planningEscape(hint)}</p>${body}</div></section></main>`, options);
}

function planningLogin(message = '', status = 200) {
  const notice = message ? `<p class="notice" role="status">${planningEscape(message)}</p>` : '';
  return planningEntry('Sign in', 'Use your approved email address and password.', `${notice}<form method="post" action="/planning/sign-in/" class="auth-form"><label for="email">Email address</label><input name="email" id="email" type="email" autocomplete="username" maxlength="254" required><label for="password">Password</label><input name="password" id="password" type="password" autocomplete="current-password" maxlength="128" required><button class="action" type="submit">Sign in <span aria-hidden="true">→</span></button></form><div class="setup"><p>First time here or forgot your password?</p><a href="/planning/password-email/">Email me a password link</a></div>`, { status });
}

function planningEmailPage(message = '', status = 200) {
  const notice = message ? `<p class="notice" role="status">${planningEscape(message)}</p>` : '';
  return planningEntry('Set your password', 'We’ll send a link to the approved account so you can choose a password.', `${notice}<form method="post" action="/planning/password-email/" class="auth-form"><label for="email">Email address</label><input name="email" id="email" type="email" autocomplete="username" maxlength="254" required><button class="action" type="submit">Send password link <span aria-hidden="true">→</span></button></form><div class="setup"><a href="/planning/">Back to sign in</a></div>`, { status });
}

function planningPasswordPage(message = '', status = 200) {
  const notice = message ? `<p class="notice" role="status">${planningEscape(message)}</p>` : '';
  return planningEntry('Choose a password', 'Use at least 12 characters. You’ll use this password to sign in to Sales Planning.', `${notice}<p class="notice" id="password-link-status" hidden role="status"></p><form id="planning-password-form" method="post" action="/planning/set-password/" class="auth-form"><input type="hidden" name="token" id="recovery-token"><input type="hidden" name="type" id="recovery-type"><label for="password">New password</label><input name="password" id="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><label for="confirm">Confirm password</label><input name="confirm" id="confirm" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><button class="action" type="submit">Save password <span aria-hidden="true">→</span></button></form><div class="setup"><a href="/planning/password-email/">Request a new link</a></div>`, { status, script: true });
}

function planningAuth(path, { body, method = body ? 'POST' : 'GET', jwt, admin, env, send }) {
  const headers = { apikey: admin ? env.SUPABASE_SECRET_KEY : planningPublicKey };
  if (body) headers['Content-Type'] = 'application/json';
  if (jwt) headers.Authorization = 'Bearer ' + jwt;
  return send(new URL(path, planningProject), {
    method, headers, body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(6500)
  });
}

async function planningForm(request) {
  const origin = request.headers.get('Origin');
  // A same-origin form can have an opaque Origin under an older page's referrer policy.
  const sameOrigin = origin === planningOrigin ||
    ((origin === 'null' || origin === null) && request.headers.get('Sec-Fetch-Site') === 'same-origin');
  if (!sameOrigin || request.headers.get('Content-Type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0, body = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return new URLSearchParams(body + decoder.decode());
      size += value.length;
      if (size > 16384) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  }
}

function planningEmail(form) {
  return form.get('email')?.trim().toLowerCase();
}

function planningHasPassword(token) {
  try {
    const body = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(body)).amr.some((method) => method.method === 'password');
  } catch {
    return false;
  }
}

async function planningIdentity(request, send) {
  const token = request.headers.get('Cookie')?.split(';').map((part) => part.trim()).find((part) => part.startsWith(planningCookie + '='))?.slice(planningCookie.length + 1);
  if (!token || token.length > 3500 || !planningToken.test(token) || !planningHasPassword(token)) return null;
  const response = await planningAuth('/auth/v1/user', { jwt: token, send });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error('Supabase Auth unavailable.');
  const user = await response.json();
  return planningIsOwner(user) ? token : null;
}

function planningIsOwner(user) {
  return user?.email === planningOwner && user.email_confirmed_at && user.app_metadata?.planning_owner === true;
}

async function planningAuthenticate(form, send) {
  const password = form.get('password') ?? '';
  if (planningEmail(form) !== planningOwner || !password || password.length > 128) return { status: 401 };
  const response = await planningAuth('/auth/v1/token?grant_type=password', {
    body: { email: planningOwner, password }, send
  });
  if (response.status >= 500) throw new Error('Supabase Auth unavailable.');
  if (!response.ok) return { status: response.status === 429 ? 429 : 401 };
  const login = await response.json();
  const token = login.access_token;
  if (!planningIsOwner(login.user) || !planningToken.test(token) || !planningHasPassword(token)) return { status: 401 };
  return { status: 200, login };
}

async function planningSignIn(form, send) {
  const { status, login } = await planningAuthenticate(form, send);
  if (status === 429) return planningLogin('Too many attempts. Wait a few minutes and try again.', 429);
  if (!login) return planningLogin('The email or password was incorrect. Try again or request a password link.', 401);
  const token = login.access_token;
  return planningRedirect(planningRoot, planningSessionCookie(token, Math.min(login.expires_in || 3600, 3600)));
}

async function planningSendLink(form, env, send) {
  const acknowledged = () => planningEmailPage('If this is the approved email address, check your inbox for a message from Home Buyers CO.');
  if (planningEmail(form) !== planningOwner) return acknowledged();
  if (!env.SUPABASE_SECRET_KEY?.startsWith('sb_secret_') || !env.RESEND_API_KEY || !env.RESOURCE_FROM_EMAIL) {
    return planningEmailPage('Email setup is unavailable right now. Please try again later.', 503);
  }
  const gate = await planningAuth('/rest/v1/rpc/claim_planning_setup_email', { body: {}, admin: true, env, send });
  if (!gate.ok) throw new Error('Password-link rate limit unavailable.');
  if (!await gate.json()) return acknowledged();
  const response = await planningAuth('/auth/v1/admin/generate_link', {
    body: { type: 'magiclink', email: planningOwner, data: { full_name: planningName } },
    admin: true, env, send
  });
  if (!response.ok) throw new Error('Could not generate password link.');
  const ticket = await response.json();
  if (!planningLinkHash.test(ticket.hashed_token) || !['signup', 'magiclink'].includes(ticket.verification_type)) {
    throw new Error('Invalid password token format.');
  }
  const url = new URL('/planning/set-password/', planningOrigin);
  url.hash = new URLSearchParams({ token: ticket.hashed_token, type: ticket.verification_type }).toString();
  const delivered = await send('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(6500),
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.RESOURCE_FROM_EMAIL, to: [planningOwner], subject: 'Set your Home Buyers CO Planning password',
      text: `Chris, choose your private Sales Planning password using this link: ${url.href}\nIf you did not request it, you can ignore this email.`,
      html: `<div style="max-width:520px;margin:24px auto;background:#fff;color:#122239;font:16px/1.6 Arial,sans-serif"><div style="padding:18px 24px;background:#10233c;color:#fff;font-weight:bold">HOME BUYERS CO / SALES PLANNING</div><div style="padding:24px"><h1 style="margin-top:0">Set your password</h1><p>Hi Chris, use this link to choose your private Sales Planning password.</p><p><a href="${planningEscape(url.href)}" style="display:inline-block;background:#ffd36d;color:#10233c;padding:12px 18px;font-weight:bold;text-decoration:none">Choose your password</a></p><p>If you didn’t ask for this email, you can ignore it.</p></div></div>`
    })
  });
  if (!delivered.ok) throw new Error('Password email could not be sent.');
  return acknowledged();
}

async function planningSetPassword(form, env, send) {
  const password = form.get('password') ?? '';
  const token = form.get('token') ?? '';
  const type = form.get('type') ?? '';
  const unavailable = () => planningPasswordPage('This link has expired or can’t be used. Request a new link to try again.', 400);
  if (!planningLinkHash.test(token) || !['signup', 'magiclink'].includes(type)) return unavailable();
  if (password.length < 12 || password.length > 128 || password !== form.get('confirm')) {
    return planningPasswordPage('Use matching passwords with 12 to 128 characters. Reopen your email link to try again.', 400);
  }
  const issued = await planningAuth('/auth/v1/verify', { body: { token_hash: token, type }, send });
  if (!issued.ok) return unavailable();
  const session = await issued.json();
  if (session.user?.email !== planningOwner || !session.user.email_confirmed_at || !planningToken.test(session.access_token)) return unavailable();
  if (!env.SUPABASE_SECRET_KEY?.startsWith('sb_secret_') || !planningUuid.test(session.user.id)) throw new Error('Planning account setup unavailable.');
  const result = await planningAuth('/auth/v1/user', { method: 'PUT', body: { password }, jwt: session.access_token, send });
  if (!result.ok) return planningPasswordPage('The password could not be saved. Request a new password link and try again.', 400);
  const logout = await planningAuth('/auth/v1/logout?scope=global', { method: 'POST', jwt: session.access_token, send });
  if (!logout.ok) throw new Error('Could not close prior authentication sessions.');
  const authorized = await planningAuth('/auth/v1/admin/users/' + session.user.id, {
    method: 'PUT', body: { app_metadata: { planning_owner: true } }, admin: true, env, send
  });
  if (!authorized.ok) throw new Error('Could not accept the approved planning account.');
  return planningRedirect('/planning/?password=set', planningSessionCookie('', 0));
}

const planningCount = (response) => {
  const count = response.headers.get('Content-Range')?.split('/')[1];
  return count != null && /^\d+$/.test(count) ? Number(count) : null;
};
const planningNumber = (value) => Number.isFinite(value) ? new Intl.NumberFormat('en-US').format(value) : '—';
const planningDay = (date) => date ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(date.slice(0, 10) + 'T12:00:00Z')) : '';
const planningToday = () => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts();
  const { year, month, day } = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return year + '-' + month + '-' + day;
};

function planningData(env, send, path, { params = {}, jwt, method = 'GET', body, count = false, merge = false } = {}) {
  const url = new URL(path, planningProject);
  url.search = new URLSearchParams(params);
  const headers = { apikey: jwt ? planningPublicKey : env.SUPABASE_SECRET_KEY };
  if (jwt) headers.Authorization = 'Bearer ' + jwt;
  if (body) {
    headers['Content-Type'] = 'application/json';
    headers.Prefer = merge ? 'resolution=merge-duplicates,return=representation' : 'return=representation';
  }
  if (count) headers.Prefer = 'count=exact';
  return send(url, { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(5150) });
}

async function planningRead(env, send, jwt, params) {
  const response = await planningData(env, send, planningLeadPath, { jwt, params, count: true });
  if (!response.ok) throw new Error('Could not read lead records.');
  return { rows: await response.json(), total: planningCount(response) };
}

async function planningMetric(env, send, path, params, jwt) {
  try {
    const r = await planningData(env, send, path, { jwt, params, method: 'HEAD', count: true });
    return r.ok ? planningCount(r) : null;
  } catch {
    return null;
  }
}

export async function handleWebsiteQuestion(request, env, send = fetch) {
  const reply = (body, status, headers) => Response.json(body, {
    status, headers: { 'Cache-Control': 'no-store', ...headers }
  });
  if (request.method !== 'POST') return reply({ error: 'Use POST.' }, 405, { Allow: 'POST' });
  if (new URL(request.url).origin !== planningOrigin) return reply({ error: 'Use the live website.' }, 403);
  const form = await planningForm(request);
  if (!form) return reply({ error: 'Invalid form.' }, 400);

  const id = form.get('id');
  const email = planningEmail(form);
  const question = form.get('question')?.trim();
  if (!planningUuid.test(id ?? '') || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || !question || question.length < 3 || question.length > 1200 || form.get('website')
      || /\x00/.test(email + question)) {
    return reply({ error: 'Check your email and question.' }, 400);
  }

  const address = request.headers.get('CF-Connecting-IP');
  const secret = env.SUPABASE_SECRET_KEY;
  if (!address || !secret?.startsWith('sb_secret_')) return reply({ error: 'Please try again.' }, 503);
  try {
    const day = new Date().toISOString().slice(0, 10);
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const digest = await crypto.subtle.sign('HMAC', key, encoder.encode('website-questions\n' + day + '\n' + address));
    const bucket = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const response = await planningData(env, send, '/rest/v1/rpc/submit_website_question', {
      method: 'POST', body: { question_id: id, reply_email: email, message: question, request_bucket: bucket }
    });
    if (response.ok) {
      const outcome = await response.json();
      if (outcome === 'saved') return reply({ sent: true }, 201);
      if (outcome === 'limited') return reply({ error: 'Too many questions.' }, 429, { 'Retry-After': '3600' });
    }
  } catch {
    return reply({ error: 'Please try again.' }, 503);
  }
  return reply({ error: 'Please try again.' }, 503);
}

async function planningTraffic(env, send, day) {
  if (!env.CLOUDFLARE_ANALYTICS_TOKEN) return null;
  try {
    const from = new Date(day + 'T00:00:00Z');
    from.setUTCDate(from.getUTCDate() - 13);
    const query = `query PlanningVisits($zone: string!, $since: Time!, $until: Time!) {
      viewer { zones(filter: {zoneTag: $zone}) {
        httpRequestsAdaptiveGroups(limit: 14, orderBy: [date_ASC], filter:{
          datetime_geq: $since, datetime_leq: $until, requestSource: "eyeball",
          clientRequestHTTPHost_in: ["homebuyersco.com","www.homebuyersco.com"],
          clientRequestPath_notlike: "/planning%"
        }) { dimensions { date } sum { visits } }
      } }
    }`;
    const r = await send('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST', signal: AbortSignal.timeout(5200),
      headers: { Authorization: 'Bearer ' + env.CLOUDFLARE_ANALYTICS_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables: { zone: planningZone, since: from.toISOString(), until: day + 'T23:59:59Z' } })
    });
    const json = await r.json();
    const groups = json.data?.viewer?.zones?.[0]?.httpRequestsAdaptiveGroups;
    if (!r.ok || json.errors?.length || !Array.isArray(groups)) return null;
    const byDay = new Map(groups.map((row) => [row.dimensions.date, row.sum.visits]));
    return Array.from({ length: 14 }, (_, offset) => {
      const date = new Date(from);
      date.setUTCDate(date.getUTCDate() + offset);
      const key = date.toISOString().slice(0, 10);
      return { date: key, visits: byDay.get(key) ?? 0 };
    });
  } catch {
    return null;
  }
}

async function planningYoutube(env, send) {
  if (!env.YOUTUBE_DATA_API_KEY) return null;
  const fetchStats = async (route, params) => {
    const url = new URL('https://www.googleapis.com/youtube/v3/' + route);
    url.search = new URLSearchParams({ part: 'statistics', ...params });
    const r = await send(url, { headers: { 'X-Goog-Api-Key': env.YOUTUBE_DATA_API_KEY }, signal: AbortSignal.timeout(5200) });
    return r.ok ? (await r.json()).items?.[0]?.statistics : null;
  };
  const [channel, video] = await Promise.allSettled([
    fetchStats('channels', { forHandle: 'TheWholesaleRookie' }), fetchStats('videos', { id: 'Z15LuJzy9gU' })
  ]);
  return { channel: channel.value ?? null, video: video.value ?? null };
}

function planningShell(active, title, subtitle, content) {
  return planningPage(title, `<div class="shell"><aside class="rail"><a class="wordmark" href="/"><img src="/assets/home-buyers-wordmark-clean.png" alt="Home Buyers CO"></a><p class="rail-label">Sales planning</p><nav aria-label="Planning"><a href="/planning/"${active === 'overview' ? ' aria-current="page"' : ''}><span aria-hidden="true">▦</span> Overview</a><a href="/planning/leads/"${active === 'leads' ? ' aria-current="page"' : ''}><span aria-hidden="true">▤</span> Leads</a><a href="/planning/questions/"${active === 'questions' ? ' aria-current="page"' : ''}><span aria-hidden="true">✦</span> Questions</a><a href="/planning/facebook/"${active === 'facebook' ? ' aria-current="page"' : ''}><span aria-hidden="true">▣</span> Facebook leads</a></nav><div class="rail-foot"><div class="avatar" aria-hidden="true">CB</div><span>${planningName}</span><form method="post" action="/planning/sign-out/"><button type="submit">Sign out</button></form></div></aside><main class="workspace"><header class="workspace-head"><div><p class="section-label">Private workspace</p><h1>${planningEscape(title)}</h1><p>${planningEscape(subtitle)}</p></div><div class="today">${planningDay(planningToday())}</div></header>${content}</main></div>`, { screen: 'dashboard', facebook: active === 'facebook' });
}

async function planningQuestions(url, jwt, env, send) {
  const pageSize = 20;
  const page = Math.min(10000, Math.max(1, Math.floor(Number(url.searchParams.get('page'))) || 1));
  const response = await planningData(env, send, planningQuestionsPath, {
    jwt, count: true,
    params: { select: 'email,question,created_at', order: 'created_at.desc,id.desc', limit: pageSize, offset: (page - 1) * pageSize }
  });
  if (!response.ok) throw new Error('Could not load questions.');
  const rows = await response.json();
  const chicagoTime = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Chicago' });
  const list = rows.map(({ email, question, created_at }) => {
    const replyTo = email ? 'mailto:' + encodeURIComponent(email).replace('%40', '@') : '';
    return `<article class="panel"><div class="panel-head"><h2>${planningEscape(email || 'Website visitor')}</h2><time datetime="${planningEscape(created_at)}">${planningEscape(chicagoTime.format(new Date(created_at)))}</time></div><p class="source-notes">${planningEscape(question)}</p>${replyTo ? `<a href="${replyTo}">Reply by email →</a>` : ''}</article>`;
  }).join('');
  const total = planningCount(response);
  const previous = page > 1 ? `<a href="/planning/questions/?page=${page - 1}">← Previous</a>` : '';
  const next = page * pageSize < total ? `<a href="/planning/questions/?page=${page + 1}">Next →</a>` : '';
  const pagination = previous || next ? `<nav class="pagination" aria-label="Question pages"><div>${previous}${next}</div></nav>` : '';
  return planningShell('questions', 'Website questions', 'Read and reply to messages from the Ask Chris button.', `
    <p><a href="/chris-inbox/">Open Chris’s Inbox →</a></p><div class="question-inbox">${list || '<div class="panel empty"><strong>No questions here yet.</strong></div>'}</div>${pagination}`);
}

function planningStat(label, value, hint, icon) {
  const display = typeof value === 'string' ? planningEscape(value) : planningNumber(value);
  return `<article class="stat"><span class="stat-icon" aria-hidden="true">${icon}</span><p>${label}</p><strong>${display}</strong><small>${hint}</small></article>`;
}

function planningMissing(title, message, link, linkLabel) {
  return `<article class="panel missing"><div class="panel-head"><h2>${title}</h2><span class="tag">Source setup</span></div><p>${message}</p><a href="${link}">${linkLabel} ↗</a></article>`;
}

async function planningOverview(jwt, env, send) {
  const day = planningToday();
  const leadMetric = (params) => planningMetric(env, send, planningLeadPath, { select: 'id', ...params }, jwt);
  const [open, expected, offers, seller, rookie, stageTotals, traffic, youtube, facebookNew] = await Promise.all([
    leadMetric({ stage: 'not.in.(closed,passed)' }),
    leadMetric({ stage: 'not.in.(closed,passed)', follow_up_on: 'lte.' + day }),
    leadMetric({ stage: 'in.(offer,under_contract)' }),
    planningMetric(env, send, '/rest/v1/seller_resource_signups', { select: 'id' }),
    planningMetric(env, send, '/rest/v1/wholesale_rookie_email_signups', { select: 'email', unsubscribed_at: 'is.null' }),
    Promise.all(Object.keys(planningStages).map((stage) => leadMetric({ stage: 'eq.' + stage }))),
    planningTraffic(env, send, new Date(Date.now() - 86400000).toISOString().slice(0, 10)), planningYoutube(env, send),
    planningMetric(env, send, facebookLeadPath, { select: 'id', status: 'eq.new' }, jwt)
  ]);
  const stageMax = Math.max(1, ...stageTotals.filter(Number.isFinite));
  const bars = Object.entries(planningStages).map(([key, label], i) => {
    const value = stageTotals[i];
    return `<li><span>${label}</span>${value == null ? '<span></span>' : `<meter min="0" max="${stageMax}" value="${value}" aria-label="${label}"></meter>`}<strong>${planningNumber(value)}</strong></li>`;
  }).join('');
  const visits = traffic?.reduce((sum, row) => sum + row.visits, 0);
  const largestVisit = traffic && Math.max(1, ...traffic.map((row) => row.visits));
  const trafficCard = traffic
    ? `<article class="panel traffic"><div class="panel-head"><h2>Website visits</h2><span class="tag">14 days · UTC</span></div><strong class="figure">${planningNumber(visits)}</strong><div class="visit-graph" aria-label="Home Buyers CO visits by day">${traffic.map((row) => `<div title="${planningDay(row.date)}: ${row.visits} visits"><meter min="0" max="${largestVisit}" value="${row.visits}" aria-label="${planningDay(row.date)} visits"></meter></div>`).join('')}</div><div class="graph-label"><span>${planningDay(traffic[0].date)}</span><span>${planningDay(traffic.at(-1).date)}</span></div></article>`
    : planningMissing('Website visits', 'Connect a read-only Cloudflare analytics token to show a 14-day traffic chart here.', 'https://dash.cloudflare.com/', 'Open Cloudflare');
  const ytCount = (value) => typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : null;
  const channel = youtube?.channel;
  const video = youtube?.video;
  const youtubeCard = channel || video
    ? `<article class="panel"><div class="panel-head"><h2>YouTube</h2><span class="tag">Public totals</span></div><dl class="summary"><div><dt>Channel views</dt><dd>${planningNumber(ytCount(channel?.viewCount))}</dd></div><div><dt>Subscribers</dt><dd>${planningNumber(ytCount(channel?.subscriberCount))}</dd></div><div><dt>Episode 1 views</dt><dd>${planningNumber(ytCount(video?.viewCount))}</dd></div><div><dt>Episode 1 likes</dt><dd>${planningNumber(ytCount(video?.likeCount))}</dd></div><div><dt>Episode 1 comments</dt><dd>${planningNumber(ytCount(video?.commentCount))}</dd></div></dl><a href="https://www.youtube.com/@TheWholesaleRookie">View channel ↗</a></article>`
    : planningMissing('YouTube', 'Connect the YouTube Data API to see channel views and subscribers, plus views, likes, and comments on Episode 1.', 'https://www.youtube.com/@TheWholesaleRookie', 'View channel');
  return planningShell('overview', 'Sales overview', 'Your pipeline, follow-ups and audience in one place.', `<section class="stats" aria-label="Sales metrics">${planningStat('Open leads', open, 'Excludes closed and passed deals', '▤')}${planningStat('Follow-ups due', expected, 'Today and overdue', '◷')}${planningStat('Offers and contracts', offers, 'Offers out or under contract', '◇')}</section><a class="facebook-overview" href="/planning/facebook/"><span><strong>Facebook leads</strong><small>Work your One Stop Social matches</small></span><span>${facebookNew == null ? 'Open queue' : planningNumber(facebookNew) + ' new'} →</span></a><div class="overview-grid"><section class="panel"><div class="panel-head"><h2>Pipeline by stage</h2><a href="/planning/leads/">View leads →</a></div><ul class="bars">${bars}</ul></section><section class="panel"><div class="panel-head"><h2>Email signups</h2><span class="tag">All time</span></div><dl class="summary"><div><dt>Home Buyers CO seller guide</dt><dd>${planningNumber(seller)}</dd></div><div><dt>Active Rookie Notes subscribers</dt><dd>${planningNumber(rookie)}</dd></div></dl><p class="explain">Email signups and sales leads are tracked separately.</p></section>${trafficCard}${youtubeCard}</div>`);
}

function planningStageOptions(value, emptyLabel) {
  return (emptyLabel ? `<option value="">${emptyLabel}</option>` : '') +
    Object.entries(planningStages).map(([key, label]) => `<option value="${key}"${key === value ? ' selected' : ''}>${label}</option>`).join('');
}

async function planningLeads(url, jwt, env, send) {
  const stage = url.searchParams.get('stage');
  const page = Math.min(10000, Math.max(1, Math.floor(Number(url.searchParams.get('page'))) || 1));
  const perPage = 30;
  const leadLink = (destination) => planningEscape('/planning/leads/?' + new URLSearchParams({ page: destination, ...(Object.hasOwn(planningStages, stage) ? { stage } : {}) }));
  const { rows, total } = await planningRead(env, send, jwt, {
    select: planningFields, order: 'updated_at.desc,id.asc', limit: perPage, offset: (page - 1) * perPage,
    ...(Object.hasOwn(planningStages, stage) ? { stage: 'eq.' + stage } : {})
  });
  const listing = rows.map((lead) => `<tr><td><a class="lead-title" href="/planning/leads/${planningEscape(lead.id)}/">${planningEscape(lead.title)}</a><small>${planningEscape(lead.property_address || lead.market || 'Property details pending')}</small></td><td><span class="tag stage-${planningEscape(lead.stage)}">${planningEscape(planningStages[lead.stage])}</span></td><td>${planningEscape(lead.contact_name || '—')}</td><td>${planningEscape(planningDay(lead.follow_up_on) || '—')}</td><td>${planningEscape(lead.source)}</td></tr>`).join('');
  const result = rows.length ? `<div class="table-wrap"><table><thead><tr><th>Lead / property</th><th>Stage</th><th>Contact</th><th>Follow-up</th><th>Source</th></tr></thead><tbody>${listing}</tbody></table></div>`
    : '<div class="empty"><strong>No leads in this view.</strong><p>Deal entries saved by Dot in Supabase will appear here.</p></div>';
  const pagination = `<div class="pagination"><span>${planningNumber(total)} leads</span><div>${page > 1 ? `<a href="${leadLink(page - 1)}">← Previous</a>` : ''}${page * perPage < total ? `<a href="${leadLink(page + 1)}">Next →</a>` : ''}</div></div>`;
  return planningShell('leads', 'Leads', 'Review your opportunities and keep the next step current.', `<section class="panel leads"><form class="filters" action="/planning/leads/"><label for="stage-filter">Filter by stage</label><select id="stage-filter" name="stage">${planningStageOptions(stage, 'All stages')}</select><button class="action" type="submit">Apply filter</button></form>${result}${pagination}</section>`);
}

async function planningLead(id, url, jwt, env, send) {
  const record = await planningRead(env, send, jwt, { select: planningFields, id: 'eq.' + id, limit: 1 });
  const row = record.rows[0];
  if (!row) return planningPage('Lead unavailable', '<main class="standalone"><h1>Lead unavailable</h1><a href="/planning/leads/">Back to leads</a></main>', { status: 404 });
  const facts = [
    ['Property', row.property_address], ['Market', row.market], ['Contact', row.contact_name],
    ['Email', row.contact_email], ['Phone', row.contact_phone], ['Source', row.source], ['Dot status', row.source_status?.replaceAll('_', ' ')], ['Recorded', planningDay(row.recorded_on)]
  ].filter(([, value]) => value).map(([key, value]) => `<div><dt>${key}</dt><dd>${planningEscape(value)}</dd></div>`).join('');
  return planningShell('leads', row.title, 'Review the source details and record your next step.', `<a class="back" href="/planning/leads/">← All leads</a><div class="overview-grid"><section class="panel"><div class="panel-head"><h2>Lead details</h2><span class="tag stage-${planningEscape(row.stage)}">${planningEscape(planningStages[row.stage])}</span></div><dl class="summary">${facts}</dl>${row.notes ? `<h3>Source notes</h3><p class="source-notes">${planningEscape(row.notes)}</p>` : ''}</section><section class="panel"><h2>Follow-up and notes</h2>${url.searchParams.has('saved') ? '<p class="notice" role="status">Changes saved.</p>' : ''}<form class="edit-form" method="post"><label for="stage">Status</label><select name="stage" id="stage">${planningStageOptions(row.stage)}</select><label for="follow-up">Follow-up date</label><input type="date" name="follow_up_on" id="follow-up" value="${planningEscape(row.follow_up_on)}"><label for="next-action">Next action</label><input type="text" name="next_action" id="next-action" maxlength="250" value="${planningEscape(row.next_action)}"><label for="notes">Your notes</label><textarea name="owner_notes" id="notes" rows="5" maxlength="1800">${planningEscape(row.owner_notes)}</textarea><button class="action" type="submit">Save changes</button></form></section></div>`);
}

async function planningSaveLead(id, form, jwt, env, send) {
  const stage = form.get('stage');
  const follow = form.get('follow_up_on') || null;
  const action = form.get('next_action')?.trim() || null;
  const notes = form.get('owner_notes')?.trim() || null;
  if (!Object.hasOwn(planningStages, stage) || (follow && !/^\d{4}-\d{2}-\d{2}$/.test(follow)) ||
      (action?.length ?? 0) > 250 || (notes?.length ?? 0) > 1800) {
    return planningPage('Check the lead details', '<main class="standalone"><h1>Check the lead details</h1><a href="/planning/leads/">Back to leads</a></main>', { status: 400 });
  }
  // Read the actual deal under the caller's RLS permissions before writing its separate edit record.
  const { rows: [deal] } = await planningRead(env, send, jwt, {
    select: 'id,source_ref,title', id: 'eq.' + id, limit: 1
  });
  if (!deal || deal.id !== id || !/^[a-z0-9][a-z0-9_.-]{2,99}$/.test(deal.source_ref)) {
    return planningPage('Lead unavailable', '<main class="standalone"><h1>Lead unavailable</h1><a href="/planning/leads/">Back to leads</a></main>', { status: 404 });
  }
  const response = await planningData(env, send, planningEditPath, {
    method: 'POST', params: { on_conflict: 'source,source_ref', select: 'id' }, merge: true,
    body: {
      id, source: 'Dot', source_ref: deal.source_ref, title: deal.title.slice(0, 240),
      planner_stage: stage, follow_up_on: follow, next_action: action, owner_notes: notes, updated_at: new Date().toISOString()
    }
  });
  if (!response.ok || !(await response.json()).length) throw new Error('Lead update was not saved.');
  return planningRedirect('/planning/leads/' + id + '/?saved=1');
}


const facebookLeadPath = '/rest/v1/planning_facebook_leads';
const facebookQueuePath = '/planning/facebook/';
const facebookScanPath = '/rest/v1/planning_facebook_scan_events';
const facebookVmPath = '/rest/v1/planning_facebook_vm';
const oneStopSocialOrigin = 'chrome-extension://nkjdoilemjalabebiilamikinbnkaddg';

function facebookPermalink(value) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password ||
        !['facebook.com', 'www.facebook.com', 'm.facebook.com', 'mbasic.facebook.com'].includes(url.hostname)) return null;
    const path = url.pathname.replace(/\/+$/, '');
    const type = /^\/(?:story|permalink|photo)\.php$/.test(path);
    if (type ? !(url.searchParams.get('story_fbid') || url.searchParams.get('fbid')) :
      !/^\/(?:groups\/[\w.-]+\/(?:posts|permalink)\/[\w.-]+|[\w.-]+\/posts\/[\w.-]+|share\/p\/[\w.-]+)$/.test(path)) return null;
    const search = new URLSearchParams();
    for (const name of ['story_fbid', 'fbid', 'id', 'comment_id', 'reply_comment_id']) {
      const id = url.searchParams.get(name);
      if (id && /^[\w.-]{1,150}$/.test(id)) search.set(name, id);
    }
    if (type && !search.has('story_fbid') && !search.has('fbid')) return null;
    return 'https://www.facebook.com' + path + (search.size ? '?' + search : '');
  } catch {
    return null;
  }
}

function facebookText(value, maxLength) {
  return typeof value === 'string' ? value.replace(/\x00/g, '').trim().slice(0, maxLength) : '';
}

function facebookSignals(text) {
  const seekingDeals = /\b(?:buy box|send me (?:your )?deals|looking (?:to buy|for (?:deals|properties|off.market)))\b/i.test(text);
  const wholesaler = /\b(?:assignment fee|under contract|wholesal(?:er|ing)|end buyer|buyers list|jv(?:ing)?|arv)\b/i.test(text);
  const sale = /\b(?:selling|(?:want|need|looking|trying) to sell|for sale|cash offer|cash buyer)\b/i.test(text);
  const property = /\b(?:home|house|property|land|lot|rental|duplex|condo|mobile home)\b/i.test(text);
  const urgency = /\b(?:asap|urgent(?:ly)?|this week|by (?:friday|monday|tomorrow)|(?:need|have) to sell fast)\b/i.test(text);
  const context = /\b(?:inherited|repairs|as.is|vacant|tenant|fixer|foreclosure|moving|relocating)\b/i.test(text);
  if (seekingDeals || wholesaler) return ['cold', 'Confirm whether the author owns the property.'];
  if (sale && property && urgency) return ['hot', 'A property sale and a short timeline are mentioned.'];
  if (sale && property) return ['warm', 'The author mentions selling a property.'];
  if (property && context) return ['warm', 'The post mentions a property and a reason to follow up.'];
  return ['cold', 'Seller intent is unclear from the text.'];
}

function facebookDrafts(text, temperature) {
  const question = /\b(?:repair|fixer|as.is|condition)\b/i.test(text)
    ? 'Would you be open to selling it as-is?'
    : /\b(?:inherited|estate|probate)\b/i.test(text)
      ? 'Are you weighing a sale or still deciding what to do with the property?'
      : 'Is the property still available, and what timeline are you hoping for?';
  return [
    ['Ask a question', temperature === 'cold' ? 'Are you the property owner, or are you sharing this on someone else’s behalf?' : question],
    ['Offer to help', 'Hey, Chris with Home Buyers Co. here. If you’re considering a direct sale, I’d be happy to hear what you’re looking for and see if we can help.'],
    ['Invite a message', 'Hey, I’m Chris with Home Buyers Co. If you’d rather talk through the property and your timing privately, feel free to send me a message.']
  ];
}

async function facebookDigest(value) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

async function facebookWebhookBytes(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 1_048_576) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const raw = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    raw.set(chunk, offset);
    offset += chunk.length;
  }
  return raw;
}

async function facebookSignatureValid(secret, header, raw) {
  const match = /^(?:sha256=)?([a-f\d]{64})$/i.exec(header);
  if (!match) return false;
  const signature = Uint8Array.from(match[1].match(/../g), (hex) => parseInt(hex, 16));
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']
  );
  return crypto.subtle.verify('HMAC', key, signature, raw);
}

async function facebookWebhookRow(input) {
  const postUrl = facebookPermalink(input?.post_url);
  const postText = facebookText(input?.post_text, 8000);
  const comment = facebookText(input?.comment_text, 4000);
  if (!postUrl || (!postText && !comment)) return null;
  const [temperature, reason] = facebookSignals(postText + '\n' + comment);
  const suggested_grade = facebookInsight({ post_text: postText, comment_text: comment }).grade;
  const observed = facebookText(input.posted_at, 64);
  const posted = /^\d{4}-\d\d-\d\dT/.test(observed) ? new Date(observed) : null;
  const sourceRef = Array.from(await facebookDigest(postUrl), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return {
    source_ref: sourceRef, post_url: postUrl, post_text: postText, comment_text: comment,
    author_name: facebookText(input.author_name, 120), group_name: facebookText(input.group_name, 160),
    market: facebookText(input.market, 120), summary: facebookText(input.summary, 500),
    temperature, temperature_reason: reason, suggested_grade,
    ...facebookSourceContact({ ...input, post_text: postText, comment_text: comment }),
    posted_at: posted && Number.isFinite(posted.getTime()) ? posted.toISOString() : null
  };
}

async function facebookRecordScan(input, rows, count, raw, env, send) {
  const now = new Date();
  const timestamp = new Date(input.timestamp);
  const validTimestamp = typeof input.timestamp === 'string' && Number.isFinite(timestamp.getTime()) &&
    Math.abs(timestamp - now) < 7 * 86400e3;
  const identity = facebookText(input.scan_id, 160) || new TextDecoder().decode(raw);
  const scanId = Array.from(await facebookDigest(identity), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const groups = new Set(rows.map((row) => row.group_name).filter(Boolean));
  return facebookInsert(facebookScanPath, 'scan_id', {
    scan_id: scanId, reported_at: validTimestamp ? timestamp.toISOString() : now.toISOString(),
    matches: count, valid_leads: rows.length, reporting_groups: groups.size
  }, env, send);
}

function facebookInsert(path, key, body, env, send, select) {
  const url = new URL(path, planningProject);
  url.searchParams.set('on_conflict', key);
  if (select) url.searchParams.set('select', select);
  return send(url, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates,return=' + (select ? 'representation' : 'minimal')
    },
    body: JSON.stringify(body), signal: AbortSignal.timeout(5150)
  });
}

async function facebookSaveEnrichment(id, lead, env, send) {
  if (!env.FACEBOOK_ENRICHMENT_OPENAI_API_KEY || !env.SUPABASE_SECRET_KEY) return 'failed';
  const attempt = new Date().toISOString();
  const cooldown = new Date(Date.now() - 10 * 60e3).toISOString();
  try {
    const claim = await planningData(env, send, facebookLeadPath, {
      method: 'PATCH',
      params: { id: 'eq.' + id, select: 'id', ai_enriched_at: 'is.null', or: '(ai_attempted_at.is.null,ai_attempted_at.lt.' + cooldown + ')' },
      body: { ai_attempted_at: attempt }
    });
    if (!claim.ok) return 'failed';
    if (!(await claim.json()).length) return 'pending';
    const result = await facebookEnrichment(lead, env, send);
    if (!result) return 'failed';
    const saved = await planningData(env, send, facebookLeadPath, {
      method: 'PATCH', params: { id: 'eq.' + id, ai_attempted_at: 'eq.' + attempt, select: 'id' },
      body: { ai_enrichment: result, ai_enriched_at: new Date().toISOString() }
    });
    return saved.ok && (await saved.json()).length ? 'saved' : 'failed';
  } catch {
    return 'failed';
  }
}

export async function handleFacebookVmHeartbeat(request, env, send = fetch) {
  const reply = (status) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
  if (new URL(request.url).origin !== planningOrigin) return reply(404);
  if (request.method !== 'POST') return reply(405);
  if (!env.FACEBOOK_VM_PUBLIC_KEY || !env.SUPABASE_SECRET_KEY) return reply(503);
  const time = request.headers.get('X-Heartbeat-Time') || '';
  const browser = request.headers.get('X-Heartbeat-Chrome') || '';
  const signature = request.headers.get('X-Heartbeat-Signature') || '';
  if (!/^\d{10}$/.test(time) || !/^[01]$/.test(browser) || !/^[A-Za-z0-9+/]{342}==$/.test(signature) ||
      Math.abs(Date.now() - Number(time) * 1000) > 180000) return reply(401);
  try {
    const bytes = (value) => Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
    const key = await crypto.subtle.importKey('spki', bytes(env.FACEBOOK_VM_PUBLIC_KEY),
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const data = new TextEncoder().encode('homebuyersco-vm-v1\n' + time + '\n' + browser);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(signature), data)) return reply(401);
    const saved = await facebookInsert(facebookVmPath, 'observed_at', {
      observed_at: new Date(Number(time) * 1000).toISOString(), chrome_running: browser === '1'
    }, env, send);
    return reply(saved.ok ? 204 : 503);
  } catch {
    return reply(503);
  }
}

export async function handleFacebookLeadWebhook(request, env, send = fetch, ctx) {
  const fromExtension = request.headers.get('Origin') === oneStopSocialOrigin;
  const corsHeaders = fromExtension ? { 'Access-Control-Allow-Origin': oneStopSocialOrigin } : {};
  const reply = (status, body, extra) => Response.json(body, {
    status, headers: { 'Cache-Control': 'no-store', Vary: 'Origin', ...corsHeaders, ...extra }
  });
  if (new URL(request.url).origin !== planningOrigin) return reply(404, { error: 'Unavailable.' });
  if (request.method === 'OPTIONS' && fromExtension && request.headers.get('Access-Control-Request-Method') === 'POST') {
    return new Response(null, { status: 204, headers: {
      ...corsHeaders,
      Vary: 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers',
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type, X-Webhook-Signature',
      'Access-Control-Max-Age': '600'
    } });
  }
  if (request.method !== 'POST') return reply(405, { error: 'Use POST.' }, { Allow: 'POST, OPTIONS' });
  const secret = env.ONE_STOP_SOCIAL_WEBHOOK_SECRET;
  if (typeof secret !== 'string' || secret.length === 0 || !env.SUPABASE_SECRET_KEY) {
    return reply(503, { error: 'Webhook is unavailable.' });
  }
  const signature = request.headers.get('X-Webhook-Signature');
  let raw;
  if (signature != null) {
    if (!/^(?:sha256=)?[a-f\d]{64}$/i.test(signature)) return reply(401, { error: 'Invalid credentials.' });
    raw = await facebookWebhookBytes(request);
    if (raw === null) return reply(413, { error: 'Payload is missing or too large.' });
    if (!await facebookSignatureValid(secret, signature, raw)) return reply(401, { error: 'Invalid credentials.' });
  } else {
    const credential = request.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1] ??
      request.headers.get('X-Webhook-Secret') ?? '';
    if (!credential || credential.length > 512) return reply(401, { error: 'Invalid credentials.' });
    const [expected, actual] = await Promise.all([facebookDigest(secret), facebookDigest(credential)]);
    const difference = expected.reduce((value, byte, index) => value | (byte ^ actual[index]), 0);
    if (difference) return reply(401, { error: 'Invalid credentials.' });
  }
  const mediaType = request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
  // Chrome can label the extension's serialized, signed JSON body as plain text.
  const signedExtensionText = fromExtension && signature !== null && (mediaType === 'text/plain' || !mediaType);
  if (mediaType !== 'application/json' && !signedExtensionText) {
    return reply(415, { error: 'Use application/json.' });
  }
  raw ??= await facebookWebhookBytes(request);
  if (raw === null) return reply(413, { error: 'Payload is missing or too large.' });
  let input;
  try {
    input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw));
  } catch {
    return reply(400, { error: 'Invalid JSON.' });
  }

  const native = signature != null;
  if (native && input?.event === 'test') {
    return reply(200, { accepted: true, received: 0 });
  }
  if (native && (input?.event !== 'scan_completed' || !Array.isArray(input.leads))) {
    return reply(400, { error: 'A scan_completed event and leads array are required.' });
  }
  if (native && input.leads.length > 250) return reply(413, { error: 'Too many leads in one delivery.' });
  const candidates = native ? input.leads.map((lead) => ({
    post_url: lead?.url, post_text: lead?.text, author_name: lead?.author,
    group_name: lead?.group_name, posted_at: lead?.created_at,
    author_profile_url: lead?.author_profile_url || lead?.author_url,
    email: lead?.email, phone: lead?.phone
  })) : [input];
  const rows = (await Promise.all(candidates.map(facebookWebhookRow))).filter(Boolean);
  const unique = [...new Map(rows.map((row) => [row.source_ref, row])).values()];
  if (!unique.length && candidates.length) {
    return reply(400, { error: 'A Facebook post URL and post or comment text are required.' });
  }

  try {
    if (unique.length) {
      const enrich = Boolean(env.FACEBOOK_ENRICHMENT_OPENAI_API_KEY && ctx?.waitUntil && unique.some((row) => ['A', 'B'].includes(row.suggested_grade)));
      const saved = await facebookInsert(facebookLeadPath, 'source_ref', native ? unique : unique[0], env, send, enrich ? 'id,source_ref' : null);
      if (!saved.ok) return reply(503, { error: 'Lead could not be saved. Retry later.' });
      if (enrich) {
        const inserted = await saved.json();
        const byRef = new Map(unique.map((row) => [row.source_ref, row]));
        const candidates = inserted.filter(({ id, source_ref }) =>
          planningUuid.test(id) && ['A', 'B'].includes(byRef.get(source_ref)?.suggested_grade)).slice(0, 3);
        ctx.waitUntil(Promise.all(candidates.map(({ id, source_ref }) => facebookSaveEnrichment(id, byRef.get(source_ref), env, send))));
      }
    }
    if (native && (unique.length || input.scan_id || input.timestamp) &&
        !(await facebookRecordScan(input, unique, candidates.length, raw, env, send)).ok) {
      return reply(503, { error: 'Scan could not be logged. Retry later.' });
    }
    if (native && !candidates.length) return reply(200, { accepted: true, received: 0 });
    return reply(200, native ? { accepted: true, received: unique.length, skipped: candidates.length - rows.length } : { accepted: true });
  } catch {
    // Leave transient failures retryable.
  }
  return reply(503, { error: 'Lead could not be saved. Retry later.' });
}

function facebookFilters(url) {
  const requested = url.searchParams.get('status') || 'new';
  const status = Object.hasOwn(facebookStatuses, requested) ? requested : 'all';
  const temperature = url.searchParams.get('temperature') || '';
  const grade = url.searchParams.get('grade') || '';
  const group = facebookText(url.searchParams.get('group'), 160);
  return {
    status, group,
    temperature: Object.hasOwn(facebookTemperatures, temperature) ? temperature : '',
    grade: Object.hasOwn(facebookGrades, grade) ? grade : ''
  };
}

function facebookNav(active) {
  return `<nav class="facebook-nav" aria-label="Facebook workspace">
    <a href="${facebookQueuePath}"${active === 'queue' ? ' aria-current="page"' : ''}>Lead queue</a>
    <a href="${facebookQueuePath}monitor/"${active === 'monitor' ? ' aria-current="page"' : ''}>Groups &amp; scan health</a>
    <a class="facebook-export" href="${facebookQueuePath}export.csv" download>Export all leads ↓</a>
  </nav>`;
}

async function planningFacebook(url, jwt, env, send) {
  const filters = facebookFilters(url);
  const { status, temperature, grade, group } = filters;
  const page = Math.min(10000, Math.max(1, Math.floor(Number(url.searchParams.get('page'))) || 1));
  const limit = 20;
  const groupFilter = group ? 'eq."' + group.replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '"' : '';
  const params = {
    select: facebookFields, order: 'grade.asc,priority.desc,received_at.desc,id.desc', limit, offset: (page - 1) * limit,
    ...(status !== 'all' ? { status: 'eq.' + status } : {}),
    ...(temperature ? { temperature: 'eq.' + temperature } : {}),
    ...(grade ? { grade: 'eq.' + grade } : {}),
    ...(group ? { group_name: groupFilter } : {})
  };
  const response = await planningData(env, send, facebookLeadPath, { jwt, params, count: true });
  const subtitle = 'Review, qualify and work seller leads from One Stop Social.';
  const cards = response.ok ? await response.json() : null;
  const nav = facebookNav('queue');
  if (!cards) return planningShell('facebook', 'Facebook leads', subtitle, nav + '<div class="panel empty"><strong>Facebook leads are temporarily unavailable.</strong><p>Refresh in a moment to try again.</p></div>');
  const total = planningCount(response);
  const e = planningEscape;
  const returnParams = new URLSearchParams({ ...filters, page }).toString();
  const link = (destination) => e(facebookQueuePath + '?' + new URLSearchParams({ ...filters, page: destination }));
  const options = (values, selected) => facebookOptions(values, selected, e);
  const gradeOptions = Object.fromEntries(Object.entries(facebookGrades).map(([value, label]) => [value, value + ' · ' + label]));
  return planningShell('facebook', 'Facebook leads', subtitle, `${nav}
    <section class="panel facebook-toolbar" aria-label="Facebook lead filters"><form class="filters" action="${facebookQueuePath}">
      <label>Status<select name="status">${options({ ...facebookStatuses, all: 'All stages' }, status)}</select></label>
      <label>Grade<select name="grade">${options({ '': 'Any grade', ...gradeOptions }, grade)}</select></label>
      <label>Temperature<select name="temperature">${options({ '': 'Any temperature', ...facebookTemperatures }, temperature)}</select></label>
      ${group ? '<input type="hidden" name="group" value="' + e(group) + '">' : ''}
      <button class="action" type="submit">Filter</button>
    </form><span>${total == null ? 'Highest priority first' : planningNumber(total) + (total === 1 ? ' lead' : ' leads')}
      ${group ? ' · ' + e(group) + ' <a href="' + facebookQueuePath + '?status=all">Clear group filter</a>' : ''}
    </span></section>
    ${url.searchParams.has('saved') ? '<p class="notice" role="status">Lead saved.</p>' : ''}
    ${url.searchParams.get('ai') === 'pending' ? '<p class="notice" role="status">Enrichment is already saved or waiting to retry.</p>' : ''}
    ${url.searchParams.get('ai') === 'failed' ? '<p class="notice" role="status">Enrichment is temporarily unavailable. Your lead was preserved.</p>' : ''}
    ${url.searchParams.get('ai') === 'saved' ? '<p class="notice" role="status">AI summary saved.</p>' : ''}
    <div class="facebook-queue">${cards.map((lead) => facebookLeadCard(lead, {
      e, day: planningDay, permalink: facebookPermalink, returnParams, queuePath: facebookQueuePath,
      aiEnabled: Boolean(env.FACEBOOK_ENRICHMENT_OPENAI_API_KEY),
      drafts: facebookDrafts([lead.post_text, lead.comment_text].filter(Boolean).join('\n'), lead.temperature)
    })).join('') || '<div class="panel empty"><strong>No Facebook leads in this view.</strong><p>New matches appear here when One Stop Social sends them.</p></div>'}</div>
    <nav class="pagination" aria-label="Facebook lead pages"><div>${page > 1 ? `<a href="${link(page - 1)}">← Previous</a>` : ''}${page * limit < total ? `<a href="${link(page + 1)}">Next →</a>` : ''}</div></nav>`);
}

function facebookBack(id, form, flag, value) {
  const filters = form.has('return')
    ? facebookFilters(new URL('https://homebuyersco.com/?' + form.get('return')))
    : { status: 'all' };
  const query = new URLSearchParams({ ...filters, [flag]: value });
  if (form.has('return')) {
    const page = new URLSearchParams(form.get('return')).get('page');
    if (/^[1-9]\d{0,4}$/.test(page ?? '')) query.set('page', page);
  }
  return planningRedirect(facebookQueuePath + '?' + query + '#facebook-' + id);
}

async function planningSaveFacebookLead(id, form, jwt, env, send) {
  if (form.get('edit') === 'enrich') {
    const response = await planningData(env, send, facebookLeadPath, {
      jwt, params: { id: 'eq.' + id, select: 'id,post_text,comment_text,author_name' }
    });
    if (!response.ok) throw new Error('Facebook lead could not be loaded.');
    const [lead] = await response.json();
    if (!lead) return new Response(null, { status: 404, headers: planningHeaders() });
    return facebookBack(id, form, 'ai', await facebookSaveEnrichment(id, lead, env, send));
  }
  const edits = facebookLeadEdits(form);
  if (!edits) return planningPage('Check the lead details', `<main class="standalone"><h1>Check the lead details</h1><p>Review the email, US phone number, Facebook profile, date and deal numbers.</p><a href="${facebookQueuePath}#facebook-${id}">Back to the lead</a></main>`, { status: 400 });
  const response = await planningData(env, send, facebookLeadPath, {
    jwt, method: 'PATCH', params: { id: 'eq.' + id, select: 'id' }, body: edits
  });
  if (!response.ok) throw new Error('Facebook lead changes could not be saved.');
  if (!(await response.json()).length) return new Response(null, { status: 404, headers: planningHeaders() });
  if (form.has('return') && !['all', edits.status].includes(facebookFilters(new URL('https://homebuyersco.com/?' + form.get('return'))).status)) {
    const query = new URLSearchParams(form.get('return'));
    query.set('status', 'all');
    form.set('return', query.toString());
  }
  return facebookBack(id, form, 'saved', '1');
}

async function planningFacebookExport(jwt, env, send) {
  const rows = [];
  const limit = 250;
  for (;;) {
    const previous = rows.at(-1)?.id;
    const result = await planningData(env, send, facebookLeadPath, {
      jwt, params: { select: facebookFields, order: 'id.asc', limit, ...(previous ? { id: 'gt.' + previous } : {}) }
    });
    if (!result.ok) throw new Error('Facebook export could not be read.');
    const batch = await result.json();
    rows.push(...batch);
    if (batch.length < limit) break;
  }
  return new Response(facebookCsv(rows), {
    headers: planningHeaders({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="home-buyers-facebook-leads-' + planningToday() + '.csv"'
    })
  });
}

async function planningFacebookMonitor(jwt, env, send) {
  const read = async (path, params) => {
    try {
      const response = await planningData(env, send, path, { jwt, params });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  };
  const [groups, scans, vm] = await Promise.all([
    read('/rest/v1/planning_facebook_group_performance', { select: '*', order: 'strong.desc,leads.desc,name.asc' }),
    read(facebookScanPath, { select: 'reported_at,matches,valid_leads,reporting_groups', order: 'reported_at.desc', limit: 15 }),
    read(facebookVmPath, { select: 'received_at,chrome_running', order: 'observed_at.desc', limit: 1 })
  ]);
  const host = env.FACEBOOK_VM_HOST;
  const vmLink = host && /^[a-z\d](?:[a-z\d.-]{0,251}[a-z\d])?$/i.test(host)
    ? 'rtsx://rdp%3a%2f%2f' + host + '?using=uri&action=connect' : '';
  return planningShell('facebook', 'Groups & scan health', 'See where leads come from and when One Stop Social last delivered a scan.',
    facebookNav('monitor') + facebookMonitorPage({
      e: planningEscape, groups, scans, vm, vmLink, queuePath: facebookQueuePath,
      stat: (label, value, hint, icon) => planningStat(label, value, hint, icon)
    }));
}

export async function handlePlanning(request, env, send = fetch) {
  const url = new URL(request.url);
  if (url.origin !== planningOrigin) return planningPage('Planning unavailable', '<main class="standalone"><h1>Use the live planning site</h1><a href="https://homebuyersco.com/planning/">Open Sales Planning</a></main>', { status: 404 });
  const path = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/';
  const method = request.method;
  try {
    if (method !== 'GET' && method !== 'POST') return new Response(null, { status: 405, headers: planningHeaders({ Allow: 'GET, POST' }) });
    if (method === 'POST') {
      const form = await planningForm(request);
      if (!form) return planningLogin('This form request wasn’t valid.', 403);
      if (path === '/planning/sign-in/') return await planningSignIn(form, send);
      if (path === '/planning/password-email/') return await planningSendLink(form, env, send);
      if (path === '/planning/set-password/') return await planningSetPassword(form, env, send);
      if (path === '/planning/sign-out/') {
        const response = planningRedirect(planningRoot, planningSessionCookie('', 0));
        response.headers.append('Set-Cookie', '__Secure-homebuyers-inbox-refresh=; Path=/chris-inbox/; Max-Age=0; Secure; HttpOnly; SameSite=Lax');
        return response;
      }
      const id = path.split('/')[3];
      if (path === '/planning/leads/' + id + '/' && planningUuid.test(id)) {
        const identity = await planningIdentity(request, send);
        return identity ? await planningSaveLead(id, form, identity, env, send) : planningRedirect(planningRoot);
      }
      if (path === facebookQueuePath + id + '/' && planningUuid.test(id)) {
        const identity = await planningIdentity(request, send);
        return identity ? await planningSaveFacebookLead(id, form, identity, env, send) : planningRedirect(planningRoot);
      }
      return new Response(null, { status: 404, headers: planningHeaders() });
    }
    if (path === '/planning/password-email/') return planningEmailPage();
    if (path === '/planning/set-password/') return planningPasswordPage();
    const identity = await planningIdentity(request, send);
    if (!identity) return path === planningRoot
      ? planningLogin(url.searchParams.get('password') === 'set' ? 'Password saved. You can sign in now.' : '')
      : planningRedirect(planningRoot);
    if (path === planningRoot) return await planningOverview(identity, env, send);
    if (path === '/planning/questions/') return await planningQuestions(url, identity, env, send);
    if (path === '/planning/leads/') return await planningLeads(url, identity, env, send);
    if (path === facebookQueuePath) return await planningFacebook(url, identity, env, send);
    if (path === facebookQueuePath + 'monitor/') return await planningFacebookMonitor(identity, env, send);
    if (path === facebookQueuePath + 'export.csv/') return await planningFacebookExport(identity, env, send);
    const id = path.split('/')[3];
    if (path === '/planning/leads/' + id + '/' && planningUuid.test(id)) return await planningLead(id, url, identity, env, send);
    return new Response(null, { status: 404, headers: planningHeaders() });
  } catch {
    return planningPage('Please try again', '<main class="standalone"><h1>Planning is temporarily unavailable.</h1><p>Wait a moment and try again.</p><a href="/planning/">Back to planning</a></main>', { status: 503 });
  }
}
