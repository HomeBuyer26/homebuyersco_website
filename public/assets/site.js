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
