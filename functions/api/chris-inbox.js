const chrisInboxRoot = '/chris-inbox/';
const chrisRefreshName = '__Secure-homebuyers-inbox-refresh';
const chrisQ = '/rest/v1/website_questions';
const chrisR = '/rest/v1/chris_inbox_replies';
const chrisM = '/rest/v1/chris_inbox_live_messages';
const chrisA = '/rest/v1/chris_inbox_appointments';
const chrisP = '/rest/v1/chris_inbox_preferences';
const chrisZones = {
  'America/New_York': 'Eastern',
  'America/Chicago': 'Central',
  'America/Denver': 'Mountain',
  'America/Phoenix': 'Arizona',
  'America/Los_Angeles': 'Pacific',
  'America/Anchorage': 'Alaska',
  'Pacific/Honolulu': 'Hawaii'
};
const chrisDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const chrisPrefFields = 'timezone,duration_minutes,weekly_hours,booking_enabled,public_context';
const chrisEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const chrisNotice = {
  saved: 'Changes saved.',
  sent: 'Reply sent.',
  pending: 'Delivery could not be confirmed. You can retry this reply.',
  'alert-sent': 'Resend accepted the Gmail alert.',
  'alert-pending': 'The Gmail alert could not be confirmed. The inquiry is saved in your inbox.',
  conflict: 'That time overlaps another appointment or is no longer available.',
  invalid: 'Check the details and try again.',
  missing: 'That item is no longer available.',
  mail: 'Email isn’t available right now. You can reply from your mail app.'
};
const chrisIcons = {
  messages: '<path d="M21 11.5a9 9 0 0 1-9 8.5 10 10 0 0 1-3.8-.7L3 21l1.7-4.5A8 8 0 0 1 3 11.5a9 9 0 0 1 18 0Z"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01" stroke-width="2.7"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2m4 0h2"/>',
  appointments: '<path d="M20 11a8 8 0 1 1-8-8m0 3v5l3 2m2-9 2 2 3-3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  back: '<path d="m14 5-7 7 7 7"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 8A7.5 7.5 0 0 1 19 8m-14 8a7.5 7.5 0 0 0 13.5 0"/>'
};

function chrisIcon(name) {
  return `<svg class="app-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${chrisIcons[name]}</svg>`;
}

function chrisLink(view = 'messages', params = {}) {
  const query = new URLSearchParams(params).toString();
  return chrisInboxRoot + (view === 'messages' ? '' : view + '/') + (query ? '?' + query : '');
}

function chrisPage({ view, content, owner = false, thread = false, notice = '', status = 200 }) {
  const navigation = ['messages', 'calendar', 'appointments', 'settings'].map(name =>
    `<a href="${chrisLink(name)}"${name === view ? ' aria-current="page"' : ''}>${chrisIcon(name)}<span>${name[0].toUpperCase() + name.slice(1)}</span></a>`
  ).join('');
  const headers = planningHeaders({
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; manifest-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
  });
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101719">
    <meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Chris’s Inbox">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <link rel="manifest" href="/chris-inbox/manifest.webmanifest"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <link rel="stylesheet" href="/assets/chris-inbox.css"><link rel="icon" href="/favicon.ico">
    ${owner && view === 'messages' ? '<script src="/assets/chris-inbox.js" defer></script>' : ''}
    <meta name="robots" content="noindex,nofollow,noarchive"><title>Chris’s Inbox | Home Buyers CO</title></head>
    <body class="inbox-body"><main class="inbox-app" data-active-view="${view}" data-thread-open="${thread}">
      <header class="app-top"><div class="app-identity"><img src="/apple-touch-icon.png" alt="" width="44" height="44">
      <div><span class="app-eyebrow">HOME BUYERS CO</span><h1>Chris’s Inbox</h1><span class="app-connection">${owner ? 'Private workspace' : 'Sign-in required'}</span></div></div>
      ${owner ? '<form action="/chris-inbox/sign-out/" method="post"><button class="pat-secondary app-quiet" type="submit">Sign out</button></form>' : ''}</header>
      ${notice ? `<p id="inbox-status" class="app-status" role="status">${planningEscape(notice)}</p>` : ''}
      ${owner ? `<nav class="app-nav" aria-label="Inbox views">${navigation}</nav>` : ''}
      <div class="app-workspace">${content}</div>
      <footer class="app-footer"><a href="/">Website</a><a href="/planning/">Dashboard</a><a href="/planning/leads/">Leads</a></footer>
    </main></body></html>`, { status, headers });
}

function chrisLogin(notice = '', status = 200) {
  return chrisPage({ view: 'login', notice, status, content:
    `<section id="inbox-login"><h2>Sign in to your inbox</h2><p>Use your Home Buyers CO Planning email and password.</p>
    <form action="/chris-inbox/sign-in/" method="post"><label>Email<input name="email" type="email" autocomplete="username" maxlength="254" required></label>
    <label>Password<input name="password" type="password" autocomplete="current-password" maxlength="128" required></label>
    <label class="inbox-remember"><input name="remember" type="checkbox" checked> Keep me signed in on this device</label>
    <button class="app-save" type="submit">Sign in</button></form>
    <p><a href="/planning/password-email/">Set or reset your password</a></p></section>` });
}

function chrisRefreshCookie(value, age) {
  return `${chrisRefreshName}=${value}; Path=${chrisInboxRoot}; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;
}

