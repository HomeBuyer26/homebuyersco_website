import { facebookGrades, facebookInsight, facebookSourceContact } from './planning-facebook-insights.js';
import { facebookFields, facebookLeadCard, facebookLeadEdits, facebookMonitorPage, facebookOptions, facebookStatuses, facebookTemperatures } from './planning-facebook-workspace.js';
import { facebookEnrichment, facebookEnrichmentInput } from './planning-facebook-enrichment.js';
import { planningLeadCsv } from './planning-lead-export.js';
import { planningActivityCharts, planningActivityDays, planningYoutubePanel, planningYoutubeStats } from './planning-reporting.js';

const planningOrigin = 'https://homebuyersco.com';
const planningRoot = '/planning/';
const planningOwner = 'thehomebuyerscompany@gmail.com';
const planningName = 'Chris Beckman';
const planningProject = 'https://fqlyyqtopdpvfcutxppi.supabase.co';
const planningPublicKey = 'sb_publishable_e-AVZ7Y_ngvb34WZFdopuQ_bmD_lzP_';
const planningCookie = '__Host-homebuyers-planning';
const planningStages = {
  new: 'New', pending_confirmation: 'Needs confirmation', contacted: 'Contacted',
  offer: 'Offer out', under_contract: 'Under contract', closed: 'Closed', passed: 'Passed'
};
const planningLeadPath = '/rest/v1/planning_dot_deals';
const planningEditPath = '/rest/v1/planning_leads';
const planningQuestionsPath = '/rest/v1/website_questions';
const planningQueuePath = '/planning/leads/';
const planningMonitorPath = planningQueuePath + 'monitor/';
const planningQueueData = '/rest/v1/planning_lead_queue';
const planningPipelineData = '/rest/v1/planning_pipeline_totals';
const planningAppointmentsPath = '/rest/v1/chris_inbox_appointments';
const planningInboxPath = '/chris-inbox/';
const planningPipelineStages = {
  new: 'New', pending_confirmation: 'Needs confirmation', contacted: 'Contacted',
  evaluating: 'Evaluating', offer: 'Offer out', under_contract: 'Under contract', closed: 'Closed', passed: 'Passed'
};
const planningSourceLabels = { facebook: 'Facebook', dot: 'Dot' };
const planningOpenFilter = 'not.in.(closed,passed)';
const planningPriorityFilter = { source: 'eq.facebook', grade: 'in.(A,B)', stage: planningOpenFilter };
const planningQueueFields = 'id,source,stage,title,context,synopsis,next_action,follow_up_on,activity_at,grade,temperature,group_name';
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
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${planningEscape(title)} | Home Buyers CO Planning</title><link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/assets/planning.css?v=facebook-2">${screen === 'dashboard' ? '<link rel="stylesheet" href="/assets/planning-dashboard.css?v=activity">' : ''}${script ? '<script src="/assets/planning-password.js?v=2" defer></script>' : ''}${facebook ? '<link rel="stylesheet" href="/assets/planning-facebook.css?v=3"><script src="/assets/planning-facebook.js?v=2" defer></script>' : ''}</head><body class="${screen}">${content}</body></html>`, {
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
const planningCentralDay = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit'
});
const planningToday = (date) => {
  const parts = planningCentralDay.formatToParts(date);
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

function planningShell(active, title, subtitle, content, { facebook = false } = {}) {
  const nav = [
    ['dashboard', planningRoot, 'Dashboard', '▦'],
    ['leads', planningQueuePath, 'Leads', '▤'],
    ['inbox', planningInboxPath, 'Inbox', '✦']
  ].map(([key, href, label, icon]) =>
    `<a href="${href}"${active === key ? ' aria-current="page"' : ''}><span aria-hidden="true">${icon}</span>${label}</a>`
  ).join('');
  return planningPage(title, `<div class="shell"><aside class="rail">
    <a class="wordmark" href="${planningRoot}"><img src="/assets/home-buyers-wordmark-clean.png" alt="Home Buyers CO dashboard"></a>
    <p class="rail-label">Sales planning</p><nav aria-label="Planning">${nav}</nav>
    <div class="rail-foot"><div class="avatar" aria-hidden="true">CB</div><span>${planningName}</span><form method="post" action="/planning/sign-out/"><button type="submit">Sign out</button></form></div>
    </aside><main class="workspace"><header class="workspace-head"><div><h1>${planningEscape(title)}</h1><p>${planningEscape(subtitle)}</p></div><div class="today">${planningDay(planningToday())}</div></header>${content}</main></div>`,
  { screen: 'dashboard', facebook });
}

function planningStat(label, value, hint, icon, href) {
  const display = typeof value === 'string' ? planningEscape(value) : planningNumber(value);
  const content = `<span class="stat-icon" aria-hidden="true">${icon}</span><p>${label}</p><strong>${display}</strong><small>${hint}</small>`;
  return href ? `<a class="stat dashboard-stat-link" href="${planningEscape(href)}">${content}</a>` : `<article class="stat">${content}</article>`;
}

function planningQueueLink(params = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value != null));
  return planningQueuePath + (query.size ? '?' + query : '');
}

