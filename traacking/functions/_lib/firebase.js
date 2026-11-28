const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const FIRESTORE_ROOT = "https://firestore.googleapis.com/v1/projects";
const MAX_BASE64_BYTES = 200 * 1024;
let cachedAdminToken = null;
let cachedAdminTokenExpiresAt = 0;

export class HttpError extends Error {
  constructor(status, message, code = "request_failed", details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}

export async function readJson(request) {
  const maxBytes = 8 * 1024 * 1024;
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > maxBytes) throw new HttpError(413, "Request body is too large.", "payload_too_large");
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) throw new HttpError(413, "Request body is too large.", "payload_too_large");
  try { return JSON.parse(text); }
  catch { throw new HttpError(400, "Invalid JSON request body.", "invalid_json"); }
}

export function getConfig(env) {
  if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_API_KEY) {
    throw new HttpError(503, "Firebase is not configured. Add FIREBASE_SERVICE_ACCOUNT and FIREBASE_API_KEY to Cloudflare.", "firebase_not_configured");
  }
  let serviceAccount;
  try {
    serviceAccount = typeof env.FIREBASE_SERVICE_ACCOUNT === "string"
      ? JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)
      : env.FIREBASE_SERVICE_ACCOUNT;
  } catch {
    throw new HttpError(503, "FIREBASE_SERVICE_ACCOUNT must contain valid service-account JSON.", "invalid_service_account");
  }
  if (!serviceAccount?.project_id || !serviceAccount?.client_email || !serviceAccount?.private_key) {
    throw new HttpError(503, "FIREBASE_SERVICE_ACCOUNT is missing project_id, client_email or private_key.", "invalid_service_account");
  }

  // The service-account JSON already identifies its Firebase project.
  // Read the ID from that server-side credential; no separate runtime
  // project-ID variable is needed.
  const projectId = String(serviceAccount.project_id || "").trim();
  if (!projectId) {
    throw new HttpError(503, "FIREBASE_SERVICE_ACCOUNT is missing project_id, client_email or private_key.", "invalid_service_account");
  }

  return { serviceAccount, projectId, apiKey: String(env.FIREBASE_API_KEY) };
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const toBase64Url = (bytes) => {
  let binary = "";
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let index = 0; index < data.length; index += 0x8000) {
    binary += String.fromCharCode(...data.subarray(index, index + 0x8000));
  }
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
};
const fromBase64 = (value) => {
  const normalized = String(value).replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
};
const pemBytes = (pem) => {
  const clean = String(pem).replace(/\\n/g, "\n").replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s+/g, "");
  return fromBase64(clean);
};

