import {
  HttpError, json, readJson, firestoreRequest, getDocument, decodeDocument,
  setDocument, mergeDocument, deleteDocument, listDocuments,
  deleteCollectionDocuments, assertImageDataUrl, imageDocumentToDataUrl,
  timestampNow, randomId, parseCookies, SESSION_COOKIE, sessionCookie,
  signInWithPassword, refreshFirebaseSession, requireSession, changePassword,
  assertSameOrigin, cleanShipment
} from "../_lib/firebase.js";
import { connect } from "cloudflare:sockets";
import { sendSmtpMessage } from "../_lib/smtp.js";
import {
  buildPublicAssetUrl,
  invalidatePublicAssetCache,
  invalidatePublicSettingsCache,
  loadPublicAssetMetadata,
  loadPublicSiteSettings,
  normalizeAppearanceColors,
  DEFAULT_APPEARANCE_COLORS
} from "../_lib/site-settings.js";

const SETTINGS_PATH = "private/settings";
const PUBLIC_SITE_SETTINGS_PATH = "preferences/settings";
const LEGACY_PUBLIC_SITE_SETTINGS_PATH = "sitePreferences/public";
const SMTP_SETTINGS_PATH = "private/smtp";
const CONTACT_PARENT_PATH = "private/contactInfo";
const ARCHIVE_PARENT_PATH = "private/archives";
const ARCHIVE_ITEMS_PATH = `${ARCHIVE_PARENT_PATH}/items`;
const PAGE_SIZE = 8;
const INITIAL_SETUP_DEFAULTS = Object.freeze({
  siteTitle: "Traacking",
  siteBranding: "Traacking",
  prefix: "LS",
  length: 5
});
const SHIPMENT_ID_LENGTHS = new Set([5, 6, 7, 8, 9, 10]);
const TRANSLATOR_SETTINGS_PATH = "preferences/translate";
let legacyPublicSettingsCleanupComplete = false;
const TRANSLATOR_LANGUAGES = Object.freeze([
  ["en", "English"], ["fr", "Français"], ["de", "Deutsch"], ["es", "Español"],
  ["it", "Italiano"], ["pt", "Português"], ["nl", "Nederlands"], ["ru", "Русский"],
  ["zh-CN", "简体中文"], ["zh-TW", "繁體中文"], ["ja", "日本語"], ["ko", "한국어"],
  ["ar", "العربية"], ["hi", "हिन्दी"], ["tr", "Türkçe"], ["pl", "Polski"],
  ["uk", "Українська"], ["vi", "Tiếng Việt"], ["id", "Bahasa Indonesia"], ["th", "ไทย"],
  ["sv", "Svenska"], ["da", "Dansk"], ["no", "Norsk"], ["fi", "Suomi"], ["cs", "Čeština"],
  ["el", "Ελληνικά"], ["ro", "Română"], ["hu", "Magyar"], ["he", "עברית"], ["ms", "Bahasa Melayu"],
  ["sw", "Kiswahili"], ["bn", "বাংলা"], ["fil", "Filipino"], ["ta", "தமிழ்"], ["te", "తెలుగు"],
  ["mr", "मराठी"], ["ur", "اردو"], ["fa", "فارسی"], ["af", "Afrikaans"], ["ca", "Català"]
]);
const DEFAULT_TRANSLATOR_LANGUAGES = Object.freeze(TRANSLATOR_LANGUAGES.map(([code]) => code));
const TRANSLATOR_LANGUAGE_CODES = new Set(DEFAULT_TRANSLATOR_LANGUAGES);

const escapeEmailHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[character]));

