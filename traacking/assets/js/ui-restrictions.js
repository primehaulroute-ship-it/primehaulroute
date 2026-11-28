(function () {
  'use strict';

  const editableControlSelector = [
    'input:not([type="button"]):not([type="submit"]):not([type="reset"])',
    'textarea',
    'select',
    '[contenteditable="true"]',
    '[contenteditable="plaintext-only"]'
  ].join(',');

  // Keep page content non-selectable, but let browser-native input actions work
  // (selection handles, copy, cut, paste, password manager, and context menus).
  document.addEventListener('contextmenu', function (event) {
    const target = event.target;
    if (target instanceof Element && target.closest(editableControlSelector)) return;
    event.preventDefault();
  }, { capture: true });

  function applySelectionGuard() {
    if (!document.body) return;
    document.body.classList.add('no-user-select');
  }

  if (document.body) {
    applySelectionGuard();
  } else {
    document.addEventListener('DOMContentLoaded', applySelectionGuard, { once: true });
  }
})();
