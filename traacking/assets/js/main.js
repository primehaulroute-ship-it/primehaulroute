(() => {
  window.DeliveryApp = window.DeliveryApp || {};

  // Keep the public tracking form lightweight. Leaflet and the large map controller
  // are downloaded only when a shipment is actually opened.
  const MAP_ASSET_VERSION = "20261124-map-address-error-reporting-v2";
  let mapAssetsPromise = null;

  function loadMapStylesheet() {
    const existing = document.querySelector('link[data-lazy-map-style="leaflet"]');
    if (existing?.dataset.loaded === "true") return Promise.resolve();
    if (existing) {
      return new Promise((resolve, reject) => {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", () => reject(new Error("Unable to load map styles.")), { once: true });
      });
    }
    return new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      link.crossOrigin = "anonymous";
      link.dataset.lazyMapStyle = "leaflet";
      link.addEventListener("load", () => { link.dataset.loaded = "true"; resolve(); }, { once: true });
      link.addEventListener("error", () => { link.remove(); reject(new Error("Unable to load map styles.")); }, { once: true });
      document.head.appendChild(link);
    });
  }

  function loadMapScript(src, key) {
    const selector = `script[data-lazy-map-script="${key}"]`;
    const existing = document.querySelector(selector);
    if (existing?.dataset.loaded === "true") return Promise.resolve();
    if (existing) {
      return new Promise((resolve, reject) => {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", () => reject(new Error(`Unable to load ${key}.`)), { once: true });
      });
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.crossOrigin = "anonymous";
      script.dataset.lazyMapScript = key;
      script.addEventListener("load", () => { script.dataset.loaded = "true"; resolve(); }, { once: true });
      script.addEventListener("error", () => { script.remove(); reject(new Error(`Unable to load ${key}.`)); }, { once: true });
      document.body.appendChild(script);
    });
  }

  function ensureMapAssets() {
    if (!mapAssetsPromise) {
      mapAssetsPromise = Promise.all([
        loadMapStylesheet(),
        loadMapScript("https://unpkg.com/leaflet@1.9.4/dist/leaflet.js", "leaflet")
      ]).then(() => loadMapScript(`/assets/js/map.js?v=${MAP_ASSET_VERSION}`, "movara-map"))
        .catch((error) => { mapAssetsPromise = null; throw error; });
    }
    return mapAssetsPromise;
  }

  window.DeliveryApp.ensureMapAssets = ensureMapAssets;

  function readScheduleDate(value) {
    if (!value) return null;
    if (value instanceof Date) return value;
    if (typeof value?.toDate === "function") return value.toDate();
    if (typeof value === "string") {
      const cleaned = value.trim();
      if (!cleaned) return null;
      return new Date(cleaned);
    }
    return null;
  }

  function formatScheduleDate(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";

    const current = new Date();
    const startOfWeek = (value) => {
      const start = new Date(value);
      start.setHours(0, 0, 0, 0);
      start.setDate(value.getDate() - value.getDay());
      return start;
    };

    const sameWeek = startOfWeek(current).getTime() === startOfWeek(date).getTime();
    const sameYear = date.getFullYear() === current.getFullYear();

    const hour = String(date.getHours()).padStart(2, "0");
    const minute = String(date.getMinutes()).padStart(2, "0");
    const time = `${hour}:${minute}`;

    if (sameWeek) {
      const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
      return `${weekday}, ${time}`;
    }

    if (sameYear) {
      const monthDay = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return `${monthDay}, ${time}`;
    }

    const monthDayYear = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return `${monthDayYear}, ${time}`;
  }

  function renderStatusBadge(status) {
    const statusBadge = document.querySelector(".status-pill");
    const statusText = document.getElementById("deliveryStatus");
    const normalizedStatus = String(status || "")
      .trim()
      .toLowerCase()
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ");

    if (statusText) statusText.textContent = status || "";
    statusBadge?.classList.remove(
      "status-pending",
      "status-held",
      "status-delivered",
      "status-in-transit",
      "status-out-for-delivery",
      "status-processing",
      "status-picked-up",
      "status-cancelled",
      "status-failed"
    );

    if (normalizedStatus === "pending") {
      statusBadge?.classList.add("status-pending");
    } else if (normalizedStatus.includes("hold") || normalizedStatus.includes("held")) {
      statusBadge?.classList.add("status-held");
    } else if (normalizedStatus === "delivered") {
      statusBadge?.classList.add("status-delivered");
    } else if (["in transit", "in transit shipment", "transit"].includes(normalizedStatus)) {
      statusBadge?.classList.add("status-in-transit");
    } else if (normalizedStatus === "out for delivery") {
      statusBadge?.classList.add("status-out-for-delivery");
    } else if (normalizedStatus === "processing") {
      statusBadge?.classList.add("status-processing");
    } else if (["picked up", "pickup", "picked-up"].includes(normalizedStatus)) {
      statusBadge?.classList.add("status-picked-up");
    } else if (["cancelled", "canceled"].includes(normalizedStatus)) {
      statusBadge?.classList.add("status-cancelled");
    } else if (normalizedStatus === "failed") {
      statusBadge?.classList.add("status-failed");
    }
  }

  function renderCurrentLocation(location = window.DeliveryApp.config?.currentLocation) {
    const currentLocationCity = document.getElementById("currentLocationCity");
    const currentLocationMarker = document.getElementById("sidebarCurrentLocationMarker");
    if (!currentLocationCity) return;

    const config = window.DeliveryApp.config;
    const displayedLocation = location || config?.delivery?.origin;
    const cleanRegion = (value) => String(value || "").trim()
      .replace(/\b\d{4,10}(?:-\d{4})?\b/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();
    let city = String(displayedLocation?.city || "").trim();
    const state = cleanRegion(displayedLocation?.state || displayedLocation?.province || "");
    // Reverse geocoders can return a district as the city. When the current
    // location is still within the shipment's origin area, show the known city.
    if (/\b(district|county|township|subdistrict)\b/i.test(city)) {
      const originCity = String(config?.delivery?.origin?.city || "").trim();
      if (originCity && !/\b(district|county|township|subdistrict)\b/i.test(originCity)) city = originCity;
    }
    city = cleanRegion(city);
    const cityState = [city, state].filter(Boolean).join(", ");
    const normalizedStatus = String(config?.delivery?.status || "")
      .trim()
      .toLowerCase()
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ");

    currentLocationCity.textContent = cityState || "Current location";
    currentLocationMarker?.classList.toggle("current-location-marker--pending", normalizedStatus === "pending");
  }

  function renderDeliveryData() {
    const config = window.DeliveryApp.config;
    if (!config?.delivery) return;
    const delivery = config.delivery;
    const heading = document.getElementById("deliveryDetailsHeading");
    if (heading) heading.textContent = `ID: ${config.id || ""}`;

    const getCityProvinceLabel = (place) => {
      const cleanRegion = (value) => String(value || "").trim()
        .replace(/\b\d{4,10}(?:-\d{4})?\b/g, "")
        .replace(/\s{2,}/g, " ")
        .trim();
      const city = cleanRegion(place?.city || "");
      const state = cleanRegion(place?.state || place?.province || "");
      if (city || state) return [city, state].filter(Boolean).join(", ");
      const address = String(place?.address || "").normalize("NFKC").replace(/[，、]/g, ",");
      const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
      // Standard format: street, city, state/province postal, country.
      return parts.length >= 3 ? [parts[1], cleanRegion(parts[2])].filter(Boolean).join(", ") : address;
    };
    const originCityState = getCityProvinceLabel(delivery.origin);
    const destinationCityState = getCityProvinceLabel(delivery.destination);
    const note = String(delivery.note || "").trim();
    const imageImages = Array.isArray(window.DeliveryApp?.config?.imageImages) ? window.DeliveryApp.config.imageImages : [];
    const hasNote = note.length > 0;
    const hasImages = imageImages.length > 0;

    const panel = document.getElementById("deliveryPanel");
    const deliveryNoteSection = document.getElementById("deliveryNoteSection");
    const imageViewer = document.getElementById("imageViewer");
    const imageDots = document.getElementById("imageDots");

    panel?.classList.add("is-loading");

    const finalizeDisplay = () => {
      deliveryNoteSection?.style.setProperty("display", hasNote ? "block" : "none");
      imageViewer?.style.setProperty("display", hasImages ? "flex" : "none");
      imageDots?.style.setProperty("display", imageImages.length > 1 ? "flex" : "none");

      panel?.classList.remove("is-loading");

      renderStatusBadge(delivery.status);
      renderCurrentLocation();
      document.getElementById("originCity").textContent = originCityState;
      document.getElementById("destinationCity").textContent = destinationCityState;
      document.getElementById("shipmentType").textContent = Number(config.routeMode) === 1 ? "By Air" : "By Land";
      document.getElementById("deliveryType").textContent = delivery.deliveryType;
      document.getElementById("receiverName").textContent = delivery.receiver.name;
      document.getElementById("receiverAddress").textContent = delivery.receiver.address;
      document.getElementById("senderName").textContent = delivery.sender.name;
      document.getElementById("senderAddress").textContent = delivery.sender.address;
      document.getElementById("deliveryNote").textContent = note;

      const departureDate = readScheduleDate(delivery.departureDate);
      const deliveryDate = readScheduleDate(delivery.deliveryDate);

      document.getElementById("departureSchedule").textContent = formatScheduleDate(departureDate);
      document.getElementById("deliverySchedule").textContent = formatScheduleDate(deliveryDate);
    };

    // Render details as soon as the shipment data is ready; route rendering has its own loader.
    finalizeDisplay();
  }

  window.addEventListener("deliveryStatusUpdated", (event) => {
    if (event.detail?.currentLocation) renderCurrentLocation(event.detail.currentLocation);
  });

  window.addEventListener("currentLocationPreviewUpdated", (event) => {
    if (event.detail?.currentLocation) renderCurrentLocation(event.detail.currentLocation);
  });

  window.addEventListener("currentLocationPositionUpdated", (event) => {
    if (event.detail?.currentLocation) renderCurrentLocation(event.detail.currentLocation);
  });

  let mainInitialized = false;

  function initMain() {
    if (mainInitialized) {
      renderDeliveryData();
      if (window.DeliveryApp.config?.originAddress && window.DeliveryApp.config?.destinationAddress) {
        window.DeliveryApp.map?.calculateDeliveryRoute?.();
      }
      return;
    }
    mainInitialized = true;
    renderDeliveryData();

  document.getElementById("locateButton").onclick = () => {
    const locateButton = document.getElementById("locateButton");
    const mapApi = window.DeliveryApp.map;
    const routeBounds = mapApi?.state?.routePolyline?.getBounds?.();
    if (!routeBounds?.isValid?.()) return;

    locateButton.classList.remove("spinning");
    void locateButton.offsetWidth;
    locateButton.classList.add("spinning");
    setTimeout(() => locateButton.classList.remove("spinning"), 600);
    mapApi.fitRouteToMap(routeBounds, { animate: true });
  };

  // Poll the current shipment in the background so status changes made
  // elsewhere are reflected without requiring a page reload.
  let ajaxStatusPollInProgress = false;
  let lastPolledShipmentStatus = String(
    window.DeliveryApp.config?.delivery?.status || window.DeliveryApp.config?.currentLocation?.status || ""
  );
  let lastPolledCurrentLocation = JSON.stringify(window.DeliveryApp.config?.currentLocation || null);
  let lastPolledLocationAutomation = JSON.stringify(window.DeliveryApp.config?.locationAutomation || null);

  async function pollShipmentStatus() {
    const shipmentId = window.DeliveryApp.lastRequestedDocumentId || window.DeliveryApp.lastRequestedId;
    if (!shipmentId || ajaxStatusPollInProgress || !window.DeliveryApp.data?.getShipmentStatus) return;

    ajaxStatusPollInProgress = true;
    try {
      const result = await window.DeliveryApp.data.getShipmentStatus(shipmentId);
      const data = result?.data || {};
      const nextStatus = String(data.status || data.currentLocation?.status || "").trim();
      const previousStatus = lastPolledShipmentStatus;
      const nextLocation = data.currentLocation || null;
      const nextLocationAutomation = data.locationAutomation || null;
      const nextLocationSignature = JSON.stringify(nextLocation);
      const nextLocationAutomationSignature = JSON.stringify(nextLocationAutomation);
      const locationChanged = nextLocationSignature !== lastPolledCurrentLocation;
      const locationAutomationChanged = nextLocationAutomationSignature !== lastPolledLocationAutomation;
      const statusChanged = nextStatus !== previousStatus;
      const mapState = window.DeliveryApp.map?.state;
      // Manual marker placement owns the location until it is saved or
      // cancelled. Background polling may still refresh shipment status and
      // automation settings, but must not replace the in-progress marker or
      // overwrite its pending location with an older Firestore value.
      const isLocationBeingEdited = Boolean(
        mapState?.currentLocationEditing
        || mapState?.startLocationPickerActive
        || mapState?.endpointPickerActive
      );
      const applyPolledLocation = !isLocationBeingEdited;
      const acceptedLocationChanged = locationChanged && applyPolledLocation;

      if (window.DeliveryApp.config) {
        window.DeliveryApp.config.delivery = window.DeliveryApp.config.delivery || {};
        window.DeliveryApp.config.delivery.status = nextStatus;
        if (applyPolledLocation) {
          window.DeliveryApp.config.currentLocation = nextLocation;
        }
        window.DeliveryApp.config.locationAutomation = nextLocationAutomation;
      }

      if (statusChanged || acceptedLocationChanged || locationAutomationChanged) {
        lastPolledShipmentStatus = nextStatus;
        // Keep the previous location signature while editing. Once editing
        // finishes, the next poll can apply the latest persisted value (whether
        // the user saved the move or cancelled it).
        if (applyPolledLocation) lastPolledCurrentLocation = nextLocationSignature;
        lastPolledLocationAutomation = nextLocationAutomationSignature;
        renderStatusBadge(nextStatus);
        window.dispatchEvent(new CustomEvent("deliveryStatusUpdated", {
          detail: {
            status: nextStatus,
            currentLocation: applyPolledLocation ? nextLocation : null,
            statusChanged,
            locationChanged: acceptedLocationChanged,
            locationAutomation: nextLocationAutomation,
            locationAutomationChanged,
            source: "ajax"
          }
        }));
      }
    } catch (error) {
      console.error("Shipment status AJAX refresh failed:", error);
    } finally {
      ajaxStatusPollInProgress = false;
    }
  }

  window.DeliveryApp.pollShipmentStatus = pollShipmentStatus;
  window.setInterval(pollShipmentStatus, 2000);

  const panel = document.getElementById("deliveryPanel");
  const pullRefresh = document.getElementById("pullRefresh");
  const appElement = document.getElementById("app");
  let pullStartY = 0;
  let pullDistance = 0;
  let pullTracking = false;
  let pullReady = false;
  const refreshStorageKey = "delivery-page-refreshing";
  const refreshDistanceKey = "delivery-page-refresh-distance";

  if (pullRefresh && sessionStorage.getItem(refreshStorageKey) === "true") {
    sessionStorage.removeItem(refreshStorageKey);
    const refreshDistance = Number(sessionStorage.getItem(refreshDistanceKey)) || 80;
    sessionStorage.removeItem(refreshDistanceKey);
    pullRefresh.classList.add("loading");
    pullRefresh.textContent = "Refreshing";
    pullRefresh.style.transition = "none";
    pullRefresh.style.transform = `translate(-50%, ${Math.min(refreshDistance * 0.45, 44) - 18}px)`;
    pullRefresh.offsetHeight;
    pullRefresh.classList.add("visible");
    pullRefresh.style.transition = "";
    window.setTimeout(() => {
      pullRefresh.classList.add("closing");
      window.setTimeout(() => {
        pullRefresh.classList.remove("visible", "loading", "closing");
      }, 180);
    }, 2000);
  }

  const setPullRefreshState = (distance, ready) => {
    if (!pullRefresh) return;
    pullRefresh.classList.toggle("visible", distance > 0);
    pullRefresh.classList.toggle("ready", ready);
    pullRefresh.textContent = ready ? "Release to refresh" : "Pull to refresh";
    pullRefresh.style.transform = `translate(-50%, ${Math.min(distance * 0.45, 44) - 18}px)`;
  };

  appElement?.addEventListener("touchstart", (event) => {
    if (window.innerWidth >= 701 || panel?.style.display === "none" || event.touches.length !== 1) return;
    if (event.target.closest?.(".sheet-handle, .image-frame")) return;
    pullStartY = event.touches[0].clientY;
    pullDistance = 0;
    pullTracking = true;
    pullReady = false;
  }, { passive: true });

  appElement?.addEventListener("touchmove", (event) => {
    if (!pullTracking || event.touches.length !== 1) return;
    pullDistance = Math.max(0, event.touches[0].clientY - pullStartY);
    pullReady = pullDistance >= 80;
    if (pullDistance > 0) {
      event.preventDefault();
      setPullRefreshState(pullDistance, pullReady);
    }
  }, { passive: false });

  appElement?.addEventListener("touchend", () => {
    if (!pullTracking) return;
    const shouldRefresh = pullReady;
    pullTracking = false;
    if (shouldRefresh && pullRefresh) {
      pullRefresh.classList.add("loading");
      pullRefresh.textContent = "Refreshing";
      sessionStorage.setItem(refreshStorageKey, "true");
      sessionStorage.setItem(refreshDistanceKey, String(pullDistance));
      window.location.reload();
      return;
    }
    pullDistance = 0;
    pullReady = false;
    setPullRefreshState(0, false);
  }, { passive: true });

  appElement?.addEventListener("touchcancel", () => {
    pullTracking = false;
    pullDistance = 0;
    pullReady = false;
    setPullRefreshState(0, false);
  }, { passive: true });

  window.addEventListener("resize", () => {
    const refitVisibleRoute = () => {
      const mapApi = window.DeliveryApp.map;
      const routeBounds = mapApi?.state?.routePolyline?.getBounds?.();
      mapApi?.map?.invalidateSize();
      if (routeBounds?.isValid?.()) mapApi.fitRouteToMap(routeBounds, { animate: false });
    };
    window.requestAnimationFrame(() => {
      refitVisibleRoute();
      window.requestAnimationFrame(refitVisibleRoute);
    });
    window.DeliveryApp.map?.positionRouteLoader?.();
    const routeBounds = window.DeliveryApp.map?.state?.routePolyline?.getBounds();
    if (routeBounds) window.DeliveryApp.map.fitRouteToMap(routeBounds);
  });
  }

  window.addEventListener("deliveryStatusUpdated", (event) => {
    const status = event.detail?.status || window.DeliveryApp.config?.delivery?.status || "";
    renderStatusBadge(status);
  });

  if (window.DeliveryApp.ready) initMain();
  else window.addEventListener("deliveryDataReady", initMain);
})();