function chrisCanRefresh(token) {
  return typeof token === 'string' && /^[A-Za-z0-9_-]{8,512}$/.test(token);
}

function chrisAddSession(response, login, remember) {
  response.headers.append('Set-Cookie', planningSessionCookie(login.access_token, Math.min(login.expires_in || 3600, 3600)));
  response.headers.append('Set-Cookie', remember && chrisCanRefresh(login.refresh_token)
    ? chrisRefreshCookie(login.refresh_token, 14 * 86400) : chrisRefreshCookie('', 0));
  return response;
}

async function chrisSession(request, send) {
  const jwt = await planningIdentity(request, send);
  if (jwt) return { jwt };
  const refresh = request.headers.get('Cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(chrisRefreshName + '='))?.slice(chrisRefreshName.length + 1);
  if (!chrisCanRefresh(refresh)) return {};
  const response = await planningAuth('/auth/v1/token?grant_type=refresh_token', {
    body: { refresh_token: refresh }, send
  });
  if (response.status === 400 || response.status === 401 || response.status === 403) return {};
  if (!response.ok) throw new Error('Session refresh unavailable.');
  const login = await response.json();
  if (!planningIsOwner(login.user) || !planningToken.test(login.access_token) || !planningHasPassword(login.access_token)) return {};
  return { jwt: login.access_token, login };
}

async function chrisRead(env, send, jwt, table, params) {
  const response = await planningData(env, send, table, { jwt, params });
  if (!response.ok) throw new Error('Inbox data unavailable.');
  return response.json();
}

async function chrisPrefs(env, send, jwt) {
  const [prefs] = await chrisRead(env, send, jwt, chrisP, { id: 'eq.1', select: chrisPrefFields });
  if (!prefs) throw new Error('Inbox preferences unavailable.');
  return prefs;
}

function chrisTime(value, timezone, options = { dateStyle: 'medium', timeStyle: 'short' }) {
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: timezone }).format(new Date(value));
}

function chrisLocalParts(value, timezone) {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const { year, month, day, hour, minute } = Object.fromEntries(format.formatToParts(new Date(value)).map(({ type, value }) => [type, value]));
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

function chrisUtcTime(local, timezone) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local)) return null;
  const target = Date.parse(local + 'Z');
  if (!Number.isFinite(target)) return null;
  let utc = target;
  for (let attempt = 0; attempt < 3; attempt++) {
    const guess = chrisLocalParts(utc, timezone);
    if (guess === local) return new Date(utc).toISOString();
    utc += target - Date.parse(guess + 'Z');
  }
  return null;
}

function chrisStatus(row) {
  if (row.inbox_status === 'closed') return ['closed', 'Closed'];
  if (row.inbox_status === 'replied') return ['human', 'Replied'];
  return ['waiting', row.request_kind === 'live' ? 'Live request' : 'Needs Chris'];
}

function chrisThreadList(rows, selected, zone, query) {
  return rows.map(row => {
    const [state, label] = chrisStatus(row);
    const contact = row.email || 'Website visitor';
    return `<div class="app-thread-row app-thread-${state}${selected === row.id ? ' app-thread-selected' : ''}">
      <a class="app-thread-open" href="${planningEscape(chrisLink('messages', { ...query, id: row.id }))}"${selected === row.id ? ' aria-current="true"' : ''}>
      <span class="app-avatar" aria-hidden="true">${planningEscape(contact.slice(0, 1).toUpperCase())}</span>
      <span class="app-thread-text"><span class="app-thread-title"><strong>${planningEscape(contact)}</strong>
      <time datetime="${row.created_at}">${chrisTime(row.created_at, zone, { month: 'short', day: 'numeric' })}</time></span>
      <span class="app-thread-preview">${planningEscape(row.question)}</span><span class="app-thread-meta"><span class="app-thread-state state-${state}">${label}</span></span></span>
      </a></div>`;
  }).join('') || '<p class="app-empty">No conversations in this view.</p>';
}

