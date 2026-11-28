(() => {
  const loader = document.querySelector("[data-page-loader]");
  if (!loader) return;

  const context = loader.dataset.context || document.body.dataset.loaderContext || "public";
  const message = loader.querySelector("[data-loader-message]");
  const titleElement = loader.querySelector("[data-loader-title]");
  const retry = loader.querySelector("[data-loader-retry]");
  const titleStorageKey = "deliveryapp.siteTitle";
  const brandingStorageKey = "deliveryapp.siteBranding";
  let dismissed = false;
  let dismissTimer = null;
  const startedAt = Date.now();
  const minimumDisplayMs = 320;

  const normalize = (value) => String(value || "").trim().replace(/\s+/g, " ");
  const normalizeIdentity = (value) => normalize(value).replace(/(?:\s+website)+\s*$/i, "").trim();
  const readCachedValue = (key) => {
    try { return normalize(window.localStorage.getItem(key)); }
    catch (_) { return ""; }
  };
  const cacheValue = (key, value) => {
    if (!value) return;
    try { window.localStorage.setItem(key, value); }
    catch (_) { /* Storage may be unavailable; server-rendered identity remains visible. */ }
  };

  const applyIdentity = (config = window.DeliveryApp?.siteConfig) => {
    if (!loader.isConnected) return false;

    const html = document.documentElement;
    const serverTitle = normalizeIdentity(html.getAttribute("data-site-title"));
    const serverBranding = normalizeIdentity(html.getAttribute("data-site-branding"));
    const configuredTitle = normalizeIdentity(config?.siteTitle);
    const configuredBranding = normalizeIdentity(config?.siteBranding);
    const hasResolvedConfig = Boolean(config && typeof config === "object");

    const siteTitle = serverTitle || configuredTitle || readCachedValue(titleStorageKey);
    const siteBranding = serverBranding
      || (hasResolvedConfig && !config.isPlaceholder ? configuredBranding : "")
      || readCachedValue(brandingStorageKey);

    if (titleElement) {
      titleElement.textContent = siteTitle;
      titleElement.hidden = !siteTitle;
    }
    if (message) {
      message.textContent = siteBranding ? `Loading ${siteBranding}…` : "";
      message.hidden = !siteBranding;
    }

    cacheValue(titleStorageKey, siteTitle);
    cacheValue(brandingStorageKey, siteBranding);

    if (siteBranding) loader.setAttribute("aria-label", `Loading ${siteBranding}…`);
    else if (siteTitle) loader.setAttribute("aria-label", siteTitle);
    else loader.removeAttribute("aria-label");

    // A server-rendered page always has its identity before first paint. On the
    // offline document, reveal the loader only when a prior visit supplied one.
    loader.hidden = !(siteTitle || siteBranding);
    return Boolean(siteTitle || siteBranding);
  };

  // Server-rendered HTML provides these values before this script executes.
  // The cached identity is the offline-only fallback; no generic copy is shown.
  applyIdentity();
  window.addEventListener("siteConfigReady", (event) => applyIdentity(event.detail));
  const siteConfigReady = window.DeliveryApp?.siteConfigReady;
  if (siteConfigReady && typeof siteConfigReady.then === "function") {
    siteConfigReady.then(applyIdentity).catch(() => applyIdentity());
  }

  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    const wait = Math.max(0, minimumDisplayMs - (Date.now() - startedAt));
    window.setTimeout(() => {
      loader.classList.add("is-leaving");
      window.setTimeout(() => loader.remove(), 300);
    }, wait);
    if (dismissTimer) window.clearTimeout(dismissTimer);
  };

  window.PageLoader = window.PageLoader || {};
  window.PageLoader.complete = (targetContext) => {
    if (targetContext && targetContext !== context) return;
    dismiss();
  };
  retry?.addEventListener("click", () => window.location.reload());

  if (context === "public") {
    const configReady = window.DeliveryApp?.siteConfigReady;
    const ready = Promise.all([
      new Promise((resolve) => {
        if (document.readyState === "complete") resolve();
        else window.addEventListener("load", resolve, { once: true });
      }),
      Promise.resolve(configReady).catch(() => undefined)
    ]);
    // Public pages must not be held hostage by optional settings or remote assets.
    Promise.race([ready, new Promise((resolve) => window.setTimeout(resolve, 7200))]).then(dismiss);
    return;
  }

  if (context === "access") {
    let authResolved = false;
    const finishAccessResolution = () => {
      authResolved = true;
      Promise.resolve(window.DeliveryApp?.siteConfigReady).catch(() => undefined).then(dismiss);
    };
    window.addEventListener("accessSessionResolved", finishAccessResolution, { once: true });
    if (window.accessSessionResolved) finishAccessResolution();
    // Show the form if session restoration is unavailable or unusually slow.
    dismissTimer = window.setTimeout(() => {
      if (!authResolved) dismiss();
    }, 9500);
    return;
  }

  if (context === "dashboard") {
    dismissTimer = window.setTimeout(() => {
      if (dismissed) return;
      loader.classList.add("is-delayed");
    }, 12000);
  }
})();