function buildEmailHtml({ siteName = "", heading = "", intro = "", details = [], content = "" } = {}) {
  const safeSiteName = escapeEmailHtml(siteName || "Website notification");
  const safeHeading = escapeEmailHtml(heading || "Notification");
  const safeIntro = intro
    ? `<p style="margin:0 0 18px;color:#555555;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6">${escapeEmailHtml(intro)}</p>`
    : "";
  const detailRows = details
    .filter((item) => item !== undefined && item !== null && String(item).trim())
    .map((item) => {
      const value = String(item).trim();
      const separator = value.indexOf(":");
      const label = separator > 0 ? value.slice(0, separator + 1) : "";
      const detailValue = separator > 0 ? value.slice(separator + 1).trim() : value;
      const safeLabel = label ? `<span style="color:#777777">${escapeEmailHtml(label)} </span>` : "";
      return `<tr><td style="padding:9px 0;border-bottom:1px solid #eeeeee;color:#333333;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55">${safeLabel}${escapeEmailHtml(detailValue)}</td></tr>`;
    })
    .join("");
  const detailsTable = detailRows
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;margin:14px 0 4px"><tbody>${detailRows}</tbody></table>`
    : "";
  const safeContent = content
    ? `<p style="margin:18px 0 0;color:#555555;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.65">${escapeEmailHtml(content).replace(/\r\n|\r|\n/g, "<br>")}</p>`
    : "";

  // Use a full-width, table-based layout with inline styles for broad email-client support.
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${safeHeading}</title>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;color:#333333;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;background-color:#ffffff">
    <tbody>
      <tr>
        <td align="center" style="padding:22px 16px 18px;border-bottom:1px solid #eeeeee;text-align:center;color:#222222;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;line-height:1.4">
          ${safeSiteName}
        </td>
      </tr>
      <tr>
        <td style="padding:24px 16px 28px;text-align:left;font-family:Arial,Helvetica,sans-serif">
          <h1 style="margin:0 0 14px;color:#222222;font-family:Arial,Helvetica,sans-serif;font-size:21px;font-weight:600;line-height:1.3">${safeHeading}</h1>
          ${safeIntro}
          ${detailsTable}
          ${safeContent}
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:14px 16px 20px;border-top:1px solid #eeeeee;text-align:center;color:#888888;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5">
          This is an automated notification from ${safeSiteName}.
        </td>
      </tr>
    </tbody>
  </table>
</body>
</html>`;
}

async function sendConfiguredSmtpEmail({ name = "", to = "", subject, message }, { env, request, adminRecipient = "" } = {}) {
  let smtp;
  let siteSettings;
  try {
    [smtp, siteSettings] = await Promise.all([
      getDocument(env, SMTP_SETTINGS_PATH),
      loadPublicSiteSettings(env)
    ]);
    smtp ||= {};
  } catch (error) {
    console.error("SMTP configuration could not be loaded:", error?.message || error);
    throw new HttpError(503, "Could not load SMTP settings.", "smtp_settings_load_failed");
  }
  const defaultSenderName = String(siteSettings.siteBranding || INITIAL_SETUP_DEFAULTS.siteBranding).trim() || INITIAL_SETUP_DEFAULTS.siteBranding;
  // The agreed `name` value is the SMTP From display name. The Get Help admin
  // notification uses the visitor's name; visitor confirmations and shipment
  // notifications use the configured site branding. No separate fromName field
  // or SMTP form control is needed.
  const senderName = String(name || defaultSenderName).trim() || defaultSenderName;
  const defaultEmail = cleanEmail(siteSettings.contactEmail);
  const recipient = cleanEmail(to || adminRecipient || defaultEmail);
  const fromEmail = cleanEmail(
    smtp.fromEmailMode === "custom" ? smtp.fromEmailCustom : defaultEmail
  );

  if (!smtp.host || !smtp.port || !smtp.username || !smtp.password) {
    throw new HttpError(503, "Add your SMTP details first.", "smtp_not_configured");
  }
  if (!/^\S+@\S+\.\S+$/.test(recipient)) {
    throw new HttpError(503, "Add a site contact email in Preferences.", "contact_email_not_configured");
  }
  if (!/^\S+@\S+\.\S+$/.test(fromEmail)) {
    throw new HttpError(503, "Check your sender email.", "smtp_sender_not_configured");
  }

  try {
    return await sendSmtpMessage({
      host: smtp.host,
      port: Number(smtp.port),
      username: smtp.username,
      password: smtp.password,
      fromName: senderName,
      fromEmail,
      to: recipient,
      subject: String(subject || "").trim(),
      message: String(message || ""),
      heloName: new URL(request.url).hostname
    }, connect);
  } catch (error) {
    console.error("SMTP delivery failed:", error?.message || error);
    const code = error?.code === "smtp_auth_failed"
      ? "smtp_auth_failed"
      : error?.code === "smtp_tls_failed"
        ? "smtp_tls_failed"
        : error?.code === "smtp_connection_failed"
          ? "smtp_connection_failed"
          : Number(smtp.port) === 25
            ? "smtp_port_unsupported"
            : "email_delivery_failed";
    throw new HttpError(502, "Email failed. Check your SMTP settings.", code);
  }
}

// Explicit dashboard email actions are posted to this site's own /api/send
// route, preserving the authenticated session of the original request.
async function sendViaLocalApi(request, payload) {
  const origin = new URL(request.url).origin;
  const headers = {
    "content-type": "application/json",
    accept: "application/json",
    origin
  };
  const cookie = request.headers.get("cookie");
  if (cookie) headers.cookie = cookie;

  let response;
  try {
    response = await fetch(new URL("/api/send", request.url), {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });
  } catch (error) {
    throw new HttpError(502, "Email failed. Try again.", "email_delivery_failed", error?.message || null);
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success === false) {
    throw new HttpError(502, "Email failed. Try again.", result?.code || "email_delivery_failed");
  }
  return result || { success: true };
}

async function sendCustomerNotification({ customer = "", intro = "", details = [], content = "" } = {}, request, env) {
  const customerAddress = cleanEmail(customer);
  if (!/^\S+@\S+\.\S+$/.test(customerAddress)) {
    throw new HttpError(400, "This customer does not have a valid email address.", "recipient_email_missing");
  }
  const siteSettings = await loadPublicSiteSettings(env);
  const senderName = String(siteSettings.siteBranding || INITIAL_SETUP_DEFAULTS.siteBranding).trim() || INITIAL_SETUP_DEFAULTS.siteBranding;
  await sendViaLocalApi(request, {
    name: senderName,
    to: customerAddress,
    subject: "Shipment Update",
    message: buildEmailHtml({
      siteName: senderName,
      heading: "Shipment Update",
      intro,
      details,
      content
    })
  });
}

const emailDisplayValue = (value, max = 240) => {
  const text = String(value ?? "").replace(/[\r\n]+/g, " ").trim();
  return (text || "Not provided").slice(0, max);
};

function hasValidInitialSetup(settings = {}) {
  const siteTitle = String(settings.siteTitle || "").trim();
  const siteBranding = String(settings.siteBranding || "").trim();
  const prefix = String(settings.prefix || "").trim().toUpperCase();
  const length = Number(settings.length);
  return Boolean(
    siteTitle && siteTitle.length <= 500
    && siteBranding && siteBranding.length <= 500
    && /^[A-Z]{1,3}$/.test(prefix)
    && Number.isInteger(length) && SHIPMENT_ID_LENGTHS.has(length)
  );
}

function isInitialSetupComplete(settings = {}) {
  if (settings.setupComplete === true) return true;
  if (!hasValidInitialSetup(settings)) return false;

  // Older installations predate the setupComplete marker. Preserve their
  // existing configuration when at least one of the four values was
  // deliberately customized from the original defaults.
  return Object.keys(INITIAL_SETUP_DEFAULTS).some((key) => {
    const current = key === "length" ? Number(settings[key]) : String(settings[key] || "").trim();
    return current !== INITIAL_SETUP_DEFAULTS[key];
  });
}
const ASSET_KEYS = new Set([
  "logo", "ogImage", "siteIcon", "homeHero", "airFreightService",
  "trackTraceBackground", "oceanFreight", "roadFreight",
  "warehouseOperations", "petDelivery", "notFound"
]);

const parsePath = (url) => url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
const now = () => timestampNow();
const idPath = (collection, id) => `${collection}/${encodeURIComponent(String(id))}`;

async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function normalizeTranslatorPreferences(record = {}) {
  const configuredLanguages = Array.isArray(record.languages)
    ? [...new Set(record.languages.map((code) => String(code || "").trim()).filter((code) => TRANSLATOR_LANGUAGE_CODES.has(code)))]
    : [...DEFAULT_TRANSLATOR_LANGUAGES];
  const defaultCandidate = String(record.defaultLanguage || "en").trim();
  const languages = configuredLanguages.length ? configuredLanguages : ["en"];
  const defaultLanguage = TRANSLATOR_LANGUAGE_CODES.has(defaultCandidate) && languages.includes(defaultCandidate)
    ? defaultCandidate
    : (languages.includes("en") ? "en" : languages[0]);
  return {
    enabled: record.enabled !== false,
    languages,
    defaultLanguage,
    provider: "google-translate",
    sourceLanguage: "en",
    schemaVersion: 2,
    ...(record.createdAt ? { createdAt: record.createdAt } : {}),
    ...(record.updatedAt ? { updatedAt: record.updatedAt } : {})
  };
}

async function getTranslatorPreferences(env) {
  let record = await getDocument(env, TRANSLATOR_SETTINGS_PATH);
  if (!record) {
    const stamp = now();
    record = await setDocument(env, TRANSLATOR_SETTINGS_PATH, {
      enabled: true,
      languages: [...DEFAULT_TRANSLATOR_LANGUAGES],
      defaultLanguage: "en",
      provider: "google-translate",
      sourceLanguage: "en",
      schemaVersion: 2,
      createdAt: stamp,
      updatedAt: stamp
    });
  }
  return normalizeTranslatorPreferences(record || {});
}
const cleanEmail = (value) => String(value || "").trim().toLowerCase();
const clampString = (value, max, label) => {
  const clean = String(value ?? "").trim();
  if (clean.length > max) throw new HttpError(400, `${label} is too long.`, "validation_error");
  return clean;
};
const sortNewest = (a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || ""));
const unwrap = (entry) => entry?.record || entry || {};
const isTestimonial = (entry) => {
  const record = unwrap(entry);
  return String(entry?.tabName || "").toLowerCase() === "testimonials"
    || String(entry?.sourceCollection || record?.sourceCollection || "").toLowerCase() === "testimonials"
    || String(entry?.type || record?.type || "").toLowerCase() === "testimonial";
};
const sourceCollectionFor = (entry) => isTestimonial(entry) ? "testimonials" : "shipments";
const archiveTypeForCollection = (collection) => collection === "testimonials" ? "testimonial" : "shipment";
const archivePathFor = (collection, recordId) => `${ARCHIVE_ITEMS_PATH}/${archiveTypeForCollection(collection)}_${encodeURIComponent(String(recordId))}`;
const archiveDocumentIdFor = (collection, recordId) => `${archiveTypeForCollection(collection)}_${encodeURIComponent(String(recordId))}`;

const PUBLIC_SETTING_FIELDS = Object.freeze([
  "siteTitle", "siteBranding", "siteDescription", "contactEmail", "contactPhone", "scripts",
  "setupComplete", "setupCompletedAt", "preferredLanguage"
]);

async function removeLegacyPublicSettingsFromPrivate(env) {
  const query = new URLSearchParams();
  PUBLIC_SETTING_FIELDS.forEach((field) => query.append("updateMask.fieldPaths", field));
  // Firestore's update mask deletes a field when it is included in the mask
  // but omitted from the PATCH document. This removes duplicated public data
  // from the private settings document after it has been migrated safely.
  await firestoreRequest(env, SETTINGS_PATH, {
    method: "PATCH",
    query,
    body: { fields: {} }
  });
}

function buildPublicSettingsFromLegacy(source = {}, setupComplete = false) {
  return {
    setupComplete: Boolean(setupComplete || source.setupComplete === true),
    siteTitle: String(source.siteTitle || "Traacking").trim(),
    siteBranding: String(source.siteBranding || "Traacking").trim(),
    siteDescription: String(source.siteDescription || "").trim(),
    preferredLanguage: String(source.preferredLanguage || "en").trim(),
    contactEmail: String(source.contactEmail || "").trim(),
    contactPhone: String(source.contactPhone || "").trim(),
    scripts: String(source.scripts || ""),
    ...(source.setupCompletedAt ? { setupCompletedAt: String(source.setupCompletedAt) } : {}),
    updatedAt: String(source.updatedAt || now())
  };
}

async function getSettings(env) {
  let privateSettings = await getDocument(env, SETTINGS_PATH);
  if (!privateSettings) {
    const stamp = now();
    privateSettings = await setDocument(env, SETTINGS_PATH, {
      prefix: "LS",
      length: 5,
      createdAt: stamp,
      updatedAt: stamp
    });
  }

  // Migrate legacy installations into the explicit public preferences
  // document. Prefer the previous authenticated settings document because it
  // was the source of truth for the dashboard; use the old public mirror only
  // when it is the only saved copy available.
  let publicSettings = await getDocument(env, PUBLIC_SITE_SETTINGS_PATH);
  if (!publicSettings) {
    const legacyPublic = await getDocument(env, LEGACY_PUBLIC_SITE_SETTINGS_PATH);
    const hasLegacyPrivatePublicFields = PUBLIC_SETTING_FIELDS.some((key) => Object.hasOwn(privateSettings, key));
    const source = hasLegacyPrivatePublicFields ? privateSettings : (legacyPublic || {});
    const legacySetupComplete = isInitialSetupComplete(privateSettings) || source.setupComplete === true;
    publicSettings = await setDocument(
      env,
      PUBLIC_SITE_SETTINGS_PATH,
      buildPublicSettingsFromLegacy(source, legacySetupComplete)
    );
  }

  // Keep private/settings limited to authenticated operational preferences.
  // The write to preferences/settings above completes before legacy fields are
  // removed, so a failed migration cannot discard the only saved copy.
  const hasLegacyPrivatePublicFields = PUBLIC_SETTING_FIELDS.some((key) => Object.hasOwn(privateSettings, key));
  if (hasLegacyPrivatePublicFields) {
    await removeLegacyPublicSettingsFromPrivate(env);
    privateSettings = Object.fromEntries(
      Object.entries(privateSettings).filter(([key]) => !PUBLIC_SETTING_FIELDS.includes(key))
    );
  }

  // Retire the old mirror once per function isolate after the canonical public document exists.
  if (!legacyPublicSettingsCleanupComplete) {
    if (await getDocument(env, LEGACY_PUBLIC_SITE_SETTINGS_PATH)) {
      await deleteDocument(env, LEGACY_PUBLIC_SITE_SETTINGS_PATH);
    }
    legacyPublicSettingsCleanupComplete = true;
  }

  // Migrate settings saved under the previous 5–12 range. Length is the
  // number of generated characters after the prefix, now limited to 5–10.
  const storedLength = Number(privateSettings?.length ?? 5);
  const normalizedLength = Number.isInteger(storedLength)
    ? Math.min(10, Math.max(5, storedLength))
    : 5;
  if (privateSettings && privateSettings.length !== normalizedLength) {
    privateSettings = await mergeDocument(env, SETTINGS_PATH, { length: normalizedLength, updatedAt: now() });
  }

  return {
    ...(publicSettings || {}),
    ...(privateSettings || {}),
    setupComplete: publicSettings?.setupComplete === true,
    prefix: String(privateSettings?.prefix || "LS").trim().toUpperCase(),
    length: normalizedLength
  };
}

async function ensureContactParent(env) {
  const parent = await getDocument(env, CONTACT_PARENT_PATH);
  if (!parent) await setDocument(env, CONTACT_PARENT_PATH, { schemaVersion: 1, createdAt: now(), updatedAt: now() });
}

async function getAsset(env, key) {
  const item = await getDocument(env, idPath("siteAssets", key));
  return item?.base64Data ? imageDocumentToDataUrl(item) : "";
}

async function loadAssets(env, keys = []) {
  const requested = keys.length ? keys : [...ASSET_KEYS];
  const output = {};
  await Promise.all(requested.filter((key) => ASSET_KEYS.has(key)).map(async (key) => {
    output[key] = await getAsset(env, key);
  }));
  return output;
}

async function loadPublicAssetUrls(env, keys = [], requestUrl) {
  const requested = keys.length ? keys : [...ASSET_KEYS];
  const output = {};
  await Promise.all(requested.filter((key) => ASSET_KEYS.has(key)).map(async (key) => {
    const metadata = await loadPublicAssetMetadata(env, key);
    const assetUrl = buildPublicAssetUrl(requestUrl, key, metadata);
    if (assetUrl) output[key] = assetUrl;
  }));
  return output;
}

function decodeBase64Bytes(value) {
  const binary = atob(String(value || ""));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function servePublicAsset(env, key, request) {
  if (!ASSET_KEYS.has(key)) {
    return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  }

  const asset = await getDocument(env, idPath("siteAssets", key));
  if (!asset?.base64Data || !asset.mimeType) {
    return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  }

  const version = String(asset.updatedAt || "1");
  const requestUrl = new URL(request.url);
  const requestedVersion = requestUrl.searchParams.get("v");
  if (requestedVersion && requestedVersion !== version) {
    requestUrl.searchParams.set("v", version);
    return new Response(null, {
      status: 307,
      headers: { location: requestUrl.toString(), "cache-control": "no-store" }
    });
  }

  const etag = `W/"${version.replace(/[^a-zA-Z0-9._-]/g, "-")}"`;
  const headers = new Headers({
    "content-type": asset.mimeType,
    // The URL contains the Firestore updatedAt version. A replacement gets a
    // different URL, so the browser may safely keep this exact image for 30 days.
    "cache-control": "public, max-age=2592000, s-maxage=604800, stale-while-revalidate=2592000, immutable",
    "x-content-type-options": "nosniff",
    "etag": etag
  });
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });

  return new Response(decodeBase64Bytes(asset.base64Data), { status: 200, headers });
}

async function saveAsset(env, key, dataUrl) {
  if (!ASSET_KEYS.has(key)) throw new HttpError(400, "Unsupported site asset.", "invalid_asset_key");
  const image = assertImageDataUrl(dataUrl);
  const stamp = now();
  await setDocument(env, idPath("siteAssets", key), {
    assetKey: key,
    fileName: `${key}.${image.mimeType.split("/")[1].replace("+xml", "")}`,
    mimeType: image.mimeType,
    base64Data: image.base64Data,
    updatedAt: stamp
  });
  return { [key]: dataUrl };
}

async function getShipmentImageDocuments(env, shipmentId) {
  const docs = await listDocuments(env, `shipments/${encodeURIComponent(shipmentId)}/images`, 10);
  return docs
    .filter((item) => item?.base64Data && item?.mimeType)
    .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
}

async function getImages(env, shipmentId) {
  const docs = await getShipmentImageDocuments(env, shipmentId);
  return docs.map((item) => imageDocumentToDataUrl(item)).filter(Boolean);
}

async function getPublicShipmentImageUrls(env, shipmentId, requestUrl) {
  const docs = await getShipmentImageDocuments(env, shipmentId);
  return docs.map((image) => {
    const imageUrl = new URL(
      `/api/public/shipment-images/${encodeURIComponent(shipmentId)}/${encodeURIComponent(image.id)}`,
      requestUrl
    );
    imageUrl.searchParams.set("v", String(image.createdAt || image.updatedAt || image.id || "1"));
    return imageUrl.toString();
  });
}

async function servePublicShipmentImage(env, shipmentId, imageId, request) {
  const notFound = () => new Response("Not found", {
    status: 404,
    headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" }
  });
  if (!shipmentId || !imageId || shipmentId.includes("/") || imageId.includes("/")) return notFound();

  const shipment = await getDocument(env, idPath("shipments", shipmentId));
  if (!shipment || shipment.isArchived) return notFound();

  const image = await getDocument(env, `shipments/${encodeURIComponent(shipmentId)}/images/${encodeURIComponent(imageId)}`);
  if (!image?.base64Data || !image.mimeType) return notFound();

  // Shipment image document IDs are newly generated whenever an image is
  // replaced. The creation timestamp is also embedded in the URL so each
  // public image response is immutable and safe for browser-managed caching.
  const version = String(image.createdAt || image.updatedAt || image.id || "1");
  const url = new URL(request.url);
  const requestedVersion = url.searchParams.get("v");
  if (requestedVersion && requestedVersion !== version) {
    url.searchParams.set("v", version);
    return new Response(null, {
      status: 307,
      headers: { location: url.toString(), "cache-control": "no-store" }
    });
  }

  const etag = `W/"shipment-${String(image.id || imageId).replace(/[^a-zA-Z0-9._-]/g, "-")}-${version.replace(/[^a-zA-Z0-9._-]/g, "-")}"`;
  const headers = new Headers({
    "content-type": image.mimeType,
    "cache-control": "public, max-age=2592000, s-maxage=604800, stale-while-revalidate=2592000, immutable",
    "x-content-type-options": "nosniff",
    "etag": etag
  });
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });

  const bytes = decodeBase64Bytes(image.base64Data);
  headers.set("content-length", String(bytes.byteLength));
  return new Response(bytes, { status: 200, headers });
}

async function replaceImages(env, shipmentId, images = []) {
  if (!Array.isArray(images)) throw new HttpError(400, "Shipment images must be an array.", "invalid_images");
  if (images.length > 3) throw new HttpError(400, "A shipment can contain no more than three images.", "too_many_images");
  const parsed = images.map(assertImageDataUrl);
  await deleteCollectionDocuments(env, `shipments/${encodeURIComponent(shipmentId)}/images`);
  for (let index = 0; index < parsed.length; index += 1) {
    const stamp = now();
    await setDocument(env, `shipments/${encodeURIComponent(shipmentId)}/images/${randomId("IMG-")}`, {
      mimeType: parsed[index].mimeType,
      base64Data: parsed[index].base64Data,
      sortOrder: index,
      createdAt: stamp
    }, { createOnly: true });
  }
}

async function getHistory(env, shipmentId) {
  const docs = await listDocuments(env, `shipments/${encodeURIComponent(shipmentId)}/locationHistory`, 1000);
  return docs.sort((a, b) => String(b.timestamp || b.updatedAt || "").localeCompare(String(a.timestamp || a.updatedAt || "")));
}

async function findShipmentByStoredId(env, shipmentId) {
  // Compatibility for records imported from older systems where the public
  // tracking number may be stored under a legacy field while Firestore uses a
  // separately generated document key. Each lookup is an indexed exact match;
  // this intentionally never scans the shipments collection.
  const trackingId = String(shipmentId || "").normalize("NFKC").trim();
  if (!trackingId) return null;

  // The public form normalizes IDs to uppercase. Legacy/imported records may
  // have preserved the customer's original casing, so match both forms while
  // keeping each lookup indexed and exact.
  const trackingIdVariants = [...new Set([trackingId, trackingId.toUpperCase(), trackingId.toLowerCase()])];
  const lookupFields = ["id", "trackingId", "trackingNumber", "trackingNo", "tracking_number", "tracking_code", "shipmentId"];
  const queryResults = await Promise.all(lookupFields.flatMap((fieldPath) => trackingIdVariants.map(async (candidateId) => {
    try {
      return await firestoreRequest(env, ":runQuery", {
        method: "POST",
        body: {
          structuredQuery: {
            from: [{ collectionId: "shipments" }],
            where: {
              fieldFilter: {
                field: { fieldPath },
                op: "EQUAL",
                value: { stringValue: candidateId }
              }
            },
            limit: 2
          }
        }
      });
    } catch (error) {
      // A malformed/legacy field should not prevent the other exact-match
      // aliases from being checked. Real Firestore authorization errors still
      // surface when every lookup fails.
      return { __lookupError: error };
    }
  })));

  const matchesByDocument = new Map();
  const lookupErrors = [];
  for (const rows of queryResults) {
    if (rows?.__lookupError) {
      lookupErrors.push(rows.__lookupError);
      continue;
    }
    for (const row of (Array.isArray(rows) ? rows : [])) {
      if (!row?.document?.name) continue;
      const documentName = String(row.document.name);
      const documentId = documentName.split("/").pop();
      const decoded = decodeDocument(row.document);
      const storedTrackingId = [
        row.document.fields?.id?.stringValue,
        row.document.fields?.trackingId?.stringValue,
        row.document.fields?.trackingNumber?.stringValue,
        row.document.fields?.trackingNo?.stringValue,
        row.document.fields?.tracking_number?.stringValue,
        row.document.fields?.tracking_code?.stringValue,
        row.document.fields?.shipmentId?.stringValue
      ].find((value) => typeof value === "string" && value.trim());
      matchesByDocument.set(documentName, {
        ...decoded,
        // Keep lookup metadata local to shipment paths; archive IDs and other
        // document types continue to use their own identifiers.
        documentId,
        trackingId: String(storedTrackingId || trackingId).trim()
      });
    }
  }

  const matches = [...matchesByDocument.values()].filter((record) => record && !record.isArchived);
  if (matches.length > 1) {
    throw new HttpError(409, "This tracking ID matches more than one shipment record. Please contact the site administrator.", "ambiguous_tracking_id");
  }
  if (!matches.length && lookupErrors.length) throw lookupErrors[0];
  return matches[0] || null;
}

async function getShipmentWithRelations(env, shipmentId, { includePrivate = false, publicImageUrls = false, requestUrl = "" } = {}) {
  const requestedId = String(shipmentId || "").normalize("NFKC").trim();
  let record = await getDocument(env, idPath("shipments", requestedId));
  if (!record && requestedId.toLowerCase() !== requestedId) {
    record = await getDocument(env, idPath("shipments", requestedId.toLowerCase()));
    if (record) record.documentId = requestedId.toLowerCase();
  }
  if (!record) record = await findShipmentByStoredId(env, requestedId);
  if (!record || record.isArchived) {
    throw new HttpError(404, "We couldn't find a shipment with that tracking ID.", "shipment_not_found");
  }

  // Use the canonical Firestore document key for related collections and for
  // subsequent status polling, even when a legacy record was found by its id field.
  const documentId = String(record.documentId || shipmentId);
  const trackingId = String(record.trackingId || record.trackingNumber || record.trackingNo || record.tracking_number || record.tracking_code || record.shipmentId || record.id || shipmentId);
  // The primary shipment document is the result. Optional image/history
  // collections must not turn a valid tracking lookup into a 500 response.
  const imageLoader = publicImageUrls
    ? getPublicShipmentImageUrls(env, documentId, requestUrl)
    : getImages(env, documentId);
  const [imagesResult, historyResult] = await Promise.allSettled([
    imageLoader,
    getHistory(env, documentId)
  ]);
  const images = imagesResult.status === "fulfilled" ? imagesResult.value : [];
  const history = historyResult.status === "fulfilled" ? historyResult.value : [];
  if (imagesResult.status === "rejected") console.warn("Shipment image records could not be loaded:", imagesResult.reason);
  if (historyResult.status === "rejected") console.warn("Shipment location history could not be loaded:", historyResult.reason);
  const data = { ...cleanShipment(record), id: trackingId, trackingId, images, history };
  if (!includePrivate) return { id: trackingId, documentId, data };
  const contact = await getDocument(env, `private/contactInfo/shipments/${encodeURIComponent(documentId)}`)
    || (trackingId !== documentId
      ? await getDocument(env, `private/contactInfo/shipments/${encodeURIComponent(trackingId)}`)
      : null);
  return { id: trackingId, documentId, data, contact: contact || { shipmentId: trackingId, email: "", phone: "" } };
}

const SHIPMENT_ID_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SHIPMENT_ID_DIGITS = "0123456789";

function randomShipmentIdCharacter(characters) {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return characters[values[0] % characters.length];
}

const SHIPMENT_ID_LETTER_COUNTS = Object.freeze({
  5: 2,
  6: 2,
  7: 3,
  8: 3,
  9: 4,
  10: 4
});

function randomShipmentIdIndex(maxExclusive) {
  // Rejection sampling avoids modulo bias when choosing a random shuffle index.
  const range = 0x100000000;
  const limit = Math.floor(range / maxExclusive) * maxExclusive;
  const values = new Uint32Array(1);
  do {
    crypto.getRandomValues(values);
  } while (values[0] >= limit);
  return values[0] % maxExclusive;
}

function generateShipmentIdCode(length) {
  // Length counts only the generated characters after the user-defined
  // prefix. The exact letter/digit counts remain fixed by length, but the
  // positions of both character types are randomized across the entire code.
  const letterCount = SHIPMENT_ID_LETTER_COUNTS[length];
  if (!letterCount) {
    throw new HttpError(400, "Generated shipment ID length must be between 5 and 10 characters after the prefix.", "invalid_shipment_length");
  }

  const characters = Array.from({ length: letterCount }, () => randomShipmentIdCharacter(SHIPMENT_ID_LETTERS));
  while (characters.length < length) {
    characters.push(randomShipmentIdCharacter(SHIPMENT_ID_DIGITS));
  }

  // Fisher–Yates shuffle ensures letters are not confined to fixed positions.
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = randomShipmentIdIndex(index + 1);
    [characters[index], characters[swapIndex]] = [characters[swapIndex], characters[index]];
  }

  return characters.join("");
}

async function makeShipmentId(env) {
  const settings = await getSettings(env);
  const prefix = String(settings.prefix || "LS").trim().toUpperCase();
  const length = Number(settings.length || 5);
  if (!/^[A-Z]{1,3}$/.test(prefix)) {
    throw new HttpError(400, "Set a valid shipment prefix in Preferences before creating shipments.", "invalid_shipment_prefix");
  }
  if (!Object.hasOwn(SHIPMENT_ID_LETTER_COUNTS, length)) {
    throw new HttpError(400, "Generated shipment ID length must be between 5 and 10 characters after the prefix.", "invalid_shipment_length");
  }

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const code = generateShipmentIdCode(length);
    const id = `${prefix}-${code}`;
    if (!await getDocument(env, idPath("shipments", id))) return id;
  }
  throw new HttpError(503, "Unable to generate a unique shipment ID. Try again.", "shipment_id_unavailable");
}

function validateShipmentRecord(record, contactEmail) {
  const required = [
    [record.deliveryType, "Delivery type"],
    [record.sender?.name, "Sender name"],
    [record.receiver?.name, "Receiver name"],
    [record.origin?.address, "Origin address"],
    [record.destination?.address, "Destination address"],
    [record.departure, "Departure date and time"],
    [record.delivery, "Delivery date and time"],
    [contactEmail, "Recipient email"]
  ];
  for (const [value, label] of required) {
    if (!String(value || "").trim()) throw new HttpError(400, `${label} is required.`, "validation_error");
  }
  const getAddressParts = (value) => String(value || "")
    .normalize("NFKC")
    .replace(/[，、]/g, ",")
    .split(",")
    .map((part) => part.trim());
  const hasAddressParts = (value, minimumParts) => {
    const parts = getAddressParts(value);
    return parts.length >= minimumParts && parts.length <= 4 && parts.every(Boolean);
  };
  if (!hasAddressParts(record.origin.address, 2)) {
    throw new HttpError(400, "Enter the origin as City, State; State ZIP, Country; or State, Country. Fuller addresses are also accepted.", "validation_error");
  }
  if (!hasAddressParts(record.destination.address, 3)) {
    throw new HttpError(400, "Enter the destination as street/address, city, region and optionally country.", "validation_error");
  }
  if (!/^\S+@\S+\.\S+$/.test(String(contactEmail).trim())) {
    throw new HttpError(400, "Enter a valid recipient email address.", "validation_error");
  }
  if (String(record.deliveryType).length > 120 || String(record.sender.name).length > 160 || String(record.receiver.name).length > 160) {
    throw new HttpError(400, "One or more shipment fields are too long.", "validation_error");
  }
  if (String(record.origin.address).length > 500 || String(record.destination.address).length > 500) {
    throw new HttpError(400, "Shipment addresses must be 500 characters or fewer.", "validation_error");
  }
  if (!Number.isFinite(Date.parse(record.departure)) || !Number.isFinite(Date.parse(record.delivery))) {
    throw new HttpError(400, "Enter valid departure and delivery dates.", "validation_error");
  }
  if (![0, 1].includes(Number(record.routeMode))) {
    throw new HttpError(400, "Select a valid shipment type.", "validation_error");
  }
}

function getShipmentCurrentStatus(shipment) {
  return shipment?.status || shipment?.currentLocation?.status || "";
}

function isInTransitShipmentStatus(status) {
  const normalized = String(status || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
  return ["in transit", "in transit shipment", "transit"].includes(normalized);
}

function reconcileLiveRouteForStatus(shipment, nextStatus) {
  const automation = shipment?.locationAutomation;
  if (!automation?.enabled) return null;

  if (isInTransitShipmentStatus(nextStatus)) {
    return automation.lastResumedAt
      ? null
      : { ...automation, lastResumedAt: now() };
  }

  if (!automation.lastResumedAt) return null;
  const durationSeconds = Math.max(0, Number(automation.durationSeconds) || 0);
  const baseElapsed = Math.max(0, Number(automation.elapsedSeconds) || 0);
  const resumedAt = Date.parse(automation.lastResumedAt);
  const additionalElapsed = Number.isFinite(resumedAt)
    ? Math.max(0, (Date.now() - resumedAt) / 1000)
    : 0;

  return {
    ...automation,
    elapsedSeconds: Math.min(durationSeconds || Number.MAX_SAFE_INTEGER, baseElapsed + additionalElapsed),
    lastResumedAt: null
  };
}

function isPauseOnlyLiveRouteUpdate(existing = {}, requested = {}) {
  if (existing.enabled !== true || requested.enabled !== true || requested.lastResumedAt !== null) return false;
  if (existing.routeId && String(existing.routeId) !== String(requested.routeId || "")) return false;
  const samePoint = (left, right) =>
    Number(left?.latitude) === Number(right?.latitude)
    && Number(left?.longitude) === Number(right?.longitude)
    && String(left?.city || "") === String(right?.city || "")
    && String(left?.state || "") === String(right?.state || "");
  const durationSeconds = Math.max(0, Number(existing.durationSeconds) || 0);
  const baseElapsedSeconds = Math.max(0, Number(existing.elapsedSeconds) || 0);
  const resumedAt = existing.lastResumedAt ? Date.parse(existing.lastResumedAt) : NaN;
  if (existing.lastResumedAt && !Number.isFinite(resumedAt)) return false;
  const elapsedWhileRunning = Number.isFinite(resumedAt)
    ? Math.max(0, (Date.now() - resumedAt) / 1000)
    : 0;
  const expectedElapsedSeconds = Math.min(
    durationSeconds || Number.MAX_SAFE_INTEGER,
    baseElapsedSeconds + elapsedWhileRunning
  );
  const requestedElapsedSeconds = Number(requested.elapsedSeconds);
  const timerMatches = Number.isFinite(requestedElapsedSeconds)
    && requestedElapsedSeconds >= baseElapsedSeconds - 0.5
    && Math.abs(requestedElapsedSeconds - expectedElapsedSeconds) <= 5;

  return timerMatches
    && samePoint(existing.start, requested.start)
    && samePoint(existing.endpoint, requested.endpoint)
    && Number(existing.startRouteRatio) === Number(requested.startRouteRatio)
    && Number(existing.endRouteRatio) === Number(requested.endRouteRatio)
    && Number(existing.durationSeconds) === Number(requested.durationSeconds)
    && String(existing.endStatus || "Delivered") === String(requested.endStatus || "Delivered");
}

function validateLocationCoordinate(location, label) {
  const latitude = Number(location?.latitude);
  const longitude = Number(location?.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new HttpError(400, `${label} must contain valid latitude and longitude coordinates.`, "validation_error");
  }
}

function validateLocationAutomation(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpError(400, "Invalid live-route configuration.", "validation_error");
  }
  const automation = { ...value, enabled: Boolean(value.enabled) };
  if (automation.enabled) {
    validateLocationCoordinate(automation.start, "Live-route start");
    validateLocationCoordinate(automation.endpoint, "Live-route endpoint");
    const startRatio = Number(automation.startRouteRatio);
    const endRatio = Number(automation.endRouteRatio);
    const duration = Number(automation.durationSeconds);
    const elapsed = Number(automation.elapsedSeconds || 0);
    if (!Number.isFinite(startRatio) || startRatio < 0 || startRatio > 1
      || !Number.isFinite(endRatio) || endRatio < 0 || endRatio > 1
      || endRatio <= startRatio) {
      throw new HttpError(400, "The live-route start and endpoint must be in the correct order along the route.", "invalid_live_route");
    }
    if (!Number.isFinite(duration) || duration < 60 || duration > 31_536_000
      || !Number.isFinite(elapsed) || elapsed < 0 || elapsed > duration) {
      throw new HttpError(400, "Enter a valid live-route duration and elapsed time.", "invalid_live_route");
    }
    automation.startRouteRatio = startRatio;
    automation.endRouteRatio = endRatio;
    automation.durationSeconds = duration;
    automation.elapsedSeconds = elapsed;
    automation.endStatus = clampString(value.endStatus || "Delivered", 80, "Endpoint status");
    automation.routeId = clampString(value.routeId || randomId("LR-"), 80, "Live-route ID");
    automation.lastResumedAt = value.lastResumedAt ? String(value.lastResumedAt) : null;
    if (automation.lastResumedAt && !Number.isFinite(Date.parse(automation.lastResumedAt))) {
      throw new HttpError(400, "The live-route resume time is invalid.", "invalid_live_route");
    }
  } else {
    automation.lastResumedAt = null;
  }
  return automation;
}

function normalizeShipment(values, id, previous = {}) {
  const originValue = values.origin ?? previous.origin ?? "";
  const destinationValue = values.destination ?? previous.destination ?? "";
  const origin = typeof originValue === "object" && originValue ? originValue : { address: String(originValue || "") };
  const destination = typeof destinationValue === "object" && destinationValue ? destinationValue : { address: String(destinationValue || "") };
  const senderValue = values.sender ?? previous.sender ?? "";
  const receiverValue = values.receiver ?? previous.receiver ?? "";
  const sender = typeof senderValue === "object" && senderValue ? senderValue : { name: String(senderValue || "") };
  const receiver = typeof receiverValue === "object" && receiverValue ? receiverValue : { name: String(receiverValue || "") };
  const stamp = now();
  const record = {
    ...previous,
    ...values,
    id,
    type: "shipment",
    status: String(values.status ?? previous.status ?? "Processing"),
    origin,
    destination,
    departure: values.departure ?? previous.departure ?? "",
    delivery: values.delivery ?? previous.delivery ?? "",
    routeMode: Number(values.routeMode ?? previous.routeMode ?? 0) === 1 ? 1 : 0,
    deliveryType: String(values.deliveryType ?? previous.deliveryType ?? "Standard"),
    receiver,
    sender,
    note: String(values.note ?? previous.note ?? ""),
    contactInfoId: id,
    isArchived: Boolean(previous.isArchived),
    archivedAt: previous.archivedAt || null,
    createdAt: previous.createdAt || stamp,
    updatedAt: stamp
  };
  delete record.email;
  delete record.phone;
  delete record.images;
  delete record.history;
  delete record.contact;
  delete record.pendingSync;
  delete record.pendingSyncStage;
  return record;
}

async function createShipment(env, values) {
  if (!values || typeof values !== "object" || Array.isArray(values)) throw new HttpError(400, "Invalid shipment details.", "validation_error");
  const requiredEmail = cleanEmail(clampString(values.email, 254, "Recipient email"));
  const initialRecord = normalizeShipment(values, "PENDING");
  validateShipmentRecord(initialRecord, requiredEmail);
  let id = "";
  let record = null;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    id = await makeShipmentId(env);
    record = normalizeShipment(values, id);
    try {
      await setDocument(env, idPath("shipments", id), record, { createOnly: true });
      break;
    } catch (error) {
      if (error?.code !== "already_exists" || attempt === 11) throw error;
      id = "";
    }
  }
  if (!id || !record) throw new HttpError(503, "Unable to allocate a unique shipment ID. Try again.", "shipment_id_unavailable");

  try {
    await ensureContactParent(env);
    await setDocument(env, `private/contactInfo/shipments/${encodeURIComponent(id)}`, {
      shipmentId: id,
      email: cleanEmail(values.email),
      phone: clampString(values.phone, 80, "Phone number"),
      createdAt: now(),
      updatedAt: now()
    });
    if (Array.isArray(values.images) && values.images.length) await replaceImages(env, id, values.images);
  } catch (error) {
    // Do not leave a visible shipment behind if its private contact or image
    // records fail to save during initial creation.
    try {
      await deleteCollectionDocuments(env, `shipments/${encodeURIComponent(id)}/images`);
      await deleteDocument(env, `private/contactInfo/shipments/${encodeURIComponent(id)}`);
      await deleteDocument(env, idPath("shipments", id));
    } catch (cleanupError) {
      console.error("Unable to roll back an incomplete shipment creation:", cleanupError);
    }
    throw error;
  }
  return { ...record, images: [], history: [] };
}

async function updateShipment(env, shipmentId, values) {
  if (!values || typeof values !== "object" || Array.isArray(values)) throw new HttpError(400, "Invalid shipment details.", "validation_error");
  const existing = await getDocument(env, idPath("shipments", shipmentId));
  if (!existing) throw new HttpError(404, "Shipment not found.", "shipment_not_found");
  const priorContact = await getDocument(env, `private/contactInfo/shipments/${encodeURIComponent(shipmentId)}`) || {};
  const contactEmail = Object.hasOwn(values, "email") ? cleanEmail(clampString(values.email, 254, "Recipient email")) : String(priorContact.email || "");
  const contactPhone = Object.hasOwn(values, "phone") ? clampString(values.phone, 80, "Phone number") : String(priorContact.phone || "");
  const record = normalizeShipment(values, shipmentId, existing);
  if (Object.hasOwn(values, "status")) {
    const updatedAutomation = reconcileLiveRouteForStatus(existing, record.status);
    if (updatedAutomation) record.locationAutomation = updatedAutomation;
  }
  validateShipmentRecord(record, contactEmail);
  await setDocument(env, idPath("shipments", shipmentId), record);
  if (Object.hasOwn(values, "email") || Object.hasOwn(values, "phone")) {
    await ensureContactParent(env);
    await setDocument(env, `private/contactInfo/shipments/${encodeURIComponent(shipmentId)}`, {
      shipmentId,
      email: contactEmail,
      phone: contactPhone,
      createdAt: priorContact.createdAt || now(),
      updatedAt: now()
    });
  }
  if (Object.hasOwn(values, "images")) await replaceImages(env, shipmentId, values.images || []);
  return record;
}

async function pageRecords(env, collection, { archived = false, cursor = 0 } = {}) {
  const docs = await listDocuments(env, collection, 5000);
  if (!archived) {
    for (const item of docs.filter((record) => record.restorePending)) {
      const archivePath = archivePathFor(collection, item.id);
      const stillArchived = await getDocument(env, archivePath);
      if (!stillArchived) {
        const recovered = { ...item, isArchived: false, archivedAt: null, updatedAt: now() };
        delete recovered.restorePending;
        delete recovered.archivedFrom;
        await setDocument(env, idPath(collection, item.id), recovered);
        Object.assign(item, recovered);
      }
    }
  }
  const filtered = docs.filter((item) => Boolean(item.isArchived) === archived).sort(sortNewest);
  const offset = Math.max(0, Number(cursor) || 0);
  const records = filtered.slice(offset, offset + PAGE_SIZE).map((item) => ({
    ...item,
    type: collection === "testimonials" ? "testimonial" : "shipment",
    archivedFrom: collection
  }));
  return {
    records,
    cursor: offset + records.length < filtered.length ? String(offset + records.length) : null,
    hasMore: offset + records.length < filtered.length
  };
}

async function ensureArchiveParent(env) {
  const existing = await getDocument(env, ARCHIVE_PARENT_PATH);
  if (!existing) {
    const stamp = now();
    await setDocument(env, ARCHIVE_PARENT_PATH, { schemaVersion: 2, createdAt: stamp, updatedAt: stamp });
  }
}

const archiveChildPath = (archiveId, collection, documentId) =>
  `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(String(archiveId))}/${collection}/${encodeURIComponent(String(documentId))}`;

async function getRecordSnapshot(env, entry) {
  const record = unwrap(entry);
  const collection = sourceCollectionFor(entry);
  const existing = await getDocument(env, idPath(collection, record.id));
  if (!existing) return null;
  if (collection === "testimonials") return { collection, record: existing };
  const [contact, images, history] = await Promise.all([
    getDocument(env, `private/contactInfo/shipments/${encodeURIComponent(record.id)}`),
    listDocuments(env, `shipments/${encodeURIComponent(record.id)}/images`, 5000),
    listDocuments(env, `shipments/${encodeURIComponent(record.id)}/locationHistory`, 5000)
  ]);
  return { collection, record: existing, contact, images, history };
}

async function writeArchiveSnapshot(env, snapshot, archivedAt = now()) {
  const collection = snapshot?.collection;
  const record = snapshot?.record;
  if (!record?.id || !["shipments", "testimonials"].includes(collection)) {
    throw new HttpError(400, "The record cannot be archived because its type or ID is invalid.", "invalid_archive_record");
  }

  await ensureArchiveParent(env);
  const type = archiveTypeForCollection(collection);
  const archiveId = archiveDocumentIdFor(collection, record.id);
  const archivePath = archivePathFor(collection, record.id);
  const existingArchive = await getDocument(env, archivePath);
  if (existingArchive?.state === "complete" && existingArchive.record) return existingArchive;

  const stamp = existingArchive?.archivedAt || archivedAt;
  const cleanRecord = {
    ...record,
    id: String(record.id),
    type,
    isArchived: false,
    archivedAt: null
  };
  delete cleanRecord.archivedFrom;
  delete cleanRecord.contact;
  delete cleanRecord.contactInfo;
  delete cleanRecord.email;
  delete cleanRecord.phone;
  delete cleanRecord.images;
  delete cleanRecord.history;

  const archiveDocument = {
    id: archiveId,
    type,
    sourceCollection: collection,
    recordId: String(record.id),
    record: cleanRecord,
    ...(collection === "shipments" ? {
      contactInfo: snapshot.contact || null,
      imageCount: (snapshot.images || []).length,
      historyCount: (snapshot.history || []).length
    } : { imageCount: 0, historyCount: 0 }),
    state: "preparing",
    archivedAt: stamp,
    createdAt: existingArchive?.createdAt || stamp,
    updatedAt: now()
  };

  // The source remains intact until the complete snapshot and all shipment
  // subcollections have been copied and verified.
  await setDocument(env, archivePath, archiveDocument);
  try {
    if (collection === "shipments") {
      for (const image of snapshot.images || []) {
        await setDocument(env, archiveChildPath(archiveId, "images", image.id), image);
      }
      for (const history of snapshot.history || []) {
        await setDocument(env, archiveChildPath(archiveId, "locationHistory", history.id), history);
      }
      const [savedImages, savedHistory] = await Promise.all([
        listDocuments(env, `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(archiveId)}/images`, 5000),
        listDocuments(env, `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(archiveId)}/locationHistory`, 5000)
      ]);
      if (savedImages.length !== (snapshot.images || []).length || savedHistory.length !== (snapshot.history || []).length) {
        throw new HttpError(502, "The shipment archive copy could not be verified. The original shipment was kept.", "archive_copy_incomplete");
      }
    }
    await mergeDocument(env, archivePath, { state: "complete", updatedAt: now() });
    return await getDocument(env, archivePath);
  } catch (error) {
    if (existingArchive?.state !== "complete") {
      if (collection === "shipments") {
        await deleteCollectionDocuments(env, `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(archiveId)}/images`).catch(() => {});
        await deleteCollectionDocuments(env, `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(archiveId)}/locationHistory`).catch(() => {});
      }
      await deleteDocument(env, archivePath).catch(() => {});
    }
    throw error;
  }
}

async function removeSourceSnapshot(env, snapshot) {
  const { collection, record } = snapshot;
  if (collection === "shipments") {
    await deleteCollectionDocuments(env, `shipments/${encodeURIComponent(record.id)}/images`);
    await deleteCollectionDocuments(env, `shipments/${encodeURIComponent(record.id)}/locationHistory`);
    await deleteDocument(env, `private/contactInfo/shipments/${encodeURIComponent(record.id)}`);
  }
  await deleteDocument(env, idPath(collection, record.id));
}

async function archiveRecord(env, entry) {
  const record = unwrap(entry);
  if (!record.id) throw new HttpError(400, "Select a record with a valid ID to archive.", "invalid_archive_record");
  const collection = sourceCollectionFor(entry);
  const archivePath = archivePathFor(collection, record.id);
  const alreadyArchived = await getDocument(env, archivePath);
  const snapshot = await getRecordSnapshot(env, entry);

  if (!snapshot && alreadyArchived?.state === "complete" && alreadyArchived.record) return alreadyArchived;
  if (!snapshot) throw new HttpError(404, "The selected record no longer exists.", "record_not_found");

  const archive = await writeArchiveSnapshot(env, snapshot, now());
  // Mark the source hidden before deletion. If a deletion is interrupted, it
  // cannot leak into active lists or public tracking while cleanup is retried.
  await mergeDocument(env, idPath(collection, record.id), {
    isArchived: true,
    archivedAt: archive.archivedAt,
    archivedFrom: collection,
    updatedAt: now()
  });
  try {
    await removeSourceSnapshot(env, snapshot);
  } catch (firstError) {
    // Retry transient Firestore failures once. The complete private snapshot
    // already exists and the source is marked hidden, so it cannot leak while
    // cleanup is retried.
    try {
      await removeSourceSnapshot(env, snapshot);
    } catch (cleanupError) {
      console.error("Archive snapshot is complete but source cleanup is still pending:", cleanupError || firstError);
      throw new HttpError(502, "The archive copy was saved, but the original record could not be fully removed. The record remains hidden; reopen Archives to retry cleanup.", "archive_cleanup_pending");
    }
  }
  return archive;
}

async function removeArchiveSnapshot(env, archive) {
  const archiveId = archive?.id || archiveDocumentIdFor(archive.sourceCollection, archive.recordId);
  const base = `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(archiveId)}`;
  await deleteCollectionDocuments(env, `${base}/images`);
  await deleteCollectionDocuments(env, `${base}/locationHistory`);
  await deleteDocument(env, base);
}

function archiveListItem(archive) {
  const record = archive?.record || {};
  return {
    ...record,
    id: String(archive.recordId || record.id || ""),
    type: archive.type,
    sourceCollection: archive.sourceCollection,
    archiveId: archive.id,
    archivedAt: archive.archivedAt,
    updatedAt: archive.updatedAt || archive.archivedAt,
    createdAt: record.createdAt || archive.createdAt
  };
}

async function migrateLegacyArchiveEntry(env, archive) {
  if (archive?.state === "complete" && archive.record) return archive;
  const type = archive?.type === "testimonial" ? "testimonial" : archive?.type === "shipment" ? "shipment" : "";
  const collection = type === "testimonial" ? "testimonials" : type === "shipment" ? "shipments" : "";
  const recordId = String(archive?.recordId || "");
  if (!type || !collection || archive.sourceCollection !== collection || !recordId) return null;
  const source = await getDocument(env, idPath(collection, recordId));
  if (!source) {
    await removeArchiveSnapshot(env, archive);
    return null;
  }
  const snapshot = await getRecordSnapshot(env, {
    tabName: collection === "testimonials" ? "Testimonials" : "Dashboard",
    record: source
  });
  if (!snapshot) return null;
  const complete = await writeArchiveSnapshot(env, snapshot, archive.archivedAt || now());
  await mergeDocument(env, idPath(collection, recordId), {
    isArchived: true,
    archivedAt: complete.archivedAt,
    archivedFrom: collection,
    updatedAt: now()
  });
  await removeSourceSnapshot(env, snapshot);
  return complete;
}

async function pageArchives(env, cursor = 0) {
  await ensureArchiveParent(env);
  const rawEntries = await listDocuments(env, ARCHIVE_ITEMS_PATH, 5000);
  const completeEntries = [];
  for (const raw of rawEntries) {
    let archive = raw;
    if (archive.state === "preparing" && archive.record) {
      // A restore-undo may be interrupted while its nested documents are being
      // reconstructed. Preserve the snapshot and promote it only after every
      // expected child document is present; never treat it as legacy metadata.
      if (archive.sourceCollection === "shipments") {
        const [images, history] = await Promise.all([
          listDocuments(env, `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(archive.id)}/images`, 5000),
          listDocuments(env, `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(archive.id)}/locationHistory`, 5000)
        ]);
        if (images.length !== Number(archive.imageCount || 0) || history.length !== Number(archive.historyCount || 0)) continue;
      }
      await mergeDocument(env, `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(archive.id)}`, { state: "complete", updatedAt: now() });
      archive = await getDocument(env, `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(archive.id)}`);
    } else if (archive.state !== "complete" || !archive.record) {
      archive = await migrateLegacyArchiveEntry(env, archive);
      if (!archive) continue;
    }

    // A restore operation stages the source as hidden while it reconstructs
    // related records. Do not delete that staged source while its archive still
    // exists; a retry can finish the restore safely.
    const sourcePath = idPath(archive.sourceCollection, archive.recordId);
    const source = await getDocument(env, sourcePath);
    if (source && !source.restorePending) {
      await mergeDocument(env, sourcePath, {
        isArchived: true,
        archivedAt: archive.archivedAt,
        archivedFrom: archive.sourceCollection,
        updatedAt: now()
      });
      await removeSourceSnapshot(env, { collection: archive.sourceCollection, record: source });
    }
    completeEntries.push(archive);
  }

  completeEntries.sort((a, b) => String(b.archivedAt || b.updatedAt || b.createdAt || "").localeCompare(String(a.archivedAt || a.updatedAt || a.createdAt || "")));
  const offset = Math.max(0, Number(cursor) || 0);
  const selected = completeEntries.slice(offset, offset + PAGE_SIZE).map(archiveListItem);
  return {
    records: selected,
    cursor: offset + selected.length < completeEntries.length ? String(offset + selected.length) : null,
    hasMore: offset + selected.length < completeEntries.length
  };
}

async function getArchiveSnapshot(env, entry) {
  const record = unwrap(entry);
  const collection = sourceCollectionFor(entry);
  const archiveId = String(entry?.archiveId || record?.archiveId || archiveDocumentIdFor(collection, record.id));
  const base = `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(archiveId)}`;
  const archive = await getDocument(env, base);
  if (!archive || archive.state !== "complete" || !archive.record) return null;
  if (archive.sourceCollection !== collection || String(archive.recordId) !== String(record.id)) {
    throw new HttpError(400, "The archive entry does not match its stored record type.", "invalid_archive_record");
  }
  if (collection === "testimonials") return { collection, record: archive.record, archive, archiveId };
  const [images, history] = await Promise.all([
    listDocuments(env, `${base}/images`, 5000),
    listDocuments(env, `${base}/locationHistory`, 5000)
  ]);
  return { collection, record: archive.record, contact: archive.contactInfo || null, images, history, archive, archiveId };
}

async function restoreSourceSnapshot(env, snapshot, { archivePath = "" } = {}) {
  const { collection, record } = snapshot;
  const sourcePath = idPath(collection, record.id);
  const restored = {
    ...record,
    id: String(record.id),
    isArchived: true,
    archivedAt: snapshot.archive?.archivedAt || now(),
    restorePending: true,
    archivedFrom: collection,
    updatedAt: now()
  };
  // Recreate the source as hidden first. The archive remains authoritative
  // until every related document has been restored and the archive is removed.
  await setDocument(env, sourcePath, restored);
  if (collection === "shipments") {
    if (snapshot.contact) await setDocument(env, `private/contactInfo/shipments/${encodeURIComponent(record.id)}`, snapshot.contact);
    for (const image of snapshot.images || []) {
      await setDocument(env, `shipments/${encodeURIComponent(record.id)}/images/${encodeURIComponent(image.id)}`, image);
    }
    for (const history of snapshot.history || []) {
      await setDocument(env, `shipments/${encodeURIComponent(record.id)}/locationHistory/${encodeURIComponent(history.id)}`, history);
    }
  }

  // Remove the archive only after the complete source copy has been rebuilt.
  // If this fails, restorePending keeps the source hidden and the archive can
  // safely be retried without exposing two active copies.
  if (archivePath) {
    const archive = await getDocument(env, archivePath);
    if (archive) await removeArchiveSnapshot(env, archive);
  }

  const active = { ...restored, isArchived: false, archivedAt: null, updatedAt: now() };
  delete active.restorePending;
  delete active.archivedFrom;
  await setDocument(env, sourcePath, active);
  return active;
}

async function restoreFromArchive(env, entry) {
  const snapshot = await getArchiveSnapshot(env, entry);
  if (!snapshot) {
    // Migrate older soft-archived entries while preserving their related data.
    const record = unwrap(entry);
    const collection = sourceCollectionFor(entry);
    const legacy = await getDocument(env, idPath(collection, record.id));
    if (!legacy) throw new HttpError(404, "The archived record could not be found.", "archive_not_found");
    const legacySnapshot = await getRecordSnapshot(env, {
      tabName: collection === "testimonials" ? "Testimonials" : "Dashboard",
      record: legacy
    });
    await restoreSourceSnapshot(env, legacySnapshot, { archivePath: archivePathFor(collection, record.id) });
    return;
  }
  await restoreSourceSnapshot(env, snapshot, { archivePath: `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(snapshot.archiveId)}` });
}

async function getArchiveFullSnapshot(env, entry) {
  const snapshot = await getArchiveSnapshot(env, entry);
  if (!snapshot) return null;
  return {
    collection: snapshot.collection,
    record: snapshot.record,
    archive: snapshot.archive,
    archiveId: snapshot.archiveId,
    contact: snapshot.contact || null,
    images: snapshot.images || [],
    history: snapshot.history || []
  };
}

async function restoreArchiveSnapshot(env, snapshot) {
  const archive = snapshot?.archive;
  const record = snapshot?.record || archive?.record;
  const collection = snapshot?.collection || archive?.sourceCollection;
  if (!record?.id || !["shipments", "testimonials"].includes(collection)) {
    throw new HttpError(400, "The deleted archive snapshot is incomplete.", "invalid_archive_snapshot");
  }
  const archiveId = snapshot.archiveId || archive?.id || archiveDocumentIdFor(collection, record.id);
  const archivePath = `${ARCHIVE_ITEMS_PATH}/${encodeURIComponent(archiveId)}`;
  const archivedDocument = archive || {
    id: archiveId,
    type: archiveTypeForCollection(collection),
    sourceCollection: collection,
    recordId: String(record.id),
    record,
    ...(collection === "shipments" ? {
      contactInfo: snapshot.contact || null,
      imageCount: (snapshot.images || []).length,
      historyCount: (snapshot.history || []).length
    } : { imageCount: 0, historyCount: 0 }),
    state: "complete",
    archivedAt: now(),
    createdAt: now(),
    updatedAt: now()
  };
  await setDocument(env, archivePath, { ...archivedDocument, state: "preparing" });
  if (collection === "shipments") {
    for (const image of snapshot.images || []) {
      await setDocument(env, archiveChildPath(archiveId, "images", image.id), image);
    }
    for (const history of snapshot.history || []) {
      await setDocument(env, archiveChildPath(archiveId, "locationHistory", history.id), history);
    }
    const [savedImages, savedHistory] = await Promise.all([
      listDocuments(env, `${archivePath}/images`, 5000),
      listDocuments(env, `${archivePath}/locationHistory`, 5000)
    ]);
    if (savedImages.length !== (snapshot.images || []).length || savedHistory.length !== (snapshot.history || []).length) {
      throw new HttpError(502, "The deleted archive could not be fully restored. Try Undo again.", "archive_restore_incomplete");
    }
  }
  await mergeDocument(env, archivePath, { state: "complete", updatedAt: now() });
}

async function deleteRecord(env, entry) {
  const snapshot = await getRecordSnapshot(env, entry);
  if (!snapshot) return null;
  await removeSourceSnapshot(env, snapshot);
  return snapshot;
}

async function restoreRecords(env, entries, snapshots = [], archived = false) {
  const snapshotByKey = new Map((Array.isArray(snapshots) ? snapshots : []).map((item) => [
    `${item.collection || item.archive?.sourceCollection || (item.record?.type === "testimonial" ? "testimonials" : "shipments")}/${String(item.record?.id || item.archive?.recordId || "")}`,
    item
  ]));
  for (const entry of entries || []) {
    const record = unwrap(entry);
    if (!record.id) continue;
    const collection = sourceCollectionFor(entry);
    const snapshot = snapshotByKey.get(`${collection}/${String(record.id)}`);
    if (archived) {
      if (snapshot) await restoreArchiveSnapshot(env, snapshot);
      else {
        const sourceSnapshot = await getRecordSnapshot(env, entry);
        if (!sourceSnapshot) throw new HttpError(404, "The deleted record snapshot could not be found.", "record_not_found");
        const archive = await writeArchiveSnapshot(env, sourceSnapshot, now());
        // Restore the just-created archive's child data from the source snapshot.
        if (collection === "shipments") {
          for (const image of sourceSnapshot.images || []) await setDocument(env, archiveChildPath(archive.id, "images", image.id), image);
          for (const history of sourceSnapshot.history || []) await setDocument(env, archiveChildPath(archive.id, "locationHistory", history.id), history);
        }
      }
      continue;
    }
    if (snapshot) await restoreSourceSnapshot(env, snapshot);
    else {
      const fallback = { collection, record, contact: null, images: [], history: [] };
      await restoreSourceSnapshot(env, fallback);
    }
  }
}

async function actionRecords(env, entries, action) {
  const snapshots = [];
  for (const entry of entries || []) {
    const record = unwrap(entry);
    const collection = sourceCollectionFor(entry);
    if (!record.id) continue;
    if (action === "archive") {
      await archiveRecord(env, entry);
    } else if (action === "unarchive") {
      await restoreFromArchive(env, entry);
    } else if (action === "delete") {
      const snapshot = await deleteRecord(env, entry);
      if (snapshot) snapshots.push(snapshot);
    } else if (action === "deleteArchived") {
      const snapshot = await getArchiveFullSnapshot(env, entry);
      if (snapshot) {
        await removeArchiveSnapshot(env, snapshot.archive);
        snapshots.push(snapshot);
      }
    }
  }
  return snapshots;
}

async function publicShipment(env, shipmentId, requestUrl) {
  // Prefer the exact Firestore document key; getShipmentWithRelations also
  // supports an indexed exact-id fallback for older/imported records. It never
  // scans the collection or searches unrelated collections. Public gallery
  // images are returned as versioned image URLs so the browser can cache each
  // image independently instead of receiving Base64 inside this JSON payload.
  const result = await getShipmentWithRelations(env, shipmentId, { publicImageUrls: true, requestUrl });
  if (result.data.isArchived) throw new HttpError(404, "We couldn't find a shipment with that tracking ID.", "shipment_not_found");
  return result;
}

async function publicShipmentStatus(env, shipmentId) {
  // Lightweight live polling reads exactly one document by its canonical key.
  // The exact-match compatibility query is only used for legacy aliases.
  const requestedId = String(shipmentId || "").normalize("NFKC").trim();
  let record = await getDocument(env, idPath("shipments", requestedId));
  if (!record && requestedId.toLowerCase() !== requestedId) {
    record = await getDocument(env, idPath("shipments", requestedId.toLowerCase()));
    if (record) record.documentId = requestedId.toLowerCase();
  }
  if (!record) record = await findShipmentByStoredId(env, requestedId);
  if (!record || record.isArchived) {
    throw new HttpError(404, "We couldn't find a shipment with that tracking ID.", "shipment_not_found");
  }
  const trackingId = String(record.trackingId || record.trackingNumber || record.trackingNo || record.id || shipmentId);
  const documentId = String(record.documentId || shipmentId);
  return {
    id: trackingId,
    documentId,
    data: { ...cleanShipment(record), id: trackingId, trackingId }
  };
}

async function route(request, env) {
  const url = new URL(request.url);
  const parts = parsePath(url);
  const method = request.method.toUpperCase();

  if (parts[0] === "auth" && parts[1] === "login" && method === "POST") {
    assertSameOrigin(request);
    const body = await readJson(request);
    const result = await signInWithPassword(env, cleanEmail(body.email), body.password);
    const cookie = sessionCookie(result.refreshToken);
    return json({ user: { uid: result.localId, email: result.email } }, 200, { "set-cookie": cookie });
  }

  if (parts[0] === "auth" && parts[1] === "logout" && method === "POST") {
    assertSameOrigin(request);
    return json({ success: true }, 200, { "set-cookie": sessionCookie("") });
  }

  if (parts[0] === "auth" && parts[1] === "session" && method === "GET") {
    const refreshToken = parseCookies(request)[SESSION_COOKIE];
    if (!refreshToken) return json({ authenticated: false, user: null });
    try {
      const session = await refreshFirebaseSession(env, refreshToken);
      const headers = session.refreshToken !== refreshToken ? { "set-cookie": sessionCookie(session.refreshToken) } : {};
      return json({ authenticated: true, user: session.user }, 200, headers);
    } catch {
      return json({ authenticated: false, user: null }, 200, { "set-cookie": sessionCookie("") });
    }
  }

  if (parts[0] === "public" && parts[1] === "preferences" && method === "GET") {
    const settings = await loadPublicSiteSettings(env);
    const [logoMetadata, ogImageMetadata, translator] = await Promise.all([
      loadPublicAssetMetadata(env, "logo"),
      loadPublicAssetMetadata(env, "ogImage"),
      getTranslatorPreferences(env)
    ]);

    // Public preferences contain only fields required by the public website.
    // Image values are cacheable URLs, not large Base64 data URLs.
    return json({
      ...settings,
      siteTitle: settings.setupComplete ? settings.siteTitle : "",
      siteBranding: settings.setupComplete ? settings.siteBranding : "",
      logo: buildPublicAssetUrl(request.url, "logo", logoMetadata),
      siteOgImage: buildPublicAssetUrl(request.url, "ogImage", ogImageMetadata),
      translator: { enabled: translator.enabled, languages: translator.languages, defaultLanguage: translator.defaultLanguage, provider: translator.provider, sourceLanguage: translator.sourceLanguage }
    }, 200, { "cache-control": "public, max-age=0, s-maxage=10, stale-while-revalidate=15" });
  }

  // POST /api/send is the only application endpoint for email delivery.
  // Customer messages include `to` and require an authenticated dashboard
  // session. Public Get Help submissions are converted server-side into the
  // admin payload, which intentionally omits `to`.
  if (parts[0] === "send" && parts.length === 1 && method === "POST") {
    assertSameOrigin(request);
    const body = await readJson(request);

    if (Object.prototype.hasOwnProperty.call(body, "to")) {
      await requireSession(request, env);
      // Customer notification payloads supply the configured site branding
      // in `name`, which becomes the SMTP From display name.
      const name = clampString(body.name, 500, "Name");
      const to = cleanEmail(clampString(body.to, 254, "Recipient email"));
      const subject = clampString(body.subject, 300, "Subject");
      const message = String(body.message || "");
      if (!name || !/^\S+@\S+\.\S+$/.test(to) || !subject || !message || message.length > 200000) {
        throw new HttpError(400, "Check the email details and try again.", "validation_error");
      }
      await sendConfiguredSmtpEmail({ name, to, subject, message }, { env, request });
      return json({ success: true });
    }

    // Public Get Help contact form. The browser cannot choose an email
    // recipient; the server sends the agreed admin payload without `to`.
    if (String(body.website || "").trim()) return json({ success: true });
    const name = clampString(body.name, 160, "Name");
    const email = cleanEmail(clampString(body.email, 254, "Email"));
    const subject = clampString(body.subject, 300, "Subject");
    const message = clampString(body.message, 5000, "Message");
    if (!name || !/^\S+@\S+\.\S+$/.test(email) || !subject || !message) {
      throw new HttpError(400, "Enter your name, a valid email address, a subject and a message.", "validation_error");
    }

    const settings = await loadPublicSiteSettings(env);
    const siteBranding = String(settings.siteBranding || INITIAL_SETUP_DEFAULTS.siteBranding).trim() || INITIAL_SETUP_DEFAULTS.siteBranding;
    // Deliver the visitor's request to the site contact inbox first. The admin
    // notification uses the visitor's name as its SMTP From display name.
    await sendConfiguredSmtpEmail({
      name,
      subject: "New Message",
      message: buildEmailHtml({
        siteName: siteBranding,
        heading: "New Message",
        intro: `A new message was submitted through the ${settings.siteTitle || "website"} contact form.`,
        details: [`Customer: ${name}`, `Customer email: ${email}`, `Topic: ${subject}`],
        content: message
      })
    }, { env, request, adminRecipient: settings.contactEmail });

    // Send a separate acknowledgement to the visitor only after the admin
    // notification succeeds. A failed acknowledgement must not discard a
    // request that has already reached the site contact inbox.
    let confirmationSent = false;
    try {
      await sendConfiguredSmtpEmail({
        name: siteBranding,
        to: email,
        subject: "We've received your message",
        message: buildEmailHtml({
          siteName: siteBranding,
          heading: "We've received your message",
          intro: `Hi ${name}, thank you for contacting ${siteBranding}. We've received your request and shared it with our team. Someone from our team will review it and get back to you as soon as possible.`,
          details: [`Request topic: ${subject}`],
          content: "You do not need to submit your message again. Thank you for your patience."
        })
      }, { env, request });
      confirmationSent = true;
    } catch (error) {
      console.warn("Get Help confirmation email could not be sent:", error?.message || error);
    }

    return json({ success: true, confirmationSent });
  }

  if (parts[0] === "public" && parts[1] === "assets" && parts[2] && parts.length === 3 && method === "GET") {
    return servePublicAsset(env, parts[2], request);
  }

  if (parts[0] === "public" && parts[1] === "shipment-images" && parts[2] && parts[3] && parts.length === 4 && method === "GET") {
    return servePublicShipmentImage(env, parts[2], parts[3], request);
  }

  if (parts[0] === "public" && parts[1] === "assets" && parts.length === 2 && method === "GET") {
    const keys = String(url.searchParams.get("keys") || "").split(",").map((item) => item.trim()).filter(Boolean);
    return json(await loadPublicAssetUrls(env, keys, request.url), 200, {
      // Metadata is lightweight and used for live version detection. Do not
      // let a browser/CDN retain an old asset manifest between update polls.
      "cache-control": "no-store, max-age=0"
    });
  }

  // Record a successful, visitor-initiated shipment lookup and notify the
  // administrator. This route is public, but the shipment is re-verified on
  // the server and the recipient is always the saved site contact email.
  // The browser calls it only after the initial detail lookup succeeds; the
  // lightweight status polling route below never invokes this notification.
  if (parts[0] === "public" && parts[1] === "tracking-events" && parts.length === 2 && method === "POST") {
    assertSameOrigin(request);
    const body = await readJson(request);
    const trackingIdInput = clampString(body.trackingId, 80, "Tracking ID").normalize("NFKC").trim();
    const sessionId = clampString(body.sessionId, 120, "Tracking session").trim();
    if (!trackingIdInput || !/^[A-Za-z0-9_-]{16,120}$/.test(sessionId)) {
      throw new HttpError(400, "Check the tracking details and try again.", "validation_error");
    }

    // Independently verify the shipment; never trust the browser to declare
    // an arbitrary tracking ID as a successful lookup.
    const shipment = await publicShipmentStatus(env, trackingIdInput);
    const canonicalTrackingId = String(shipment.id || trackingIdInput).trim();
    const visitorAddress = String(request.headers.get("cf-connecting-ip") || "").trim();
    const rateIdentity = visitorAddress || sessionId;
    const rateWindowMs = 10 * 60 * 1000;
    const rateWindow = Math.floor(Date.now() / rateWindowMs);
    const rateKey = await sha256Hex(`tracking-notification|${rateIdentity}|${canonicalTrackingId.toUpperCase()}|${rateWindow}`);
    const ratePath = `private/trackingNotifications/limits/${rateKey}`;

    // One notification per visitor IP + tracking ID per ten-minute window.
    // Firestore create-only provides an atomic duplicate guard across requests.
    try {
      await setDocument(env, ratePath, {
        trackingId: canonicalTrackingId,
        event: "shipment_tracking_lookup",
        createdAt: now(),
        window: rateWindow
      }, { createOnly: true });
    } catch (error) {
      if (error?.code === "already_exists") {
        return json({ success: true, notified: false, duplicate: true });
      }
      throw error;
    }

    try {
      const settings = await loadPublicSiteSettings(env);
      const siteBranding = String(settings.siteBranding || INITIAL_SETUP_DEFAULTS.siteBranding).trim() || INITIAL_SETUP_DEFAULTS.siteBranding;
      const trackedAt = now();
      const formattedTrackedAt = `${new Date(trackedAt).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "UTC"
      })} UTC`;

      await sendConfiguredSmtpEmail({
        name: siteBranding,
        subject: "A shipment was tracked",
        message: buildEmailHtml({
          siteName: siteBranding,
          heading: "A shipment was tracked",
          intro: "A visitor successfully looked up a shipment on your website.",
          details: [
            `Tracking ID: ${canonicalTrackingId}`,
            "Activity: Shipment lookup",
            `Date and time: ${formattedTrackedAt}`,
            "Result: Shipment found"
          ]
        })
      }, { env, request, adminRecipient: settings.contactEmail });
    } catch (error) {
      // Allow a retry if SMTP delivery failed or configuration could not be
      // loaded; failed notification attempts must not block a later send.
      try { await deleteDocument(env, ratePath); }
      catch (cleanupError) { console.warn("Tracking notification retry marker could not be cleared:", cleanupError?.message || cleanupError); }
      throw error;
    }

    return json({ success: true, notified: true });
  }

  if (parts[0] === "public" && parts[1] === "shipments" && parts[2] && parts[3] === "status" && parts.length === 4 && method === "GET") {
    return json(await publicShipmentStatus(env, parts[2]));
  }

  if (parts[0] === "public" && parts[1] === "shipments" && parts[2] && parts.length === 3 && method === "GET") {
    return json(await publicShipment(env, parts[2], request.url));
  }

  if (parts[0] === "public" && parts[1] === "testimonials" && method === "GET") {
    const records = await listDocuments(env, "testimonials", 5000);
    return json(records.filter((item) => !item.isArchived).sort(sortNewest).map((item) => ({
      id: item.id,
      type: "testimonial",
      name: item.name || "",
      company: item.company || "",
      quote: item.quote || "",
      createdAt: item.createdAt || ""
    })));
  }

  // All dashboard and private operations require a current Firebase session.
  assertSameOrigin(request);
  const session = await requireSession(request, env);
  const authJson = (data, status = 200, headers = {}) => json(data, status, {
    "set-cookie": sessionCookie(session.refreshToken),
    ...headers
  });

  // The authenticated first-run setup endpoints are intentionally available
  // before dashboard access is enabled.
  if (parts[0] === "dashboard" && parts[1] === "setup" && method === "GET") {
    const [settings, translator] = await Promise.all([getSettings(env), getTranslatorPreferences(env)]);
    const complete = isInitialSetupComplete(settings);
    const values = complete ? {
      siteTitle: settings.siteTitle || INITIAL_SETUP_DEFAULTS.siteTitle,
      siteBranding: settings.siteBranding || INITIAL_SETUP_DEFAULTS.siteBranding,
      contactEmail: settings.contactEmail || "",
      preferredLanguage: settings.preferredLanguage || translator.defaultLanguage || "en",
      prefix: settings.prefix || INITIAL_SETUP_DEFAULTS.prefix,
      length: Number(settings.length || INITIAL_SETUP_DEFAULTS.length)
    } : {
      siteTitle: "",
      siteBranding: "",
      contactEmail: settings.contactEmail || "",
      preferredLanguage: settings.preferredLanguage || translator.defaultLanguage || "en",
      prefix: "",
      length: ""
    };
    return authJson({ complete, values });
  }

  if (parts[0] === "dashboard" && parts[1] === "setup" && method === "PATCH") {
    const body = await readJson(request);
    const siteTitle = clampString(body.siteTitle, 500, "Site title");
    const siteBranding = clampString(body.siteBranding, 500, "Site branding");
    const contactEmail = cleanEmail(clampString(body.contactEmail, 254, "Contact email"));
    const preferredLanguage = String(body.preferredLanguage || "en").trim();
    const prefix = String(body.prefix || "").trim().toUpperCase();
    const length = Number(body.length);
    if (!siteTitle) throw new HttpError(400, "Enter a site title.", "validation_error");
    if (!siteBranding) throw new HttpError(400, "Enter a site branding name.", "validation_error");
    if (!/^\S+@\S+\.\S+$/.test(contactEmail)) {
      throw new HttpError(400, "Enter a valid contact email address.", "validation_error");
    }
    if (!TRANSLATOR_LANGUAGE_CODES.has(preferredLanguage)) {
      throw new HttpError(400, "Choose a supported preferred language.", "validation_error");
    }
    if (!/^[A-Z]{1,3}$/.test(prefix)) throw new HttpError(400, "Prefix must contain one to three letters.", "validation_error");
    if (!Number.isInteger(length) || !SHIPMENT_ID_LENGTHS.has(length)) {
      throw new HttpError(400, "Shipment ID length must be between 5 and 10.", "validation_error");
    }
    const stamp = now();
    // Run the compatibility migration first so a direct setup submission cannot
    // overwrite older saved branding/contact values before they are copied.
    await getSettings(env);
    const [existingPublicSettings, currentTranslator] = await Promise.all([
      getDocument(env, PUBLIC_SITE_SETTINGS_PATH).then((value) => value || {}),
      getTranslatorPreferences(env)
    ]);
    await mergeDocument(env, SETTINGS_PATH, {
      prefix,
      length,
      updatedAt: stamp
    });
    const translatorLanguages = currentTranslator.languages.includes(preferredLanguage)
      ? currentTranslator.languages
      : [...currentTranslator.languages, preferredLanguage];
    // Persist the translator default before marking setup complete. If either
    // public write fails, the dashboard remains gated and setup can be retried.
    await mergeDocument(env, TRANSLATOR_SETTINGS_PATH, {
      enabled: currentTranslator.enabled,
      languages: translatorLanguages,
      defaultLanguage: preferredLanguage,
      provider: "google-translate",
      sourceLanguage: "en",
      schemaVersion: 2,
      updatedAt: stamp
    });
    const savedPublicSettings = await mergeDocument(env, PUBLIC_SITE_SETTINGS_PATH, {
      ...buildPublicSettingsFromLegacy(existingPublicSettings, true),
      siteTitle,
      siteBranding,
      contactEmail,
      preferredLanguage,
      setupComplete: true,
      setupCompletedAt: stamp,
      updatedAt: stamp
    });
    const savedPrivateSettings = await getDocument(env, SETTINGS_PATH) || {};
    invalidatePublicSettingsCache();
    return authJson({
      complete: savedPublicSettings?.setupComplete === true,
      values: {
        siteTitle: savedPublicSettings.siteTitle,
        siteBranding: savedPublicSettings.siteBranding,
        contactEmail: savedPublicSettings.contactEmail,
        preferredLanguage: savedPublicSettings.preferredLanguage || preferredLanguage,
        prefix: savedPrivateSettings.prefix || prefix,
        length: Number(savedPrivateSettings.length || length)
      }
    });
  }

  // No other private dashboard operation may proceed until the initial
  // branding and shipment-ID preferences have been persisted in Firestore.
  const currentSettings = await getSettings(env);
  if (!isInitialSetupComplete(currentSettings)) {
    throw new HttpError(403, "Complete the initial site setup before accessing the dashboard.", "setup_required");
  }

  if (parts[0] === "auth" && parts[1] === "password" && method === "POST") {
    const body = await readJson(request);
    const currentPassword = String(body.currentPassword || "");
    if (!currentPassword) throw new HttpError(400, "Enter your current password.", "validation_error");
    const verified = await signInWithPassword(env, session.user.email, currentPassword);
    if (verified.localId !== session.user.uid) throw new HttpError(401, "The current password could not be verified for this session.", "auth/invalid-credential");
    const result = await changePassword(env, verified.idToken, body.password);
    const cookie = result.refreshToken ? sessionCookie(result.refreshToken) : sessionCookie(session.refreshToken);
    return json({ success: true }, 200, { "set-cookie": cookie });
  }

  if (parts[0] === "preferences" && parts[1] === "translator" && parts.length === 2 && method === "GET") {
    return authJson(await getTranslatorPreferences(env));
  }

  if (parts[0] === "preferences" && parts[1] === "translator" && parts.length === 2 && method === "PATCH") {
    const body = await readJson(request);
    const current = await getTranslatorPreferences(env);
    const enabled = Object.hasOwn(body, "enabled") ? body.enabled : current.enabled;
    if (typeof enabled !== "boolean") throw new HttpError(400, "Choose whether the translator is enabled.", "validation_error");
    let languages = current.languages;
    if (Object.hasOwn(body, "languages")) {
      if (!Array.isArray(body.languages) || body.languages.length > TRANSLATOR_LANGUAGES.length) {
        throw new HttpError(400, "Choose valid translator languages.", "validation_error");
      }
      languages = [...new Set(body.languages.map((code) => String(code || "").trim()).filter((code) => TRANSLATOR_LANGUAGE_CODES.has(code)))];
      if (!languages.length) throw new HttpError(400, "Select at least one language.", "validation_error");
    }
    const defaultLanguage = Object.hasOwn(body, "defaultLanguage")
      ? String(body.defaultLanguage || "").trim()
      : current.defaultLanguage;
    if (!TRANSLATOR_LANGUAGE_CODES.has(defaultLanguage) || !languages.includes(defaultLanguage)) {
      throw new HttpError(400, "Choose a default language from the available languages.", "validation_error");
    }
    const stamp = now();
    const saved = await mergeDocument(env, TRANSLATOR_SETTINGS_PATH, {
      enabled,
      languages,
      defaultLanguage,
      provider: "google-translate",
      sourceLanguage: "en",
      schemaVersion: 2,
      updatedAt: stamp
    });
    return authJson(normalizeTranslatorPreferences(saved || { ...current, enabled, languages, defaultLanguage, updatedAt: stamp }));
  }

  if (parts[0] === "preferences" && method === "GET") {
    const settings = await getDocument(env, PUBLIC_SITE_SETTINGS_PATH) || {};
    const logo = await getAsset(env, "logo");
    return authJson({
      setupComplete: settings.setupComplete === true,
      siteTitle: String(settings.siteTitle || "Traacking"),
      siteBranding: String(settings.siteBranding || "Traacking"),
      siteDescription: String(settings.siteDescription || ""),
      appearanceMode: settings.appearanceMode === "light" ? "light" : "dark",
      appearanceColors: normalizeAppearanceColors(settings.appearanceColors),
      preferredLanguage: String(settings.preferredLanguage || "en"),
      contactEmail: String(settings.contactEmail || ""),
      contactPhone: String(settings.contactPhone || ""),
      scripts: String(settings.scripts || ""),
      logo
    });
  }
  if (parts[0] === "preferences" && method === "PATCH") {
    const body = await readJson(request);
    const patch = {};
    for (const key of ["siteTitle", "siteBranding", "siteDescription", "contactEmail", "contactPhone", "scripts"]) {
      if (Object.hasOwn(body, key)) patch[key] = clampString(body[key], key === "scripts" ? 20000 : 500, key);
    }
    if (Object.hasOwn(body, "appearanceMode")) {
      const appearanceMode = String(body.appearanceMode || "").trim().toLowerCase();
      if (!["dark", "light"].includes(appearanceMode)) {
        throw new HttpError(400, "Choose either light or dark appearance.", "validation_error");
      }
      patch.appearanceMode = appearanceMode;
    }
    if (Object.hasOwn(body, "appearanceColors")) {
      if (!body.appearanceColors || typeof body.appearanceColors !== "object" || Array.isArray(body.appearanceColors)) {
        throw new HttpError(400, "Choose valid website brand colors.", "validation_error");
      }
      const currentSettings = await getDocument(env, PUBLIC_SITE_SETTINGS_PATH) || {};
      const mergedColors = { ...normalizeAppearanceColors(currentSettings.appearanceColors), ...body.appearanceColors };
      for (const key of Object.keys(DEFAULT_APPEARANCE_COLORS)) {
        const value = String(mergedColors[key] || "").trim();
        if (!/^#[0-9a-fA-F]{6}$/.test(value)) {
          throw new HttpError(400, `Enter a valid HEX color for ${key}.`, "validation_error");
        }
      }
      patch.appearanceColors = normalizeAppearanceColors(mergedColors);
    }
    if (Object.hasOwn(patch, "contactEmail")) {
      if (!patch.contactEmail) throw new HttpError(400, "Contact email is required.", "validation_error");
      if (!/^\S+@\S+\.\S+$/.test(patch.contactEmail)) {
        throw new HttpError(400, "Enter a valid contact email address.", "validation_error");
      }
    }
    patch.updatedAt = now();
    const saved = await mergeDocument(env, PUBLIC_SITE_SETTINGS_PATH, patch);
    invalidatePublicSettingsCache();
    return authJson({
      setupComplete: saved?.setupComplete === true,
      siteTitle: String(saved?.siteTitle || "Traacking"),
      siteBranding: String(saved?.siteBranding || "Traacking"),
      siteDescription: String(saved?.siteDescription || ""),
      appearanceMode: saved?.appearanceMode === "light" ? "light" : "dark",
      appearanceColors: normalizeAppearanceColors(saved?.appearanceColors),
      contactEmail: String(saved?.contactEmail || ""),
      contactPhone: String(saved?.contactPhone || ""),
      scripts: String(saved?.scripts || "")
    });
  }

  // SMTP configuration remains private and is read only by the server-side
  // email transport. The browser can save settings but never receives the password.
  if (parts[0] === "private" && parts[1] === "smtp" && parts.length === 2 && method === "GET") {
    let stored;
    try {
      stored = await getDocument(env, SMTP_SETTINGS_PATH) || {};
    } catch (error) {
      console.error("SMTP settings load failed:", error?.message || error);
      throw new HttpError(500, "Could not load SMTP settings.", "smtp_settings_load_failed");
    }
    // Never return the SMTP password to the browser. The dashboard only needs
    // to know whether a credential has already been saved.
    return authJson({
      host: String(stored.host || ""),
      port: stored.port ? Number(stored.port) : "",
      username: String(stored.username || ""),
      fromEmailMode: stored.fromEmailMode === "custom" ? "custom" : "default",
      fromEmailCustom: String(stored.fromEmailCustom || ""),
      passwordConfigured: Boolean(stored.password),
      updatedAt: String(stored.updatedAt || "")
    });
  }

  if (parts[0] === "private" && parts[1] === "smtp" && parts[2] === "test" && parts.length === 3 && method === "POST") {
    // Send a real test message using the saved private SMTP configuration.
    // The recipient is the site contact email; the browser cannot choose an
    // arbitrary destination or access the SMTP credentials.
    const siteSettings = await loadPublicSiteSettings(env);
    const recipient = cleanEmail(siteSettings.contactEmail);
    if (!/^\S+@\S+\.\S+$/.test(recipient)) {
      throw new HttpError(503, "Add a site contact email in Preferences first.", "contact_email_not_configured");
    }
    const siteName = String(siteSettings.siteBranding || INITIAL_SETUP_DEFAULTS.siteBranding).trim() || INITIAL_SETUP_DEFAULTS.siteBranding;
    const testedAt = now();
    await sendConfiguredSmtpEmail({
      name: siteName,
      to: recipient,
      subject: `${siteName} SMTP test email`,
      message: buildEmailHtml({
        siteName,
        heading: "SMTP test email",
        intro: "Your saved SMTP configuration successfully sent this test message.",
        details: [`Recipient: ${recipient}`, `Time: ${testedAt}`],
        content: "You can use this SMTP configuration for website notifications."
      })
    }, { env, request });
    return authJson({ success: true, recipient, acceptedAt: testedAt });
  }

  if (parts[0] === "private" && parts[1] === "smtp" && parts.length === 2 && method === "PATCH") {
    const body = await readJson(request);
    let current;
    try {
      current = await getDocument(env, SMTP_SETTINGS_PATH) || {};
    } catch (error) {
      console.error("SMTP settings read before save failed:", error?.message || error);
      throw new HttpError(500, "Could not save SMTP settings. Try again.", "smtp_settings_save_failed");
    }
    const host = String(body.host ?? current.host ?? "").trim();
    const port = Number(body.port ?? current.port);
    const username = String(body.username ?? current.username ?? "").trim();
    const fromEmailMode = String(body.fromEmailMode ?? current.fromEmailMode ?? "default").trim().toLowerCase();
    const fromEmailCustom = cleanEmail(body.fromEmailCustom ?? current.fromEmailCustom ?? "");
    const submittedPassword = Object.hasOwn(body, "password") ? String(body.password || "") : "";
    const password = submittedPassword || String(current.password || "");
    const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

    if (!host || host.length > 253 || /[\s/?#]/.test(host)) {
      throw new HttpError(400, "Enter a valid SMTP host.", "smtp_host_invalid");
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new HttpError(400, "Enter a valid SMTP port.", "smtp_port_invalid");
    }
    if (port === 25) {
      throw new HttpError(400, "Use SMTP port 465 or 587.", "smtp_port_unsupported");
    }
    if (!username || username.length > 320) {
      throw new HttpError(400, "Enter your SMTP username.", "smtp_username_missing");
    }
    if (!password || password.length > 4096) {
      throw new HttpError(400, "Enter your SMTP password.", "smtp_password_missing");
    }
    if (!["default", "custom"].includes(fromEmailMode)) {
      throw new HttpError(400, "Choose a sender email option.", "smtp_sender_mode_invalid");
    }
    if (fromEmailMode === "custom" && (!validEmail(fromEmailCustom) || fromEmailCustom.length > 254)) {
      throw new HttpError(400, "Enter a valid sender email.", "smtp_sender_email_invalid");
    }
    const defaultEmail = cleanEmail(currentSettings.contactEmail);
    if (fromEmailMode === "default" && !validEmail(defaultEmail)) {
      throw new HttpError(400, "Add a site contact email or choose a custom address.", "default_email_not_configured");
    }

    const stamp = now();
    let saved;
    try {
      saved = await mergeDocument(env, SMTP_SETTINGS_PATH, {
      host,
      port,
      username,
      password,
      fromEmailMode,
      fromEmailCustom: fromEmailMode === "custom" ? fromEmailCustom : "",
      updatedAt: stamp
      });
      // Remove obsolete Reply-To preferences left by older versions. These
      // fields are no longer read, returned, or written by the SMTP settings API.
      try {
        const legacyFieldMask = new URLSearchParams();
        legacyFieldMask.append("updateMask.fieldPaths", "replyToEmailMode");
        legacyFieldMask.append("updateMask.fieldPaths", "replyToEmailCustom");
        await firestoreRequest(env, SMTP_SETTINGS_PATH, {
          method: "PATCH",
          query: legacyFieldMask,
          body: { fields: {} }
        });
      } catch (cleanupError) {
        console.warn("Legacy SMTP Reply-To settings could not be cleared:", cleanupError?.message || cleanupError);
      }
    } catch (error) {
      console.error("SMTP settings save failed:", error?.message || error);
      throw new HttpError(500, "Could not save SMTP settings. Try again.", "smtp_settings_save_failed");
    }
    return authJson({
      success: true,
      host: String(saved?.host || host),
      port: Number(saved?.port || port),
      username: String(saved?.username || username),
      fromEmailMode,
      fromEmailCustom: fromEmailMode === "custom" ? fromEmailCustom : "",
      passwordConfigured: true,
      updatedAt: stamp
    });
  }

  if (parts[0] === "private" && parts[1] === "settings" && method === "GET") {
    const settings = await getSettings(env);
    return authJson({ prefix: settings.prefix || "LS", length: Number(settings.length || 5) });
  }
  if (parts[0] === "private" && parts[1] === "settings" && method === "PATCH") {
    const body = await readJson(request);
    const patch = {};
    if (Object.hasOwn(body, "prefix")) {
      const prefix = String(body.prefix || "").trim().toUpperCase();
      if (!/^[A-Z]{1,3}$/.test(prefix)) throw new HttpError(400, "Prefix must contain one to three letters.", "validation_error");
      patch.prefix = prefix;
    }
    if (Object.hasOwn(body, "length")) {
      const length = Number(body.length);
      if (!Number.isInteger(length) || !Object.hasOwn(SHIPMENT_ID_LETTER_COUNTS, length)) throw new HttpError(400, "Shipment ID length must be between 5 and 10.", "validation_error");
      patch.length = length;
    }
    patch.updatedAt = now();
    await mergeDocument(env, SETTINGS_PATH, patch);
    const settings = await getDocument(env, SETTINGS_PATH);
    return authJson({ prefix: settings.prefix, length: settings.length });
  }

  if (parts[0] === "site-assets" && method === "GET") {
    const keys = String(url.searchParams.get("keys") || "").split(",").map((item) => item.trim()).filter(Boolean);
    return authJson(await loadAssets(env, keys));
  }
  if (parts[0] === "site-assets" && parts[1] && method === "PUT") {
    const body = await readJson(request);
    const saved = await saveAsset(env, parts[1], body.dataUrl);
    invalidatePublicAssetCache(parts[1]);
    return authJson(saved);
  }
  if (parts[0] === "site-assets" && parts[1] && method === "DELETE") {
    if (!ASSET_KEYS.has(parts[1])) throw new HttpError(400, "Unsupported site asset.", "invalid_asset_key");
    await deleteDocument(env, idPath("siteAssets", parts[1]));
    invalidatePublicAssetCache(parts[1]);
    return authJson({ success: true });
  }

  if (parts[0] === "shipments" && parts.length === 1 && method === "GET") {
    return authJson(await pageRecords(env, "shipments", { archived: false, cursor: url.searchParams.get("cursor") }));
  }
  if (parts[0] === "shipments" && parts.length === 1 && method === "POST") {
    const shipmentBody = await readJson(request);
    const created = await createShipment(env, shipmentBody);
    return authJson(created, 201);
  }
  if (parts[0] === "shipments" && parts[1] && parts.length === 2 && method === "GET") {
    return authJson(await getShipmentWithRelations(env, parts[1], { includePrivate: true }));
  }
  if (parts[0] === "shipments" && parts[1] && parts[2] === "contact" && method === "GET") {
    return authJson(await getDocument(env, `private/contactInfo/shipments/${encodeURIComponent(parts[1])}`) || { shipmentId: parts[1], email: "", phone: "" });
  }
  if (parts[0] === "shipments" && parts[1] && parts[2] === "location" && method === "POST") {
    const body = await readJson(request);
    const shipment = await getDocument(env, idPath("shipments", parts[1]));
    if (!shipment || shipment.isArchived) throw new HttpError(404, "Shipment not found.", "shipment_not_found");
    validateLocationCoordinate(body, "Current location");
    const location = { ...body, updatedAt: now() };
    delete location.id;
    const nextStatus = body.status ? String(body.status) : getShipmentCurrentStatus(shipment);
    const updatedAutomation = body.status
      ? reconcileLiveRouteForStatus(shipment, nextStatus)
      : null;
    await mergeDocument(env, idPath("shipments", parts[1]), {
      currentLocation: location,
      ...(body.status ? { status: nextStatus } : {}),
      ...(updatedAutomation ? { locationAutomation: updatedAutomation } : {}),
      updatedAt: now()
    });
    await setDocument(env, `shipments/${encodeURIComponent(parts[1])}/locationHistory/${randomId("LOC-")}`, {
      ...location,
      timestamp: location.updatedAt
    }, { createOnly: true });
    return authJson({
      location,
      locationAutomation: updatedAutomation || shipment.locationAutomation || null
    });
  }
  if (parts[0] === "shipments" && parts[1] && parts[2] === "live-route" && parts[3] === "stop" && method === "POST") {
    const shipmentPath = idPath("shipments", parts[1]);
    const shipment = await getDocument(env, shipmentPath);
    if (!shipment || shipment.isArchived) throw new HttpError(404, "Shipment not found.", "shipment_not_found");

    const body = await readJson(request);
    const automation = shipment.locationAutomation || {};
    let routeId = clampString(body.routeId || automation.routeId || "", 80, "Live-route ID");
    if (!routeId && automation.enabled) {
      // Older live routes may predate route IDs. Assign one once so stop
      // requests and their history checkpoints remain idempotent.
      routeId = randomId("LR-");
      automation.routeId = routeId;
      await mergeDocument(env, shipmentPath, { locationAutomation: automation, updatedAt: now() });
    }
    if (!routeId) throw new HttpError(400, "A live-route ID is required to stop the route.", "validation_error");

    // A stop request can arrive after the timer naturally completed. In that
    // case, never overwrite the endpoint with an earlier client-side position.
    if (shipment.completedRouteId === routeId && !automation.enabled && shipment.currentLocation) {
      const historyEntry = await getDocument(env, `shipments/${encodeURIComponent(parts[1])}/locationHistory/${encodeURIComponent(`LIVE-${routeId}`)}`);
      return authJson({
        currentLocation: shipment.currentLocation,
        locationAutomation: automation,
        historyEntry,
        outcome: "completed",
        alreadyCompleted: true
      });
    }

    // Make retries idempotent after a successful manual stop.
    if (automation.stoppedRouteId === routeId && !automation.enabled && shipment.currentLocation) {
      const historyEntry = await getDocument(env, `shipments/${encodeURIComponent(parts[1])}/locationHistory/${encodeURIComponent(`LIVE-STOP-${routeId}`)}`);
      return authJson({
        currentLocation: shipment.currentLocation,
        locationAutomation: automation,
        historyEntry,
        outcome: "stopped",
        alreadyStopped: true
      });
    }

    if (!automation.enabled || String(automation.routeId || "") !== routeId) {
      throw new HttpError(409, "The live route has changed or is no longer active.", "live_route_changed");
    }

    const durationSeconds = Math.max(1, Number(automation.durationSeconds) || 1);
    let elapsedSeconds = Math.max(0, Number(automation.elapsedSeconds) || 0);
    if (automation.lastResumedAt) {
      const resumedAt = Date.parse(automation.lastResumedAt);
      if (!Number.isFinite(resumedAt)) throw new HttpError(409, "The live-route timer is invalid.", "invalid_live_route");
      elapsedSeconds += Math.max(0, (Date.now() - resumedAt) / 1000);
    }
    elapsedSeconds = Math.min(durationSeconds, elapsedSeconds);

    const hasReachedEndpoint = elapsedSeconds + 2 >= durationSeconds;
    const currentStatus = getShipmentCurrentStatus(shipment) || "In Transit";
    let location;
    let historyPath;
    let source;
    let nextStatus = currentStatus;

    if (hasReachedEndpoint) {
      validateLocationCoordinate(automation.endpoint, "Live-route endpoint");
      nextStatus = clampString(automation.endStatus || "Delivered", 80, "Endpoint status");
      location = {
        latitude: Number(automation.endpoint.latitude),
        longitude: Number(automation.endpoint.longitude),
        city: String(automation.endpoint.city || ""),
        state: String(automation.endpoint.state || ""),
        address: "",
        status: nextStatus,
        updatedAt: now()
      };
      historyPath = `shipments/${encodeURIComponent(parts[1])}/locationHistory/${encodeURIComponent(`LIVE-${routeId}`)}`;
      source = "live-route";
    } else {
      const requestedLocation = body.currentLocation || {};
      validateLocationCoordinate(requestedLocation, "Stopped live-route location");
      location = {
        latitude: Number(requestedLocation.latitude),
        longitude: Number(requestedLocation.longitude),
        city: clampString(requestedLocation.city || "", 160, "City"),
        state: clampString(requestedLocation.state || "", 160, "State"),
        address: clampString(requestedLocation.address || "", 500, "Address"),
        status: currentStatus,
        updatedAt: now()
      };
      historyPath = `shipments/${encodeURIComponent(parts[1])}/locationHistory/${encodeURIComponent(`LIVE-STOP-${routeId}`)}`;
      source = "live-route-stop";
    }

    let historyEntry = await getDocument(env, historyPath);
    if (!historyEntry) {
      try {
        historyEntry = await setDocument(env, historyPath, {
          ...location,
          timestamp: location.updatedAt,
          source,
          routeId
        }, { createOnly: true });
      } catch (error) {
        if (error?.code !== "already_exists") throw error;
        historyEntry = await getDocument(env, historyPath);
      }
    }

    const savedAt = historyEntry?.updatedAt || historyEntry?.timestamp || location.updatedAt;
    const savedLocation = {
      latitude: Number(historyEntry?.latitude ?? location.latitude),
      longitude: Number(historyEntry?.longitude ?? location.longitude),
      city: String(historyEntry?.city ?? location.city ?? ""),
      state: String(historyEntry?.state ?? location.state ?? ""),
      address: String(historyEntry?.address ?? location.address ?? ""),
      status: nextStatus,
      updatedAt: savedAt
    };
    const stoppedAutomation = {
      ...automation,
      enabled: false,
      endpoint: null,
      endRouteRatio: null,
      elapsedSeconds: hasReachedEndpoint ? durationSeconds : elapsedSeconds,
      lastResumedAt: null,
      ...(hasReachedEndpoint
        ? { completedAt: savedAt }
        : { stoppedAt: savedAt, stoppedRouteId: routeId })
    };

    await mergeDocument(env, shipmentPath, {
      currentLocation: savedLocation,
      status: nextStatus,
      locationAutomation: stoppedAutomation,
      ...(hasReachedEndpoint ? { completedRouteId: routeId } : {}),
      updatedAt: savedAt
    });

    return authJson({
      currentLocation: savedLocation,
      locationAutomation: stoppedAutomation,
      historyEntry,
      outcome: hasReachedEndpoint ? "completed" : "stopped",
      alreadyCompleted: false,
      alreadyStopped: false
    });
  }

  if (parts[0] === "shipments" && parts[1] && parts[2] === "live-route" && parts[3] === "complete" && method === "POST") {
    const shipmentPath = idPath("shipments", parts[1]);
    const shipment = await getDocument(env, shipmentPath);
    if (!shipment || shipment.isArchived) throw new HttpError(404, "Shipment not found.", "shipment_not_found");
    const body = await readJson(request);
    const automation = shipment.locationAutomation || {};
    let routeId = String(body.routeId || automation.routeId || "");
    if (!routeId && automation.enabled) {
      // Legacy routes receive a stable ID persisted before completion writes.
      routeId = randomId("LR-");
      automation.routeId = routeId;
      await mergeDocument(env, shipmentPath, { locationAutomation: automation, updatedAt: now() });
    }
    if (!routeId) throw new HttpError(409, "There is no active live route to complete.", "live_route_not_active");

    const historyId = `LIVE-${routeId}`;
    const historyPath = `shipments/${encodeURIComponent(parts[1])}/locationHistory/${encodeURIComponent(historyId)}`;
    if (shipment.completedRouteId === routeId && !automation.enabled && shipment.currentLocation) {
      const historyEntry = await getDocument(env, historyPath);
      return authJson({ currentLocation: shipment.currentLocation, locationAutomation: automation, historyEntry, alreadyCompleted: true });
    }
    if (!isInTransitShipmentStatus(getShipmentCurrentStatus(shipment))) {
      throw new HttpError(409, "The live route cannot complete unless the shipment status is In Transit.", "live_route_requires_in_transit");
    }
    if (!automation.enabled || String(automation.routeId || "") !== routeId) {
      throw new HttpError(409, "The live route has changed or is no longer active.", "live_route_changed");
    }
    validateLocationCoordinate(automation.endpoint, "Live-route endpoint");
    const durationSeconds = Math.max(1, Number(automation.durationSeconds) || 1);
    let elapsedSeconds = Math.max(0, Number(automation.elapsedSeconds) || 0);
    if (automation.lastResumedAt) {
      const resumedAt = Date.parse(automation.lastResumedAt);
      if (!Number.isFinite(resumedAt)) throw new HttpError(409, "The live-route timer is invalid.", "invalid_live_route");
      elapsedSeconds += Math.max(0, (Date.now() - resumedAt) / 1000);
    }
    if (elapsedSeconds + 2 < durationSeconds) {
      throw new HttpError(409, "The live route has not reached its endpoint yet.", "live_route_not_complete");
    }
    const endpointStatus = clampString(automation.endStatus || "Delivered", 80, "Endpoint status");
    const proposedCompletionTime = now();
    const location = {
      latitude: Number(automation.endpoint.latitude),
      longitude: Number(automation.endpoint.longitude),
      city: String(automation.endpoint.city || ""),
      state: String(automation.endpoint.state || ""),
      address: "",
      status: endpointStatus,
      updatedAt: proposedCompletionTime
    };
    let historyEntry = await getDocument(env, historyPath);
    if (!historyEntry) {
      try {
        historyEntry = await setDocument(env, historyPath, {
          ...location,
          timestamp: proposedCompletionTime,
          source: "live-route",
          routeId
        }, { createOnly: true });
      } catch (error) {
        if (error?.code !== "already_exists") throw error;
        historyEntry = await getDocument(env, historyPath);
      }
    }
    const completedAt = historyEntry?.updatedAt || historyEntry?.timestamp || proposedCompletionTime;
    const finalLocation = historyEntry ? {
      latitude: Number(historyEntry.latitude),
      longitude: Number(historyEntry.longitude),
      city: String(historyEntry.city || ""),
      state: String(historyEntry.state || ""),
      address: String(historyEntry.address || ""),
      status: endpointStatus,
      updatedAt: completedAt
    } : location;
    const completedAutomation = {
      ...automation,
      enabled: false,
      endpoint: null,
      endRouteRatio: null,
      elapsedSeconds: durationSeconds,
      lastResumedAt: null,
      completedAt
    };
    await mergeDocument(env, shipmentPath, {
      currentLocation: finalLocation,
      status: endpointStatus,
      locationAutomation: completedAutomation,
      completedRouteId: routeId,
      updatedAt: completedAt
    });
    return authJson({ currentLocation: finalLocation, locationAutomation: completedAutomation, historyEntry, alreadyCompleted: false });
  }
  if (parts[0] === "shipments" && parts[1] && parts[2] === "live-route" && method === "PATCH") {
    const body = validateLocationAutomation(await readJson(request));
    const shipmentPath = idPath("shipments", parts[1]);
    const shipment = await getDocument(env, shipmentPath);
    if (!shipment || shipment.isArchived) throw new HttpError(404, "Shipment not found.", "shipment_not_found");
    const isInTransit = isInTransitShipmentStatus(getShipmentCurrentStatus(shipment));
    const pauseOnlyUpdate = !isInTransit
      && isPauseOnlyLiveRouteUpdate(shipment.locationAutomation || {}, body);
    if (body.enabled && !isInTransit && !pauseOnlyUpdate) {
      throw new HttpError(409, "Live routes can only be enabled or edited when the shipment status is In Transit.", "live_route_requires_in_transit");
    }
    await mergeDocument(env, shipmentPath, { locationAutomation: body, updatedAt: now() });
    return authJson(body);
  }
  if (parts[0] === "shipments" && parts[1] && parts.length === 2 && method === "PATCH") {
    const shipmentBody = await readJson(request);
    const updated = await updateShipment(env, parts[1], shipmentBody);
    return authJson(updated);
  }
  if (parts[0] === "shipments" && parts[1] && parts.length === 2 && method === "DELETE") {
    const snapshot = await deleteRecord(env, { tabName: "Dashboard", record: { id: parts[1] } });
    return authJson({ success: Boolean(snapshot), snapshots: snapshot ? [snapshot] : [] });
  }
  if (parts[0] === "shipments" && parts[1] && parts[2] === "notification" && method === "POST") {
    const body = await readJson(request);
    const action = body.action === "status" ? "status" : "message";
    const shipment = await getShipmentWithRelations(env, parts[1], { includePrivate: true });
    const recipient = cleanEmail(shipment.contact?.email);
    if (!/^\S+@\S+\.\S+$/.test(recipient)) {
      throw new HttpError(400, "This shipment does not have a valid recipient email address.", "recipient_email_missing");
    }
    const trackingId = String(shipment.id || parts[1]);
    await sendCustomerNotification({
      customer: recipient,
      intro: `Hello ${String(shipment.data.receiver?.name || "there")}, your shipment has been updated.`,
      details: [
        `Tracking ID: ${trackingId}`,
        `Status: ${String(shipment.data.status || "Processing")}`,
        `Delivery type: ${String(shipment.data.deliveryType || "Standard")}`
      ],
      content: `Track your shipment: ${new URL("/track-trace/", request.url).href}`
    }, request, env);
    return authJson({ success: true, ...(action === "message" ? { messageSentAt: now() } : {}) });
  }

  if (parts[0] === "testimonials" && parts.length === 1 && method === "GET") {
    return authJson(await pageRecords(env, "testimonials", { archived: false, cursor: url.searchParams.get("cursor") }));
  }
  if (parts[0] === "testimonials" && parts.length === 1 && method === "POST") {
    const body = await readJson(request);
    const id = randomId("TM-");
    const stamp = now();
    const record = {
      id,
      type: "testimonial",
      name: clampString(body.name, 120, "Name"),
      company: clampString(body.company, 160, "Company"),
      quote: clampString(body.quote, 2000, "Quote"),
      isArchived: false,
      archivedAt: null,
      createdAt: stamp,
      updatedAt: stamp
    };
    if (!record.name || !record.company || !record.quote) throw new HttpError(400, "Name, company and testimonial are required.", "validation_error");
    await setDocument(env, idPath("testimonials", id), record, { createOnly: true });
    return authJson(record, 201);
  }
  if (parts[0] === "testimonials" && parts[1] && method === "GET") {
    const item = await getDocument(env, idPath("testimonials", parts[1]));
    if (!item) throw new HttpError(404, "Testimonial not found.", "testimonial_not_found");
    return authJson({ id: item.id, data: item });
  }
  if (parts[0] === "testimonials" && parts[1] && method === "PATCH") {
    const body = await readJson(request);
    const existing = await getDocument(env, idPath("testimonials", parts[1]));
    if (!existing) throw new HttpError(404, "Testimonial not found.", "testimonial_not_found");
    const patch = {};
    for (const key of ["name", "company", "quote"]) if (Object.hasOwn(body, key)) patch[key] = clampString(body[key], key === "quote" ? 2000 : 160, key);
    patch.updatedAt = now();
    const updated = { ...existing, ...patch };
    if (!updated.name || !updated.company || !updated.quote) throw new HttpError(400, "Name, company and testimonial are required.", "validation_error");
    await mergeDocument(env, idPath("testimonials", parts[1]), patch);
    const saved = await getDocument(env, idPath("testimonials", parts[1]));
    return authJson(saved);
  }

  if (parts[0] === "archives" && method === "GET") {
    return authJson(await pageArchives(env, url.searchParams.get("cursor")));
  }

  if (parts[0] === "records" && parts[1] && method === "POST") {
    const body = await readJson(request);
    if (parts[1] === "archive" || parts[1] === "unarchive") {
      await actionRecords(env, body.entries || [], parts[1]);
      return authJson({ success: true });
    }
    if (parts[1] === "delete" || parts[1] === "delete-archived") {
      const snapshots = await actionRecords(env, body.entries || [], parts[1] === "delete" ? "delete" : "deleteArchived");
      return authJson({ success: true, snapshots });
    }
    if (parts[1] === "restore" || parts[1] === "restore-archived") {
      await restoreRecords(env, body.entries || [], body.snapshots || [], parts[1] === "restore-archived");
      return authJson({ success: true });
    }
  }

  throw new HttpError(404, "API endpoint not found.", "endpoint_not_found");
}

