'use strict';

(() => {
  const widget = document.querySelector('.question-widget');
  if (!widget || location.hostname.endsWith('.pages.dev')) return;

  const panel = widget.querySelector('.question-panel');
  const launch = widget.querySelector('.question-launch');
  const close = widget.querySelector('.question-close');
  const form = widget.querySelector('.question-form');
  const question = form.elements.namedItem('question');
  const send = widget.querySelector('.question-send');
  const status = widget.querySelector('.question-status');
  const again = widget.querySelector('.question-again');
  let lastPayload = '';
  let submissionId = '';
  let lastPrompt = '';

  function setOpen(open) {
    panel.hidden = !open;
    launch.setAttribute('aria-expanded', String(open));
    if (open) close.focus();
    else launch.focus();
  }

  launch.addEventListener('click', () => setOpen(panel.hidden));
  close.addEventListener('click', () => setOpen(false));
  widget.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || panel.hidden) return;
    event.preventDefault();
    setOpen(false);
  });

  for (const prompt of widget.querySelectorAll('.question-prompts button')) {
    prompt.addEventListener('click', () => {
      if (!question.value.trim() || question.value === lastPrompt) {
        lastPrompt = prompt.textContent;
        question.value = lastPrompt;
      }
      question.focus();
      question.setSelectionRange(question.value.length, question.value.length);
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (send.disabled) return;
    const body = new URLSearchParams(new FormData(form));
    const payload = body.toString();
    if (lastPayload !== payload) {
      lastPayload = payload;
      submissionId = crypto.randomUUID();
    }
    body.set('id', submissionId);
    send.disabled = true;
    status.textContent = 'Sending your question…';
    try {
      const response = await fetch('/api/website-questions', {
        method: 'POST', body, credentials: 'omit', signal: AbortSignal.timeout(12000)
      });
      if (!response.ok) {
        const errors = {
          400: 'Enter a valid email and a question between 3 and 1,200 characters.',
          429: 'Too many questions sent recently. Try again later or email us.'
        };
        status.textContent = errors[response.status] || 'We couldn’t confirm your question was sent. Try again or email us.';
        return;
      }
      const result = await response.json();
      if (result.sent !== true) throw new Error('Unexpected response');
      form.reset();
      form.hidden = true;
      again.hidden = false;
      status.textContent = 'Your question was sent to Chris. He can reply to the email you provided.';
      lastPayload = '';
      if (!panel.hidden && widget.contains(document.activeElement)) status.focus();
    } catch {
      status.textContent = 'We couldn’t confirm your question was sent. Try again or email us.';
    } finally {
      send.disabled = false;
    }
  });

  again.addEventListener('click', () => {
    status.textContent = '';
    again.hidden = true;
    form.hidden = false;
    question.focus();
  });

  widget.hidden = false;
})();
