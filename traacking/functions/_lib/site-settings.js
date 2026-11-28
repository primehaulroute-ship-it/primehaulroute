import { getDocument, listDocumentFields } from "./firebase.js";

const SETTINGS_PATH = "preferences/settings";
const INITIAL_SETUP_DEFAULTS = Object.freeze({
  siteTitle: "Traacking",
  siteBranding: "Traacking"
});
const SETTINGS_CACHE_TTL = 15_000;
const ASSET_CACHE_TTL = 5_000;
export const DEFAULT_APPEARANCE_COLORS = Object.freeze({
  lemon: "#D9F43D",
  olive: "#3F4800",
  black: "#111111",
  forest: "#101511"
});

export function normalizeAppearanceColors(value = {}) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return Object.fromEntries(Object.entries(DEFAULT_APPEARANCE_COLORS).map(([key, fallback]) => {
    const candidate = String(source[key] || "").trim();
    return [key, /^#[0-9a-fA-F]{6}$/.test(candidate) ? candidate.toUpperCase() : fallback];
  }));
}
const ASSET_KEYS = new Set([
  "logo", "ogImage", "siteIcon", "homeHero", "airFreightService",
  "trackTraceBackground", "oceanFreight", "roadFreight",
  "warehouseOperations", "petDelivery", "notFound"
]);

let settingsCache = null;
let settingsCacheExpiresAt = 0;
let settingsCachePromise = null;
let settingsCacheGeneration = 0;
let assetMetadataMapCache = null;
let assetMetadataMapExpiresAt = 0;
let assetMetadataMapPromise = null;
let assetMetadataMapGeneration = 0;

function isInitialSetupComplete(settings = {}) {
  if (settings.setupComplete === true) return true;
  const siteTitle = String(settings.siteTitle || "").trim();
  const siteBranding = String(settings.siteBranding || "").trim();
  const contactEmail = String(settings.contactEmail || "").trim();
  return Boolean(
    siteTitle && siteTitle.length <= 500
    && siteBranding && siteBranding.length <= 500
    && /^\S+@\S+\.\S+$/.test(contactEmail)
    && (siteTitle !== INITIAL_SETUP_DEFAULTS.siteTitle || siteBranding !== INITIAL_SETUP_DEFAULTS.siteBranding)
  );
}

export async function loadPublicSiteSettings(env, { force = false } = {}) {
  if (!force && settingsCache && settingsCacheExpiresAt > Date.now()) return settingsCache;
  if (!force && settingsCachePromise) return settingsCachePromise;

  const generation = settingsCacheGeneration;
  const pending = (async () => {
    const stored = await getDocument(env, SETTINGS_PATH) || {};
    const setupComplete = isInitialSetupComplete(stored);
    const settings = {
      setupComplete,
      siteTitle: setupComplete ? String(stored.siteTitle || INITIAL_SETUP_DEFAULTS.siteTitle).trim() : INITIAL_SETUP_DEFAULTS.siteTitle,
      siteBranding: setupComplete ? String(stored.siteBranding || INITIAL_SETUP_DEFAULTS.siteBranding).trim() : INITIAL_SETUP_DEFAULTS.siteBranding,
      siteDescription: String(stored.siteDescription || "").trim(),
      appearanceMode: stored.appearanceMode === "light" ? "light" : "dark",
      appearanceColors: normalizeAppearanceColors(stored.appearanceColors),
      preferredLanguage: String(stored.preferredLanguage || "en").trim(),
      contactEmail: String(stored.contactEmail || "").trim(),
      contactPhone: String(stored.contactPhone || "").trim(),
      scripts: String(stored.scripts || "")
    };
    if (generation === settingsCacheGeneration) {
      settingsCache = settings;
      settingsCacheExpiresAt = Date.now() + SETTINGS_CACHE_TTL;
    }
    return settings;
  })();
  settingsCachePromise = pending;

  try {
    return await pending;
  } finally {
    if (settingsCachePromise === pending) settingsCachePromise = null;
  }
}

export async function loadPublicAssetMetadataMap(env, { force = false } = {}) {
  if (!force && assetMetadataMapCache && assetMetadataMapExpiresAt > Date.now()) return assetMetadataMapCache;
  if (!force && assetMetadataMapPromise) return assetMetadataMapPromise;

  const generation = assetMetadataMapGeneration;
  const pending = (async () => {
    // Firestore returns only metadata fields for all site asset documents here;
    // Base64 image payloads are not transferred until the browser requests an image.
    const documents = await listDocumentFields(env, "siteAssets", ["updatedAt", "mimeType"], 100);
    const metadata = Object.fromEntries(documents
      .filter((document) => ASSET_KEYS.has(document.id))
      .map((document) => [document.id, {
        updatedAt: String(document.updatedAt || "1"),
        mimeType: String(document.mimeType || "application/octet-stream")
      }]));

    if (generation === assetMetadataMapGeneration) {
      assetMetadataMapCache = metadata;
      assetMetadataMapExpiresAt = Date.now() + ASSET_CACHE_TTL;
    }
    return metadata;
  })();
  assetMetadataMapPromise = pending;

  try {
    return await pending;
  } finally {
    if (assetMetadataMapPromise === pending) assetMetadataMapPromise = null;
  }
}

export async function loadPublicAssetMetadata(env, key, options = {}) {
  const normalizedKey = String(key || "").trim();
  if (!ASSET_KEYS.has(normalizedKey)) return null;
  const metadata = await loadPublicAssetMetadataMap(env, options);
  return metadata[normalizedKey] || null;
}

export function buildPublicAssetUrl(requestUrl, key, metadata) {
  if (!metadata) return "";
  const url = new URL(`/api/public/assets/${encodeURIComponent(key)}`, requestUrl);
  url.searchParams.set("v", metadata.updatedAt || "1");
  return url.toString();
}

export function invalidatePublicSettingsCache() {
  settingsCacheGeneration += 1;
  settingsCache = null;
  settingsCacheExpiresAt = 0;
  settingsCachePromise = null;
}

export function invalidatePublicAssetCache() {
  assetMetadataMapGeneration += 1;
  assetMetadataMapCache = null;
  assetMetadataMapExpiresAt = 0;
  assetMetadataMapPromise = null;
}

export function clearPublicSiteCaches() {
  invalidatePublicSettingsCache();
  invalidatePublicAssetCache();
}