function planningQueueItemLink(row) {
  const prefix = row.source === 'facebook' ? planningQueuePath + 'facebook/' : planningQueuePath;
  return prefix + row.id + '/';
}

const planningLocalDate = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Chicago'
});

function planningLocalTime(value) {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime()) ? planningLocalDate.format(date) + ' CT' : '';
}

async function planningOptionalRows(env, send, path, jwt, params) {
  try {
    const response = await planningData(env, send, path, { jwt, params });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

function planningOverviewItems(rows, empty, showDue) {
  if (!rows?.length) return '<p class="dashboard-muted">' + (rows === null ? 'Temporarily unavailable.' : empty) + '</p>';
  const e = planningEscape;
  return `<ul class="dashboard-list">${rows.map((row) => `<li>
    <div><a href="${e(planningQueueItemLink(row))}">${e(row.title)}</a>
    <p>${e(row.next_action || row.context || planningPipelineStages[row.stage])}</p></div>
    <span class="tag">${showDue ? e(planningDay(row.follow_up_on)) : e(planningSourceLabels[row.source] + (row.grade ? ' · ' + row.grade : ''))}</span>
  </li>`).join('')}</ul>`;
}

async function planningActivity(days, jwt, env, send) {
  const first = days[0];
  try {
    const [dot, facebook] = await Promise.all([
      planningReadAll(planningLeadPath, { select: 'id,recorded_on', recorded_on: 'gte.' + first }, jwt, env, send),
      // Start at UTC midnight so the query includes the full first Central day.
      planningReadAll(facebookLeadPath, { select: 'id,received_at,grade', received_at: 'gte.' + first + 'T00:00:00Z' }, jwt, env, send)
    ]);
    return {
      dot: dot.map((row) => ({ day: row.recorded_on })),
      facebook: facebook.map((row) => ({ day: planningToday(new Date(row.received_at)), grade: row.grade }))
    };
  } catch {
    return null;
  }
}

async function planningOverview(jwt, env, send) {
  const day = planningToday();
  const days = planningActivityDays(day);
  const active = { stage: planningOpenFilter };
  const followUps = { ...active, follow_up_on: 'lte.' + day };
  const now = new Date().toISOString();
  const rows = (path, params) => planningOptionalRows(env, send, path, jwt, params);
  const [pipeline, due, dueLeads, highPriority, waiting, nextAppointments, scan, vm, activity, youtube] = await Promise.all([
    rows(planningPipelineData, { select: 'source,stage,total' }),
    planningMetric(env, send, planningQueueData, { select: 'id', ...followUps }, jwt),
    rows(planningQueueData, { select: planningQueueFields, ...followUps, limit: 4, order: 'follow_up_on.asc,activity_at.desc,id.asc' }),
    rows(planningQueueData, { select: planningQueueFields, ...planningPriorityFilter, limit: 4, order: 'grade.asc,activity_at.desc,id.asc' }),
    planningMetric(env, send, planningQuestionsPath, { select: 'id', inbox_status: 'eq.waiting' }, jwt),
    rows(planningAppointmentsPath, { select: 'id,title,starts_at', status: 'eq.scheduled', starts_at: 'gte.' + now, limit: 2, order: 'starts_at.asc,id.asc' }),
    rows(facebookScanPath, { select: 'reported_at,matches', order: 'reported_at.desc', limit: 1 }),
    rows(facebookVmPath, { select: 'received_at,chrome_running', order: 'observed_at.desc', limit: 1 }),
    planningActivity(days, jwt, env, send),
    planningYoutubeStats(env.YOUTUBE_DATA_API_KEY, send)
  ]);
  const tally = (check) => pipeline?.filter(check).reduce((total, row) => total + row.total, 0) ?? null;
  const open = (row) => row.stage !== 'closed' && row.stage !== 'passed';
  const offers = tally((row) => row.stage === 'offer' || row.stage === 'under_contract');
  const stages = Object.entries(planningPipelineStages)
    .map(([key, label]) => ({ key, label, count: tally((row) => row.stage === key) }))
    .filter(({ count }) => count > 0);
  const max = Math.max(1, ...stages.map(({ count }) => count));
  const e = planningEscape;
  const dueLink = planningQueueLink({ focus: 'due' });
  const priorityLink = planningQueueLink({ focus: 'priority' });
  const pulse = vm?.[0];
  const heartbeatLive = pulse && Date.now() - Date.parse(pulse.received_at) < 15 * 60e3;
  const vmSummary = vm === null ? 'Unavailable' : !pulse ? 'Waiting for heartbeat' :
    !heartbeatLive ? 'Heartbeat stale' : pulse.chrome_running ? 'Online · Chrome running' : 'Online · Chrome closed';
  const scanSummary = scan === null ? 'Unavailable' : scan.length ? planningLocalTime(scan[0].reported_at) + ' · ' + scan[0].matches + ' matches' : 'Waiting for a scan with new matches';
  const appointments = nextAppointments?.length
    ? `<ul class="dashboard-list">${nextAppointments.map((item) =>
        `<li><div><a href="${planningInboxPath}appointments/?edit=${e(item.id)}">${e(item.title)}</a><p>${e(planningLocalTime(item.starts_at))}</p></div></li>`
      ).join('')}</ul>`
    : `<p class="dashboard-muted">${nextAppointments === null ? 'Appointments are temporarily unavailable.' : 'No upcoming appointments.'}</p>`;
  return planningShell('dashboard', 'Dashboard', 'Your leads, follow-ups and conversations in one place.', `
    <section class="stats dashboard-stats" aria-label="Work to do">
      ${planningStat('Open leads', tally(open), 'Facebook and Dot', '▤', planningQueuePath)}
      ${planningStat('Follow-ups due', due, 'Today and overdue', '◷', dueLink)}
      ${planningStat('Offers and contracts', offers, 'Deals in progress', '◇', planningQueueLink({ focus: 'offers' }))}
      ${planningStat('Inbox waiting', waiting, 'Questions and requests', '✦', planningInboxPath + '?queue=waiting')}
    </section>
    <div class="overview-grid dashboard-grid">
      ${planningActivityCharts(days, activity)}
      <section class="panel dashboard-panel"><div class="panel-head"><h2>Follow-ups</h2><a href="${e(dueLink)}">View due →</a></div>
        ${planningOverviewItems(dueLeads, 'Nothing due today.', true)}</section>
      <section class="panel dashboard-panel"><div class="panel-head"><h2>Priority leads</h2><a href="${e(priorityLink)}">View A–B leads →</a></div>
        ${planningOverviewItems(highPriority, 'No open A–B Facebook leads.', false)}</section>
      <section class="panel dashboard-panel"><div class="panel-head"><h2>Pipeline</h2><a href="${e(planningQueueLink({ stage: 'all' }))}">All stages →</a></div>
        <div class="dashboard-source-list">${Object.entries(planningSourceLabels).map(([key, label]) =>
          `<a href="${e(planningQueueLink({ source: key }))}">${label}<strong>${planningNumber(tally((row) => row.source === key && open(row)))}</strong></a>`
        ).join('')}</div>
        ${stages.length ? `<ul class="bars">${stages.map(({ key, label, count }) =>
          `<li><a href="${e(planningQueueLink({ stage: key }))}">${label}</a><meter min="0" max="${max}" value="${count}" aria-label="${label}"></meter><strong>${count}</strong></li>`
        ).join('')}</ul>` : `<p class="dashboard-muted">${pipeline === null ? 'Pipeline temporarily unavailable.' : 'No leads yet.'}</p>`}
      </section>
      <section class="panel dashboard-panel"><div class="panel-head"><h2>Inbox and appointments</h2><a href="${planningInboxPath}">Open Inbox →</a></div>
        <p class="dashboard-muted">${waiting == null ? 'Inbox count temporarily unavailable.' : waiting === 0 ? 'No conversations waiting.' : waiting + (waiting === 1 ? ' conversation waiting.' : ' conversations waiting.')}</p>
        ${appointments}<a class="dashboard-inline-link" href="${planningInboxPath}appointments/">Manage appointments →</a>
      </section>
      <section class="panel dashboard-panel dashboard-monitor"><div class="panel-head"><h2>Facebook group monitoring</h2><a href="${planningMonitorPath}">Groups &amp; scan health →</a></div>
        <dl class="summary"><div><dt>VM heartbeat</dt><dd>${e(vmSummary)}</dd></div><div><dt>Latest lead delivery</dt><dd>${e(scanSummary)}</dd></div></dl>
      </section>
      ${planningYoutubePanel(youtube)}
    </div>`);
}

function planningStageOptions(value, emptyLabel) {
  return (emptyLabel ? `<option value="">${emptyLabel}</option>` : '') +
    Object.entries(planningStages).map(([key, label]) => `<option value="${key}"${key === value ? ' selected' : ''}>${label}</option>`).join('');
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
  const authorName = facebookText(input.author_name, 120);
  return {
    source_ref: sourceRef, post_url: postUrl, post_text: postText, comment_text: comment,
    author_name: authorName, group_name: facebookText(input.group_name, 160),
    ai_input: facebookEnrichmentInput({ post_text: postText, comment_text: comment, author_name: authorName }),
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

function facebookInsert(path, key, body, env, send) {
  const url = new URL(path, planningProject);
  url.searchParams.set('on_conflict', key);
  return send(url, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates,return=minimal'
    },
    body: JSON.stringify(body), signal: AbortSignal.timeout(5150)
  });
}

async function facebookSaveEnrichment(id, listing, env, send) {
  if (!env.FACEBOOK_ENRICHMENT_OPENAI_API_KEY || !env.SUPABASE_SECRET_KEY) return 'failed';
  const attempt = new Date().toISOString();
  const eligible = facebookEnrichmentEligibility();
  try {
    const claim = await planningData(env, send, facebookLeadPath, {
      method: 'PATCH',
      params: { id: 'eq.' + id, select: 'id', ...eligible },
      body: { ai_attempted_at: attempt }
    });
    if (!claim.ok) return 'failed';
    if (!(await claim.json()).length) return 'pending';
    const result = await facebookEnrichment(listing, env, send);
    if (!result) return 'failed';
    const saved = await planningData(env, send, facebookLeadPath, {
      method: 'PATCH', params: { id: 'eq.' + id, ai_attempted_at: 'eq.' + attempt, ai_enriched_at: 'is.null', select: 'id' },
      body: { ai_enrichment: result, ai_enriched_at: new Date().toISOString(), ai_input: null }
    });
    return saved.ok && (await saved.json()).length ? 'saved' : 'failed';
  } catch {
    return 'failed';
  }
}

function facebookEnrichmentEligibility() {
  const cooldown = new Date(Date.now() - 10 * 60e3).toISOString();
  return { ai_enriched_at: 'is.null', or: '(ai_attempted_at.is.null,ai_attempted_at.lt.' + cooldown + ')' };
}

async function facebookDrainEnrichment(env, send) {
  const concurrent = 5;
  // Leave time for provider and database timeouts inside the Pages background window.
  const startBy = Date.now() + 6500;
  try {
    const response = await planningData(env, send, facebookLeadPath, {
      params: {
        select: 'id,ai_input', ...facebookEnrichmentEligibility(), ai_input: 'not.is.null',
        order: 'ai_attempted_at.asc.nullsfirst,id.asc', limit: 25
      }
    });
    if (!response.ok) return;
    const queue = await response.json();
    for (let offset = 0; offset < queue.length && Date.now() < startBy; offset += concurrent) {
      await Promise.all(queue.slice(offset, offset + concurrent).map(({ id, ai_input }) =>
        facebookSaveEnrichment(id, ai_input, env, send)));
    }
  } catch {
    // Pending or interrupted jobs remain available for the next signed heartbeat.
  }
}

function facebookScheduleEnrichment(env, send, ctx) {
  if (env.FACEBOOK_ENRICHMENT_OPENAI_API_KEY && ctx?.waitUntil) ctx.waitUntil(facebookDrainEnrichment(env, send));
}

export async function handleFacebookVmHeartbeat(request, env, send = fetch, ctx) {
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
    if (saved.ok) facebookScheduleEnrichment(env, send, ctx);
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
      const saved = await facebookInsert(facebookLeadPath, 'source_ref', native ? unique : unique[0], env, send);
      if (!saved.ok) return reply(503, { error: 'Lead could not be saved. Retry later.' });
      facebookScheduleEnrichment(env, send, ctx);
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

function planningQueueFilters(params, legacy = false) {
  const allowed = (options, value, fallback = '') => Object.hasOwn(options, value) ? value : fallback;
  const source = legacy ? 'facebook' : allowed(planningSourceLabels, params.get('source'));
  const stages = { open: 'Open stages', all: 'All stages', ...planningPipelineStages };
  const requestedStage = legacy ? params.get('status') || 'new' : params.get('stage');
  const stage = allowed(stages, requestedStage, legacy ? 'all' : 'open');
  const focus = allowed(planningQueueFocus, params.get('focus'));
  const page = Math.min(10000, Math.max(1, Math.floor(Number(params.get('page'))) || 1));
  return {
    source, stage, focus, page,
    temperature: source === 'dot' ? '' : allowed(facebookTemperatures, params.get('temperature')),
    grade: source === 'dot' ? '' : allowed(facebookGrades, params.get('grade')),
    group: source === 'dot' ? '' : facebookText(params.get('group'), 160)
  };
}

const planningQueueFocus = { '': 'All leads', due: 'Follow-ups due', priority: 'Priority grades A–B', offers: 'Offers and contracts' };
const planningExportPath = planningQueuePath + 'export.csv';
const planningFacebookDetailPath = planningQueuePath + 'facebook/';

function planningQueueTools(onMonitor = false) {
  return `<nav class="queue-tools" aria-label="Lead tools">
    ${onMonitor ? '<a href="' + planningQueuePath + '">← All leads</a>' : '<a href="' + planningMonitorPath + '">Groups &amp; scan health →</a>'}
    <a href="${planningExportPath}" download>Export all leads CSV ↓</a>
  </nav>`;
}

function planningFacebookCard(lead, env, { displayTitle, defaultOpen = false } = {}) {
  return facebookLeadCard(lead, {
    e: planningEscape, day: planningDay, permalink: facebookPermalink, queuePath: planningFacebookDetailPath,
    aiEnabled: Boolean(env.FACEBOOK_ENRICHMENT_OPENAI_API_KEY), displayTitle, defaultOpen,
    drafts: facebookDrafts([lead.post_text, lead.comment_text].filter(Boolean).join('\n'), lead.temperature)
  });
}

function planningDotCard(lead) {
  const e = planningEscape;
  const context = ['Dot', lead.context].filter(Boolean).join(' · ');
  const next = lead.follow_up_on ? 'Follow up ' + planningDay(lead.follow_up_on) : lead.next_action;
  return `<article class="facebook-card planning-dot-card">
    <a class="planning-dot-link" href="${e(planningQueueItemLink(lead))}">
      <span class="facebook-grade dot-source-icon" aria-hidden="true">D</span>
      <span class="facebook-card-main"><span class="facebook-context">${e(context)}</span>
        <span class="facebook-card-title">${e(lead.title)}</span>
        ${lead.synopsis ? '<span class="facebook-summary">' + e(lead.synopsis) + '</span>' : ''}
        ${next ? '<span class="facebook-next">' + e(next) + '</span>' : ''}
      </span>
      <span class="facebook-card-tools"><span class="tag stage-${e(lead.stage)}">${e(planningPipelineStages[lead.stage])}</span><span class="facebook-flip-label">Details →</span></span>
    </a></article>`;
}

async function planningLeads(url, jwt, env, send) {
  const filters = planningQueueFilters(url.searchParams);
  const { source, stage, focus, page, temperature, grade, group } = filters;
  const limit = 30;
  const params = {
    select: planningQueueFields, limit, offset: (page - 1) * limit,
    order: (focus === 'due' ? 'follow_up_on.asc,' : focus === 'priority' || source === 'facebook' ? 'grade.asc.nullslast,' : '') +
      'activity_at.desc.nullslast,source.asc,id.asc'
  };
  const scope = [];
  if (stage === 'open') scope.push('stage.' + planningOpenFilter);
  else if (stage !== 'all') scope.push('stage.eq.' + stage);
  if (focus === 'due') scope.push('stage.' + planningOpenFilter, 'follow_up_on.lte.' + planningToday());
  if (focus === 'priority') scope.push('stage.' + planningOpenFilter, 'grade.in.(A,B)');
  if (focus === 'offers') scope.push('stage.in.(offer,under_contract)');
  if (scope.length) params.and = '(' + [...new Set(scope)].join(',') + ')';
  if (source) params.source = 'eq.' + source;
  if (temperature) params.temperature = 'eq.' + temperature;
  if (grade) params.grade = 'eq.' + grade;
  if (group) params.group_name = 'eq."' + group.replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '"';
  const e = planningEscape;
  const subtitle = 'Review leads, work follow-ups and update deal stages.';
  const shell = (content) => planningShell('leads', 'Leads', subtitle, planningQueueTools() + content, { facebook: true });
  const response = await planningData(env, send, planningQueueData, { jwt, params, count: true });
  if (!response.ok && response.status !== 416) return shell('<div class="panel empty" role="status"><strong>Leads are temporarily unavailable.</strong><p>Refresh in a moment to try again.</p></div>');
  const total = planningCount(response);
  if (page > 1 && total != null && total <= (page - 1) * limit) {
    return planningRedirect(planningQueueLink({ ...filters, page: Math.max(1, Math.ceil(total / limit)) }));
  }
  const index = response.ok ? await response.json() : [];
  const ids = index.filter((lead) => lead.source === 'facebook' && planningUuid.test(lead.id)).map((lead) => lead.id);
  const facebook = ids.length ? await planningOptionalRows(env, send, facebookLeadPath, jwt, { select: facebookFields, id: 'in.(' + ids.join(',') + ')' }) : [];
  const facebookById = new Map((facebook || []).map((lead) => [lead.id, lead]));
  const options = (values, selected) => facebookOptions(values, selected, e);
  const link = (destination) => e(planningQueueLink({ ...filters, page: destination }));
  const gradeOptions = Object.fromEntries(Object.entries(facebookGrades).map(([value, label]) => [value, value + ' · ' + label]));
  const stageOptions = { open: 'Open stages', all: 'All stages', ...planningPipelineStages };
  const cards = index.map((row) => {
    if (row.source === 'dot') return planningDotCard(row);
    const lead = facebookById.get(row.id);
    return lead ? planningFacebookCard(lead, env, { displayTitle: row.title }) : '';
  }).join('');
  return shell(`<section class="panel facebook-toolbar queue-toolbar" aria-label="Lead filters"><form class="filters" action="${planningQueuePath}">
      <label>Source<select name="source">${options({ '': 'All sources', ...planningSourceLabels }, source)}</select></label>
      <label>Stage<select name="stage">${options(stageOptions, stage)}</select></label>
      <label>View<select name="focus">${options(planningQueueFocus, focus)}</select></label>
      <label>Grade<select name="grade">${options({ '': 'Any grade', ...gradeOptions }, grade)}</select></label>
      <label>Temperature<select name="temperature">${options({ '': 'Any temperature', ...facebookTemperatures }, temperature)}</select></label>
      ${group ? '<input type="hidden" name="group" value="' + e(group) + '">' : ''}
      <button class="action" type="submit">Apply filters</button>
    </form><div class="queue-filter-summary"><span>${total == null ? 'Lead results' : planningNumber(total) + (total === 1 ? ' lead' : ' leads')}${group ? ' · ' + e(group) : ''}</span>
      ${source || stage !== 'open' || focus || temperature || grade || group ? '<a href="' + planningQueuePath + '">Reset filters</a>' : ''}
    </div></section>
    ${facebook === null ? '<p class="notice" role="status">Facebook card details are temporarily unavailable.</p>' : ''}
    <div class="facebook-queue">${cards || '<div class="panel empty"><strong>' + (index.length ? 'Lead cards could not be loaded.' : 'No leads match this view.') + '</strong><p>' + (index.length ? 'Refresh in a moment to try again.' : 'Change the filters to see more leads.') + '</p></div>'}</div>
    ${page > 1 || (total == null ? index.length === limit : page * limit < total) ? `<nav class="pagination" aria-label="Lead pages"><span>Page ${page}</span><div>${page > 1 ? `<a href="${link(page - 1)}">← Previous</a>` : ''}${(total == null ? index.length === limit : page * limit < total) ? `<a href="${link(page + 1)}">Next →</a>` : ''}</div></nav>` : ''}`);
}

function facebookBack(id, flag, value) {
  return planningRedirect(planningFacebookDetailPath + id + '/?' + new URLSearchParams({ [flag]: value }));
}

async function planningFacebookDetail(id, url, jwt, env, send) {
  const result = await planningData(env, send, facebookLeadPath, { jwt, params: { id: 'eq.' + id, select: facebookFields, limit: 1 } });
  if (!result.ok) throw new Error('Facebook lead could not be loaded.');
  const [lead] = await result.json();
  if (!lead) return planningPage('Lead unavailable', '<main class="standalone"><h1>Lead unavailable</h1><a href="/planning/leads/">Back to leads</a></main>', { status: 404 });
  const notices = {
    pending: 'Enrichment is already saved or waiting to retry.',
    failed: 'Enrichment is temporarily unavailable.',
    saved: 'Lead enrichment saved.'
  };
  const ai = url.searchParams.get('ai');
  const notice = url.searchParams.has('saved') ? 'Lead saved.' : Object.hasOwn(notices, ai) ? notices[ai] : '';
  return planningShell('leads', 'Facebook lead', 'Review the contact, deal details and original post.', `<a class="back" href="${planningQueuePath}">← All leads</a>
    ${notice ? '<p class="notice" role="status">' + notice + '</p>' : ''}
    ${planningFacebookCard(lead, env, { defaultOpen: true })}`, { facebook: true });
}

async function planningSaveFacebookLead(id, form, jwt, env, send) {
  if (form.get('edit') === 'enrich') {
    const response = await planningData(env, send, facebookLeadPath, {
      jwt, params: { id: 'eq.' + id, select: 'id,post_text,comment_text,author_name' }
    });
    if (!response.ok) throw new Error('Facebook lead could not be loaded.');
    const [lead] = await response.json();
    if (!lead) return new Response(null, { status: 404, headers: planningHeaders() });
    return facebookBack(id, 'ai', await facebookSaveEnrichment(id, facebookEnrichmentInput(lead), env, send));
  }
  const edits = facebookLeadEdits(form);
  if (!edits) return planningPage('Check the lead details', `<main class="standalone"><h1>Check the lead details</h1><p>Review the email, US phone number, Facebook profile, date and deal numbers.</p><a href="${planningFacebookDetailPath}${id}/">Back to the lead</a></main>`, { status: 400 });
  const response = await planningData(env, send, facebookLeadPath, {
    jwt, method: 'PATCH', params: { id: 'eq.' + id, select: 'id' }, body: edits
  });
  if (!response.ok) throw new Error('Facebook lead changes could not be saved.');
  if (!(await response.json()).length) return new Response(null, { status: 404, headers: planningHeaders() });
  return facebookBack(id, 'saved', '1');
}

async function planningReadAll(path, params, jwt, env, send) {
  const rows = [];
  const limit = 250;
  for (;;) {
    const previous = rows.at(-1)?.id;
    const result = await planningData(env, send, path, {
      jwt, params: { ...params, order: 'id.asc', limit, ...(previous ? { id: 'gt.' + previous } : {}) }
    });
    if (!result.ok) throw new Error('Lead records could not be read.');
    const batch = await result.json();
    rows.push(...batch);
    if (batch.length < limit) return rows;
  }
}

async function planningExport(jwt, env, send) {
  const facebookExportFields = facebookFields + ',source_ref,suggested_grade,status_updated_at';
  const [dot, facebook] = await Promise.all([
    planningReadAll(planningLeadPath, { select: planningFields }, jwt, env, send),
    planningReadAll(facebookLeadPath, { select: facebookExportFields }, jwt, env, send)
  ]);
  return new Response(planningLeadCsv(dot, facebook, planningPipelineStages), {
    headers: planningHeaders({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="home-buyers-leads-' + planningToday() + '.csv"'
    })
  });
}

async function planningFacebookMonitor(jwt, env, send) {
  const read = (path, params) => planningOptionalRows(env, send, path, jwt, params);
  const [groups, scans, vm] = await Promise.all([
    read('/rest/v1/planning_facebook_group_performance', { select: '*', order: 'strong.desc,leads.desc,name.asc' }),
    read(facebookScanPath, { select: 'reported_at,matches,valid_leads,reporting_groups', order: 'reported_at.desc', limit: 15 }),
    read(facebookVmPath, { select: 'received_at,chrome_running', order: 'observed_at.desc', limit: 1 })
  ]);
  const host = env.FACEBOOK_VM_HOST;
  const vmLink = host && /^[a-z\d](?:[a-z\d.-]{0,251}[a-z\d])?$/i.test(host)
    ? 'rtsx://rdp%3a%2f%2f' + host + '?using=uri&action=connect' : '';
  return planningShell('leads', 'Groups & scan health', 'See which Facebook groups produce leads and when One Stop Social last delivered matches.',
    planningQueueTools(true) + facebookMonitorPage({
      e: planningEscape, groups, scans, vm, vmLink, queuePath: planningQueuePath,
      stat: planningStat
    }), { facebook: true });
}

function planningFacebookId(path) {
  const prefix = path.startsWith(facebookQueuePath) ? facebookQueuePath : planningFacebookDetailPath;
  if (!path.startsWith(prefix)) return null;
  const id = path.slice(prefix.length, -1);
  return planningUuid.test(id) ? id : null;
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
      const facebookId = planningFacebookId(path);
      if (facebookId) {
        const identity = await planningIdentity(request, send);
        return identity ? await planningSaveFacebookLead(facebookId, form, identity, env, send) : planningRedirect(planningRoot);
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
    if (path === '/planning/questions/') {
      const queue = url.searchParams.get('status') === 'closed' ? '?queue=closed' : '';
      return planningRedirect(planningInboxPath + queue);
    }
    if (path === '/planning/leads/') return await planningLeads(url, identity, env, send);
    if (path === facebookQueuePath) return planningRedirect(planningQueueLink(planningQueueFilters(url.searchParams, true)));
    if (path === facebookQueuePath + 'monitor/') return planningRedirect(planningMonitorPath);
    if (path === planningMonitorPath) return await planningFacebookMonitor(identity, env, send);
    if ([planningExportPath + '/', facebookQueuePath + 'export.csv/', planningQueuePath + 'facebook.csv/'].includes(path)) {
      return await planningExport(identity, env, send);
    }
    const facebookId = planningFacebookId(path);
    if (facebookId && path.startsWith(facebookQueuePath)) return planningRedirect(planningFacebookDetailPath + facebookId + '/' + url.search);
    if (facebookId) return await planningFacebookDetail(facebookId, url, identity, env, send);
    const id = path.split('/')[3];
    if (path === '/planning/leads/' + id + '/' && planningUuid.test(id)) return await planningLead(id, url, identity, env, send);
    return new Response(null, { status: 404, headers: planningHeaders() });
  } catch {
    return planningPage('Please try again', '<main class="standalone"><h1>Planning is temporarily unavailable.</h1><p>Wait a moment and try again.</p><a href="/planning/">Back to planning</a></main>', { status: 503 });
  }
}
