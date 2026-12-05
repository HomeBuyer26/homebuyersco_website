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

if (heroVideo) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let inView = true;
  const syncPlayback = () => {
    if (motion.matches || !inView || document.hidden) {
      heroVideo.pause();
      if (motion.matches) heroVideo.classList.remove('is-ready');
      return;
    }
    if (!heroVideo.hasAttribute('src')) heroVideo.src = heroVideo.dataset.src;
    heroVideo.play().catch(() => heroVideo.classList.remove('is-ready'));
  };

  heroVideo.addEventListener('playing', () => heroVideo.classList.add('is-ready'));
  motion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }).observe(heroVideo);
  } else {
    syncPlayback();
  }
}

const comparison = document.querySelector('[data-comparison]');

if (comparison) {
  const next = comparison.querySelector('.comparison-next');
  const photos = Array.from(comparison.querySelectorAll('[data-shot]'));
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;
  let pointerOver = false;
  let timer;

  const showPhoto = (side) => {
    comparison.dataset.active = side;
    for (const photo of photos) photo.setAttribute('aria-hidden', String(photo.dataset.shot !== side));
    next.setAttribute('aria-label', side === 'before' ? 'Show after photo' : 'Show before photo');
  };
  const advance = () => showPhoto(comparison.dataset.active === 'before' ? 'after' : 'before');
  const syncTimer = () => {
    clearInterval(timer);
    if (inView && !motion.matches && !document.hidden && !pointerOver && !comparison.contains(document.activeElement)) {
      timer = setInterval(advance, 5000);
    }
  };

  showPhoto('before');
  next.hidden = false;
  next.addEventListener('click', advance);
  comparison.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    pointerOver = true;
    syncTimer();
  });
  comparison.addEventListener('pointerleave', () => {
    pointerOver = false;
    syncTimer();
  });
  comparison.addEventListener('focusin', syncTimer);
  comparison.addEventListener('focusout', () => setTimeout(syncTimer, 0));
  motion.addEventListener('change', syncTimer);
  document.addEventListener('visibilitychange', syncTimer);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.5;
      syncTimer();
    }, { threshold: 0.5 }).observe(comparison.querySelector('.comparison-photos'));
  }
}

const propertyNav = document.querySelector('.header a[href="/#property-types"]');

if (propertyNav && window.location.pathname === '/') {
  const syncSection = () => {
    if (window.location.hash === '#property-types') propertyNav.setAttribute('aria-current', 'location');
    else propertyNav.removeAttribute('aria-current');
  };
  window.addEventListener('hashchange', syncSection);
  syncSection();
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