async function createServiceAssertion(serviceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url(encoder.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const claims = toBase64Url(encoder.encode(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: GOOGLE_TOKEN_URL,
    iat: now,
    exp: now + 3600
  })));
  const unsigned = `${header}.${claims}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemBytes(serviceAccount.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, encoder.encode(unsigned));
  return `${unsigned}.${toBase64Url(signature)}`;
}

export async function getAdminAccessToken(env) {
  const { serviceAccount } = getConfig(env);
  if (cachedAdminToken && cachedAdminTokenExpiresAt > Date.now() + 60_000) return cachedAdminToken;
  const assertion = await createServiceAssertion(serviceAccount);
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.access_token) {
    throw new HttpError(502, "Unable to authorize the Firebase service account. Check its key and IAM permissions.", "firebase_admin_auth_failed", result.error_description || result.error || null);
  }
  cachedAdminToken = result.access_token;
  cachedAdminTokenExpiresAt = Date.now() + Math.max(60, Number(result.expires_in || 3600) - 60) * 1000;
  return cachedAdminToken;
}

export async function firestoreRequest(env, path, options = {}) {
  const { projectId } = getConfig(env);
  const token = await getAdminAccessToken(env);
  const documentsRoot = `${FIRESTORE_ROOT}/${encodeURIComponent(projectId)}/databases/(default)/documents`;
  // Firestore collection queries use the documents:runQuery RPC rather than
  // a collection/document path. Keep that endpoint explicit while preserving
  // the existing path behavior for every normal document request.
  const requestPath = String(path || "");
  const url = new URL(requestPath.startsWith(":")
    ? `${documentsRoot}${requestPath}`
    : `${documentsRoot}/${requestPath.replace(/^\/+/, "")}`);
  if (options.query instanceof URLSearchParams) {
    options.query.forEach((value, key) => url.searchParams.append(key, value));
  } else if (options.query) {
    Object.entries(options.query).forEach(([key, value]) => {
      if (Array.isArray(value)) value.forEach((item) => url.searchParams.append(key, String(item)));
      else if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
    });
  }
  const response = await fetch(url, {
    method: options.method || "GET",
    headers: {
      authorization: `Bearer ${token}`,
      ...(options.body !== undefined ? { "content-type": "application/json" } : {})
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 404 && options.allowMissing) return null;
    const message = payload?.error?.message || "Firestore request failed.";
    if (response.status === 404) throw new HttpError(404, message, "not_found");
    if (response.status === 409 || /already exists/i.test(message)) throw new HttpError(409, message, "already_exists");
    throw new HttpError(response.status >= 400 && response.status < 500 ? response.status : 502, message, "firestore_error");
  }
  return payload;
}

function encodeValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeValue) } };
  if (typeof value === "object") return { mapValue: { fields: encodeFields(value) } };
  return { stringValue: String(value) };
}

function encodeFields(value) {
  return Object.fromEntries(Object.entries(value || {}).filter(([, item]) => item !== undefined).map(([key, item]) => [key, encodeValue(item)]));
}

function decodeValue(value = {}) {
  if (Object.hasOwn(value, "stringValue")) return value.stringValue;
  if (Object.hasOwn(value, "integerValue")) return Number(value.integerValue);
  if (Object.hasOwn(value, "doubleValue")) return Number(value.doubleValue);
  if (Object.hasOwn(value, "booleanValue")) return Boolean(value.booleanValue);
  if (Object.hasOwn(value, "nullValue")) return null;
  if (Object.hasOwn(value, "timestampValue")) return value.timestampValue;
  if (Object.hasOwn(value, "referenceValue")) return value.referenceValue;
  if (value.arrayValue) return (value.arrayValue.values || []).map(decodeValue);
  if (value.mapValue) return decodeFields(value.mapValue.fields || {});
  return null;
}

function decodeFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)]));
}

export function decodeDocument(document) {
  if (!document) return null;
  const id = String(document.name || "").split("/").pop();
  return { id, ...decodeFields(document.fields || {}) };
}

export async function getDocument(env, path) {
  const result = await firestoreRequest(env, path, { allowMissing: true });
  return result ? decodeDocument(result) : null;
}

export async function setDocument(env, path, data, { createOnly = false } = {}) {
  const parts = path.split("/").filter(Boolean);
  if (parts.length < 2 || parts.length % 2 !== 0) throw new HttpError(400, "Invalid Firestore document path.", "invalid_document_path");
  const id = parts.at(-1);
  const collectionPath = parts.slice(0, -1).join("/");
  const fields = encodeFields(data);
  if (createOnly) {
    const response = await firestoreRequest(env, collectionPath, {
      method: "POST",
      query: { documentId: id },
      body: { fields }
    });
    return decodeDocument(response);
  }

  const existing = await getDocument(env, path);
  if (!existing) {
    try {
      const response = await firestoreRequest(env, collectionPath, {
        method: "POST",
        query: { documentId: id },
        body: { fields }
      });
      return decodeDocument(response);
    } catch (error) {
      if (error.code !== "already_exists") throw error;
    }
  }
  const urlPath = path;
  const query = new URLSearchParams();
  Object.keys(fields).forEach((field) => query.append("updateMask.fieldPaths", field));
  const response = await firestoreRequest(env, `${urlPath}?${query.toString()}`, {
    method: "PATCH",
    body: { fields }
  });
  return decodeDocument(response);
}

export async function mergeDocument(env, path, patch) {
  const existing = await getDocument(env, path) || {};
  const merged = { ...existing, ...patch, id: undefined };
  return setDocument(env, path, merged);
}

export async function deleteDocument(env, path) {
  return firestoreRequest(env, path, { method: "DELETE", allowMissing: true });
}

export async function listDocuments(env, collectionPath, limit = 1000) {
  const output = [];
  let pageToken = "";
  for (let page = 0; page < 10 && output.length < limit; page += 1) {
    const response = await firestoreRequest(env, collectionPath, {
      query: { pageSize: Math.min(1000, limit - output.length), pageToken }
    });
    output.push(...(response.documents || []).map(decodeDocument));
    pageToken = response.nextPageToken || "";
    if (!pageToken) break;
  }
  return output;
}

export async function listDocumentFields(env, collectionPath, fieldPaths = [], limit = 1000) {
  const query = new URLSearchParams({ pageSize: String(Math.min(1000, Math.max(1, limit))) });
  fieldPaths.filter(Boolean).forEach((fieldPath) => query.append("mask.fieldPaths", String(fieldPath)));
  const response = await firestoreRequest(env, collectionPath, { query });
  return (response.documents || []).map(decodeDocument);
}

export async function deleteCollectionDocuments(env, collectionPath) {
  const documents = await listDocuments(env, collectionPath, 5000);
  for (const document of documents) await deleteDocument(env, `${collectionPath}/${document.id}`);
  return documents;
}

export function assertImageDataUrl(dataUrl) {
  const value = String(dataUrl || "");
  const match = /^data:(image\/(?:webp|jpeg|png|gif|svg\+xml));base64,([A-Za-z0-9+/]+={0,2})$/i.exec(value);
  if (!match) throw new HttpError(400, "Images must be valid Base64-encoded WebP, JPEG, PNG, GIF or SVG data URLs.", "invalid_image");
  const base64Data = match[2];
  const byteLength = Math.floor((base64Data.length * 3) / 4) - (base64Data.endsWith("==") ? 2 : base64Data.endsWith("=") ? 1 : 0);
  if (value.length > MAX_BASE64_BYTES || byteLength > MAX_BASE64_BYTES || base64Data.length > MAX_BASE64_BYTES) {
    throw new HttpError(413, "Each converted image data URL must be no larger than 200 KB.", "image_too_large");
  }
  return { mimeType: match[1].toLowerCase(), base64Data };
}

export function imageDocumentToDataUrl(document) {
  return document?.base64Data ? `data:${document.mimeType || "image/webp"};base64,${document.base64Data}` : "";
}

export const timestampNow = () => new Date().toISOString();
export const randomId = (prefix = "") => `${prefix}${crypto.randomUUID().replace(/-/g, "").slice(0, 20).toUpperCase()}`;
export const MAX_IMAGE_BASE64_BYTES = MAX_BASE64_BYTES;

export function parseCookies(request) {
  const cookieHeader = request.headers.get("cookie") || "";
  return Object.fromEntries(cookieHeader.split(";").map((part) => part.trim()).filter(Boolean).map((part) => {
    const index = part.indexOf("=");
    return index < 0 ? [part, ""] : [part.slice(0, index), decodeURIComponent(part.slice(index + 1))];
  }));
}

export const SESSION_COOKIE = "__Host-traacking_refresh";
export function sessionCookie(value, maxAge = 60 * 60 * 24 * 30) {
  return `${SESSION_COOKIE}=${value ? encodeURIComponent(value) : ""}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${value ? maxAge : 0}`;
}

async function firebaseAuthRequest(apiKey, endpoint, body) {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/${endpoint}?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = result?.error?.message || "AUTH_ERROR";
    const mapped = code.includes("INVALID_PASSWORD") || code.includes("EMAIL_NOT_FOUND") || code.includes("INVALID_LOGIN_CREDENTIALS")
      ? [401, "auth/invalid-credential", "The email or password is incorrect."]
      : code.includes("INVALID_EMAIL") ? [400, "auth/invalid-email", "Enter a valid email address."]
      : code.includes("TOO_MANY_ATTEMPTS") ? [429, "auth/too-many-requests", "Too many attempts. Try again later."]
      : code.includes("USER_DISABLED") ? [403, "auth/user-disabled", "This account has been disabled."]
      : [401, "auth/failed", "Unable to sign in. Check your credentials and try again."];
    throw new HttpError(mapped[0], mapped[2], mapped[1]);
  }
  return result;
}

export async function signInWithPassword(env, email, password) {
  const { apiKey } = getConfig(env);
  return firebaseAuthRequest(apiKey, "accounts:signInWithPassword", {
    email: String(email || "").trim(),
    password: String(password || ""),
    returnSecureToken: true
  });
}

export async function refreshFirebaseSession(env, refreshToken) {
  const { apiKey } = getConfig(env);
  const response = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: String(refreshToken || "") })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.id_token) throw new HttpError(401, "Your session has expired. Please sign in again.", "auth/session-expired");
  let claims = {};
  try { claims = JSON.parse(decoder.decode(fromBase64(result.id_token.split(".")[1]))); } catch {}
  return {
    idToken: result.id_token,
    refreshToken: result.refresh_token || refreshToken,
    user: { uid: result.user_id || claims.user_id || claims.sub || "", email: claims.email || "" }
  };
}

export async function requireSession(request, env) {
  const refreshToken = parseCookies(request)[SESSION_COOKIE];
  if (!refreshToken) throw new HttpError(401, "Sign in to continue.", "auth/unauthenticated");
  return refreshFirebaseSession(env, refreshToken);
}

export async function changePassword(env, idToken, password) {
  const { apiKey } = getConfig(env);
  if (String(password || "").length < 6) throw new HttpError(400, "Use at least 6 characters for your new password.", "weak_password");
  return firebaseAuthRequest(apiKey, "accounts:update", { idToken, password, returnSecureToken: true });
}

export function assertSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  try {
    if (new URL(origin).origin !== new URL(request.url).origin) throw new HttpError(403, "Cross-origin requests are not allowed.", "csrf_rejected");
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(403, "Invalid request origin.", "csrf_rejected");
  }
}

export function safePublicSettings(settings = {}) {
  return {
    siteTitle: String(settings.siteTitle || "Traacking"),
    siteBranding: String(settings.siteBranding || "Traacking"),
    siteDescription: String(settings.siteDescription || ""),
    contactEmail: String(settings.contactEmail || ""),
    contactPhone: String(settings.contactPhone || ""),
    scripts: String(settings.scripts || "")
  };
}

export function cleanShipment(record = {}) {
  const copy = { ...record };
  delete copy.email;
  delete copy.phone;
  delete copy.contact;
  delete copy.contactInfo;
  delete copy.contactInfoId;
  delete copy.pendingSync;
  delete copy.pendingSyncStage;
  delete copy.images;
  delete copy.history;
  return copy;
}
