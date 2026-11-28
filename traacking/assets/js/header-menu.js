const ensureMobileOverlay = () => {
  let overlay = document.querySelector('.mobile-menu-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'mobile-menu-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    document.body.appendChild(overlay);
  }
  return overlay;
};

document.querySelectorAll('.menu-toggle').forEach((toggle) => {
  const menuId = toggle.getAttribute('aria-controls');
  const menu = document.getElementById(menuId);
  if (!menu) return;

  const overlay = ensureMobileOverlay();

  const openMenu = () => {
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close menu');
    menu.classList.add('is-open');
    overlay.classList.add('is-visible');
    document.body.classList.add('menu-open');
  };

  const closeMenu = () => {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
    menu.classList.remove('is-open');
    overlay.classList.remove('is-visible');
    document.body.classList.remove('menu-open');
  };

  toggle.addEventListener('click', () => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    if (isOpen) closeMenu();
    else openMenu();
  });

  menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });
  document.addEventListener('click', (event) => {
    if (!toggle.closest('header')?.contains(event.target)) closeMenu();
  });
});

window.DeliveryApp = window.DeliveryApp || {};

// Show Get Help as the signed-out CTA and Dashboard as the signed-in CTA.
const headerDashboardCtas = document.querySelectorAll('.logistics-nav .dashboard-cta');
const headerGetHelpLinks = document.querySelectorAll('.logistics-nav .get-help-cta');
const headerCtaGroups = document.querySelectorAll('.logistics-nav .header-cta-group');

const getDashboardHref = () => {
  const brandLink = document.querySelector(
    '.logistics-brand, .logistics-track-brand, .legal-brand'
  );

  try {
    const rootUrl = new URL(brandLink?.getAttribute('href') || './', window.location.href);
    const dashboardUrl = new URL('dashboard/', rootUrl);
    dashboardUrl.searchParams.set('resetTab', '1');
    return dashboardUrl.href;
  } catch (error) {
    return 'dashboard/?resetTab=1';
  }
};

const updateHeaderAuthCtas = (user) => {
  const loggedIn = Boolean(user);
  const getHelpIsCurrentPage = document.body.dataset.sitePage === 'get-help';

  headerGetHelpLinks.forEach((link) => {
    const nav = link.closest('.logistics-nav');
    const group = Array.from(headerCtaGroups).find((candidate) => candidate.closest('.logistics-nav') === nav);
    if (group && nav) {
      if (loggedIn && link.parentElement === group) {
        nav.insertBefore(link, group);
      } else if (!loggedIn && link.parentElement !== group) {
        const dashboardCta = group.querySelector('.dashboard-cta');
        group.insertBefore(link, dashboardCta || null);
      }
    }
    link.classList.toggle('is-cta', !loggedIn);
    link.classList.toggle('active', loggedIn && getHelpIsCurrentPage);
    if (loggedIn && getHelpIsCurrentPage) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  headerDashboardCtas.forEach((cta) => {
    cta.hidden = !loggedIn;
    if (loggedIn) {
      cta.setAttribute('href', getDashboardHref());
    }
  });
};

if ((headerDashboardCtas.length || headerGetHelpLinks.length) && window.DeliveryApp.data?.onAuthStateChanged) {
  const initializeHeaderAuthCtas = () => {
    window.DeliveryApp.data.onAuthStateChanged(updateHeaderAuthCtas).catch((error) => {
      console.error('Header authentication state could not be initialized:', error);
    });
  };
  // Auth state only changes this secondary navigation CTA. Start it after the
  // first paint so data modules/config do not compete with page rendering.
  if ("requestIdleCallback" in window) window.requestIdleCallback(initializeHeaderAuthCtas, { timeout: 2000 });
  else window.setTimeout(initializeHeaderAuthCtas, 400);
}