function chrisThreadDetail(row, replies, liveMessages, zone, query) {
  if (!row) return `<section class="app-empty-detail">${chrisIcon('messages')}<h2>Choose a conversation</h2><p>Select a message to read it and reply.</p></section>`;
  const [, label] = chrisStatus(row);
  const contact = row.email || 'Website visitor';
  const contactLabel = row.email
    ? `<a href="mailto:${encodeURIComponent(row.email).replace('%40', '@')}">${planningEscape(contact)}</a>` : contact;
  const status = row.inbox_status === 'closed' ? 'waiting' : 'closed';
  const pending = replies.find(item => item.channel === 'email' && !item.accepted_at && Date.now() - Date.parse(item.created_at) < 23 * 3600000);
  const transcript = [{ message: row.question, created_at: row.created_at, visitor: true },
    ...liveMessages.map(item => ({ ...item, visitor: true })), ...replies].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const log = transcript.map(item => {
    const delivery = item.visitor ? 'Visitor' : item.channel === 'web' ? 'Chris · live chat' : item.accepted_at ? 'Chris · email' : 'Chris · email pending';
    return `<div class="pat-message ${item.visitor ? 'app-visitor' : 'pat-you'}"><small>${delivery} · ${chrisTime(item.created_at, zone)}</small><p>${planningEscape(item.message)}</p></div>`;
  }).join('');
  const action = '/chris-inbox/reply/';
  const retryAlert = row.request_kind === 'follow_up' && !row.owner_alert_id
    ? `<form action="/chris-inbox/retry-alert/" method="post"><input type="hidden" name="id" value="${row.id}">
       <button class="pat-secondary" type="submit">Retry Gmail alert</button></form>` : '';
  const replyForm = pending ? `<form class="app-composer" action="${action}" method="post"><input type="hidden" name="question_id" value="${row.id}">
    <input type="hidden" name="reply_id" value="${pending.id}"><input type="hidden" name="channel" value="email">
    <button class="app-save" type="submit">Retry email reply</button></form>` : `
    <form class="app-composer" action="${action}" method="post"><input type="hidden" name="question_id" value="${row.id}">
    <input type="hidden" name="reply_id" value="${crypto.randomUUID()}">
    <label class="app-sr" for="inbox-reply">Reply as Chris</label><textarea id="inbox-reply" name="message" rows="2" placeholder="Message as Chris…" required maxlength="4000"></textarea>
    <div class="inbox-reply-actions">${row.request_kind === 'live' ? '<button class="app-save" type="submit" name="channel" value="web">Send live reply</button>' : ''}
    ${row.email ? '<button class="app-save" type="submit" name="channel" value="email">Send email reply</button>' : ''}</div></form>`;
  return `<section class="app-message-detail"><div class="app-section-head app-chat-head">
    <a class="app-icon-button inbox-back" href="${planningEscape(chrisLink('messages', query))}" aria-label="Back to messages">${chrisIcon('back')}</a>
    <div class="app-chat-contact"><p id="inbox-contact">${contactLabel}</p><span class="pat-inbox-note">${label}</span></div>
    <a class="app-icon-button" href="${planningEscape(chrisLink('messages', { ...query, id: row.id }))}" aria-label="Refresh conversation">${chrisIcon('refresh')}</a></div>
    <div class="pat-live-actions"><form action="/chris-inbox/question-status/" method="post"><input type="hidden" name="id" value="${row.id}">
    <button class="pat-secondary" type="submit" name="status" value="${status}">${status === 'closed' ? 'Close' : 'Reopen'}</button></form>
    <a class="pat-secondary" href="${planningEscape(chrisLink('appointments', { from: row.id }))}">Add appointment</a>${retryAlert}</div>
    <div id="inbox-log" class="pat-log">${log}</div>${row.inbox_status === 'closed' ? '' : replyForm}</section>`;
}

