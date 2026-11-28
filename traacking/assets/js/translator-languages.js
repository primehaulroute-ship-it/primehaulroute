(() => {
  'use strict';

  const path = (window.location.pathname || '/')
    .toLowerCase()
    .replace(/\\/g, '/')
    .replace(/\/index\.html$/, '')
    .replace(/\/+$/, '') || '/';
  // The translator is a public-website feature only. Exclude these routes
  // even when reached through nested paths or an explicit index.html URL.
  const pathSegments = path.split('/').filter(Boolean);
  if (pathSegments.some((segment) => segment === 'access' || segment === 'dashboard')) return;

  const STORAGE_KEY = 'traacking-language';
  const ALL_LANGUAGES = [
    ['en', 'English'], ['fr', 'Français'], ['de', 'Deutsch'], ['es', 'Español'],
    ['it', 'Italiano'], ['pt', 'Português'], ['nl', 'Nederlands'], ['ru', 'Русский'],
    ['zh-CN', '简体中文'], ['zh-TW', '繁體中文'], ['ja', '日本語'], ['ko', '한국어'],
    ['ar', 'العربية'], ['hi', 'हिन्दी'], ['tr', 'Türkçe'], ['pl', 'Polski'],
    ['uk', 'Українська'], ['vi', 'Tiếng Việt'], ['id', 'Bahasa Indonesia'], ['th', 'ไทย'],
    ['sv', 'Svenska'], ['da', 'Dansk'], ['no', 'Norsk'], ['fi', 'Suomi'], ['cs', 'Čeština'],
    ['el', 'Ελληνικά'], ['ro', 'Română'], ['hu', 'Magyar'], ['he', 'עברית'], ['ms', 'Bahasa Melayu'],
    ['sw', 'Kiswahili'], ['bn', 'বাংলা'], ['fil', 'Filipino'], ['ta', 'தமிழ்'], ['te', 'తెలుగు'],
    ['mr', 'मराठी'], ['ur', 'اردو'], ['fa', 'فارسی'], ['af', 'Afrikaans'], ['ca', 'Català']
  ];

  const DEFAULT_LANGUAGES = ALL_LANGUAGES.map(([code]) => code);
  const state = {
    current: 'en',
    ready: false,
    enabled: true,
    languages: [...DEFAULT_LANGUAGES],
    defaultLanguage: 'en',
    needsInitialChoice: false,
    browserLanguage: null
  };

  function normalizeBrowserLanguage(value) {
    const raw = String(value || '').trim().replace(/_/g, '-').toLowerCase();
    if (!raw) return null;
    if (raw === 'zh' || raw.startsWith('zh-cn') || raw.startsWith('zh-hans')) return 'zh-CN';
    if (raw.startsWith('zh-tw') || raw.startsWith('zh-hk') || raw.startsWith('zh-mo') || raw.startsWith('zh-hant')) return 'zh-TW';
    const aliases = { iw: 'he', in: 'id', nb: 'no', nn: 'no' };
    const base = raw.split('-')[0];
    const candidate = aliases[base] || base;
    return ALL_LANGUAGES.find(([code]) => code.toLowerCase() === raw)?.[0]
      || ALL_LANGUAGES.find(([code]) => code.toLowerCase() === candidate)?.[0]
      || candidate;
  }

  function detectBrowserLanguage() {
    const candidates = Array.from(Array.isArray(navigator.languages) ? navigator.languages : []);
    candidates.push(navigator.language || navigator.userLanguage || '');
    for (const candidate of candidates) {
      const normalized = normalizeBrowserLanguage(candidate);
      if (normalized) return normalized;
    }
    return null;
  }

  function readSavedLanguage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return state.languages.includes(saved) ? saved : null;
    } catch {
      return null;
    }
  }

  function rememberLanguage(code) {
    try { localStorage.setItem(STORAGE_KEY, code); } catch (error) {
      console.warn('Language preference could not be saved on this device.');
    }
  }

  function getConfiguredLanguages(settings) {
    const configured = Array.isArray(settings?.translatorLanguages)
      ? settings.translatorLanguages.filter((code) => ALL_LANGUAGES.some(([allowed]) => allowed === code))
      : DEFAULT_LANGUAGES;
    return configured.length ? [...new Set(configured)] : ['en'];
  }

  function applyDynamicValueProtection() {
    const selectors = [
      '.notranslate',
      '[translate="no"]',
      '[data-notranslate]',
      'title',
      '.logistics-brand',
      '.logistics-brand-text',
      '.site-footer-brand',
      '.site-footer-brand-text',
      '.site-footer-copy',
      '.logistics-track-brand',
      '.logistics-track-brand-text',
      '.legal-brand',
      '.legal-brand-text',
      '#deliveryStatus', '#currentLocationCity', '#originCity', '#destinationCity',
      '#receiverName', '#receiverAddress', '#senderName', '#senderAddress',
      '#shipmentType', '#deliveryType', '#departureSchedule', '#deliverySchedule', '#deliveryNote',
      '.tracking-number', '.tracking-id', '.shipment-tracking-number', '.contact-address'
    ];
    document.querySelectorAll(selectors.join(',')).forEach((element) => {
      element.classList.add('notranslate');
      element.setAttribute('translate', 'no');
    });
  }

  function injectStyles() {
    if (document.getElementById('traacking-translator-styles')) return;
    const style = document.createElement('style');
    style.id = 'traacking-translator-styles';
    style.textContent = `
      #traacking-translator-modal {
        position: fixed;
        inset: 0;
        z-index: 2147483001;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background: rgba(17,17,17,.48);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
      }
      #traacking-translator-modal.is-open { display: flex; }
      .traacking-translator-panel {
        width: min(520px, 100%);
        max-height: min(760px, calc(100dvh - 48px));
        overflow: hidden;
        border-radius: 24px;
        background: #f8f8f5;
        color: #111;
        box-shadow: 0 28px 80px rgba(0,0,0,.25);
        display: flex;
        flex-direction: column;
      }
      .traacking-translator-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 22px 22px 16px;
        border-bottom: 1px solid #deded9;
      }
      .traacking-translator-heading { margin: 0; font-size: 20px; line-height: 1.1; font-weight: 750; }
      .traacking-translator-subtitle { margin: 7px 0 0; color: #66665f; font-size: 13px; line-height: 1.5; }
      .traacking-translator-close {
        width: 38px; height: 38px; flex: 0 0 38px; border-radius: 50%;
        background: #e9e9e5; color: #111; font-size: 22px; line-height: 1;
      }
      .traacking-translator-list {
        padding: 14px;
        overflow: auto;
        overscroll-behavior: contain;
        display: grid;
        grid-template-columns: repeat(2, minmax(0,1fr));
        gap: 8px;
        scrollbar-width: none;
        -ms-overflow-style: none;
      }
      .traacking-translator-list::-webkit-scrollbar { width: 0; height: 0; display: none; }
      .traacking-language {
        min-height: 48px;
        padding: 0 14px;
        border: 1px solid #deded9;
        border-radius: 13px;
        background: #fff;
        color: #171717;
        text-align: left;
        font-size: 14px;
        font-weight: 650;
      }
      .traacking-language:hover { background: #f0f0ec; }
      .traacking-language.is-active { background: #111; color: #fff; border-color: #111; }
      .traacking-translator-footer { display: none; padding: 14px 20px 20px; border-top: 1px solid #deded9; }
      #traacking-translator-modal.is-required .traacking-translator-footer { display: block; }
      .traacking-translator-continue {
        width: 100%; min-height: 48px; border: 0; border-radius: 13px;
        background: #111; color: #fff; font-size: 14px; font-weight: 700;
      }
      .traacking-translator-continue:focus-visible,
      .traacking-language:focus-visible,
      .traacking-translator-close:focus-visible { outline: 3px solid rgba(17,17,17,.28); outline-offset: 3px; }
      html[data-site-appearance-mode="dark"] .traacking-translator-panel { background: #171e19; color: #f7f8f4; }
      html[data-site-appearance-mode="dark"] .traacking-translator-header,
      html[data-site-appearance-mode="dark"] .traacking-translator-footer { border-color: rgba(255,255,255,.14); }
      html[data-site-appearance-mode="dark"] .traacking-translator-subtitle { color: rgba(255,255,255,.66); }
      html[data-site-appearance-mode="dark"] .traacking-translator-close { background: #202a22; color: #f7f8f4; }
      html[data-site-appearance-mode="dark"] .traacking-language { border-color: rgba(255,255,255,.14); background: #101511; color: #f7f8f4; }
      html[data-site-appearance-mode="dark"] .traacking-language:hover { background: #202a22; }
      html[data-site-appearance-mode="dark"] .traacking-language.is-active { border-color: #d9f43d; background: #d9f43d; color: #111610; }
      html[data-site-appearance-mode="dark"] .traacking-translator-continue { background: #d9f43d; color: #111610; }
      html[data-site-appearance-mode="dark"] .traacking-translator-continue:focus-visible,
      html[data-site-appearance-mode="dark"] .traacking-language:focus-visible,
      html[data-site-appearance-mode="dark"] .traacking-translator-close:focus-visible { outline-color: rgba(217,244,61,.6); }
      #google_translate_element { position: absolute; width: 1px; height: 1px; overflow: hidden; opacity: 0; pointer-events: none; }
      .goog-te-banner-frame.skiptranslate { display: none !important; }
      body { top: 0 !important; }
      .skiptranslate { display: none !important; }
      .goog-text-highlight,
      body .goog-text-highlight {
        background: transparent !important;
        box-shadow: none !important;
        text-shadow: none !important;
      }
      @media (max-width: 600px) {
        #traacking-translator-modal { padding: 0; }
        .traacking-translator-panel {
          width: 100vw;
          height: 100dvh;
          max-height: none;
          border-radius: 0;
        }
        .traacking-translator-header { padding: max(20px, env(safe-area-inset-top)) 20px 16px; }
        .traacking-translator-list { grid-template-columns: 1fr; padding: 14px 16px; }
        .traacking-translator-footer { padding: 14px 16px max(20px, env(safe-area-inset-bottom)); }
      }
    `;
    document.head.appendChild(style);
  }

  function updateActive() {
    document.querySelectorAll('.traacking-language').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.lang === state.current);
      button.setAttribute('aria-pressed', button.dataset.lang === state.current ? 'true' : 'false');
    });
    const continueButton = document.getElementById('traacking-translator-continue');
    const languageName = ALL_LANGUAGES.find(([code]) => code === state.current)?.[1] || state.current;
    if (continueButton) continueButton.textContent = `Continue in ${languageName}`;
  }

  function setGoogleLanguage(code) {
    const select = document.querySelector('.goog-te-combo');
    if (!select) return false;
    select.value = code;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function applyGoogleLanguage(code, attempts = 10) {
    if (setGoogleLanguage(code)) return;
    if (attempts > 0) window.setTimeout(() => applyGoogleLanguage(code, attempts - 1), 300);
  }

  function closeModal(force = false) {
    if (state.needsInitialChoice && !force) return;
    document.getElementById('traacking-translator-modal')?.classList.remove('is-open', 'is-required');
  }

  function selectLanguage(code, fromRequiredPrompt = false) {
    if (!state.languages.includes(code)) return;
    state.current = code;
    rememberLanguage(code);
    updateActive();
    if (state.ready) applyGoogleLanguage(code);
    else window.setTimeout(() => applyGoogleLanguage(code), 350);
    if (fromRequiredPrompt) state.needsInitialChoice = false;
    closeModal(fromRequiredPrompt);
  }

  function openLanguageModal(required = false) {
    const modal = document.getElementById('traacking-translator-modal');
    if (!modal) return;
    state.needsInitialChoice = Boolean(required);
    modal.classList.toggle('is-required', state.needsInitialChoice);
    modal.classList.add('is-open');
    const close = modal.querySelector('#traacking-translator-close');
    if (close) close.hidden = state.needsInitialChoice;
    updateActive();
    if (state.needsInitialChoice) {
      window.requestAnimationFrame(() => modal.querySelector('.traacking-language.is-active')?.focus());
    } else {
      modal.querySelector('.traacking-language.is-active')?.focus();
    }
  }

  function createUI() {
    // The language control sits beside the active header CTA on public pages.
    // Browser-language matching only controls the optional first-visit prompt.
    if (!state.enabled || document.getElementById('traacking-translator-trigger')) return;
    const ctaGroup = document.querySelector('.header-cta-group');
    if (!ctaGroup) return;

    const trigger = document.createElement('button');
    trigger.id = 'traacking-translator-trigger';
    trigger.type = 'button';
    trigger.setAttribute('aria-label', 'Change language');
    trigger.setAttribute('title', 'Change language');
    trigger.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>';

    const modal = document.createElement('div');
    modal.id = 'traacking-translator-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'traacking-translator-title');
    modal.setAttribute('translate', 'no');
    modal.innerHTML = `
      <div class="traacking-translator-panel" role="document">
        <div class="traacking-translator-header">
          <div>
            <h2 class="traacking-translator-heading" id="traacking-translator-title">Choose your language</h2>
            <p class="traacking-translator-subtitle">Select a language to continue to the website.</p>
          </div>
          <button class="traacking-translator-close" id="traacking-translator-close" type="button" aria-label="Close">×</button>
        </div>
        <div class="traacking-translator-list" id="traacking-translator-list"></div>
        <div class="traacking-translator-footer">
          <button class="traacking-translator-continue" id="traacking-translator-continue" type="button">Continue in English</button>
        </div>
      </div>`;

    const list = modal.querySelector('#traacking-translator-list');
    const available = new Set(state.languages);
    ALL_LANGUAGES.filter(([code]) => available.has(code)).forEach(([code, label]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'traacking-language';
      button.dataset.lang = code;
      button.textContent = label;
      button.addEventListener('click', () => {
        if (state.needsInitialChoice) {
          state.current = code;
          updateActive();
        } else {
          selectLanguage(code);
        }
      });
      list.appendChild(button);
    });

    ctaGroup.appendChild(trigger);
    document.body.appendChild(modal);
    trigger.addEventListener('click', () => {
      const expandedMenuToggle = document.querySelector('.menu-toggle[aria-expanded="true"]');
      if (expandedMenuToggle) expandedMenuToggle.click();
      openLanguageModal(false);
    });
    modal.querySelector('#traacking-translator-close').addEventListener('click', () => closeModal());
    modal.querySelector('#traacking-translator-continue').addEventListener('click', () => {
      if (!state.needsInitialChoice) return;
      selectLanguage(state.current, true);
    });
    modal.addEventListener('click', (event) => {
      if (event.target === modal && !state.needsInitialChoice) closeModal();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !state.needsInitialChoice) closeModal();
    });
    updateActive();
    if (state.needsInitialChoice) openLanguageModal(true);
  }

  window.googleTranslateElementInit = () => {
    if (!window.google?.translate?.TranslateElement || !state.enabled) return;
    new window.google.translate.TranslateElement({
      pageLanguage: 'en',
      includedLanguages: state.languages.join(','),
      autoDisplay: false,
      multilanguagePage: true
    }, 'google_translate_element');
    state.ready = true;
    const saved = readSavedLanguage();
    if (saved) {
      state.current = saved;
      window.setTimeout(() => applyGoogleLanguage(saved), 350);
    } else if (!state.needsInitialChoice) {
      state.current = state.defaultLanguage;
      if (state.defaultLanguage !== 'en') {
        window.setTimeout(() => applyGoogleLanguage(state.defaultLanguage), 350);
      }
    }
    updateActive();
  };

  function ensureGoogleTranslateContainer() {
    if (document.getElementById('google_translate_element')) return;
    const container = document.createElement('div');
    container.id = 'google_translate_element';
    container.setAttribute('aria-hidden', 'true');
    document.body.appendChild(container);
  }

  function loadGoogleTranslate() {
    const hasAlternativeLanguage = state.languages.some((code) => code !== state.defaultLanguage);
    const translationNeeded = state.defaultLanguage !== 'en' || hasAlternativeLanguage;
    if (!state.enabled || !translationNeeded || !document.querySelector('#google_translate_element')) return;
    if (document.querySelector('script[data-traacking-google-translate]')) return;
    const script = document.createElement('script');
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    script.dataset.traackingGoogleTranslate = 'true';
    document.head.appendChild(script);
  }

  async function loadSettings() {
    try {
      const loader = window.DeliveryApp?.data?.loadPublicPreferences;
      if (typeof loader === 'function') {
        const publicSettings = await loader();
        const settings = publicSettings?.translator || {};
        state.enabled = settings.enabled !== false;
        state.languages = getConfiguredLanguages({ translatorLanguages: settings.languages });
        state.defaultLanguage = state.languages.includes(settings.defaultLanguage)
          ? settings.defaultLanguage
          : (state.languages.includes('en') ? 'en' : state.languages[0]);
        return;
      }
    } catch (error) {
      console.error('Translator preferences could not be loaded:', error);
    }

    state.enabled = true;
    state.languages = [...DEFAULT_LANGUAGES];
    state.defaultLanguage = 'en';
  }

  async function init() {
    await loadSettings();
    if (!state.enabled) return;

    state.browserLanguage = detectBrowserLanguage();
    const hasAlternativeLanguage = state.languages.some((code) => code !== state.defaultLanguage);
    const browserLanguageDiffers = Boolean(
      state.browserLanguage && state.browserLanguage !== state.defaultLanguage
    );

    // Keep the first-visit prompt conditional, but never gate the header language control
    // on the visitor's browser language. Visitors can open the picker at any time.
    const savedLanguage = readSavedLanguage();
    state.needsInitialChoice = browserLanguageDiffers && hasAlternativeLanguage && !savedLanguage;
    state.current = savedLanguage
      || (state.languages.includes(state.browserLanguage)
        ? state.browserLanguage
        : state.defaultLanguage);

    const translationNeeded = state.defaultLanguage !== 'en' || hasAlternativeLanguage;
    injectStyles();
    if (translationNeeded) ensureGoogleTranslateContainer();
    applyDynamicValueProtection();
    createUI();
    loadGoogleTranslate();
    if (translationNeeded) {
      const observer = new MutationObserver(() => applyDynamicValueProtection());
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => void init(), { once: true });
  } else {
    void init();
  }
})();
