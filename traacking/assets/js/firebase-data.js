(() => {
  window.DeliveryApp = window.DeliveryApp || {};

  // Always call the API on the domain currently serving this site.
  // This keeps the same build portable across production domains and local previews.
  const API_ROOT = new URL("/api", window.location.origin).toString().replace(/\/$/, "");
  const pageSize = 8;
  const query = (path, values = {}) => {
    const params = new URLSearchParams();
    Object.entries(values).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
    });
    return `${path}${params.size ? `?${params}` : ""}`;
  };

  async function request(path, options = {}) {
    let response;
    try {
      response = await fetch(`${API_ROOT}${path}`, {
        method: options.method || "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          ...(options.body !== undefined ? { "content-type": "application/json" } : {}),
          ...(options.headers || {})
        },
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined
      });
    } catch (cause) {
      const error = new Error("Connection error. Try again.");
      error.code = "network_error";
      error.cause = cause;
      throw error;
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const fallback = response.status >= 500
        ? "Something went wrong. Try again."
        : "Request failed. Check the information and try again.";
      const error = new Error(payload.error || fallback);
      error.code = payload.code || "request_failed";
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  const get = (path) => request(path);
  const post = (path, body = {}) => request(path, { method: "POST", body });
  const patch = (path, body = {}) => request(path, { method: "PATCH", body });
  const put = (path, body = {}) => request(path, { method: "PUT", body });
  const remove = (path) => request(path, { method: "DELETE" });
  let publicSiteAssetChannel = null;
  const notifyPublicSiteAssetsChanged = () => {
    try {
      if (typeof BroadcastChannel === "function") {
        publicSiteAssetChannel ||= new BroadcastChannel("deliveryapp-public-site-assets");
        publicSiteAssetChannel.postMessage({ type: "updated" });
      }
    } catch (_) {}
    window.dispatchEvent(new CustomEvent("siteAssetsChanged"));
  };
  const encodeId = (id) => encodeURIComponent(String(id || ""));
  const timestamp = () => new Date().toISOString();

  async function authSession() {
    return get("/auth/session");
  }

  async function onAuthStateChanged(callback) {
    const state = await authSession();
    callback?.(state.user || null, { authenticated: Boolean(state.authenticated), allowed: Boolean(state.authenticated) });
    return () => {};
  }

  async function accessWithEmailAndPassword(email, password) {
    const result = await post("/auth/login", {
      email: String(email || "").trim().toLowerCase(),
      password: String(password || "")
    });
    window.dispatchEvent(new CustomEvent("authStateChanged", { detail: result.user || null }));
    return result;
  }

  async function signOut() {
    await post("/auth/logout");
    window.dispatchEvent(new CustomEvent("authStateChanged", { detail: null }));
    return true;
  }

  async function updateUserPassword(currentPassword, newPassword) {
    return post("/auth/password", {
      currentPassword: String(currentPassword || ""),
      password: String(newPassword || "")
    });
  }

  async function isAuthenticated() {
    const state = await authSession();
    return Boolean(state.authenticated);
  }

  async function checkDashboardAccess() {
    const state = await authSession();
    if (!state.authenticated || !state.user) {
      throw Object.assign(new Error("Sign in to open the dashboard."), { code: "auth/unauthenticated" });
    }
    return { authenticated: true, allowed: true, user: state.user };
  }

  async function getCurrentUserIdToken() {
    // ID tokens remain server-side. The browser only receives the authenticated user profile.
    return null;
  }

  async function loadSiteConfig() {
    const settings = await get("/public/preferences");
    return {
      siteTitle: settings.siteTitle,
      siteBranding: settings.siteBranding,
      siteDescription: settings.siteDescription,
      siteOgImage: settings.siteOgImage || "",
      setupComplete: settings.setupComplete === true
    };
  }

  async function loadPreferences() {
    const [settings, logo] = await Promise.all([
      get("/preferences"),
      get("/site-assets?keys=logo").then((assets) => assets.logo || "")
    ]);
    return { ...settings, logo };
  }

  async function loadPublicPreferences() {
    return get("/public/preferences");
  }

  async function loadTranslatorPreferences() {
    return get("/preferences/translator");
  }

  async function saveTranslatorPreferences(values = {}) {
    return patch("/preferences/translator", values);
  }

  async function savePreferences(values = {}) {
    return patch("/preferences", values);
  }
  async function loadPrivateSettings() {
    return get("/private/settings");
  }

  async function savePrivateSettings(values = {}) {
    return patch("/private/settings", values);
  }

  async function loadSmtpSettings() {
    return get("/private/smtp");
  }

  async function saveSmtpSettings(values = {}) {
    return patch("/private/smtp", values);
  }

  async function sendSmtpTestEmail() {
    return post("/private/smtp/test");
  }

  async function loadDashboardSetup() {
    return get("/dashboard/setup");
  }

  async function saveDashboardSetup(values = {}) {
    return patch("/dashboard/setup", values);
  }

  async function loadDocument(path) {
    const parts = String(path || "").split("/").filter(Boolean);
    if (parts[0] === "shipments" && parts[1]) return get(`/shipments/${encodeId(parts[1])}`);
    throw new Error("This document path is not available through the application API.");
  }

  async function saveDocument(path, data) {
    const parts = String(path || "").split("/").filter(Boolean);
    if (parts[0] === "shipments" && parts[1]) return patch(`/shipments/${encodeId(parts[1])}`, data);
    throw new Error("This document path is not available through the application API.");
  }

  async function migrateLegacyPreferenceLogo() { return null; }
  async function savePreferenceLogo(image) { const dataUrl = typeof image === "string" ? image : image?.dataUrl; const result = await put("/site-assets/logo", { dataUrl }); notifyPublicSiteAssetsChanged(); return result; }
  async function clearPreferenceLogo() { const result = await remove("/site-assets/logo"); notifyPublicSiteAssetsChanged(); return result; }
  async function loadPreferenceOgImage() { return (await get("/site-assets?keys=ogImage")).ogImage || ""; }
  async function savePreferenceOgImage(dataUrl) { const result = await put("/site-assets/ogImage", { dataUrl }); notifyPublicSiteAssetsChanged(); return result; }
  async function clearPreferenceOgImage() { const result = await remove("/site-assets/ogImage"); notifyPublicSiteAssetsChanged(); return result; }

  async function loadSiteAssets(keys = []) {
    const keyList = Array.isArray(keys) ? keys.join(",") : String(keys || "");
    return get(query("/site-assets", { keys: keyList }));
  }
  async function loadPublicSiteAssets(keys = []) {
    const keyList = Array.isArray(keys) ? keys.join(",") : String(keys || "");
    return get(query("/public/assets", { keys: keyList, _ts: Date.now() }));
  }
  async function saveSiteAsset(key, dataUrl) { const result = await put(`/site-assets/${encodeId(key)}`, { dataUrl }); notifyPublicSiteAssetsChanged(); return result; }
  async function clearSiteAsset(key) { const result = await remove(`/site-assets/${encodeId(key)}`); notifyPublicSiteAssetsChanged(); return result; }

  async function createShipment(values = {}) {
    return post("/shipments", values);
  }
  async function updateShipment(shipmentId, values = {}) {
    return patch(`/shipments/${encodeId(shipmentId)}`, values);
  }
  async function getShipment(shipmentId) {
    // Initial tracking lookup: one shipment document by ID plus that
    // shipment's own history and images for the detail view.
    return get(`/public/shipments/${encodeId(shipmentId)}`);
  }
  async function getShipmentStatus(shipmentId) {
    // Lightweight polling: exactly one shipments/{id} document, no collection scan.
    // Status polling deliberately does not record another tracking event.
    return get(`/public/shipments/${encodeId(shipmentId)}/status`);
  }

  let trackingSessionId = "";
  const createTrackingSessionId = () => {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, "");
    const bytes = new Uint8Array(16);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  };

  function getTrackingSessionId() {
    if (trackingSessionId) return trackingSessionId;
    const key = "traacking:tracking-session:v1";
    try {
      const existing = sessionStorage.getItem(key);
      if (existing && /^[A-Za-z0-9_-]{16,120}$/.test(existing)) {
        trackingSessionId = existing;
        return trackingSessionId;
      }
      trackingSessionId = createTrackingSessionId();
      sessionStorage.setItem(key, trackingSessionId);
    } catch (_) {
      trackingSessionId = createTrackingSessionId();
    }
    return trackingSessionId;
  }

  async function recordPublicTrackingView(shipmentId) {
    const normalizedId = String(shipmentId || "").normalize("NFKC").trim().toUpperCase();
    if (!normalizedId) return { success: false, skipped: true };
    const notifiedKey = `traacking:tracking-notified:v1:${normalizedId}`;
    try {
      if (sessionStorage.getItem(notifiedKey) === "1") return { success: true, duplicate: true };
    } catch (_) {}

    const result = await post("/public/tracking-events", {
      trackingId: String(shipmentId || "").trim(),
      sessionId: getTrackingSessionId()
    });
    if (result?.success) {
      try { sessionStorage.setItem(notifiedKey, "1"); } catch (_) {}
    }
    return result;
  }
  async function getShipmentContactInfo(shipmentId) {
    return get(`/shipments/${encodeId(shipmentId)}/contact`);
  }
  async function getShipmentForEdit(shipmentId) {
    const result = await get(`/shipments/${encodeId(shipmentId)}`);
    return { ...result, contact: result.contact || { shipmentId, email: "", phone: "" } };
  }
  async function getCachedShipmentForEdit() { return null; }

  async function loadShipment(shipmentId) {
    const result = await getShipment(shipmentId);
    const data = result?.data || {};
    const id = String(result?.id || data.trackingId || data.trackingNumber || data.trackingNo || data.tracking_number || data.tracking_code || data.shipmentId || data.id || shipmentId || "").trim();
    const documentId = String(result?.documentId || data.documentId || data.firestoreDocumentId || id).trim();
    const normalizePlace = (value, fallbackAddress = "") => {
      if (typeof value === "string") return { address: value.trim(), city: "", state: "" };
      if (value && typeof value === "object") return {
        ...value,
        address: String(value.address || fallbackAddress || "").trim(),
        city: String(value.city || "").trim(),
        state: String(value.state || value.province || "").trim()
      };
      return { address: String(fallbackAddress || "").trim(), city: "", state: "" };
    };
    const origin = normalizePlace(data.origin, data.originAddress || data.origin_address || "");
    const destination = normalizePlace(data.destination, data.destinationAddress || data.destination_address || "");
    const currentLocation = data.currentLocation || data.current_location || null;
    window.DeliveryApp.config = {
      id,
      documentId,
      routeMode: Number(data.routeMode ?? data.route_mode) === 1 ? 1 : 0,
      currentLocation,
      locationAutomation: data.locationAutomation || data.location_automation || null,
      history: Array.isArray(data.history) ? data.history : [],
      delivery: {
        status: data.status || currentLocation?.status || "",
        origin,
        destination,
        departureDate: data.departure || data.departureDate || "",
        deliveryDate: data.delivery || data.deliveryDate || "",
        deliveryType: data.deliveryType || data.delivery_type || "",
        receiver: { name: data.receiver?.name || data.receiverName || "", address: data.receiver?.address || destination.address || "" },
        sender: { name: data.sender?.name || data.senderName || "", address: data.sender?.address || origin.address || "" },
        note: data.note || ""
      },
      originAddress: origin.address,
      destinationAddress: destination.address,
      imageImages: Array.isArray(data.images) ? data.images : []
    };
    window.DeliveryApp.ready = true;
    // Keep the visible tracking number separate from the canonical Firestore
    // key so legacy/imported records can poll and open in the dashboard safely.
    window.DeliveryApp.lastRequestedId = id;
    window.DeliveryApp.lastRequestedDocumentId = documentId;
    window.dispatchEvent(new CustomEvent("deliveryDataReady"));
    return window.DeliveryApp.config;
  }

  async function createTestimonial(values = {}) { return post("/testimonials", values); }
  async function getTestimonial(id) { return get(`/testimonials/${encodeId(id)}`); }
  async function updateTestimonial(id, values = {}) { return patch(`/testimonials/${encodeId(id)}`, values); }

  async function loadDashboardShipments(options = {}) {
    return get(query("/shipments", { cursor: options.cursor }));
  }
  async function loadTestimonials(options) {
    if (options === undefined || options === null) return get("/public/testimonials");
    return get(query("/testimonials", { cursor: options.cursor }));
  }
  async function loadArchives(options = {}) {
    return get(query("/archives", { cursor: options.cursor }));
  }
  async function getCachedDashboardPage() { return null; }
  async function getOfflineDashboardPage(_tabName, page = {}) { return page; }

  async function archiveDashboardRecords(entries = []) { return post("/records/archive", { entries }); }
  async function unarchiveDashboardRecords(entries = []) { return post("/records/unarchive", { entries }); }
  async function deleteDashboardRecords(entries = []) {
    const result = await post("/records/delete", { entries });
    return result.snapshots || [];
  }
  async function deleteArchivedDashboardRecords(entries = []) {
    const result = await post("/records/delete-archived", { entries });
    return result.snapshots || [];
  }
  async function undoArchiveDashboardRecords(entries = []) { return unarchiveDashboardRecords(entries); }
  async function undoUnarchiveDashboardRecords(entries = []) { return archiveDashboardRecords(entries); }
  async function undoDeleteDashboardRecords(entries = [], snapshots = []) {
    return post("/records/restore", { entries, snapshots });
  }
  async function undoDeleteArchivedDashboardRecords(entries = [], snapshots = []) {
    return post("/records/restore-archived", { entries, snapshots });
  }

  async function sendShipmentNotification(shipmentId, action = "message") {
    return post(`/shipments/${encodeId(shipmentId)}/notification`, { action });
  }

  async function updateCurrentLocation(shipmentId, location) {
    const result = await post(`/shipments/${encodeId(shipmentId)}/location`, location);
    if (result && Object.hasOwn(result, "location")) {
      // The status/location endpoint also reconciles the live-route timer on
      // the server. Sync that authoritative timer state before status events
      // fire, so the map does not attempt a duplicate or stale PATCH.
      if (window.DeliveryApp.config && Object.hasOwn(result, "locationAutomation")) {
        window.DeliveryApp.config.locationAutomation = result.locationAutomation;
      }
      return result.location;
    }
    return result;
  }
  async function saveLocationAutomation(shipmentId, automation) {
    return patch(`/shipments/${encodeId(shipmentId)}/live-route`, automation);
  }
  async function completeLocationAutomation(shipmentId, routeId) {
    return post(`/shipments/${encodeId(shipmentId)}/live-route/complete`, { routeId: routeId || "" });
  }
  async function stopLocationAutomation(shipmentId, payload = {}) {
    return post(`/shipments/${encodeId(shipmentId)}/live-route/stop`, payload);
  }

  async function getOfflineQueueStatus() {
    return { count: 0, pending: 0, online: navigator.onLine !== false };
  }
  async function flushOfflineQueue() {
    return { synced: 0, pending: 0, online: navigator.onLine !== false };
  }
  async function retryOfflineQueue() {
    const state = await authSession();
    return { synced: 0, pending: 0, online: navigator.onLine !== false, authenticated: Boolean(state.authenticated) };
  }

  window.DeliveryApp.data = {
    onAuthStateChanged,
    accessWithEmailAndPassword,
    signOut,
    updateUserPassword,
    isAuthenticated,
    checkDashboardAccess,
    getCurrentUserIdToken,
    loadSiteConfig,
    loadPreferences,
    loadDashboardSetup,
    saveDashboardSetup,
    loadPublicPreferences,
    loadTranslatorPreferences,
    saveTranslatorPreferences,
    savePreferences,
    loadPrivateSettings,
    savePrivateSettings,
    loadSmtpSettings,
    saveSmtpSettings,
    sendSmtpTestEmail,
    loadDocument,
    saveDocument,
    migrateLegacyPreferenceLogo,
    savePreferenceLogo,
    clearPreferenceLogo,
    loadPreferenceOgImage,
    savePreferenceOgImage,
    clearPreferenceOgImage,
    loadSiteAssets,
    loadPublicSiteAssets,
    saveSiteAsset,
    clearSiteAsset,
    createShipment,
    updateShipment,
    getShipment,
    getShipmentStatus,
    recordPublicTrackingView,
    getShipmentContactInfo,
    getShipmentForEdit,
    getCachedShipmentForEdit,
    loadShipment,
    createTestimonial,
    getTestimonial,
    updateTestimonial,
    loadDashboardShipments,
    loadTestimonials,
    loadArchives,
    getCachedDashboardPage,
    getOfflineDashboardPage,
    archiveDashboardRecords,
    unarchiveDashboardRecords,
    deleteDashboardRecords,
    deleteArchivedDashboardRecords,
    undoArchiveDashboardRecords,
    undoUnarchiveDashboardRecords,
    undoDeleteDashboardRecords,
    undoDeleteArchivedDashboardRecords,
    sendShipmentNotification,
    updateCurrentLocation,
    saveLocationAutomation,
    completeLocationAutomation,
    stopLocationAutomation,
    getOfflineQueueStatus,
    flushOfflineQueue,
    retryOfflineQueue
  };

  window.DeliveryApp.ready = false;
})();