async function chrisMessages(url, env, send, jwt, prefs) {
  const { searchParams } = url;
  const selected = searchParams.get('id');
  const raw = searchParams.get('q')?.trim().slice(0, 70) || '';
  const search = raw.replace(/[^\p{L}\p{N}@.+' -]/gu, ' ').trim();
  const queue = ['waiting', 'closed'].includes(searchParams.get('queue')) ? searchParams.get('queue') : 'all';
  const page = Math.min(10000, Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1));
  const query = { ...(queue === 'all' ? {} : { queue }), ...(raw ? { q: raw } : {}), ...(page > 1 ? { page } : {}) };
  const fields = 'id,email,question,created_at,inbox_status,request_kind';
  const selection = planningUuid.test(selected ?? '') ? { id: 'eq.' + selected } : null;
  const [found, records, replies, liveMessages] = await Promise.all([
    chrisRead(env, send, jwt, chrisQ, { select: fields, order: 'created_at.desc,id.desc', limit: 21, offset: (page - 1) * 20,
      ...(search ? { or: `(email.ilike.*${search}*,question.ilike.*${search}*)` } : {}),
      ...(queue === 'all' ? {} : { inbox_status: 'eq.' + queue }) }),
    selection ? chrisRead(env, send, jwt, chrisQ, { select: fields + ',owner_alert_id', ...selection, limit: 1 }) : [],
    selection ? chrisRead(env, send, jwt, chrisR, { select: 'id,message,created_at,accepted_at,channel', question_id: 'eq.' + selected, order: 'created_at.asc,id.asc', limit: 200 }) : [],
    selection ? chrisRead(env, send, jwt, chrisM, { select: 'message,created_at', question_id: 'eq.' + selected, order: 'created_at.asc,id.asc', limit: 200 }) : []
  ]);
  const filters = Object.entries({ all: 'All', waiting: 'Needs Chris', closed: 'Closed' }).map(([key, label]) =>
    `<a href="${planningEscape(chrisLink('messages', { ...(raw ? { q: raw } : {}), ...(key === 'all' ? {} : { queue: key }) }))}"${key === queue ? ' aria-current="true"' : ''}>${label}</a>`).join('');
  const previous = page > 1 ? `<a class="pat-secondary" href="${planningEscape(chrisLink('messages', { ...query, page: page - 1 }))}">Previous</a>` : '';
  const next = found.length > 20 ? `<a class="pat-secondary" href="${planningEscape(chrisLink('messages', { ...query, page: page + 1 }))}">Next</a>` : '';
  const content = `<section id="inbox-threads" class="app-messages-list"><div class="app-section-head"><div><h2>Messages</h2><p>Live chats and website requests</p></div>
    <a class="app-icon-button" href="${planningEscape(chrisLink('messages', query))}" aria-label="Refresh inbox">${chrisIcon('refresh')}</a></div>
    <form class="app-search" action="${chrisInboxRoot}">${chrisIcon('search')}<input type="search" name="q" value="${planningEscape(raw)}" placeholder="Search conversations" aria-label="Search conversations">
    ${queue === 'all' ? '' : `<input type="hidden" name="queue" value="${queue}">`}<button class="app-sr" type="submit">Search</button></form>
    <nav class="app-segment" aria-label="Conversation filter">${filters}</nav><div class="app-thread-list">${chrisThreadList(found.slice(0, 20), selected, prefs.timezone, query)}</div>
    ${previous || next ? `<div class="inbox-pagination">${previous}${next}</div>` : ''}</section>
    ${chrisThreadDetail(records[0], replies, liveMessages, prefs.timezone, query)}`;
  return { content, thread: Boolean(records[0]) };
}

const chrisAppointmentFields = 'id,question_id,title,contact_email,starts_at,ends_at,meeting_url,notes,status';

function chrisCalendarDate(day, delta) {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

function chrisCalendarDay(date) {
  return new Date(date + 'T12:00:00Z').getUTCDay();
}

function chrisMeetingUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && value.length <= 500 ? url.href : null;
  } catch {
    return null;
  }
}

function chrisAppointmentCard(row, zone) {
  const localDay = chrisLocalParts(row.starts_at, zone).slice(0, 10);
  const meeting = chrisMeetingUrl(row.meeting_url);
  const [state, label] = {
    scheduled: ['confirmed', 'Scheduled'],
    completed: ['human', 'Completed'],
    cancelled: ['closed', 'Cancelled']
  }[row.status];
  return `<details class="app-appointment"><summary class="app-appointment-summary">
      <span class="app-appointment-date"><small>${chrisTime(row.starts_at, zone, { month: 'short' })}</small><strong>${Number(localDay.slice(8))}</strong></span>
      <span class="app-appointment-info"><strong>${planningEscape(row.title)}</strong><small>${chrisTime(row.starts_at, zone)} – ${chrisTime(row.ends_at, zone, { timeStyle: 'short' })}</small></span>
      <span class="app-thread-state state-${state}">${label}</span></summary>
      <div class="app-appointment-content">${row.contact_email ? `<p>${planningEscape(row.contact_email)}</p>` : ''}
      ${row.notes ? `<p class="inbox-notes">${planningEscape(row.notes)}</p>` : ''}
      <div class="pat-row"><a class="pat-secondary" href="${planningEscape(chrisLink('appointments', { edit: row.id }))}">Edit</a>
      ${meeting ? `<a class="pat-secondary" href="${planningEscape(meeting)}" target="_blank" rel="noopener noreferrer">Join meeting</a>` : ''}
      ${row.question_id ? `<a class="pat-secondary" href="${planningEscape(chrisLink('messages', { id: row.question_id }))}">Open conversation</a>` : ''}
      ${row.status === 'scheduled' ? `<form action="/chris-inbox/appointment-status/" method="post"><input type="hidden" name="id" value="${row.id}">
      <button class="pat-secondary" type="submit" name="status" value="completed">Mark complete</button>
      <button class="pat-secondary" type="submit" name="status" value="cancelled">Cancel</button></form>` : ''}</div></div></details>`;
}

