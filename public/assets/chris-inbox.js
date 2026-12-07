'use strict';

(() => {
  const list = document.querySelector('.app-thread-list');
  if (!list) return;
  let running = false;

  async function refresh() {
    if (running || document.visibilityState !== 'visible') return;
    running = true;
    try {
      const response = await fetch(location.href, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!response.ok) return;
      const next = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (next.querySelector('#inbox-login')) {
        if (!document.querySelector('#inbox-reply')?.value) location.reload();
        return;
      }
      for (const selector of ['.app-thread-list', '#inbox-log']) {
        const current = document.querySelector(selector);
        const updated = next.querySelector(selector);
        if (!current || !updated || current.contains(document.activeElement) || current.innerHTML === updated.innerHTML) continue;
        const atEnd = current.scrollTop + current.clientHeight >= current.scrollHeight - 36;
        current.replaceChildren(...updated.childNodes);
        if (atEnd) current.scrollTop = current.scrollHeight;
      }
    } catch {
      // Keep the visible conversation and any unsent draft during transient failures.
    } finally {
      running = false;
    }
  }

  document.addEventListener('visibilitychange', refresh);
  setInterval(refresh, 6000);
})();
