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
      'Hi Home Buyers CO team, I’d like to ask about a cash offer for my property.',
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

const gallery = document.querySelector('#purchases');
const galleryControls = document.querySelector('.gallery-controls');

if (gallery && galleryControls && gallery.children.length > 1) {
  const [previous, next] = galleryControls.querySelectorAll('button');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const syncArrows = () => {
    previous.disabled = gallery.scrollLeft < 2;
    next.disabled = gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 2;
  };

  for (const control of [previous, next]) {
    control.addEventListener('click', () => {
      const [first, second] = gallery.children;
      gallery.scrollBy({ left: Number(control.dataset.galleryDirection) * (second.offsetLeft - first.offsetLeft), behavior: motion.matches ? 'instant' : 'smooth' });
    });
  }
  gallery.addEventListener('scroll', syncArrows, { passive: true });
  window.addEventListener('resize', syncArrows);
  galleryControls.hidden = false;
  syncArrows();
}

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
        status.textContent = 'Check your inbox for the Home Buyers CO seller prep guide.';
        resources.reset();
      } else {
        status.textContent = result.error || 'Email signup is unavailable. Please try again later.';
      }
    } catch {
      status.textContent = 'Email signup is unavailable. Please try again later.';
    } finally {
      submit.disabled = false;
    }
  });
}
