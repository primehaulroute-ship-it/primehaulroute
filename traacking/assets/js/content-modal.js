(() => {
  const modal = document.createElement('div');
  modal.className = 'content-modal';
  modal.hidden = true;
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = `
    <div class="content-modal-backdrop" data-modal-close></div>
    <section class="content-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="content-modal-title">
      <button class="content-modal-close" type="button" aria-label="Close" data-modal-close>×</button>
      <p class="content-modal-label" id="content-modal-label"></p>
      <h2 class="content-modal-title" id="content-modal-title"></h2>
      <p class="content-modal-body" id="content-modal-body"></p>
    </section>`;
  document.body.appendChild(modal);

  const label = modal.querySelector('#content-modal-label');
  const title = modal.querySelector('#content-modal-title');
  const body = modal.querySelector('#content-modal-body');
  let lastFocused = null;

  function close() {
    if (modal.hidden) return;
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    lastFocused?.focus?.();
  }

  window.DeliveryApp = window.DeliveryApp || {};
  window.DeliveryApp.openContentModal = ({ modalLabel = '', title = '', content = '', quote = false } = {}) => {
    label.textContent = modalLabel;
    label.hidden = !modalLabel;
    title.textContent = title;
    body.textContent = content;
    body.classList.toggle('is-quote', Boolean(quote));
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    lastFocused = document.activeElement;
    modal.querySelector('.content-modal-close').focus();
  };

  modal.addEventListener('click', (event) => {
    if (event.target.closest('[data-modal-close]')) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
})();