async function chrisCalendar(url, env, send, jwt, prefs) {
  const offset = Math.max(-364, Math.min(364, Math.floor(Number(url.searchParams.get('offset')) || 0)));
  const firstDate = chrisCalendarDate(chrisLocalParts(Date.now(), prefs.timezone).slice(0, 10), offset);
  const lastDate = chrisCalendarDate(firstDate, 13);
  const days = Array.from({ length: 14 }, (_, position) => chrisCalendarDate(firstDate, position));
  const requested = url.searchParams.get('day');
  const selected = days.includes(requested) ? requested : firstDate;
  const appointments = await chrisRead(env, send, jwt, chrisA, {
    select: chrisAppointmentFields, starts_at: 'gte.' + chrisUtcTime(firstDate + 'T00:00', prefs.timezone),
    ends_at: 'lt.' + chrisUtcTime(chrisCalendarDate(lastDate, 2) + 'T00:00', prefs.timezone),
    status: 'neq.cancelled', order: 'starts_at.asc', limit: 200
  });
  const grouped = Object.groupBy(appointments, row => chrisLocalParts(row.starts_at, prefs.timezone).slice(0, 10));
  const cells = days.map(day => {
    const weekday = chrisCalendarDay(day);
    const count = grouped[day]?.length || 0;
    const open = prefs.weekly_hours[weekday];
    return `<a class="inbox-day${open ? ' inbox-available' : ''}" href="${planningEscape(chrisLink('calendar', { offset, day }))}"${day === selected ? ' aria-current="date"' : ''}
      aria-label="${chrisDays[weekday]} ${day}${count ? ', ' + count + ' appointments' : ''}"><small>${chrisDays[weekday].slice(0, 3)}</small><strong>${Number(day.slice(8))}</strong>${count ? '<i></i>' : ''}</a>`;
  }).join('');
  const hours = prefs.weekly_hours[chrisCalendarDay(selected)];
  return `<section><div class="app-section-head"><div><h2>Availability</h2><p>Weekly hours and Home Buyers CO appointments · ${chrisZones[prefs.timezone]}</p></div>${chrisIcon('calendar')}</div>
    <div class="inbox-calendar-nav"><a class="pat-secondary" href="${planningEscape(chrisLink('calendar', { offset: offset - 14 }))}" aria-label="Previous two weeks">←</a>
    <strong>${planningDay(firstDate)} – ${planningDay(lastDate)}</strong><a class="pat-secondary" href="${planningEscape(chrisLink('calendar', { offset: offset + 14 }))}" aria-label="Next two weeks">→</a></div>
    <nav class="inbox-calendar" aria-label="Choose a day">${cells}</nav>
    <div class="app-section-head"><div><h3>${planningDay(selected)}</h3><p>${hours ? planningEscape(hours.join(' – ')) + ' availability' : 'No booking hours set'}</p></div>
    <a class="pat-secondary" href="${planningEscape(chrisLink('appointments', { day: selected, add: '1' }))}">Add appointment</a></div>
    ${grouped[selected]?.map(row => chrisAppointmentCard(row, prefs.timezone)).join('') || '<p class="app-empty">No appointments that day.</p>'}</section>`;
}

function chrisAppointmentForm(row, from, date, prefs) {
  const duration = row ? Math.round((Date.parse(row.ends_at) - Date.parse(row.starts_at)) / 60000) : prefs.duration_minutes;
  const start = row ? chrisLocalParts(row.starts_at, prefs.timezone) : date ? date + 'T09:00' : '';
  return `<form class="inbox-appointment-form" action="/chris-inbox/appointment/" method="post">
    <input type="hidden" name="id" value="${row?.id || crypto.randomUUID()}"><input type="hidden" name="editing" value="${row ? '1' : '0'}">
    ${from ? `<input type="hidden" name="from" value="${from.id}">` : ''}
    <label>Title<input name="title" maxlength="160" value="${planningEscape(row?.title || '')}" required></label>
    <label>Contact email<input type="email" name="email" maxlength="254" value="${planningEscape(row?.contact_email || from?.email || '')}"></label>
    <div class="inbox-fields"><label>Start time (${chrisZones[prefs.timezone]})<input type="datetime-local" name="starts_at" value="${start}" required></label>
    <label>Length in minutes<input type="number" name="minutes" min="15" max="120" value="${duration}" required></label></div>
    <label>Meeting link<input type="url" name="meeting_url" maxlength="500" value="${planningEscape(row?.meeting_url || '')}" placeholder="https://"></label>
    <label>Notes<textarea name="notes" maxlength="1500" rows="3">${planningEscape(row?.notes || '')}</textarea></label>
    <button class="app-save" type="submit">${row ? 'Save appointment' : 'Add appointment'}</button></form>`;
}

