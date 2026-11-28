(() => {
  window.DeliveryApp = window.DeliveryApp || {};

  const FALLBACK_SITE_TITLE = "Your Site Title";
  const FALLBACK_SITE_BRANDING = "Your Brand";
  // Apply the site's static fallback first, then the saved public configuration.
  const htmlElement = document.documentElement;

  // Images added by page scripts receive the same browser-native lazy-loading defaults.
  const applyLazyImageDefaults = (scope = document) => {
    if (scope?.matches?.("img")) {
      if (!scope.hasAttribute("loading")) scope.setAttribute("loading", "lazy");
      if (!scope.hasAttribute("decoding")) scope.setAttribute("decoding", "async");
    }
    scope?.querySelectorAll?.("img").forEach((image) => {
      if (!image.hasAttribute("loading")) image.setAttribute("loading", "lazy");
      if (!image.hasAttribute("decoding")) image.setAttribute("decoding", "async");
    });
  };
  applyLazyImageDefaults();
  if (typeof MutationObserver === "function") {
    const imageMutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
        if (node.nodeType === 1) applyLazyImageDefaults(node);
      }));
    });
    imageMutationObserver.observe(document.documentElement, { childList: true, subtree: true });
  }
  window.DeliveryApp.applyLazyImageDefaults = applyLazyImageDefaults;

  // Preserve the currently visible background while a replacement is prepared.
  // On first paint, wait until the section approaches the viewport; on updates,
  // preload the replacement and swap only after it is ready.
  const pendingBackgrounds = new Map();
  const activeBackgroundUrls = new WeakMap();
  const normalizeAssetUrl = (value) => {
    const clean = String(value || "").trim();
    if (!clean) return "";
    try { return new URL(clean, document.baseURI).href; }
    catch { return clean; }
  };
  const cssVariableUrl = (value) => {
    const match = /url\((?:"|')?(.*?)(?:"|')?\)/i.exec(String(value || ""));
    return match ? normalizeAssetUrl(match[1]) : "";
  };
  const currentBackgroundUrl = (variable) => {
    const current = getComputedStyle(htmlElement).getPropertyValue(variable).trim();
    return cssVariableUrl(current);
  };
  const resolveCachedImageUrl = async (url) => {
    const cache = window.DeliveryApp?.imageCache;
    if (typeof cache?.resolve !== "function") return url;
    try { return await cache.resolve(url); }
    catch (_) { return url; }
  };

  const preloadBackground = async (target) => {
    const pending = pendingBackgrounds.get(target);
    if (!pending) return;
    const resolvedUrl = await resolveCachedImageUrl(pending.url);
    if (pendingBackgrounds.get(target) !== pending) return;
    const image = new Image();
    image.decoding = "async";
    image.onload = async () => {
      try { if (typeof image.decode === "function") await image.decode(); } catch (_) {}
      if (pendingBackgrounds.get(target) !== pending) return;
      htmlElement.style.setProperty(pending.variable, `url(${JSON.stringify(resolvedUrl)})`);
      activeBackgroundUrls.set(target, pending.url);
      pendingBackgrounds.delete(target);
    };
    image.onerror = () => {
      if (pendingBackgrounds.get(target) === pending) pendingBackgrounds.delete(target);
    };
    image.src = resolvedUrl;
  };
  const lazyBackgroundObserver = typeof IntersectionObserver === "function"
    ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting && entry.intersectionRatio <= 0) return;
        preloadBackground(entry.target);
        lazyBackgroundObserver.unobserve(entry.target);
      });
    }, { rootMargin: "240px 0px" })
    : null;

  const setLazyBackground = (selector, variable, imageUrl) => {
    const target = document.querySelector(selector);
    if (!target) return;
    const url = normalizeAssetUrl(imageUrl);
    if (!url) return; // Never clear a background that is already on screen.

    const activeUrl = activeBackgroundUrls.get(target) || currentBackgroundUrl(variable);
    if (activeUrl === url) {
      pendingBackgrounds.delete(target);
      lazyBackgroundObserver?.unobserve(target);
      activeBackgroundUrls.set(target, url);
      return;
    }

    const hasVisibleBackground = Boolean(activeUrl);
    const pending = { variable, url };
    pendingBackgrounds.set(target, pending);
    if (hasVisibleBackground || !lazyBackgroundObserver) {
      lazyBackgroundObserver?.unobserve(target);
      preloadBackground(target);
    } else {
      lazyBackgroundObserver.observe(target);
    }
  };

  // Stage a new image off-DOM so the currently displayed image remains visible
  // until the replacement is fully downloaded and decoded. Repeated application
  // of the same versioned URL is a no-op.
  const applyImageSourceWhenReady = async (image, source) => {
    if (!image) return;
    const nextUrl = normalizeAssetUrl(source);
    if (!nextUrl) return;
    if (image.dataset.imageCacheOriginal === nextUrl && image.dataset.imageCacheResolved) {
      delete image.dataset.pendingSiteAssetSrc;
      return;
    }
    const currentUrl = normalizeAssetUrl(image.getAttribute("src") || image.src || image.currentSrc);
    if (currentUrl === nextUrl) {
      delete image.dataset.pendingSiteAssetSrc;
      return;
    }
    if (image.dataset.pendingSiteAssetSrc === nextUrl) return;
    image.dataset.pendingSiteAssetSrc = nextUrl;
    const resolvedUrl = await resolveCachedImageUrl(nextUrl);
    if (image.dataset.pendingSiteAssetSrc !== nextUrl) return;

    // First assignment has no previous image to preserve.
    if (!currentUrl || currentUrl.startsWith("data:") || currentUrl.startsWith("blob:")) {
      image.dataset.imageCacheOriginal = nextUrl;
      image.dataset.imageCacheResolved = resolvedUrl;
      image.setAttribute("src", resolvedUrl);
      delete image.dataset.pendingSiteAssetSrc;
      return;
    }

    const preloader = new Image();
    preloader.decoding = "async";
    preloader.onload = async () => {
      try { if (typeof preloader.decode === "function") await preloader.decode(); } catch (_) {}
      if (image.dataset.pendingSiteAssetSrc !== nextUrl) return;
      image.dataset.imageCacheOriginal = nextUrl;
      image.dataset.imageCacheResolved = resolvedUrl;
      image.setAttribute("src", resolvedUrl);
      delete image.dataset.pendingSiteAssetSrc;
    };
    preloader.onerror = () => {
      if (image.dataset.pendingSiteAssetSrc === nextUrl) delete image.dataset.pendingSiteAssetSrc;
      // Keep the previous image visible when the replacement cannot be loaded.
    };
    preloader.src = resolvedUrl;
  };
  const serverRenderedConfig = {
    siteTitle: String(htmlElement.getAttribute("data-site-title") || "").trim(),
    siteBranding: String(htmlElement.getAttribute("data-site-branding") || "").trim(),
    siteDescription: String(htmlElement.getAttribute("data-site-description") || "").trim(),
    siteOgImage: String(htmlElement.getAttribute("data-site-og-image") || "").trim(),
    setupComplete: htmlElement.getAttribute("data-site-setup-complete") === "true"
  };
  const hasServerRenderedConfig = htmlElement.getAttribute("data-site-settings-rendered") === "true";
  const initialDocumentTitle = String(document.title || "").trim();
  const initialTitleSeparator = initialDocumentTitle.indexOf("|");
  const pageTitle = (initialTitleSeparator >= 0
    ? initialDocumentTitle.slice(0, initialTitleSeparator)
    : initialDocumentTitle).trim() || "Home";
  const originalTextValues = new WeakMap();
  const originalAttributeValues = new WeakMap();
  const originalHomeTaglines = new WeakMap();

  const defaultAssetPaths = {
    homeHero: "/assets/images/home-hero-air-freight.jpg",
    airFreightService: "/assets/images/air-freight-service.jpg",
    trackTraceBackground: "/assets/images/track-trace-background.jpg",
    oceanFreight: "/assets/images/home-ocean-freight.jpg",
    roadFreight: "/assets/images/home-road-freight.jpg",
    warehouseOperations: "/assets/images/home-warehouse-operations.jpg",
    petDelivery: "/assets/images/pet-delivery-illustration.svg",
    notFound: "/assets/images/route-not-found.svg",
    siteIcon: "/assets/favicon.svg"
  };

  const replaceBrandName = (value, siteTitle) => String(value ?? "")
    .replace(/\bTraacking\b/gi, () => siteTitle);

  const replaceBrandMentionsInDocument = (siteTitle) => {
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    let textNode;
    while ((textNode = walker.nextNode())) {
      const parent = textNode.parentElement;
      if (parent?.closest("script, style, noscript, textarea, code, pre")) continue;
      if (!originalTextValues.has(textNode)) {
        originalTextValues.set(textNode, textNode.nodeValue || "");
      }
      const original = originalTextValues.get(textNode);
      const nextValue = replaceBrandName(original, siteTitle);
      if (textNode.nodeValue !== nextValue) textNode.nodeValue = nextValue;
    }

    const ignoredAttributes = new Set([
      "src", "srcset", "href", "action", "formaction", "style", "integrity", "nonce"
    ]);
    document.querySelectorAll("*").forEach((element) => {
      Array.from(element.attributes).forEach((attribute) => {
        if (ignoredAttributes.has(attribute.name.toLowerCase())) return;

        let savedAttributes = originalAttributeValues.get(element);
        if (!savedAttributes) {
          savedAttributes = new Map();
          originalAttributeValues.set(element, savedAttributes);
        }
        if (!savedAttributes.has(attribute.name)) {
          savedAttributes.set(attribute.name, attribute.value);
        }

        const original = savedAttributes.get(attribute.name);
        if (!/\bTraacking\b/i.test(original)) return;
        const nextValue = replaceBrandName(original, siteTitle);
        if (attribute.value !== nextValue) element.setAttribute(attribute.name, nextValue);
      });
    });
  };

  const ensureMeta = (selector, attribute, value) => {
    let meta = document.head.querySelector(selector);
    if (!meta) {
      meta = document.createElement("meta");
      const match = selector.match(/\[(property|name)=["']([^"']+)["']\]/i);
      if (match) meta.setAttribute(match[1], match[2]);
      document.head.appendChild(meta);
    }
    meta.setAttribute(attribute, value);
    return meta;
  };

  const mimeFromDataUrl = (value) => {
    const match = /^data:(image\/[a-z0-9.+-]+);/i.exec(String(value || ""));
    return match ? match[1].toLowerCase() : "";
  };

  const getRequestedSiteAssetKeys = () => {
    const keys = new Set(["siteIcon"]);
    document.querySelectorAll("[data-site-asset]").forEach((image) => {
      const key = image.dataset.siteAsset;
      if (defaultAssetPaths[key]) keys.add(key);
    });
    const path = window.location.pathname.replace(/\/+$/, "") || "/";
    if (path === "/" || path === "/index.html") keys.add("homeHero");
    if (path === "/track-trace" || path === "/track-trace/index.html") keys.add("trackTraceBackground");
    return [...keys];
  };

  const applySiteAssets = (assets = {}) => {
    const normalized = assets && typeof assets === "object" ? assets : {};
    const homeHero = String(normalized.homeHero || defaultAssetPaths.homeHero).trim();
    setLazyBackground(".home-hero", "--site-home-hero-image", homeHero);

    const trackTraceBackground = String(normalized.trackTraceBackground || defaultAssetPaths.trackTraceBackground).trim();
    setLazyBackground("#trackingStep", "--site-track-trace-background-image", trackTraceBackground);

    document.querySelectorAll("[data-site-asset]").forEach((image) => {
      const key = image.dataset.siteAsset;
      if (!defaultAssetPaths[key]) return;
      if (!image.dataset.siteAssetDefaultSrc) {
        image.dataset.siteAssetDefaultSrc = image.getAttribute("data-site-asset-default-src")
          || defaultAssetPaths[key];
      }
      applyImageSourceWhenReady(
        image,
        String(normalized[key] || image.dataset.siteAssetDefaultSrc || defaultAssetPaths[key])
      );
    });

    const customSiteIcon = String(normalized.siteIcon || "").trim();
    const siteIcon = String(customSiteIcon || defaultAssetPaths.siteIcon).trim();
    document.querySelectorAll(".site-footer-brand").forEach((brand) => {
      brand.classList.toggle("has-custom-site-icon", Boolean(customSiteIcon));
    });
    const defaultIconUrl = new URL(defaultAssetPaths.siteIcon, window.location.origin).href;
    document.querySelectorAll("[data-site-icon]").forEach((image) => {
      if (!image.dataset.siteIconDefaultSrc) {
        image.dataset.siteIconDefaultSrc = defaultIconUrl;
      }
      applyImageSourceWhenReady(image, siteIcon || image.dataset.siteIconDefaultSrc || defaultIconUrl);
    });
    document.querySelectorAll('link[rel~="icon"], link[data-site-icon-link]').forEach((link) => {
      if (!link.dataset.siteIconDefaultHref) {
        link.dataset.siteIconDefaultHref = defaultIconUrl;
      }
      const nextHref = siteIcon || link.dataset.siteIconDefaultHref || defaultIconUrl;
      if (normalizeAssetUrl(link.getAttribute("href") || "") !== normalizeAssetUrl(nextHref)) {
        link.href = nextHref;
      }
      const mimeType = mimeFromDataUrl(siteIcon);
      if (siteIcon && mimeType) link.type = mimeType;
      else if (siteIcon) link.removeAttribute("type");
      else link.type = "image/svg+xml";
    });

    window.DeliveryApp.siteAssets = { ...normalized };
    window.DeliveryApp.applySiteAssets = applySiteAssets;
    window.dispatchEvent(new CustomEvent("siteAssetsReady", { detail: window.DeliveryApp.siteAssets }));
    return window.DeliveryApp.siteAssets;
  };

  const applySiteConfig = (config = {}) => {
    const configuredSiteTitle = String(config.siteTitle || "").trim();
    const configuredSiteBranding = String(config.siteBranding || "").trim();
    const siteTitle = configuredSiteTitle || FALLBACK_SITE_TITLE;
    const siteBranding = configuredSiteBranding || FALLBACK_SITE_BRANDING;
    const siteDescription = String(config.siteDescription || "").trim();
    const siteOgImage = String(config.siteOgImage || "").trim();
    const fullTitle = pageTitle.toLowerCase() === siteTitle.toLowerCase()
      ? siteTitle
      : `${pageTitle} | ${siteTitle}`;

    // Rewrite all page copy and accessible/SEO attributes that contain the old brand.
    // Original values are cached so re-applying config never duplicates a title.
    replaceBrandMentionsInDocument(siteTitle);

    document.title = fullTitle;
    ensureMeta('meta[property="og:title"]', "content", fullTitle);
    ensureMeta('meta[property="og:site_name"]', "content", siteTitle);
    ensureMeta('meta[name="twitter:title"]', "content", fullTitle);

    // Header and footer logos use Site Branding; page copy/SEO continue to use Site Title.
    document.querySelectorAll(
      '.logistics-brand > .logistics-brand-text, .legal-brand > .legal-brand-text, .site-footer-brand-text, .logistics-track-brand-text'
    ).forEach((element) => {
      element.textContent = siteBranding;
      element.classList.toggle("site-brand-placeholder", !configuredSiteBranding);
    });

    document.querySelectorAll('.logistics-brand, .logistics-track-brand, .legal-brand').forEach((brand) => {
      brand.setAttribute("aria-label", `${siteBranding} home`);
    });

    const year = String(new Date().getFullYear());
    document.querySelectorAll('.site-footer-copy').forEach((copyright) => {
      copyright.textContent = `© ${year} ${siteTitle}. All rights reserved.`;
    });

    // The configured site description is the homepage tagline and the canonical
    // description used by search engines and social link previews.
    const descriptionMetaSelectors = [
      'meta[name="description"]',
      'meta[property="og:description"]',
      'meta[name="twitter:description"]'
    ];
    if (siteDescription) {
      descriptionMetaSelectors.forEach((selector) => ensureMeta(selector, "content", siteDescription));
    } else {
      document.querySelectorAll(descriptionMetaSelectors.join(", ")).forEach((meta) => {
        const content = String(meta.getAttribute("content") || "");
        meta.setAttribute("content", replaceBrandName(content, siteTitle));
      });
    }

    document.querySelectorAll("[data-site-tagline]").forEach((element) => {
      if (!originalHomeTaglines.has(element)) {
        const fallback = String(element.getAttribute("data-site-tagline-default") || element.textContent || "").trim();
        originalHomeTaglines.set(element, fallback);
      }
      element.textContent = siteDescription || originalHomeTaglines.get(element) || "";
    });
    if (siteOgImage) {
      ensureMeta('meta[property="og:image"]', "content", siteOgImage);
    }

    window.DeliveryApp.siteConfig = {
      siteTitle,
      siteBranding,
      isPlaceholder: !configuredSiteTitle || !configuredSiteBranding,
      setupComplete: config.setupComplete === true,
      siteDescription,
      siteOgImage
    };

    window.dispatchEvent(new CustomEvent("siteConfigReady", {
      detail: window.DeliveryApp.siteConfig
    }));

    return window.DeliveryApp.siteConfig;
  };

  const load = async () => {
    // Apply any values embedded in the HTML, then load saved preferences from the application API.
    const initialConfig = hasServerRenderedConfig ? serverRenderedConfig : {};
    applySiteConfig(initialConfig);
    // Arm lazy image loading immediately, using server-rendered asset URLs when
    // available and local defaults when middleware configuration is unavailable.
    applySiteAssets({
      siteIcon: String(htmlElement.dataset.siteIcon || "").trim(),
      homeHero: String(htmlElement.dataset.siteHomeHero || defaultAssetPaths.homeHero).trim(),
      trackTraceBackground: String(htmlElement.dataset.siteTrackTraceBackground || defaultAssetPaths.trackTraceBackground).trim()
    });

    let config = { ...initialConfig };
    try {
      if (!hasServerRenderedConfig && window.DeliveryApp.data?.loadSiteConfig) {
        const loadedConfig = await window.DeliveryApp.data.loadSiteConfig();
        // When middleware supplied server-rendered branding, keep it as the
        // source of truth for this document. Reapplying a second response here
        // can briefly restore the static fallback if saved preferences differ.
        if (!hasServerRenderedConfig) config = loadedConfig || {};
      }
    } catch (error) {
      console.error("Site configuration could not be loaded:", error);
    }

    // Keep the server values on request failure; branding must also stay ready
    // even if loading image assets fails separately.
    const appliedConfig = applySiteConfig(config || initialConfig);
    try {
      const publicAssetLoader = window.DeliveryApp.data.loadPublicSiteAssets || window.DeliveryApp.data.loadSiteAssets;
      const assets = typeof publicAssetLoader === "function"
        ? await publicAssetLoader(getRequestedSiteAssetKeys()).catch(() => null)
        : null;
      // A failed metadata request must never clear the server-rendered images.
      if (assets) applySiteAssets(assets);
    } catch (error) {
      console.error("Site assets could not be loaded:", error);
    }
    return appliedConfig;
  };

  window.DeliveryApp.applySiteConfig = applySiteConfig;

  let assetRefreshInFlight = null;
  const refreshPublicAssets = () => {
    if (document.visibilityState === "hidden") return Promise.resolve();
    if (assetRefreshInFlight) return assetRefreshInFlight;
    const publicAssetLoader = window.DeliveryApp.data?.loadPublicSiteAssets || window.DeliveryApp.data?.loadSiteAssets;
    if (typeof publicAssetLoader !== "function") return Promise.resolve();
    assetRefreshInFlight = Promise.resolve(publicAssetLoader(getRequestedSiteAssetKeys()))
      .then((assets) => applySiteAssets(assets || {}))
      .catch((error) => console.warn("Public site assets could not be refreshed:", error))
      .finally(() => { assetRefreshInFlight = null; });
    return assetRefreshInFlight;
  };

  window.DeliveryApp.siteConfigReady = load().then((result) => {
    // Versioned asset URLs are polled quietly. Unchanged images are not touched;
    // changed images are decoded first and swapped without blanking the old image.
    window.setInterval(() => { void refreshPublicAssets(); }, 15000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void refreshPublicAssets();
    });
    window.addEventListener("focus", () => { void refreshPublicAssets(); });
    if (typeof BroadcastChannel === "function") {
      const assetUpdateChannel = new BroadcastChannel("deliveryapp-public-site-assets");
      assetUpdateChannel.addEventListener("message", (event) => {
        if (event.data?.type === "updated") void refreshPublicAssets();
      });
    }
    window.addEventListener("siteAssetsChanged", () => { void refreshPublicAssets(); });
    return result;
  });
})();
