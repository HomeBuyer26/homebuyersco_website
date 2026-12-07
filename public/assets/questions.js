'use strict';

(() => {
  const widget = document.querySelector('.question-widget');
  if (!widget || location.hostname.endsWith('.pages.dev')) return;
  const get = (selector) => widget.querySelector(selector);
  const panel = get('.question-panel');
  const launch = get('.question-launch');
  const assistant = get('[data-chat-view="assistant"]');
  const live = get('[data-chat-view="live"]');
  const booking = get('[data-chat-view="booking"]');
  const startForm = get('[data-chat-form="live-start"]');
  const liveForm = get('[data-chat-form="live-send"]');
  const bookForm = get('[data-chat-form="book"]');
  const bookingPicker = get('#call-slot');
  const status = get('.question-status');
  const history = [];
  const pending = new Map();
  const sessionKey = 'homebuyersco.chat.live.v1';
  let mode = 'assistant';
  let liveSession = null;
  let bookingHasSlots = false;
  let sending = false;
  let reading = false;
  let loadingSlots = false;
  let liveMessages = '';
  let closedLive = false;
  let bookingConfirmation = '';

  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey));
    if (saved && /^[a-f0-9-]{36}$/.test(saved.id) && /^[a-f0-9]{32}$/.test(saved.token)) liveSession = saved;
  } catch { /* Storage is optional. */ }

  async function api(action, data = {}) {
    const response = await fetch('/api/chris-chat', {
      method: 'POST', body: JSON.stringify({ action, ...data }), credentials: 'omit',
      headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(28000)
    });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error || 'Please try again.'), { status: response.status });
    return result;
  }

  function message(log, role, body, label) {
    const item = document.createElement('p');
    item.className = 'chat-message chat-message-' + role;
    const title = document.createElement('small');
    title.textContent = label;
    item.append(title, document.createTextNode(body));
    log.append(item);
  }

  function setStatus(text, focus = false) {
    status.textContent = text;
    if (focus && !panel.hidden) status.focus();
  }

  function scrollLatest() {
    const content = get('.question-content');
    content.scrollTop = content.scrollHeight;
  }

  function setOpen(open) {
    panel.hidden = !open;
    launch.setAttribute('aria-expanded', String(open));
    if (open) get('.question-close').focus();
    else launch.focus();
    if (open && mode === 'live') refreshLive();
  }

  function setMode(view) {
    mode = view;
    for (const pane of [assistant, live, booking]) pane.hidden = pane.dataset.chatView !== view;
    setStatus('');
    if (view === 'live') {
      updateLiveForm();
      if (liveSession) refreshLive();
    }
    if (view === 'booking' && !bookingConfirmation) getSlots();
    if (view === 'booking' && bookingConfirmation) setStatus(bookingConfirmation);
    const active = [assistant, live, booking].find(pane => pane.dataset.chatView === view);
    (active.querySelector('.chat-back') || active.querySelector('textarea')).focus();
  }

  function updateLiveForm() {
    startForm.hidden = Boolean(liveSession);
    liveForm.hidden = !liveSession || closedLive;
    get('[data-new-live]').hidden = !closedLive;
  }

  async function refreshLive() {
    if (!liveSession || panel.hidden || mode !== 'live' || closedLive || reading) return;
    reading = true;
    const session = liveSession;
    try {
      const result = await api('live-read', session);
      if (session !== liveSession || mode !== 'live') return;
      renderLive(result);
    } catch (error) {
      if (error.status === 404 && session === liveSession && mode === 'live') {
        forgetLive();
        setStatus('This chat has ended. You can start a new one.');
      }
    } finally {
      reading = false;
    }
  }

  function renderLive(result) {
    const serialized = JSON.stringify(result.messages);
    if (liveMessages !== serialized) {
      liveMessages = serialized;
      const log = live.querySelector('.chat-log');
      log.replaceChildren();
      for (const item of result.messages) message(log, item.role, item.message, item.role === 'chris' ? 'Chris' : 'You');
      scrollLatest();
    }
    closedLive = result.closed;
    updateLiveForm();
    if (result.closed) setStatus('This live chat has ended.');
    else if (result.waiting) setStatus('Waiting for Chris. You can leave this window open.');
    else setStatus('');
  }

  function forgetLive() {
    liveSession = null;
    closedLive = false;
    liveMessages = '';
    live.querySelector('.chat-log').replaceChildren();
    try { sessionStorage.removeItem(sessionKey); } catch { /* Storage is optional. */ }
    updateLiveForm();
  }

  function requestId(name, data) {
    const serialized = JSON.stringify(data);
    if (pending.get(name)?.serialized !== serialized) pending.set(name, { serialized, id: crypto.randomUUID() });
    return pending.get(name).id;
  }

  async function getSlots() {
    if (loadingSlots) return;
    loadingSlots = true;
    setStatus('Checking available times…');
    try {
      const result = await api('slots');
      if (mode !== 'booking') return;
      bookingHasSlots = result.slots.length > 0;
      const choice = new Option('Choose a time', '', true, true);
      choice.disabled = true;
      bookingPicker.replaceChildren(choice, ...result.slots.map(slot => new Option(slot.label, slot.start)));
      bookingPicker.required = bookingHasSlots;
      bookingPicker.hidden = !bookingHasSlots;
      get('label[for="call-slot"]').hidden = !bookingHasSlots;
      get('#call-zone').textContent = result.zoneLabel ? '(' + result.zoneLabel + ')' : '';
      bookForm.querySelector('button').textContent = bookingHasSlots ? 'Confirm booking' : 'Request a call';
      bookForm.hidden = false;
      setStatus(bookingHasSlots ? '' : 'No online times are available. Leave your number to request a call.');
    } catch {
      if (mode === 'booking') {
        bookForm.hidden = true;
        setStatus('We couldn’t check call times. Try again in a moment.');
      }
    } finally {
      loadingSlots = false;
    }
  }

  async function submit(form, topic) {
    if (sending || form.hidden) return;
    const action = form.dataset.chatForm;
    const view = mode;
    const fields = Object.fromEntries(new FormData(form));
    fields.message = fields.message?.trim() || '';
    if ((action === 'ask' || action.startsWith('live-')) && !fields.message) return;
    const button = form.querySelector('button[type="submit"]');
    sending = true;
    button.disabled = true;
    setStatus(action === 'ask' ? 'Finding an answer…' : 'Sending…');

    try {
      if (action === 'ask') {
        const result = await api('ask', { message: fields.message, history, topic });
        const log = assistant.querySelector('.chat-log');
        message(log, 'user', fields.message, 'You');
        message(log, 'assistant', result.message, result.source === 'ai' ? 'AI assistant' : 'Home Buyers CO guide');
        if (result.source === 'ai') history.push({ role: 'user', content: fields.message }, { role: 'assistant', content: result.message });
        if (history.length > 8) history.splice(0, history.length - 8);
        get('.chat-intro').hidden = true;
        get('.question-prompts').hidden = true;
      }
      if (action === 'live-start') {
        const id = requestId(action, fields);
        const token = pending.get(action).token ||= crypto.randomUUID().replaceAll('-', '');
        await api('live-start', { ...fields, id, token });
        liveSession = { id, token };
        try { sessionStorage.setItem(sessionKey, JSON.stringify(liveSession)); } catch { /* Storage is optional. */ }
        updateLiveForm();
      }
      if (action === 'live-send') {
        const result = await api('live-send', { ...liveSession, message: fields.message, messageId: requestId(action, fields) });
        if (mode === 'live') renderLive(result);
      }
      if (action === 'book') {
        const result = await api(bookingHasSlots ? 'book' : 'call-request', { ...fields, id: requestId(action, fields) });
        const selected = bookingPicker.selectedOptions[0]?.textContent;
        bookingConfirmation = result.booked ? `Your call is booked for ${selected} ${get('#call-zone').textContent}.` : 'Your call request was sent to Chris.';
        bookForm.hidden = true;
        if (mode === view) setStatus(bookingConfirmation, true);
      }
      pending.delete(action);
      form.reset();
      if (mode === view && action !== 'live-send' && action !== 'book') setStatus('');
      if (mode === 'live' && action === 'live-start') refreshLive();
      if (mode === 'assistant' && action === 'ask') scrollLatest();
    } catch (error) {
      if (mode !== view) return;
      if (action === 'book' && error.status === 409) await getSlots();
      setStatus(error.message || 'Couldn’t send. Try again.');
    } finally {
      sending = false;
      button.disabled = false;
    }
  }

  launch.addEventListener('click', () => setOpen(panel.hidden));
  get('.question-close').addEventListener('click', () => setOpen(false));
  widget.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault();
      setOpen(false);
    }
  });
  for (const button of widget.querySelectorAll('[data-open-chat]')) {
    button.addEventListener('click', () => setMode(button.dataset.openChat));
  }
  for (const form of widget.querySelectorAll('[data-chat-form]')) {
    form.addEventListener('submit', (event) => { event.preventDefault(); submit(form); });
  }
  const ask = get('[data-chat-form="ask"]');
  for (const prompt of widget.querySelectorAll('[data-topic]')) {
    prompt.addEventListener('click', () => {
      if (sending) return;
      ask.elements.namedItem('message').value = prompt.textContent;
      submit(ask, prompt.dataset.topic);
    });
  }
  get('[data-new-live]').addEventListener('click', () => { forgetLive(); setStatus(''); startForm.querySelector('textarea').focus(); });
  setInterval(() => { if (document.visibilityState === 'visible' && !sending) refreshLive(); }, 5000);
  widget.hidden = false;
})();
