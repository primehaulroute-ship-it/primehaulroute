const contactFormPanel = document.getElementById('contactFormPanel');
const contactForm = document.getElementById('contactForm');
const contactCategory = document.getElementById('contactCategory');
const contactStatus = document.getElementById('contactStatus');
const contactSuccessPanel = document.getElementById('contactSuccessPanel');
const contactSuccessTitle = document.getElementById('contactSuccessTitle');
const submitButton = contactForm?.querySelector('.contact-form-submit');

// Resolve the form endpoint against the active website domain.
const EMAIL_SEND_ENDPOINT = new URL('/api/send', window.location.origin).toString();

// Clear validation feedback when the selected subject changes. The detailed
// question associated with the selected option is sent as the payload subject.
const syncContactSubject = () => {
  if (contactStatus) contactStatus.textContent = '';
};

contactCategory?.addEventListener('change', syncContactSubject);

const setSubmitState = (loading) => {
  if (!submitButton) return;
  submitButton.disabled = loading;
  submitButton.textContent = loading ? 'Sending…' : 'Send message';
};

const showSuccessScreen = () => {
  contactForm.reset();
  syncContactSubject();
  if (contactFormPanel) contactFormPanel.hidden = true;
  if (contactSuccessPanel) contactSuccessPanel.hidden = false;
  document.body.classList.add('contact-submission-success');
  const siteTitle = String(window.DeliveryApp?.siteConfig?.siteTitle || '').trim() || 'Traacking';
  document.title = `Message sent | ${siteTitle}`;
  contactSuccessTitle?.focus({ preventScroll: true });
};

const submitToHelpService = async (form) => {
  const formData = new FormData(form);
  const honeypotValue = String(formData.get('website') || '').trim();
  if (honeypotValue) {
    throw new Error('Message not sent. Try again.');
  }

  const payload = {
    name: String(formData.get('name') || '').trim(),
    email: String(formData.get('email') || '').trim(),
    subject: String(contactCategory?.selectedOptions?.[0]?.dataset.question || '').trim(),
    message: String(formData.get('message') || '').trim()
  };

  const response = await fetch(EMAIL_SEND_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const responseBody = await response.json().catch(() => null);

  if (!response.ok || responseBody?.success === false) {
    throw new Error(responseBody?.error || responseBody?.message || 'Message not sent. Try again.');
  }

  return responseBody;
};

contactForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  contactStatus.textContent = '';
  syncContactSubject();

  if (!contactForm.reportValidity()) return;
  setSubmitState(true);

  try {
    const result = await submitToHelpService(contactForm);
    if (contactSuccessTitle) contactSuccessTitle.textContent = 'Message sent';
    if (contactSuccessPanel) {
      let detail = contactSuccessPanel.querySelector('.contact-success-message');
      if (!detail) {
        detail = document.createElement('p');
        detail.className = 'contact-success-message';
        contactSuccessTitle?.insertAdjacentElement('afterend', detail);
      }
      detail.textContent = result?.confirmationSent === true
        ? 'Your message has been sent. We also sent a confirmation to your email address. Our team will be in touch soon.'
        : 'Your message has been sent. Our team will be in touch soon.';
    }
    showSuccessScreen();
  } catch (error) {
    console.error('Get help submission failed:', error);
    contactStatus.textContent = error?.name === 'TypeError' ? 'Connection error. Try again.' : (error.message || 'Message not sent. Try again.');
  } finally {
    setSubmitState(false);
  }
});
