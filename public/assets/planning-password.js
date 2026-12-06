const form = document.querySelector('#planning-password-form');
const details = new URLSearchParams(location.hash.slice(1));
const token = details.get('token') ?? '';
const type = details.get('type') ?? '';
if (/^[a-f0-9]{64}$/i.test(token) && ['signup', 'magiclink'].includes(type)) {
  document.querySelector('#recovery-token').value = token;
  document.querySelector('#recovery-type').value = type;
  history.replaceState(null, '', location.pathname);
  form.addEventListener('submit', (event) => {
    if (form.elements.password.value !== form.elements.confirm.value) {
      event.preventDefault();
      form.elements.confirm.setCustomValidity('Enter the same password again.');
      form.elements.confirm.reportValidity();
    }
  });
  form.elements.confirm.addEventListener('input', () => form.elements.confirm.setCustomValidity(''));
} else {
  const status = document.querySelector('#password-link-status');
  status.textContent = 'Open the password link from your email to continue.';
  status.hidden = false;
  form.hidden = true;
}
