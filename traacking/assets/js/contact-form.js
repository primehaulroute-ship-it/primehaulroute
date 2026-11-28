const EMAIL_SEND_ENDPOINT = new URL('/api/send', window.location.origin).toString();
const CONTACT_SUCCESS_DELAY_MS = 2000;
let activeContactSubmission = null;

const syncContactSubject = () => {
  if (contactStatus) contactStatus.textContent = '';
};

contactCategory?.addEventListener('change', syncContactSubject);

const setSubmitState = (loading) => {
  if (!submitButton) return;
  submitButton.disabled = loading;
  submitButton.textContent = loading ? 'Sending…' : 'Send message';
};

const setSuccessMessage = (title, message) => {
  if (contactSuccessTitle) contactSuccessTitle.textContent = title;
  if (contactSuccessMessage) contactSuccessMessage.textContent = message;
};

const showSuccessScreen = () => {
  if (contactFormPanel) contactFormPanel.hidden = true;
  if (contactSuccessPanel) contactSuccessPanel.hidden = false;
  document.body.classList.add('contact-submission-success');
  const siteTitle = String(window.DeliveryApp?.siteConfig?.siteTitle || '').trim() || 'Traacking';
  document.title = `Message sent | ${siteTitle}`;
  contactSuccessTitle?.focus({ preventScroll: true });
};

const returnToContactForm = () => {
  if (contactSuccessPanel) contactSuccessPanel.hidden = true;
  if (contactFormPanel) contactFormPanel.hidden = false;
  document.body.classList.remove('contact-submission-success');
  const siteTitle = String(window.DeliveryApp?.siteConfig?.siteTitle || '').trim() || 'Traacking';
  document.title = `Get Help | ${siteTitle}`;
  setSubmitState(false);
  window.setTimeout(() => submitButton?.focus({ preventScroll: true }), 0);
};

const hideContactFeedback = () => {
  contactFeedbackSnackbar?.classList.remove('is-visible');
  if (contactFeedbackSnackbar) contactFeedbackSnackbar.hidden = true;
};

const showContactFeedback = (message, { actionLabel = '', onAction = null } = {}) => {
  if (contactFeedbackMessage) contactFeedbackMessage.textContent = message;
  if (contactFeedbackAction) {
    contactFeedbackAction.hidden = !actionLabel;
    contactFeedbackAction.textContent = actionLabel;
    contactFeedbackAction.onclick = onAction;
  }
  if (contactFeedbackSnackbar) {
    contactFeedbackSnackbar.hidden = false;
    contactFeedbackSnackbar.classList.add('is-visible');
  }
};

const buildHelpPayload = (form) => {
  const formData = new FormData(form);
  return {
    website: String(formData.get('website') || '').trim(),
    name: String(formData.get('name') || '').trim(),
    email: String(formData.get('email') || '').trim(),
    subject: String(contactCategory?.selectedOptions?.[0]?.dataset.question || '').trim(),
    message: String(formData.get('message') || '').trim()
  };
};

const submitToHelpService = async (payload) => {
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
  return responseBody || { success: true };
};

const handleContactSendFailure = (error, operation) => {
  if (activeContactSubmission === operation) activeContactSubmission = null;
  if (operation?.delayTimer) window.clearTimeout(operation.delayTimer);
  const message = error?.name === 'TypeError'
    ? 'Connection error. Message not sent.'
    : (error?.message || 'Message not sent. Try again.');
  setSuccessMessage('Message not sent', 'We couldn’t send your message. Please try again.');
  const siteTitle = String(window.DeliveryApp?.siteConfig?.siteTitle || '').trim() || 'Traacking';
  document.title = `Message not sent | ${siteTitle}`;
  setSubmitState(false);
  showContactFeedback(message, {
    actionLabel: 'Try again',
    onAction: () => {
      hideContactFeedback();
      returnToContactForm();
    }
  });
};

const handleContactSendSuccess = (result, operation) => {
  if (activeContactSubmission !== operation) return;
  operation.deliverySucceeded = true;
  operation.result = result;
  // The success screen is deliberately delayed by two seconds. If the request
  // finishes sooner, keep the button in its Sending state until that delay ends.
  if (operation.successScreenShown) {
    contactForm?.reset();
    syncContactSubject();
    if (result?.confirmationSent === true) {
      setSuccessMessage('Message sent', 'A confirmation email is on its way.');
    } else {
      setSuccessMessage('Message sent', 'You’ll receive a confirmation email if delivery succeeds.');
    }
    activeContactSubmission = null;
    setSubmitState(false);
  }
};

const beginContactSubmission = (payload) => {
  const operation = {
    payload,
    successScreenShown: false,
    deliverySucceeded: false,
    result: null,
    delayTimer: null
  };
  activeContactSubmission = operation;
  setSubmitState(true);
  hideContactFeedback();

  // Start delivery immediately, without waiting for the two-second UI delay.
  void submitToHelpService(payload)
    .then((result) => handleContactSendSuccess(result, operation))
    .catch((error) => {
      console.error('Get Help submission failed:', error);
      handleContactSendFailure(error, operation);
    });

  operation.delayTimer = window.setTimeout(() => {
    if (activeContactSubmission !== operation) return;
    operation.successScreenShown = true;
    showSuccessScreen();

    if (operation.deliverySucceeded) {
      const result = operation.result;
      contactForm?.reset();
      syncContactSubject();
      if (result?.confirmationSent === true) {
        setSuccessMessage('Message sent', 'A confirmation email is on its way.');
      } else {
        setSuccessMessage('Message sent', 'You’ll receive a confirmation email if delivery succeeds.');
      }
      activeContactSubmission = null;
      setSubmitState(false);
    } else {
      // Optimistic feedback: the request remains in flight. A later delivery
      // failure replaces this screen's success copy and shows a persistent error.
      setSuccessMessage('Message sent', 'You’ll receive a confirmation email if delivery succeeds.');
    }
  }, CONTACT_SUCCESS_DELAY_MS);
};

contactForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  syncContactSubject();
  if (!contactForm.reportValidity()) return;
  if (activeContactSubmission) return;
  beginContactSubmission(buildHelpPayload(contactForm));
});
