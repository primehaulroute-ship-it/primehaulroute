(() => {
  const script = document.querySelector('script[data-site-chrome]');
  const siteRoot = new URL('../../', script?.src || window.location.href);
  const page = document.body.dataset.sitePage || '';
  const root = document.documentElement;
  const siteBranding = String(root.dataset.siteBranding || 'Traacking');
  const siteTitle = String(root.dataset.siteTitle || 'Traacking');
  const configuredSiteIcon = String(root.dataset.siteIcon || '').trim();
  const siteIcon = configuredSiteIcon || routeDefaultIcon();
  const hasCustomSiteIcon = Boolean(configuredSiteIcon);
  const escapeHtml = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const route = (path) => new URL(path, siteRoot).href;
  function routeDefaultIcon() { return new URL('assets/favicon.svg', siteRoot).href; }
  const safeBranding = escapeHtml(siteBranding);
  const safeIcon = escapeHtml(siteIcon);
  const active = (key) => page === key ? ' class="active" aria-current="page"' : '';

  const headerSlot = document.querySelector('[data-site-header]');
  if (headerSlot) {
    headerSlot.outerHTML = `
      <header class="logistics-header">
        <a aria-label="Home" class="logistics-brand" href="${route('./')}">
          <span class="logistics-brand-mark"><img alt="" aria-hidden="true" data-site-icon data-site-icon-default-src="${escapeHtml(route('assets/favicon.svg'))}" loading="eager" decoding="async" fetchpriority="high" src="${safeIcon}"></span>
          <span class="logistics-brand-text">${safeBranding}</span>
        </a>
        <button aria-controls="main-navigation" aria-expanded="false" aria-label="Open menu" class="menu-toggle" type="button">
          <span></span><span></span><span></span>
        </button>
        <nav aria-label="Main navigation" class="logistics-nav" id="main-navigation">
          <a${active('home')} href="${route('./')}">Home</a>
          <a${active('services')} href="${route('services/')}">Services</a>
          <a${active('track-trace')} href="${route('track-trace/')}">Track &amp; Trace</a>
          <a${active('testimonials')} href="${route('testimonials/')}">Testimonials</a>
          <div class="header-cta-group">
            <a class="get-help-cta is-cta" href="${route('get-help/')}">Get Help</a>
            <a class="dashboard-cta" href="${route('dashboard/?resetTab=1')}" hidden>Dashboard</a>
          </div>
        </nav>
      </header>`;
  }

  const footerSlot = document.querySelector('[data-site-footer]');
  if (footerSlot) {
    footerSlot.outerHTML = `
      <footer class="site-footer">
        <div class="site-footer-brand${hasCustomSiteIcon ? ' has-custom-site-icon' : ''}">
          <span class="site-footer-mark"><img alt="" aria-hidden="true" data-site-icon data-site-icon-default-src="${escapeHtml(route('assets/favicon.svg'))}" loading="lazy" decoding="async" src="${safeIcon}"></span>
          <span class="site-footer-brand-text">${safeBranding}</span>
        </div>
        <nav aria-label="Legal links" class="site-footer-links">
          <a href="${route('terms/')}">Terms</a>
          <a href="${route('privacy/')}">Privacy</a>
          <a href="${route('get-help/')}">Need Help?</a>
        </nav>
        <p class="site-footer-copy">© ${escapeHtml(siteTitle)}. All rights reserved.</p>
      </footer>`;
  }
})();