// Two-step tracking flow for the Traacking page.
(() => {
  const trackingStep = document.getElementById("trackingStep");
  const trackingForm = document.getElementById("trackingForm");
  const trackingInput = document.getElementById("trackingIdInput");
  const submitButton = document.getElementById("submitTracking");
  const trackingError = document.getElementById("trackingError");
  const app = document.getElementById("app");
  const trackingResultFallback = document.getElementById("trackingResultFallback");

  if (!trackingStep || !trackingForm || !trackingInput || !app) return;

  const normalizeTrackingId = (value) => String(value || "")
    .normalize("NFKC")
    .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, "-")
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, "")
    .toUpperCase()
    .slice(0, 80);

  const formatFallbackPlace = (place) => {
    if (typeof place === "string") return place.trim() || "Not available";
    const cityState = [place?.city, place?.state || place?.province].map((value) => String(value || "").trim()).filter(Boolean).join(", ");
    return cityState || String(place?.address || "").trim() || "Not available";
  };

  const renderTrackingResultFallback = () => {
    const config = window.DeliveryApp.config || {};
    const values = {
      trackingFallbackId: config.id || "Shipment",
      trackingFallbackStatus: config.delivery?.status || config.currentLocation?.status || "Status unavailable",
      trackingFallbackCurrent: formatFallbackPlace(config.currentLocation),
      trackingFallbackOrigin: formatFallbackPlace(config.delivery?.origin),
      trackingFallbackDestination: formatFallbackPlace(config.delivery?.destination)
    };
    Object.entries(values).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value;
    });
  };

  const showStepOne = () => {
    trackingStep.hidden = false;
    app.hidden = true;
    app.classList.remove("tracking-result-fallback-active");
    if (trackingResultFallback) trackingResultFallback.hidden = true;
    document.documentElement.classList.remove("logistics-dashboard-active");
    document.body.classList.remove("route-error-active");
    app.classList.remove("route-error-active");
    window.DeliveryApp.sheet?.setRouteErrorState?.(false);
  };

  const showStepTwo = () => {
    trackingStep.hidden = true;
    app.hidden = false;
    app.classList.remove("tracking-result-fallback-active");
    if (trackingResultFallback) trackingResultFallback.hidden = true;
    document.documentElement.classList.add("logistics-dashboard-active");
    const refitVisibleRoute = () => {
      const mapApi = window.DeliveryApp.map;
      const routeBounds = mapApi?.state?.routePolyline?.getBounds?.();
      mapApi?.map?.invalidateSize();
      if (routeBounds?.isValid?.()) mapApi.fitRouteToMap(routeBounds, { animate: false });
    };
    window.requestAnimationFrame(() => {
      refitVisibleRoute();
      window.requestAnimationFrame(refitVisibleRoute);
    });
    window.DeliveryApp.map?.positionRouteLoader?.();
  };

  // The dashboard embeds this page in map-only mode. Allow the parent to ask
  // Leaflet to recompute dimensions after the dashboard editor opens/resizes.
  const isEmbeddedDashboardMap = new URLSearchParams(window.location.search).get("dashboardMap") === "1"
    && window.parent !== window;
  if (isEmbeddedDashboardMap) {
    window.addEventListener("message", (event) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.type !== "movara-dashboard-map-resize") return;
      const refitVisibleRoute = () => {
        const mapApi = window.DeliveryApp.map;
        const routeBounds = mapApi?.state?.routePolyline?.getBounds?.();
        mapApi?.map?.invalidateSize({ pan: false });
        if (routeBounds?.isValid?.()) mapApi.fitRouteToMap(routeBounds, { animate: false });
        mapApi?.positionRouteLoader?.();
      };
      window.requestAnimationFrame(() => {
        refitVisibleRoute();
        window.requestAnimationFrame(refitVisibleRoute);
      });
    });
  }

  const setLoading = (loading) => {
    submitButton.disabled = loading;
    submitButton.classList.toggle("loading", loading);
    trackingInput.disabled = loading;
  };

  const clearTrackingError = () => {
    if (!trackingError) return;
    trackingError.textContent = "";
    trackingError.hidden = true;
  };

  const showTrackingError = (message) => {
    if (!trackingError) return;
    trackingError.textContent = message;
    trackingError.hidden = false;
  };

  const getTrackingErrorMessage = (error) => {
    const code = String(error?.code || "");
    const status = Number(error?.status || 0);
    if (code === "shipment_not_found" || status === 404) return "Shipment not found.";
    if (code === "ambiguous_tracking_id") return "Tracking ID is unclear. Contact support.";
    if (code === "network_error") return "Connection error. Try again.";
    if (status >= 500) return "Could not load shipment. Try again.";
    return "Could not find shipment. Check the ID and try again.";
  };

  trackingInput.addEventListener("input", () => {
    clearTrackingError();
    trackingInput.value = normalizeTrackingId(trackingInput.value);
  });

  const lookupShipment = async (id) => {
    setLoading(true);
    let shipmentReady = false;
    let mapAssetFailure = null;

    const showMapAssetFailure = (error) => {
      console.error("Map assets failed to load:", error);
      if (isEmbeddedDashboardMap) {
        // Never leave the dashboard map's startup ring running if a third-party
        // map asset fails to download.
        document.documentElement.classList.remove("dashboard-map-initializing");
        app.hidden = false;
        app.classList.remove("route-loading");
        app.classList.add("route-error-active");
        const notice = document.getElementById("routeErrorNotice");
        const noticeMessage = document.getElementById("routeErrorMessage");
        if (noticeMessage) noticeMessage.textContent = "Map unavailable.";
        if (notice) {
          notice.style.left = "50%";
          notice.style.top = "50%";
          notice.hidden = false;
        }
        return;
      }

      // The shipment lookup has already succeeded. A third-party map CDN
      // failure must not hide the shipment or send the visitor back to the
      // lookup form; keep the found result visible in a non-map fallback view.
      showStepTwo();
      app.classList.remove("route-loading", "route-error-active");
      document.body.classList.remove("route-error-active");
      app.classList.add("tracking-result-fallback-active");
      renderTrackingResultFallback();
      if (trackingResultFallback) trackingResultFallback.hidden = false;
      const routeLoader = app.querySelector(".route-loader");
      if (routeLoader) routeLoader.hidden = true;
    };

    // Start map downloads in parallel with the data request, but do not make the
    // user wait for those third-party assets before revealing the shipment details.
    const mapAssetsPromise = window.DeliveryApp.ensureMapAssets().catch((error) => {
      mapAssetFailure = error;
      if (shipmentReady) showMapAssetFailure(error);
      return null;
    });

    try {
      await window.DeliveryApp.loadShipment(id);

      const cleanId = normalizeTrackingId(id);
      const query = new URLSearchParams(window.location.search);
      if (cleanId) {
        query.set("id", cleanId);
      } else {
        query.delete("id");
      }

      const nextUrl = `${window.location.pathname}${query.toString() ? `?${query.toString()}` : ""}`;
      window.history.replaceState(null, "", nextUrl);

      showStepTwo();
      shipmentReady = true;
      // Notify the administrator once after a successful public detail lookup.
      // Never send tracking activity from the embedded dashboard map, and do
      // not tie notifications to the background status polling loop.
      if (!isEmbeddedDashboardMap && window.DeliveryApp.data?.recordPublicTrackingView) {
        const successfulTrackingId = String(window.DeliveryApp.lastRequestedId || id).trim();
        void window.DeliveryApp.data.recordPublicTrackingView(successfulTrackingId)
          .catch((error) => console.warn("Tracking activity notification could not be sent:", error?.message || error));
      }
      if (mapAssetFailure) showMapAssetFailure(mapAssetFailure);
    } catch (error) {
      console.error("Shipment lookup failed:", error);
      const errorMessage = getTrackingErrorMessage(error);
      showTrackingError(errorMessage);
      if (isEmbeddedDashboardMap) {
        // If the shipment cannot be fetched, stop the startup ring and show the
        // existing in-map error notice rather than leaving a spinner forever.
        document.documentElement.classList.remove("dashboard-map-initializing");
        app.hidden = false;
        app.classList.remove("route-loading");
        app.classList.add("route-error-active");
        const notice = document.getElementById("routeErrorNotice");
        const noticeMessage = document.getElementById("routeErrorMessage");
        if (noticeMessage) noticeMessage.textContent = error?.code === "shipment_not_found" || Number(error?.status) === 404
          ? "Shipment not found."
          : "Could not load shipment.";
        if (notice) {
          notice.style.left = "50%";
          notice.style.top = "50%";
          notice.hidden = false;
        }
      }
    } finally {
      setLoading(false);
    }

    // `mapAssetsPromise` deliberately continues in the background after the
    // tracking UI is revealed. Its rejection is handled above.
    void mapAssetsPromise;
  };

  trackingForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const id = normalizeTrackingId(trackingInput.value);
    trackingInput.value = id;
    clearTrackingError();

    if (!id) {
      showTrackingError("Enter a shipment ID.");
      return;
    }

    await lookupShipment(id);
  });

  document.getElementById("backButton")?.addEventListener("click", (event) => {
    event.preventDefault();
    if (isEmbeddedDashboardMap) {
      window.parent.postMessage({ type: "movara-dashboard-map-back" }, window.location.origin);
      return;
    }
    showStepOne();
    trackingInput.value = "";
    clearTrackingError();
    window.DeliveryApp.lastRequestedId = "";
    window.DeliveryApp.lastRequestedDocumentId = "";
    const query = new URLSearchParams(window.location.search);
    if (query.has("id")) {
      query.delete("id");
      const newUrl = `${window.location.pathname}${query.toString() ? `?${query.toString()}` : ""}`;
      window.history.replaceState(null, "", newUrl);
    }
  });

  document.getElementById("trackingFallbackBackButton")?.addEventListener("click", () => {
    document.getElementById("backButton")?.click();
    if (!isEmbeddedDashboardMap) trackingInput.focus();
  });

  const queryId = new URLSearchParams(window.location.search).get("id");
  if (queryId) {
    trackingInput.value = normalizeTrackingId(queryId);
    void lookupShipment(normalizeTrackingId(queryId));
  } else {
    showStepOne();
  }
})();
