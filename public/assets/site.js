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