const PUBLIC_ERROR_MESSAGES = {
  "validation_error": "Check the required fields.",
  "invalid_json": "Check the submitted information.",
  "payload_too_large": "The file or request is too large.",
  "auth/invalid-credential": "Email or password is incorrect.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/too-many-requests": "Too many attempts. Try later.",
  "auth/unauthenticated": "Sign in to continue.",
  "auth/session-expired": "Session expired. Sign in again.",
  "auth/requires-recent-login": "Sign in again to continue.",
  "weak_password": "Use at least 6 characters.",
  "csrf_rejected": "Refresh the page and try again.",
  "setup_required": "Complete site setup first.",
  "firebase_not_configured": "Service is temporarily unavailable.",
  "invalid_service_account": "Service is temporarily unavailable.",
  "firebase_project_mismatch": "Service is temporarily unavailable.",
  "firebase_admin_auth_failed": "Service is temporarily unavailable.",
  "firestore_error": "Could not save your changes. Try again.",
  "email_recipient_missing": "Email recipient is missing.",
  "email_recipient_ambiguous": "Choose one email recipient.",
  "email_delivery_failed": "Email failed. Check your SMTP settings.",
  "smtp_not_configured": "Add your SMTP details first.",
  "contact_email_not_configured": "Add a site contact email in Preferences.",
  "smtp_sender_not_configured": "Check your sender email.",
  "smtp_port_unsupported": "Use SMTP port 465 or 587.",
  "smtp_host_invalid": "Enter a valid SMTP host.",
  "smtp_port_invalid": "Enter a valid SMTP port.",
  "smtp_username_missing": "Enter your SMTP username.",
  "smtp_password_missing": "Enter your SMTP password.",
  "smtp_sender_mode_invalid": "Choose a sender email option.",
  "smtp_sender_email_invalid": "Enter a valid sender email.",
  "default_email_not_configured": "Add a site contact email or choose a custom address.",
  "smtp_connection_failed": "Could not reach your mail server.",
  "smtp_auth_failed": "Check your SMTP username and password.",
  "smtp_tls_failed": "Check your SMTP port and security settings.",
  "smtp_settings_load_failed": "Could not load SMTP settings.",
  "smtp_settings_save_failed": "Could not save SMTP settings. Try again.",
  "recipient_email_missing": "Customer email is missing.",
  "ambiguous_tracking_id": "This tracking ID is not unique.",
  "shipment_not_found": "Shipment not found.",
  "shipment_id_unavailable": "Could not create a tracking ID.",
  "invalid_shipment_prefix": "Set a valid tracking prefix.",
  "invalid_shipment_length": "Tracking ID length must be 5–10.",
  "too_many_images": "Use up to 3 images.",
  "invalid_images": "Choose valid shipment images.",
  "invalid_asset_key": "Choose a valid site asset.",
  "invalid_live_route": "Check the live route details.",
  "live_route_changed": "Route changed. Refresh and try again.",
  "live_route_not_active": "Live route is not active.",
  "live_route_not_complete": "The route is not complete yet.",
  "live_route_requires_in_transit": "Set the shipment to In Transit first.",
  "invalid_archive_record": "Invalid archive item.",
  "invalid_archive_snapshot": "Archive item is incomplete.",
  "archive_not_found": "Archive item not found.",
  "archive_copy_incomplete": "Could not archive this item.",
  "archive_cleanup_pending": "Archived. Cleanup is pending.",
  "archive_restore_incomplete": "Could not restore this item.",
  "record_not_found": "Record not found.",
  "testimonial_not_found": "Testimonial not found.",
  "endpoint_not_found": "Page not found.",
  "not_found": "Item not found.",
  "already_exists": "This item already exists.",
  "image_too_large": "Image is too large.",
  "invalid_image": "Choose a valid image.",
  "invalid_document_path": "Invalid record.",
  "already_exists": "This item already exists."
};

function getPublicErrorMessage(error, status) {
  const code = String(error?.code || "");
  if (PUBLIC_ERROR_MESSAGES[code]) return PUBLIC_ERROR_MESSAGES[code];
  if (status >= 500) return "Something went wrong. Try again.";
  const message = String(error?.message || "").trim();
  if (message && message.length <= 72 && !/(firebase|firestore|exception|stack|internal server)/i.test(message)) return message;
  return "Request failed. Check the information and try again.";
}

export async function onRequest({ request, env }) {
  try {
    return await route(request, env);
  } catch (error) {
    const status = Number(error?.status) || 500;
    if (status >= 500) console.error("Traacking API error:", error);
    return json({
      error: getPublicErrorMessage(error, status),
      code: error?.code || "internal_error"
    }, status);
  }
}