async function chrisAppointments(url, env, send, jwt, prefs) {
  const edit = url.searchParams.get('edit');
  const from = url.searchParams.get('from');
  const date = url.searchParams.get('day');
  const history = url.searchParams.get('history') === '1';
  const [rows, edited, questions] = await Promise.all([
    chrisRead(env, send, jwt, chrisA, { select: chrisAppointmentFields, order: history ? 'starts_at.desc' : 'starts_at.asc',
      ...(history ? {} : { ends_at: 'gte.' + new Date().toISOString(), status: 'eq.scheduled' }), limit: 100 }),
    planningUuid.test(edit ?? '') ? chrisRead(env, send, jwt, chrisA, { select: chrisAppointmentFields, id: 'eq.' + edit }) : [],
    planningUuid.test(from ?? '') ? chrisRead(env, send, jwt, chrisQ, { select: 'id,email', id: 'eq.' + from }) : []
  ]);
  const opened = edited[0] || questions[0] || url.searchParams.has('add');
  return `<section><div class="app-section-head"><div><h2>Appointments</h2><p>Review and manage calls in ${chrisZones[prefs.timezone]} time.</p></div>${chrisIcon('appointments')}</div>
    <nav class="app-segment" aria-label="Appointment filter"><a href="${chrisLink('appointments')}"${history ? '' : ' aria-current="true"'}>Upcoming</a>
    <a href="${chrisLink('appointments', { history: 1 })}"${history ? ' aria-current="true"' : ''}>All appointments</a></nav>
    <details class="app-settings-group"${opened ? ' open' : ''}><summary>${edited[0] ? 'Edit appointment' : 'Add appointment'}</summary>
    ${chrisAppointmentForm(edited[0], questions[0], /^\d{4}-\d\d-\d\d$/.test(date ?? '') ? date : null, prefs)}</details>
    ${rows.map(row => chrisAppointmentCard(row, prefs.timezone)).join('') || '<p class="app-empty">No appointments in this view.</p>'}</section>`;
}

function chrisSettings(prefs, env) {
  const zones = Object.entries(chrisZones).map(([zone, label]) => `<option value="${zone}"${zone === prefs.timezone ? ' selected' : ''}>${label}</option>`).join('');
  const hours = chrisDays.map((day, index) => {
    const [open, close] = prefs.weekly_hours[index] || [];
    return `<div class="inbox-hours"><strong>${day}</strong><label>From<input type="time" name="open-${index}" value="${planningEscape(open)}"></label>
      <label>Until<input type="time" name="close-${index}" value="${planningEscape(close)}"></label></div>`;
  }).join('');
  return `<section><div class="app-section-head"><div><h2>Settings</h2><p>Control your availability and connections.</p></div>${chrisIcon('settings')}</div>
    <form id="inbox-settings" action="/chris-inbox/settings/" method="post">
    <div class="app-settings-group"><label class="app-toggle-row"><span><strong>Accept instant bookings</strong><small>Offer open times through Book a call. Set hours below before enabling it.</small></span>
    <input type="checkbox" name="booking_enabled" class="app-switch"${prefs.booking_enabled ? ' checked' : ''}></label></div>
    <div class="app-settings-group"><h3>Weekly availability</h3><p class="pat-inbox-note">Leave a day blank to keep it closed. Visitors can book from 24 hours to 14 days ahead.</p>${hours}</div>
    <div class="app-settings-group"><h3>Booking preferences</h3><div class="inbox-fields"><label>Time zone<select name="timezone">${zones}</select></label>
    <label>Call length in minutes<input type="number" name="duration" min="15" max="120" value="${prefs.duration_minutes}" required></label></div></div>
    <div class="app-settings-group"><h3>Approved public knowledge</h3><label for="public-context">Business details the AI can share with anyone</label>
    <p class="pat-inbox-note">Only add information you would publish on your website. Leave out customer information, private deals and credentials.</p>
    <textarea id="public-context" name="public_context" rows="5" maxlength="4000">${planningEscape(prefs.public_context)}</textarea></div>
    <button class="app-save" type="submit">Save preferences</button></form>
    <details class="app-settings-group" open><summary>Connections</summary>
    <p class="pat-inbox-note">Resend email replies: ${env.RESEND_API_KEY && env.RESOURCE_FROM_EMAIL ? 'Ready' : 'Needs setup'}.</p>
    <p class="pat-inbox-note">OpenAI website answers: ${env.OPENAI_API_KEY ? 'Key configured' : 'Needs Chris’s API project key'}.</p>
    <p class="pat-inbox-note">Appointments use this inbox’s calendar. Outlook and Zoom are pending connection.</p></details>
    <details class="app-settings-group"><summary>Phone access and notifications</summary>
    <p class="pat-inbox-note">On iPhone, open this page in Safari, choose Share, then Add to Home Screen. Phone push notifications are pending setup.</p></details></section>`;
}

