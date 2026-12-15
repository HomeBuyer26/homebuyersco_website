for (const card of document.querySelectorAll('[data-facebook-lead]')) {
  const flip = card.querySelector('.facebook-card-flip');
  const summary = flip.querySelector('summary');
  const close = card.querySelector('[data-facebook-close]');
  close.hidden = false;
  close.addEventListener('click', () => {
    flip.open = false;
    summary.focus();
  });
  if (window.location.hash === '#' + card.id) flip.open = true;

  const options = card.querySelector('.facebook-options');
  const text = card.querySelector('[data-facebook-text]');
  const copy = card.querySelector('[data-facebook-copy]');
  const link = card.querySelector('[data-facebook-link]');
  const feedback = card.querySelector('.facebook-feedback');

  options.hidden = false;
  options.addEventListener('click', (event) => {
    const button = event.target.closest('[data-facebook-draft]');
    if (!button) return;
    text.value = button.dataset.facebookDraft;
    for (const choice of options.querySelectorAll('[data-facebook-draft]')) {
      choice.setAttribute('aria-pressed', String(choice === button));
    }
    feedback.textContent = '';
  });

  if (copy && link && navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const draft = text.value.trim();
      if (!draft) {
        feedback.textContent = 'Write a reply first.';
        text.focus();
        return;
      }
      try {
        await navigator.clipboard.writeText(draft);
        feedback.textContent = 'Reply copied. Paste it into the Facebook comment box.';
        link.click();
      } catch {
        text.focus();
        text.select();
        feedback.textContent = 'Copy the selected reply, then use Open Facebook post.';
      }
    });
  }
}
