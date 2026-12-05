const form = document.querySelector('#property-email');
const directEmail = document.querySelector('#direct-email');

if (form && directEmail) {
  form.hidden = false;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const address = data.get('address').trim();
    const name = data.get('name').trim();
    const phone = data.get('phone').trim();
    const details = data.get('details').trim();

    if (!name || !address) {
      form.querySelector('.form-status').textContent = 'Enter your name and property address to prepare the email.';
      form.elements.namedItem(name ? 'address' : 'name').focus();
      return;
    }

    const message = [
      'Hi Chris, I’d like to ask about a cash offer for my property.',
      '',
      'Name: ' + name,
      'Property address: ' + address,
      'Property type: ' + data.get('type'),
      ...(phone ? ['Callback number: ' + phone] : []),
      ...(details ? ['', 'Condition and timeline:', details] : [])
    ].join('\r\n');

    form.querySelector('.form-status').textContent = 'Review and send the draft in your email app. If it doesn’t open, use the email link or call us.';
    window.location.href = directEmail.getAttribute('href')
      + '?subject=' + encodeURIComponent('Cash offer inquiry')
      + '&body=' + encodeURIComponent(message);
  });
}

const heroVideo = document.querySelector('.hero-media video');
const motionControl = document.querySelector('.motion-control');

if (heroVideo && motionControl) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const start = () => {
    if (!heroVideo.hasAttribute('src')) heroVideo.src = heroVideo.dataset.src;
    heroVideo.play().catch(() => {
      motionControl.hidden = true;
      heroVideo.classList.remove('is-ready');
    });
  };

  heroVideo.addEventListener('playing', () => {
    heroVideo.classList.add('is-ready');
    motionControl.textContent = 'Pause background video';
    motionControl.hidden = false;
  });
  heroVideo.addEventListener('pause', () => {
    motionControl.textContent = 'Play background video';
  });
  motionControl.addEventListener('click', () => {
    if (heroVideo.paused) start();
    else heroVideo.pause();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) {
      heroVideo.pause();
      heroVideo.classList.remove('is-ready');
      motionControl.hidden = true;
    } else {
      start();
    }
  });
  if (!motion.matches) start();
}

const comparison = document.querySelector('[data-comparison]');

if (comparison) {
  const controls = comparison.querySelector('.comparison-controls');
  const buttons = Array.from(controls.querySelectorAll('[data-view]'));
  const photos = Array.from(comparison.querySelectorAll('[data-shot]'));

  function showPhoto(side) {
    for (const photo of photos) photo.hidden = photo.dataset.shot !== side;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.view === side));
    }
  }

  showPhoto('before');
  controls.hidden = false;
  for (const button of buttons) button.addEventListener('click', () => showPhoto(button.dataset.view));
}

const resources = document.querySelector('#resource-signup');

if (resources) {
  const submit = resources.querySelector('button[type="submit"]');
  const status = resources.querySelector('[role="status"]');
  resources.hidden = false;

  resources.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(resources);
    submit.disabled = true;
    status.textContent = 'Requesting your guide…';

    try {
      const response = await fetch('/api/seller-resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.get('email'), consent: true, website: data.get('website') }),
        signal: AbortSignal.timeout(28000)
      });
      const result = await response.json();
      if (response.ok && result.status === 'ready') {
        status.textContent = 'Check your inbox for the guide. You can also read it below.';
        resources.reset();
      } else {
        status.textContent = result.error || 'Email signup is unavailable. You can read the guide below.';
      }
    } catch {
      status.textContent = 'Email signup is unavailable. You can read the guide below.';
    } finally {
      submit.disabled = false;
    }
  });
}