async function chrisSaveSettings(form, env, send, jwt) {
  const timezone = form.get('timezone');
  const duration = Number(form.get('duration'));
  const public_context = (form.get('public_context') || '').trim();
  const weekly_hours = {};
  for (let day = 0; day < chrisDays.length; day++) {
    const open = form.get('open-' + day);
    const close = form.get('close-' + day);
    if (!open && !close) continue;
    if (![open, close].every(time => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time ?? '')) || open >= close) return 'invalid';
    weekly_hours[day] = [open, close];
  }
  const booking_enabled = form.has('booking_enabled');
  if (!Object.hasOwn(chrisZones, timezone) || !Number.isInteger(duration) || duration < 15 || duration > 120 || public_context.length > 4000
      || (booking_enabled && !Object.keys(weekly_hours).length)) return 'invalid';
  const result = await planningData(env, send, chrisP, {
    jwt, method: 'PATCH', params: { id: 'eq.1' }, body: { timezone, duration_minutes: duration, weekly_hours, booking_enabled, public_context }
  });
  return result.ok && (await result.json()).length === 1 ? 'saved' : 'invalid';
}

async function chrisSaveAppointment(form, env, send, jwt) {
  const id = form.get('id');
  const editing = form.get('editing') === '1';
  const from = form.get('from');
  const title = (form.get('title') || '').trim();
  const email = planningEmail(form) || null;
  const rawUrl = (form.get('meeting_url') || '').trim();
  const notes = (form.get('notes') || '').trim();
  const mins = Number(form.get('minutes'));
  const prefs = await chrisPrefs(env, send, jwt);
  const start = chrisUtcTime(form.get('starts_at') || '', prefs.timezone);
  const meeting_url = chrisMeetingUrl(rawUrl);
  if (!planningUuid.test(id ?? '') || (from && !planningUuid.test(from)) || !title || title.length > 160
      || (email && (!chrisEmail.test(email) || email.length > 254)) || (rawUrl && !meeting_url)
      || notes.length > 1500 || !start || !Number.isInteger(mins) || mins < 15 || mins > 120) return 'invalid';
  const payload = {
    title, contact_email: email, starts_at: start, ends_at: new Date(Date.parse(start) + mins * 60000).toISOString(),
    meeting_url, notes: notes || null
  };
  const result = await planningData(env, send, chrisA, editing
    ? { jwt, method: 'PATCH', params: { id: 'eq.' + id }, body: payload }
    : { jwt, method: 'POST', body: { ...payload, id, question_id: from || null } });
  if (result.status === 409) return 'conflict';
  return result.ok && (await result.json()).length === 1 ? 'saved' : 'invalid';
}

async function chrisReply(form, env, send, jwt) {
  const questionId = form.get('question_id');
  const replyId = form.get('reply_id');
  const channel = form.get('channel');
  const message = (form.get('message') || '').trim();
  if (!planningUuid.test(questionId ?? '') || !planningUuid.test(replyId ?? '') || !['email', 'web'].includes(channel) || message.length > 4000) return 'invalid';
  const [question] = await chrisRead(env, send, jwt, chrisQ, {
    id: 'eq.' + questionId, select: 'id,email,request_kind,inbox_status'
  });
  if (!question || question.inbox_status === 'closed' || (channel === 'web' && question.request_kind !== 'live')) return 'missing';
  if (channel === 'email' && (!env.RESEND_API_KEY || !env.RESOURCE_FROM_EMAIL || !chrisEmail.test(question.email || ''))) return 'mail';
  const params = { id: 'eq.' + replyId, select: 'id,question_id,message,created_at,accepted_at,channel' };
  let [reply] = await chrisRead(env, send, jwt, chrisR, params);
  if (!reply) {
    if (!message) return 'invalid';
    const result = await planningData(env, send, chrisR, { jwt, method: 'POST', body: {
      id: replyId, question_id: questionId, channel, message,
      ...(channel === 'web' ? { accepted_at: new Date().toISOString() } : {})
    } });
    if (result.ok) [reply] = await result.json();
    else if (result.status === 409) [reply] = await chrisRead(env, send, jwt, chrisR, params);
  }
  if (!reply || reply.question_id !== questionId || reply.channel !== channel || (message && reply.message !== message)) return 'invalid';
  if (!reply.accepted_at) {
    if (Date.now() - Date.parse(reply.created_at) >= 23 * 3600000) return 'pending';
    try {
      const mail = await send('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(6500),
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': 'chris-chat/' + replyId },
        body: JSON.stringify({
          from: env.RESOURCE_FROM_EMAIL, to: [question.email], reply_to: 'info@homebuyersco.com',
          subject: 'Chris from Home Buyers CO replied', text: reply.message
        })
      });
      if (!mail.ok) return 'pending';
      const { id: resend_id } = await mail.json();
      if (!resend_id) return 'pending';
      const saved = await planningData(env, send, chrisR, { jwt, method: 'PATCH', params: { id: 'eq.' + replyId },
        body: { resend_id, accepted_at: new Date().toISOString() } });
      if (!saved.ok || (await saved.json()).length !== 1) return 'pending';
    } catch {
      return 'pending';
    }
  }
  const updated = await planningData(env, send, chrisQ, { jwt, method: 'PATCH',
    params: { id: 'eq.' + questionId, inbox_status: 'neq.closed', select: 'id' }, body: { inbox_status: 'replied' } });
  if (!updated.ok) throw new Error('Could not update question status.');
  return 'sent';
}

