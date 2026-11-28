import {
  buildPublicAssetUrl,
  loadPublicAssetMetadataMap,
  loadPublicSiteSettings
} from "./_lib/site-settings.js";

const DEFAULT_SITE_TITLE = "Traacking";
const DEFAULT_SITE_BRANDING = "Traacking";
const PAGE_TITLES = Object.freeze({
  "/": "HomePage",
  "/services/": "Our Services",
  "/track-trace/": "Track & Trace",
  "/testimonials/": "Testimonials",
  "/get-help/": "Get Help",
  "/privacy/": "Privacy Policy",
  "/terms/": "Terms of Service",
  "/access/": "Access",
  "/dashboard/": "Dashboard",
  "/404.html/": "Page Not Found",
  "/offline.html/": "You're offline"
});

function normalizePath(pathname) {
  let path = String(pathname || "/").replace(/\\/g, "/");
  path = path.replace(/\/index\.html$/i, "/");
  if (!path.startsWith("/")) path = `/${path}`;
  if (!path.endsWith("/")) path += "/";
  return path || "/";
}

function escapeAttribute(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Some existing preference records contain a presentation suffix such as
// "Website" (occasionally repeated). It is not part of either loader identity.
// Normalize it before setting HTML attributes, titles, and first-paint content.
function cleanSiteIdentity(value, fallback) {
  const normalized = String(value ?? "").replace(/\s+/g, " ").trim();
  const cleaned = normalized.replace(/(?:\s+website)+\s*$/i, "").trim();
  return cleaned || fallback;
}

function isPublicPage(path) {
  return Object.hasOwn(PAGE_TITLES, path) && !["/access/", "/dashboard/", "/404.html/", "/offline.html/"].includes(path);
}

function getDefaultSettings() {
  return {
    setupComplete: false,
    siteTitle: DEFAULT_SITE_TITLE,
    siteBranding: DEFAULT_SITE_BRANDING,
    siteDescription: "",
    appearanceMode: "dark",
    preferredLanguage: "en",
    contactEmail: "",
    contactPhone: "",
    scripts: ""
  };
}

export async function onRequest(context) {
  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";
  if (context.request.method !== "GET" || !contentType.toLowerCase().includes("text/html")) {
    return response;
  }

  const url = new URL(context.request.url);
  const pagePath = normalizePath(url.pathname);
  const pageTitle = PAGE_TITLES[pagePath] || (response.status >= 400 ? "Page Not Found" : "");

  // Load the public identity before the HTML response is released to the browser.
  // This allows the title and loader copy to be present in the very first paint.
  const env = context.env || {};
  let settings;
  try {
    settings = await loadPublicSiteSettings(env);
  } catch (error) {
    // A Firestore outage must not make a static page unavailable or leave its
    // entry loader without identity. Use the app's own configured default name.
    console.error("Unable to load site identity for the HTML response.", error);
    settings = getDefaultSettings();
  }

  // Asset metadata is optional for loader identity. Keep it isolated so a failed
  // asset metadata query cannot prevent title/branding from being server-rendered.
  let assetMetadata = {};
  if (isPublicPage(pagePath)) {
    try {
      assetMetadata = await loadPublicAssetMetadataMap(env);
    } catch (error) {
      console.warn("Unable to load public site asset metadata.", error);
    }
  }

  const siteTitle = cleanSiteIdentity(settings.siteTitle, DEFAULT_SITE_TITLE);
  const siteBranding = cleanSiteIdentity(settings.siteBranding, DEFAULT_SITE_BRANDING);
  const documentTitle = pageTitle && pageTitle.toLowerCase() !== siteTitle.toLowerCase()
    ? `${pageTitle} | ${siteTitle}`
    : siteTitle;
  const siteDescription = String(settings.siteDescription || "").trim();
  const logoMetadata = assetMetadata.logo || null;
  const iconMetadata = assetMetadata.siteIcon || null;
  const ogImageMetadata = assetMetadata.ogImage || null;
  const homeHeroUrl = buildPublicAssetUrl(url, "homeHero", assetMetadata.homeHero)
    || new URL("/assets/images/home-hero-air-freight.jpg", url.origin).toString();
  const trackTraceBackgroundUrl = buildPublicAssetUrl(url, "trackTraceBackground", assetMetadata.trackTraceBackground)
    || new URL("/assets/images/track-trace-background.jpg", url.origin).toString();
  const logoUrl = buildPublicAssetUrl(url, "logo", logoMetadata);
  const iconUrl = buildPublicAssetUrl(url, "siteIcon", iconMetadata);
  const ogImageUrl = buildPublicAssetUrl(url, "ogImage", ogImageMetadata);

  const rewriter = new HTMLRewriter()
    .on("html", {
      element(element) {
        element.setAttribute("data-site-settings-rendered", "true");
        element.setAttribute("data-site-setup-complete", settings.setupComplete ? "true" : "false");
        element.setAttribute("data-site-title", siteTitle);
        element.setAttribute("data-site-branding", siteBranding);
        element.setAttribute("data-site-description", siteDescription);
        element.setAttribute("data-site-appearance-mode", settings.appearanceMode === "light" ? "light" : "dark");
        const palette = settings.appearanceColors || {};
        const paletteStyle = `--site-color-lemon:${palette.lemon || "#D9F43D"};--site-color-olive:${palette.olive || "#3F4800"};--site-color-black:${palette.black || "#111111"};--site-color-forest:${palette.forest || "#101511"};`;
        element.setAttribute("data-site-contact-email", settings.contactEmail || "");
        element.setAttribute("data-site-contact-phone", settings.contactPhone || "");
        element.setAttribute("data-site-scripts", settings.scripts || "");
        element.setAttribute("data-site-logo", logoUrl);
        element.setAttribute("data-site-icon", iconUrl);
        element.setAttribute("data-site-og-image", ogImageUrl);
        element.setAttribute("data-site-home-hero", homeHeroUrl);
        element.setAttribute("data-site-track-trace-background", trackTraceBackgroundUrl);
        const existingStyle = String(element.getAttribute("style") || "").trim().replace(/;?$/, ";");
        element.setAttribute("style", `${existingStyle}${paletteStyle}--site-home-hero-image:url(${JSON.stringify(homeHeroUrl)});--site-track-trace-background-image:url(${JSON.stringify(trackTraceBackgroundUrl)});`);
      }
    })
    // Render the complete loader identity server-side. The browser never has to
    // wait for site-config.js or the loader script to discover the site name.
    .on("[data-page-loader]", {
      element(element) {
        element.removeAttribute("hidden");
        element.setAttribute("aria-label", `Loading ${siteBranding}…`);
      }
    })
    .on("[data-loader-title]", {
      element(element) {
        element.setInnerContent(siteTitle);
      }
    })
    .on("[data-loader-message]", {
      element(element) {
        element.setInnerContent(`Loading ${siteBranding}…`);
        element.removeAttribute("hidden");
      }
    })
    .on("img[data-site-asset]", {
      element(element) {
        const key = String(element.getAttribute("data-site-asset") || "").trim();
        const assetUrl = buildPublicAssetUrl(url, key, assetMetadata[key]);
        // Custom versions are rendered directly into the first HTML response.
        // The browser never paints the fallback and then swaps to the saved image.
        if (assetUrl) {
          const defaultSrc = String(element.getAttribute("src") || "").trim();
          if (defaultSrc && !element.getAttribute("data-site-asset-default-src")) {
            element.setAttribute("data-site-asset-default-src", defaultSrc);
          }
          element.setAttribute("src", assetUrl);
        }
      }
    })
    .on("title", {
      element(element) {
        element.setInnerContent(documentTitle);
      }
    })
    .on('meta[property="og:title"]', {
      element(element) {
        element.setAttribute("content", documentTitle);
      }
    })
    .on('meta[property="og:site_name"]', {
      element(element) {
        element.setAttribute("content", siteTitle);
      }
    })
    .on('meta[name="twitter:title"]', {
      element(element) {
        element.setAttribute("content", documentTitle);
      }
    })
    .on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', {
      element(element) {
        if (siteDescription) element.setAttribute("content", siteDescription);
      }
    })
    .on("[data-site-tagline]", {
      element(element) {
        if (pagePath === "/" && siteDescription) element.setInnerContent(siteDescription);
      }
    })
    .on('link[rel="icon"], link[data-site-icon-link]', {
      element(element) {
        if (iconUrl) {
          element.setAttribute("href", iconUrl);
          element.removeAttribute("type");
        }
      }
    })
    .on("head", {
      element(element) {
        if (ogImageUrl) {
          element.append(`<meta property="og:image" content="${escapeAttribute(ogImageUrl)}">`, { html: true });
        }
        element.append(`<meta property="og:url" content="${escapeAttribute(url.toString())}">`, { html: true });
        if (pagePath === "/") {
          element.append(`<link rel="preload" as="image" href="${escapeAttribute(homeHeroUrl)}" fetchpriority="high">`, { html: true });
        } else if (pagePath === "/track-trace/") {
          element.append(`<link rel="preload" as="image" href="${escapeAttribute(trackTraceBackgroundUrl)}" fetchpriority="high">`, { html: true });
        }
      }
    });

  return rewriter.transform(response);
}
