(() => {
  window.DeliveryApp = window.DeliveryApp || {};

  // Normalize folder routes and direct index/404 file URLs before applying
  // page exclusions, so /track-trace and /track-trace/index.html behave alike.
  const normalizedPath = (window.location.pathname || '/')
    .toLowerCase()
    .replace(/\\/g, '/')
    .replace(/\/index\.html$/, '')
    .replace(/\/404\.html$/, '/404')
    .replace(/\/+$/, '') || '/';
  const finalPathSegment = normalizedPath.split('/').filter(Boolean).pop() || '';
  const isExcludedLiveChatPage = new Set(['access', 'dashboard', 'track-trace', '404']).has(finalPathSegment);
  const isDashboardPage = finalPathSegment === 'dashboard';

  const state = {
    settings: {},
    preferencesReady: false,
    liveChatInjected: false
  };

  const timeout = (promise, ms, fallback) => Promise.race([
    promise,
    new Promise((resolve) => window.setTimeout(() => resolve(fallback), ms))
  ]);

  const getSettings = async () => {
    const root = document.documentElement;
    if (root.dataset.siteSettingsRendered === 'true') {
      return {
        siteTitle: String(root.dataset.siteTitle || ''),
        siteBranding: String(root.dataset.siteBranding || ''),
        siteDescription: String(root.dataset.siteDescription || ''),
        contactEmail: String(root.dataset.siteContactEmail || ''),
        contactPhone: String(root.dataset.siteContactPhone || ''),
        scripts: String(root.dataset.siteScripts || ''),
        logo: String(root.dataset.siteLogo || ''),
        siteOgImage: String(root.dataset.siteOgImage || ''),
        setupComplete: root.dataset.siteSetupComplete === 'true'
      };
    }

    try {
      if (!window.DeliveryApp.data?.loadPreferences) return {};
      const publicLoader = window.DeliveryApp.data.loadPublicPreferences || window.DeliveryApp.data.loadPreferences;
      return await timeout(publicLoader(), 10000, {});
    } catch (error) {
      console.error('Preferences could not be loaded:', error);
      return {};
    }
  };

  const cloneScript = (source) => {
    const script = document.createElement('script');
    for (const attribute of Array.from(source.attributes)) {
      script.setAttribute(attribute.name, attribute.value);
    }
    script.textContent = source.textContent || '';
    return script;
  };

  const injectScriptMarkup = (markup) => {
    const wrapper = document.createElement('template');
    wrapper.innerHTML = markup;

    const scripts = Array.from(wrapper.content.querySelectorAll('script'));
    scripts.forEach((source) => {
      document.body.appendChild(cloneScript(source));
    });

    // Also support a plain script URL being stored in the setting.
    if (!scripts.length) {
      const possibleUrl = String(markup).trim();
      if (/^(https?:)?\/\//i.test(possibleUrl)) {
        const script = document.createElement('script');
        script.src = possibleUrl;
        script.async = true;
        document.body.appendChild(script);
      }
    }
  };

  const injectLiveChat = (scripts) => {
    if (isExcludedLiveChatPage || state.liveChatInjected) return;

    const markup = String(scripts || '').trim();
    if (!markup) return;

    try {
      injectScriptMarkup(markup);
      state.liveChatInjected = true;
    } catch (error) {
      console.error('Live chat script could not be injected:', error);
    }
  };

  const addBrandingStyles = () => {
    if (document.getElementById('dynamic-branding-styles')) return;

    const style = document.createElement('style');
    style.id = 'dynamic-branding-styles';
    style.textContent = `
      .branding-logo-only > span:not(.logistics-brand-mark):not(.logistics-track-brand-mark):not(.legal-brand-mark):not(.site-footer-mark) {
        display: none !important;
      }
      .branding-logo-only .logistics-brand-mark,
      .branding-logo-only .logistics-track-brand-mark,
      .branding-logo-only .legal-brand-mark {
        width: max-content !important;
        min-width: 0 !important;
        max-width: min(180px, 42vw) !important;
        height: 36px !important;
        min-height: 0 !important;
        padding: 0 !important;
        background: transparent !important;
        border-radius: 0 !important;
        overflow: hidden !important;
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        flex: 0 0 auto !important;
      }
      .branding-logo-only .site-footer-mark {
        width: max-content !important;
        min-width: 0 !important;
        max-width: min(180px, 42vw) !important;
        height: 36px !important;
        min-height: 0 !important;
        padding: 0 !important;
        background: transparent !important;
        border-radius: 0 !important;
        overflow: hidden !important;
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        flex: 0 0 auto !important;
      }
      .branding-logo-only .branding-logo {
        display: block !important;
        width: auto !important;
        height: auto !important;
        max-width: 100% !important;
        max-height: 100% !important;
        object-fit: contain !important;
        object-position: left center !important;
        border-radius: 0 !important;
        flex: 0 0 auto !important;
      }
      @media (max-width: 600px) {
        .branding-logo-only .logistics-brand-mark,
        .branding-logo-only .logistics-track-brand-mark,
        .branding-logo-only .legal-brand-mark {
          height: 32px !important;
          max-width: min(160px, 42vw) !important;
        }
        .branding-logo-only .site-footer-mark {
          height: 32px !important;
          max-width: min(160px, 42vw) !important;
        }
      }
    `;
    document.head.appendChild(style);
  };

  const getBrandTargets = () => Array.from(document.querySelectorAll(
    '.logistics-brand, .logistics-track-brand, .legal-brand, .site-footer-brand'
  ));

  const applyBrandLogo = async (logo) => {
    if (isDashboardPage) return;

    const logoUrl = String(logo || '').trim();
    if (!logoUrl) return;

    const brands = getBrandTargets();
    if (!brands.length) return;

    addBrandingStyles();

    brands.forEach((brand) => {
      const mark = brand.querySelector(
        ':scope > .logistics-brand-mark, :scope > .logistics-track-brand-mark, :scope > .legal-brand-mark, :scope > .site-footer-mark'
      );
      if (!mark) return;

      if (!mark.dataset.defaultBrandMarkup) {
        mark.dataset.defaultBrandMarkup = mark.innerHTML;
      }

      mark.innerHTML = '';
      const image = document.createElement('img');
      image.className = 'branding-logo';
      image.alt = '';
      image.setAttribute('aria-hidden', 'true');
      image.loading = 'lazy';
      image.decoding = 'async';
      image.src = logoUrl;
      brand.classList.add('branding-logo-only');

      image.addEventListener('error', () => {
        mark.innerHTML = mark.dataset.defaultBrandMarkup || '';
        brand.classList.remove('branding-logo-only');
      }, { once: true });

      mark.appendChild(image);
    });
  };

  const applyContactDetails = (settings = {}) => {
    const savedEmail = String(settings.contactEmail || '').trim();
    const savedPhone = String(settings.contactPhone || '').trim();
    // The sample values are preview-only. Once setup is complete, a blank
    // contact preference hides its card instead of showing sample details.
    const showPreviewPlaceholders = settings.setupComplete !== true;
    const email = savedEmail || (showPreviewPlaceholders ? 'your@email.com' : '');
    const phone = savedPhone || (showPreviewPlaceholders ? '+1 234 567 8900' : '');
    const emailIsPlaceholder = !savedEmail && Boolean(email);
    const phoneIsPlaceholder = !savedPhone && Boolean(phone);

    document.querySelectorAll('[data-contact-email]').forEach((element) => {
      element.textContent = email;
      element.classList.toggle('is-placeholder-value', emailIsPlaceholder);
      const card = element.closest('.contact-detail-item');
      if (card) {
        card.hidden = !email;
        card.classList.toggle('is-placeholder', emailIsPlaceholder);
      }
      const note = element.closest('.contact-detail-item')?.querySelector('[data-contact-note]');
      if (note) note.textContent = emailIsPlaceholder
        ? 'Sample email — replace it with your business email in Preferences.'
        : 'Send us your questions and enquiries.';
    });

    document.querySelectorAll('[data-contact-phone]').forEach((element) => {
      element.textContent = phone;
      element.classList.toggle('is-placeholder-value', phoneIsPlaceholder);
      const card = element.closest('.contact-detail-item');
      if (card) {
        card.hidden = !phone;
        card.classList.toggle('is-placeholder', phoneIsPlaceholder);
      }
      const note = element.closest('.contact-detail-item')?.querySelector('[data-contact-note]');
      if (note) note.textContent = phoneIsPlaceholder
        ? 'Sample phone number — replace it with your business number in Preferences.'
        : 'Speak with our team about your shipment.';
    });

    const detailsSection = document.querySelector('.contact-details');
    if (detailsSection) {
      const hasEmail = Boolean(email);
      const hasPhone = Boolean(phone);
      detailsSection.hidden = !hasEmail && !hasPhone;
      detailsSection.classList.toggle('has-one-contact', hasEmail !== hasPhone);
    }
  };

  const load = async () => {
    const settings = await getSettings();
    state.settings = settings || {};
    applyContactDetails(state.settings);

    // Expose only the public preference values needed by the website bootstrap.
    window.DeliveryApp.preferences = {
      settings: { ...state.settings }
    };

    await applyBrandLogo(state.settings.logo);
    injectLiveChat(state.settings.scripts);

    state.preferencesReady = true;
    window.dispatchEvent(new CustomEvent('preferencesReady', {
      detail: window.DeliveryApp.preferences
    }));

    return window.DeliveryApp.preferences;
  };

  window.DeliveryApp.preferencesReady = load();
})();