async function chrisAction(path, form, env, send, jwt) {
  if (path === 'settings') return chrisLink('settings', { notice: await chrisSaveSettings(form, env, send, jwt) });
  if (path === 'appointment') return chrisLink('appointments', { notice: await chrisSaveAppointment(form, env, send, jwt) });
  if (path === 'reply') {
    const id = form.get('question_id') || '';
    return chrisLink('messages', { ...(planningUuid.test(id) ? { id } : {}), notice: await chrisReply(form, env, send, jwt) });
  }
  const id = form.get('id');
  const status = form.get('status');
  if (path === 'retry-alert' && planningUuid.test(id ?? '')) {
    const [row] = await chrisRead(env, send, jwt, chrisQ, {
      id: 'eq.' + id, request_kind: 'eq.follow_up', select: 'id,email,question,owner_alert_id', limit: 1
    });
    const notice = !row ? 'missing' : await notifyChrisOfFollowUp(env, send, row) ? 'alert-sent' : 'alert-pending';
    return chrisLink('messages', { id, notice });
  }
  if (path === 'question-status' && planningUuid.test(id ?? '') && ['waiting', 'closed'].includes(status)) {
    const result = await planningData(env, send, chrisQ, { jwt, method: 'PATCH', params: { id: 'eq.' + id, select: 'id' },
      body: { inbox_status: status } });
    return chrisLink('messages', { id, notice: result.ok && (await result.json()).length ? 'saved' : 'missing' });
  }
  if (path === 'appointment-status' && planningUuid.test(id ?? '') && ['completed', 'cancelled'].includes(status)) {
    const result = await planningData(env, send, chrisA, { jwt, method: 'PATCH',
      params: { id: 'eq.' + id, status: 'eq.scheduled' }, body: { status } });
    return chrisLink('appointments', { notice: result.ok && (await result.json()).length ? 'saved' : 'missing' });
  }
  return null;
}

async function handleChrisInbox(request, env, send = fetch) {
  const url = new URL(request.url);
  if (url.origin !== planningOrigin) return new Response(null, { status: 404, headers: planningHeaders() });
  if (url.pathname === '/chris-inbox') return Response.redirect(planningOrigin + chrisInboxRoot, 308);
  const subpath = url.pathname.slice(chrisInboxRoot.length).replace(/\/$/, '');
  const view = subpath || 'messages';
  try {
    if (request.method !== 'GET' && request.method !== 'POST') return new Response(null, { status: 405, headers: planningHeaders({ Allow: 'GET, POST' }) });
    const form = request.method === 'POST' ? await planningForm(request) : null;
    if (request.method === 'POST' && !form) return chrisLogin('Invalid form. Please reload and try again.', 403);
    if (form && subpath === 'sign-in') {
      const { status, login } = await planningAuthenticate(form, send);
      if (!login) return chrisLogin(status === 429 ? 'Too many attempts. Wait a few minutes.' : 'Check your email and password.', status);
      return chrisAddSession(planningRedirect(chrisInboxRoot), login, form.has('remember'));
    }
    const { jwt, login } = await chrisSession(request, send);
    if (form && subpath === 'sign-out') {
      if (jwt) await planningAuth('/auth/v1/logout?scope=local', { method: 'POST', jwt, send }).catch(() => {});
      const response = planningRedirect(chrisInboxRoot, planningSessionCookie('', 0));
      response.headers.append('Set-Cookie', chrisRefreshCookie('', 0));
      return response;
    }
    if (!jwt) return chrisLogin();
    let response;
    if (form) {
      const route = await chrisAction(subpath, form, env, send, jwt);
      response = route ? planningRedirect(route) : new Response(null, { status: 404, headers: planningHeaders() });
    } else {
      if (!['messages', 'calendar', 'appointments', 'settings'].includes(view)) return new Response(null, { status: 404, headers: planningHeaders() });
      const prefs = await chrisPrefs(env, send, jwt);
      const notice = Object.hasOwn(chrisNotice, url.searchParams.get('notice')) ? chrisNotice[url.searchParams.get('notice')] : '';
      const details = view === 'messages' ? await chrisMessages(url, env, send, jwt, prefs) : { content: {
        calendar: () => chrisCalendar(url, env, send, jwt, prefs),
        appointments: () => chrisAppointments(url, env, send, jwt, prefs),
        settings: () => chrisSettings(prefs, env)
      }[view]() };
      response = chrisPage({ view, owner: true, notice, thread: details.thread, content: await details.content });
    }
    return login ? chrisAddSession(response, login, true) : response;
  } catch {
    return chrisPage({ view: 'error', status: 503, content: '<section><h2>The inbox is temporarily unavailable.</h2><p><a href="/chris-inbox/">Try again</a></p></section>' });
  }
}
