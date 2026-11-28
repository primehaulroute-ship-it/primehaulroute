(() => {
  window.DeliveryApp = window.DeliveryApp || {};

  function initMap() {
    const config = window.DeliveryApp.config;
    if (!config || !window.L) return;

  const appContainer = document.getElementById("app");
  // Shipment changes are managed only from the dashboard's embedded map tab.
  // A signed-in admin visiting public Track & Trace can view the map, but not edit it.
  const isDashboardMapWorkspace = new URLSearchParams(window.location.search).get("dashboardMap") === "1"
    && window.parent !== window;

  const state = {
    routeMode: config.routeMode,
    routePolyline: null,
    routeOutline: null,
    routeLegLayers: [],
    originMarker: null,
    destinationMarker: null,
    currentLocationMarker: null,
    routeCoordinates: [],
    routeDistanceMetrics: null,
    liveRouteAnimationFrame: null,
    lastLiveRoutePositionBroadcastAt: 0,
    lastLiveRouteGeocodeAt: 0,
    routeLoading: false,
    interactionsEnabled: true,
    mapLoaded: false,
    committedCurrentLocation: null,
    pendingCurrentLocation: null,
    pendingEndpointLocation: null,
    endpointPreviewMarker: null,
    endpointPickerActive: false,
    endpointPickerStartProgress: null,
    startLocationPickerActive: false,
    startLocationPickerOriginal: null,
    pendingLiveRouteEnabled: null,
    pendingLiveEndpointStatus: null,
    pendingLiveTimerMinutes: null,
    locationAutomationWriteInProgress: false,
    locationAutomationWritePromise: Promise.resolve(),
    locationAutomationCompleting: false,
    readOnlyAutomationAtEndpoint: false,
    currentLocationEditing: false,
    currentModalMode: "status",
    routeInvalid: false,
    routeAddressesValidated: false,
    currentLocationGeo: {
      lastGeocodedLatLng: null,
      lastGeocodeAt: 0,
      requestInFlight: false,
      requestToken: 0,
      pendingTimer: null
    }
  };

  // Nominatim's public endpoint asks clients to keep requests to one per
  // second. Serialize address searches and reverse-geocoding through one queue
  // so resolving origin and destination concurrently does not cause 429s.
  let lastNominatimRequestAt = 0;
  let nominatimRequestQueue = Promise.resolve();
  const fetchNominatim = (url) => {
    const request = nominatimRequestQueue.then(async () => {
      const remaining = 1100 - (Date.now() - lastNominatimRequestAt);
      if (remaining > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, remaining));
      }
      lastNominatimRequestAt = Date.now();
      return fetch(url, { headers: { "Accept-Language": "en" } });
    });
    nominatimRequestQueue = request.catch(() => {});
    return request;
  };

  const map = L.map("map", {
    zoomControl: false,
    scrollWheelZoom: true,
    doubleClickZoom: true,
    attributionControl: true
  });

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  function setMapInteractionsEnabled(enabled) {
    state.interactionsEnabled = enabled;
    const shouldEnable = enabled && state.mapLoaded;
    [map.dragging, map.scrollWheelZoom, map.doubleClickZoom, map.boxZoom, map.keyboard, map.touchZoom]
      .forEach((control) => {
        if (shouldEnable) control.enable();
        else control.disable();
      });
  }

  function createRouteIcon(type) {
    const origin = type === "origin";
    return L.divIcon({
      className: "route-marker",
      html: `<span style="background:${origin ? "#111" : "#d9f43d"};border-color:${origin ? "#f28c28" : "#111"}"></span>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });
  }

  function createCurrentLocationIcon(isPending = false) {
    return L.divIcon({
      className: `current-location-marker${isPending ? ' current-location-marker--pending' : ''}`,
      html: '<span class="current-location-pulse"></span><span class="current-location-pin"></span>',
      iconSize: [34, 34],
      iconAnchor: [17, 17]
    });
  }

  function shouldDisplayStatusAsCurrentLocation(status) {
    const normalizedStatus = String(status || '')
      .trim()
      .toLowerCase()
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ');

    return !['in transit', 'pending', 'out for delivery'].includes(normalizedStatus);
  }

  function hasInTransitHistory() {
    return (window.DeliveryApp.config?.history || []).some((entry) => {
      const status = String(entry?.status || '')
        .trim()
        .toLowerCase()
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ');
      return status === 'in transit';
    });
  }

  function updateCurrentLocationSectionLabel() {
    const sectionLabel = document.querySelector('#currentLocationBadge small');
    if (sectionLabel) sectionLabel.textContent = 'Current location';
  }

  function formatCurrentLocationCityState(location) {
    const clean = (value) => String(value || '').trim()
      .replace(/\b\d{4,10}(?:-\d{4})?\b/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    let city = clean(location?.city);
    const state = clean(location?.state || location?.province);
    if (/\b(district|county|township|subdistrict)\b/i.test(city)) {
      const originCity = clean(window.DeliveryApp?.config?.delivery?.origin?.city);
      if (originCity && !/\b(district|county|township|subdistrict)\b/i.test(originCity)) city = originCity;
    }
    return [city, state].filter(Boolean).join(', ') || 'Current location';
  }

  function emitCurrentLocationPosition(location) {
    if (!location) return;

    const latitude = Number(location.latitude);
    const longitude = Number(location.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    const normalized = normalizeCurrentLocationData(location, [latitude, longitude]);
    const cityState = formatCurrentLocationCityState(normalized);

    // Keep the map badge and all tracking-panel listeners on the same live
    // position object. Nothing here moves or pans the map viewport.
    updateCurrentLocationSectionLabel();

    const mapLabel = document.getElementById('currentLocationLabel');
    if (mapLabel) mapLabel.textContent = cityState;

    const sidebarLabel = document.getElementById('currentLocationCity');
    if (sidebarLabel) sidebarLabel.textContent = cityState;

    const marker = state.currentLocationMarker;
    if (marker) {
      const tooltip = marker.getTooltip?.();
      if (tooltip) tooltip.setContent(cityState);
      else marker.bindTooltip(cityState, {
        direction: 'top',
        offset: [0, -16],
        className: 'current-location-tooltip'
      });
    }

    window.dispatchEvent(new CustomEvent('currentLocationPositionUpdated', {
      detail: { currentLocation: { ...normalized } }
    }));
  }

  function distanceBetweenLocations(a, b) {
    if (!a || !b) return Infinity;
    const aLat = Number(a.latitude);
    const aLng = Number(a.longitude);
    const bLat = Number(b.latitude);
    const bLng = Number(b.longitude);
    if (![aLat, aLng, bLat, bLng].every(Number.isFinite)) return Infinity;
    return map.distance([aLat, aLng], [bLat, bLng]);
  }

  async function refreshCurrentLocationCityState(latlng, { immediate = false } = {}) {
    const latitude = Number(latlng?.lat ?? latlng?.[0]);
    const longitude = Number(latlng?.lng ?? latlng?.[1]);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    const geo = state.currentLocationGeo;
    const now = Date.now();
    const last = geo.lastGeocodedLatLng;
    const movedSinceLastGeocode = !last || distanceBetweenLocations(
      { latitude, longitude },
      { latitude: last.lat, longitude: last.lng }
    ) >= 150;
    const minInterval = immediate ? 0 : 1800;

    if (!movedSinceLastGeocode || now - geo.lastGeocodeAt < minInterval) {
      return;
    }

    if (geo.requestInFlight) {
      geo.requestToken += 1;
      return;
    }

    geo.requestInFlight = true;
    const token = ++geo.requestToken;
    try {
      const locationDetails = await reverseGeocodeLocation(L.latLng(latitude, longitude));
      if (token !== geo.requestToken) return;

      geo.lastGeocodeAt = Date.now();
      geo.lastGeocodedLatLng = { lat: latitude, lng: longitude };

      const markerLatLng = state.currentLocationMarker?.getLatLng?.();
      if (!markerLatLng) return;

      const current = state.pendingCurrentLocation
        || state.committedCurrentLocation
        || window.DeliveryApp.config?.currentLocation
        || {};
      const liveLocation = normalizeCurrentLocationData(
        { ...current, ...(locationDetails || {}) },
        [markerLatLng.lat, markerLatLng.lng]
      );

      state.pendingCurrentLocation = state.currentLocationEditing
        ? liveLocation
        : state.pendingCurrentLocation;
      if (!state.currentLocationEditing) {
        state.committedCurrentLocation = {
          ...(state.committedCurrentLocation || {}),
          ...liveLocation
        };
        if (window.DeliveryApp.config) {
          window.DeliveryApp.config.currentLocation = {
            ...(window.DeliveryApp.config.currentLocation || {}),
            ...liveLocation
          };
        }
      }

      emitCurrentLocationPosition(liveLocation);
      dispatchCurrentLocationPreview(liveLocation);
    } catch (error) {
      console.error('Current location reverse geocode failed:', error);
    } finally {
      geo.requestInFlight = false;
    }
  }

  function scheduleCurrentLocationCityState(latlng, options = {}) {
    const geo = state.currentLocationGeo;
    if (geo.pendingTimer) window.clearTimeout(geo.pendingTimer);
    const delay = options.immediate ? 0 : 220;
    geo.pendingTimer = window.setTimeout(() => {
      geo.pendingTimer = null;
      void refreshCurrentLocationCityState(latlng, options);
    }, delay);
  }

  function isPendingStatus(status) {
    return String(status || '')
      .trim()
      .toLowerCase()
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ') === 'pending';
  }

  function normalizeStatusValue(status) {
    return String(status || "")
      .trim()
      .toLowerCase()
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ");
  }

  function isInTransitStatus(status) {
    return ["in transit", "in transit shipment", "transit"].includes(normalizeStatusValue(status));
  }

  function getCurrentShipmentStatus() {
    const shipment = window.DeliveryApp.config || {};
    return shipment.delivery?.status || shipment.currentLocation?.status || "";
  }

  function canAccessLiveRoute() {
    return isInTransitStatus(getCurrentShipmentStatus());
  }

  function updateLiveRouteEntryAvailability() {
    const button = document.getElementById("openLiveRouteModalButton");
    if (!button) return false;
    const allowed = canAccessLiveRoute();
    button.disabled = !allowed;
    button.setAttribute("aria-disabled", String(!allowed));
    button.title = allowed
      ? "Configure the shipment live route"
      : "Live Route is available only when the shipment status is In Transit.";
    return allowed;
  }

  function getLocationAutomationElapsedSeconds(automation, now = Date.now()) {
    const base = Math.max(0, Number(automation?.elapsedSeconds) || 0);
    if (!automation?.lastResumedAt) return base;
    const resumedAt = new Date(automation.lastResumedAt).getTime();
    if (!Number.isFinite(resumedAt)) return base;
    return base + Math.max(0, now - resumedAt) / 1000;
  }

  function getShipmentIdForLocationAutomation() {
    return window.DeliveryApp.lastRequestedId || window.DeliveryApp.config?.id;
  }

  async function persistLocationAutomation(automation, { silent = false } = {}) {
    const shipmentId = getShipmentIdForLocationAutomation();
    window.DeliveryApp.config.locationAutomation = automation;
    // The public Track & Trace view is read-only. Live-route settings can only
    // be persisted from the map embedded in the authenticated dashboard editor.
    if (!isDashboardMapWorkspace) return automation;
    if (!shipmentId || !window.DeliveryApp.data?.saveLocationAutomation) {
      const error = new Error("The live route could not be saved because the shipment session is unavailable.");
      if (!silent) throw error;
      console.error(error);
      return null;
    }

    // Serialize writes instead of dropping state changes while another save is
    // in flight. This matters when a status change pauses/resumes a route while
    // a modal close or route edit is also persisting automation state.
    const previousWrite = state.locationAutomationWritePromise || Promise.resolve();
    const write = previousWrite.catch(() => {}).then(() =>
      window.DeliveryApp.data.saveLocationAutomation(shipmentId, automation)
    );
    state.locationAutomationWritePromise = write;
    state.locationAutomationWriteInProgress = true;
    try {
      const saved = await write;
      const persisted = saved && typeof saved === "object" ? saved : automation;
      window.DeliveryApp.config.locationAutomation = persisted;
      return persisted;
    } catch (error) {
      console.error("Location automation update failed:", error);
      if (!silent) throw error;
      return null;
    } finally {
      if (state.locationAutomationWritePromise === write) {
        state.locationAutomationWriteInProgress = false;
      }
    }
  }

  function setLiveRouteControlsEnabled(enabled) {
    const active = Boolean(enabled);
    const liveControls = document.getElementById("currentLocationLiveControls");
    const fields = document.getElementById("currentLocationAutomationFields");
    liveControls?.classList.add("is-visible");
    fields?.classList.add("is-visible");
    [
      "pickCurrentLocationEndpointButton",
      "currentLocationEndStatusSelect",
      "currentLocationTimerMinutes"
    ].forEach((id) => {
      const control = document.getElementById(id);
      if (control) control.disabled = !active;
    });
  }

  function hideLocationModals() {
    ["currentLocationModal", "liveRouteModal"].forEach((id) => {
      const modal = document.getElementById(id);
      modal?.classList.remove("is-open", "is-minimized");
      modal?.setAttribute("aria-hidden", "true");
    });
  }

  function reopenActiveLocationModal() {
    const location = state.pendingCurrentLocation || state.committedCurrentLocation || window.DeliveryApp.config?.currentLocation || {};
    if (state.currentModalMode === "live-route" && canAccessLiveRoute()) {
      showLiveRouteConfirmation(location);
      return;
    }
    state.currentModalMode = "status";
    showCurrentLocationConfirmation(location);
  }

  function syncCurrentLocationMarkerPickMode() {
    const marker = state.currentLocationMarker;
    const enabled = Boolean(state.endpointPickerActive || state.startLocationPickerActive);
    if (marker?.dragging) {
      if (enabled && window.DeliveryApp.currentLocationEditorAuthenticated) {
        marker.dragging.enable();
      } else {
        marker.dragging.disable();
      }
    }
    document.body.classList.toggle("endpoint-marker-pick-mode", Boolean(state.endpointPickerActive));
    document.body.classList.toggle("start-location-picker-mode", Boolean(state.startLocationPickerActive));
  }

  function setCurrentLocationMarkerEndpointPickMode(enabled) {
    syncCurrentLocationMarkerPickMode();
  }

  function setCurrentLocationMarkerStartPickMode(enabled) {
    syncCurrentLocationMarkerPickMode();
  }

  function clearEndpointPreviewMarker() {
    if (state.endpointPreviewMarker) {
      map.removeLayer(state.endpointPreviewMarker);
      state.endpointPreviewMarker = null;
    }
  }

  function setEndpointPreviewMarker(location) {
    clearEndpointPreviewMarker();
    if (!location) return;
    const lat = Number(location.latitude);
    const lng = Number(location.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    state.endpointPreviewMarker = L.marker([lat, lng], {
      icon: createRouteIcon("destination"),
      zIndexOffset: 9000
    }).addTo(map);
    const cityState = [location.city, location.state].filter(Boolean).join(", ");
    state.endpointPreviewMarker.bindTooltip(cityState || "Endpoint", {
      direction: "top",
      offset: [0, -14],
      className: "current-location-tooltip"
    }).openTooltip();
  }

  function updateEndpointLabel(location) {
    const label = document.getElementById("currentLocationEndpointLabel");
    if (!label) return;
    const cityState = [location?.city, location?.state].filter(Boolean).join(", ");
    label.textContent = cityState || "Pick a location on the map";
  }

  function startStartingPointPicker() {
    if (!window.DeliveryApp.currentLocationEditorAuthenticated || !state.currentLocationMarker) return;

    const current = state.pendingCurrentLocation || state.committedCurrentLocation || window.DeliveryApp.config?.currentLocation;
    const markerLatLng = state.currentLocationMarker.getLatLng?.();
    if (!markerLatLng) return;

    state.startLocationPickerOriginal = current ? { ...current } : null;
    state.startLocationPickerActive = true;
    state.endpointPickerActive = false;
    state.endpointPickerStartProgress = null;
    syncCurrentLocationMarkerPickMode();

    hideLocationModals();
    setCurrentLocationSaveButtonVisible(false);
    state.currentLocationMarker.bringToFront?.();
    showCurrentLocationSnackbar("Set current location", 0, "Cancel", () => {
      cancelStartingPointPicker(false);
      showCurrentLocationSnackbar("Current location selection canceled");
    });
  }

  function restoreStartingPointPickerOriginal() {
    const original = state.startLocationPickerOriginal;
    if (!original || !state.currentLocationMarker) return;
    const lat = Number(original.latitude);
    const lng = Number(original.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const routePoint = constrainCurrentLocationToRoute(L.latLng(lat, lng)) || L.latLng(lat, lng);
      const restored = normalizeCurrentLocationData(original, routePoint);
      state.currentLocationMarker.setLatLng(routePoint, { animate: false });
      state.pendingCurrentLocation = restored;
      dispatchCurrentLocationPreview(restored);
      updateCurrentLocation({ ...restored, coordinates: [routePoint.lat, routePoint.lng] });
    }
  }

  function cancelStartingPointPicker(reopenModal = false) {
    const wasPicking = state.startLocationPickerActive;
    if (wasPicking) restoreStartingPointPickerOriginal();
    state.startLocationPickerActive = false;
    state.startLocationPickerOriginal = null;
    document.body.classList.remove("start-location-picker-mode");
    syncCurrentLocationMarkerPickMode();
    setCurrentLocationSaveButtonVisible(true);
    if (reopenModal && wasPicking) reopenActiveLocationModal();
  }

  async function pickStartingPointFromMarker(event) {
    if (!state.startLocationPickerActive || !event?.target) return;

    const constrainToRoute = isLiveRoutePositionConstrained();
    // The current-location marker must remain on the rendered route even
    // after a live route has ended or been stopped. The automation flag only
    // controls the optional start/end progress restrictions below.
    const selectedLatLng = constrainCurrentLocationToRoute(event.target.getLatLng()) || event.target.getLatLng();
    const snapped = selectedLatLng;
    const selectedProgress = constrainToRoute ? getRouteProgress(selectedLatLng, state.routeCoordinates) : null;
    const originProgress = constrainToRoute ? getRouteProgress(state.originMarker?.getLatLng?.(), state.routeCoordinates) : null;
    const endpoint = constrainToRoute
      ? (state.pendingEndpointLocation || window.DeliveryApp.config?.locationAutomation?.endpoint || null)
      : null;
    const endpointProgress = endpoint && Number.isFinite(Number(endpoint.latitude)) && Number.isFinite(Number(endpoint.longitude))
      ? getRouteProgress(L.latLng(Number(endpoint.latitude), Number(endpoint.longitude)), state.routeCoordinates)
      : null;

    if (constrainToRoute && selectedProgress && originProgress && selectedProgress.ratio < originProgress.ratio - 0.0005) {
      restoreStartingPointPickerOriginal();
      showCurrentLocationSnackbar("Pick a starting point on the route.");
      return;
    }

    if (constrainToRoute && endpointProgress && selectedProgress && selectedProgress.ratio >= endpointProgress.ratio - 0.0005) {
      restoreStartingPointPickerOriginal();
      showCurrentLocationSnackbar("Starting point must be before the endpoint.");
      return;
    }

    if (snapped) event.target.setLatLng(snapped, { animate: false });
    const locationDetails = await reverseGeocodeLocation(selectedLatLng);
    const picked = normalizeCurrentLocationData(locationDetails || {}, selectedLatLng);
    state.pendingCurrentLocation = picked;
    dispatchCurrentLocationPreview(picked);
    updateCurrentLocation({ ...picked, coordinates: [picked.latitude, picked.longitude] });

    state.startLocationPickerActive = false;
    state.startLocationPickerOriginal = null;
    document.body.classList.remove("start-location-picker-mode", "endpoint-marker-pick-mode");
    syncCurrentLocationMarkerPickMode();
    setCurrentLocationSaveButtonVisible(true);
    showCurrentLocationSnackbar("Current location selected");
    reopenActiveLocationModal();
  }

  function startEndpointPicker() {
    if (!window.DeliveryApp.currentLocationEditorAuthenticated || !state.currentLocationMarker || !canAccessLiveRoute()) {
      if (!canAccessLiveRoute()) showCurrentLocationSnackbar("Live Route is available only when the shipment status is In Transit.");
      return;
    }
    const startLocation = state.pendingCurrentLocation || state.committedCurrentLocation || window.DeliveryApp.config?.currentLocation;
    const startLatLng = startLocation && Number.isFinite(Number(startLocation.latitude)) && Number.isFinite(Number(startLocation.longitude))
      ? L.latLng(Number(startLocation.latitude), Number(startLocation.longitude))
      : state.currentLocationMarker.getLatLng();
    const startProgress = getRouteProgress(startLatLng, state.routeCoordinates);
    state.endpointPickerStartProgress = startProgress ? startProgress.ratio : 0;
    state.startLocationPickerActive = false;
    state.startLocationPickerOriginal = null;
    state.endpointPickerActive = true;
    state.pendingLiveRouteEnabled = true;
    document.body.classList.add("endpoint-picker-active");
    syncCurrentLocationMarkerPickMode();

    // Keep the full modal out of the track view while the endpoint is being
    // picked. Use the snackbar as the lightweight instruction instead.
    hideLocationModals();
    document.getElementById("endpointPickerHint")?.classList.remove("is-visible");
    setCurrentLocationSaveButtonVisible(false);
    state.currentLocationMarker.bringToFront?.();
    showCurrentLocationSnackbar("Pick endpoint", 0, "Cancel", () => {
      cancelEndpointPicker(false);
      showCurrentLocationSnackbar("Endpoint selection canceled");
    });
  }

  function restoreCommittedCurrentLocationMarker() {
    const committed = state.pendingCurrentLocation || state.committedCurrentLocation;
    if (!committed || !state.currentLocationMarker) return;
    state.currentLocationMarker.setLatLng([committed.latitude, committed.longitude]);
    updateCurrentLocation({ ...committed, coordinates: [committed.latitude, committed.longitude] });
  }

  function cancelEndpointPicker(reopenModal = true) {
    const wasPicking = state.endpointPickerActive;
    state.endpointPickerActive = false;
    state.endpointPickerStartProgress = null;
    state.startLocationPickerActive = false;
    state.startLocationPickerOriginal = null;
    document.body.classList.remove("endpoint-picker-active");
    syncCurrentLocationMarkerPickMode();
    document.getElementById("endpointPickerHint")?.classList.remove("is-visible");
    restoreCommittedCurrentLocationMarker();
    setCurrentLocationSaveButtonVisible(true);
    if (reopenModal && wasPicking) reopenActiveLocationModal();
  }

  async function pickEndpointFromMarker(event) {
    if (!state.endpointPickerActive || !event?.target) return;

    const startProgress = Number.isFinite(state.endpointPickerStartProgress)
      ? state.endpointPickerStartProgress
      : 0;
    const snapped = getClosestRoutePoint(event.target.getLatLng(), state.routeCoordinates);
    const selectedLatLng = snapped || event.target.getLatLng();
    const selectedProgress = getRouteProgress(selectedLatLng, state.routeCoordinates);

    // The endpoint must stay ahead of the current starting point on the
    // origin -> destination route. This prevents selecting a point behind
    // the current location or travelling back toward the origin.
    if (selectedProgress && selectedProgress.ratio <= startProgress + 0.0005) {
      const startLocation = state.pendingCurrentLocation || state.committedCurrentLocation || window.DeliveryApp.config?.currentLocation;
      if (startLocation && Number.isFinite(Number(startLocation.latitude)) && Number.isFinite(Number(startLocation.longitude))) {
        event.target.setLatLng([Number(startLocation.latitude), Number(startLocation.longitude)]);
      }
      const statusText = document.getElementById("liveRouteModalStatus");
      if (statusText) {
        statusText.textContent = "Choose an ending location ahead of the current location.";
        statusText.classList.add("is-error");
      }
      return;
    }

    if (snapped) event.target.setLatLng(snapped);

    const locationDetails = await reverseGeocodeLocation(selectedLatLng);
    state.pendingEndpointLocation = normalizeCurrentLocationData(locationDetails || {}, selectedLatLng);
    state.endpointPickerActive = false;
    state.endpointPickerStartProgress = null;
    document.body.classList.remove("endpoint-picker-active");
    syncCurrentLocationMarkerPickMode();
    document.getElementById("endpointPickerHint")?.classList.remove("is-visible");
    setCurrentLocationSaveButtonVisible(true);
    const endpoint = state.pendingEndpointLocation;
    if (state.currentLocationMarker) {
      state.currentLocationMarker.bindTooltip([endpoint.city, endpoint.state].filter(Boolean).join(", ") || "Endpoint", {
        direction: "top",
        offset: [0, -16],
        className: "current-location-tooltip",
        permanent: false
      }).openTooltip();

      // The current-location marker is also used to pick the endpoint.
      // Once the endpoint has been captured, immediately restore the marker
      // to the actual current/starting location so reopening the modal does
      // not mistake the endpoint for the current location.
      const startingLocation = state.pendingCurrentLocation
        || state.committedCurrentLocation
        || window.DeliveryApp.config?.currentLocation
        || null;
      if (startingLocation
        && Number.isFinite(Number(startingLocation.latitude))
        && Number.isFinite(Number(startingLocation.longitude))) {
        state.currentLocationMarker.setLatLng([
          Number(startingLocation.latitude),
          Number(startingLocation.longitude)
        ]);
        updateCurrentLocation({
          ...startingLocation,
          coordinates: [Number(startingLocation.latitude), Number(startingLocation.longitude)]
        });
        window.setTimeout(() => {
          state.currentLocationMarker?.closeTooltip?.();
        }, 900);
      }
    }
    // Keep the modal closed after endpoint selection. The map control is the
    // explicit way to reopen the full editor when the user is ready to review
    // or save the selected endpoint.
    hideLocationModals();
    showCurrentLocationSnackbar("Endpoint selected");
    reopenActiveLocationModal();
  }

  async function reconcileLocationAutomationForStatus(status) {
    const automation = window.DeliveryApp.config?.locationAutomation;
    if (!automation?.enabled) return;

    // Live-route movement is active only when BOTH conditions are true:
    // the automation is enabled and the shipment status is In Transit.
    const shouldRun = isInTransitStatus(status);
    const hasResumeTime = Boolean(automation.lastResumedAt);

    if (shouldRun && !hasResumeTime) {
      const resumedAutomation = {
        ...automation,
        lastResumedAt: new Date().toISOString()
      };
      window.DeliveryApp.config.locationAutomation = resumedAutomation;
      const saved = await persistLocationAutomation(resumedAutomation, { silent: true });
      if (!saved) window.DeliveryApp.config.locationAutomation = automation;
      else scheduleLiveRouteAnimation();
      return;
    }

    if (!shouldRun && hasResumeTime) {
      const pausedAutomation = {
        ...automation,
        elapsedSeconds: Math.min(
          Math.max(0, Number(automation.durationSeconds) || 0),
          getLocationAutomationElapsedSeconds(automation)
        ),
        lastResumedAt: null
      };
      window.DeliveryApp.config.locationAutomation = pausedAutomation;
      const saved = await persistLocationAutomation(pausedAutomation, { silent: true });
      if (!saved) window.DeliveryApp.config.locationAutomation = automation;
      stopLiveRouteAnimation();
    } else if (shouldRun) {
      scheduleLiveRouteAnimation();
    }
  }

  function isLiveRoutePositionConstrained() {
    const automation = window.DeliveryApp.config?.locationAutomation;
    return Boolean(automation?.enabled && !automation.completedAt && !automation.stoppedAt);
  }

  function isLocationAutomationRunning() {
    const automation = window.DeliveryApp.config?.locationAutomation;
    const currentStatus = window.DeliveryApp.config?.delivery?.status
      || window.DeliveryApp.config?.currentLocation?.status
      || '';
    return Boolean(
      automation?.enabled
      && automation?.lastResumedAt
      && isInTransitStatus(currentStatus)
      && !state.currentLocationEditing
      && !state.locationAutomationCompleting
      && !state.readOnlyAutomationAtEndpoint
    );
  }

  async function completeLocationAutomation() {
    if (!isDashboardMapWorkspace) return;
    const automation = window.DeliveryApp.config?.locationAutomation;
    if (!automation?.enabled || state.locationAutomationCompleting) return;

    state.locationAutomationCompleting = true;
    const endpoint = automation.endpoint;
    const shipmentId = getShipmentIdForLocationAutomation();
    const endpointStatus = automation.endStatus || "Delivered";

    try {
      const nextLocation = {
        latitude: Number(endpoint?.latitude),
        longitude: Number(endpoint?.longitude),
        city: String(endpoint?.city || ""),
        state: String(endpoint?.state || ""),
        address: ""
      };

      if (!shipmentId || !window.DeliveryApp.data?.completeLocationAutomation) {
        throw new Error("The live route could not be completed because the shipment session is unavailable.");
      }
      // One idempotent backend operation commits the endpoint, status, history
      // and disabled route state. A retry cannot append duplicate history.
      const completion = await window.DeliveryApp.data.completeLocationAutomation(shipmentId, automation.routeId);
      const saved = completion.currentLocation || nextLocation;
      const completedAutomation = completion.locationAutomation || {
        ...automation,
        enabled: false,
        endpoint: null,
        endRouteRatio: null,
        elapsedSeconds: Number(automation.durationSeconds) || 0,
        lastResumedAt: null
      };
      state.committedCurrentLocation = saved;
      window.DeliveryApp.config.currentLocation = saved;
      window.DeliveryApp.config.locationAutomation = completedAutomation;
      if (window.DeliveryApp.config.delivery) window.DeliveryApp.config.delivery.status = endpointStatus;
      const historyEntry = completion.historyEntry || {
        ...saved,
        status: endpointStatus,
        routeId: automation.routeId,
        updatedAt: saved.updatedAt || new Date().toISOString()
      };
      if (!(window.DeliveryApp.config.history || []).some((item) => item.routeId && item.routeId === automation.routeId)) {
        window.DeliveryApp.config.history = [
          ...(window.DeliveryApp.config.history || []),
          historyEntry
        ];
      }
      state.pendingCurrentLocation = null;
      state.pendingEndpointLocation = null;
      state.pendingLiveRouteEnabled = null;
      state.pendingLiveEndpointStatus = null;
      state.pendingLiveTimerMinutes = null;
      state.liveRouteStartLocation = null;
      clearEndpointPreviewMarker();
      updateEndpointLabel(null);
      updateCurrentLocation({ ...saved, coordinates: [saved.latitude, saved.longitude] });

      if (shipmentId) {
        window.dispatchEvent(new CustomEvent("deliveryStatusUpdated", {
          detail: {
            status: endpointStatus,
            currentLocation: window.DeliveryApp.config.currentLocation || null,
            locationChanged: true,
            source: "location-automation-complete"
          }
        }));
      }
    } catch (error) {
      console.error("Location automation completion failed:", error);
      // Retry after a short pause if the route is still active. This preserves
      // the earlier retry behavior without issuing requests every animation frame.
      window.setTimeout(() => {
        if (window.DeliveryApp.config?.locationAutomation?.enabled && !document.hidden) {
          scheduleLiveRouteAnimation();
        }
      }, 1500);
    } finally {
      state.locationAutomationCompleting = false;
    }
  }

  async function stopLocationAutomationAtCurrentPosition(automation) {
    const shipmentId = getShipmentIdForLocationAutomation();
    const routeId = String(automation?.routeId || "");
    if (!shipmentId || !window.DeliveryApp.data?.stopLocationAutomation) {
      throw new Error("The live route could not be stopped because the shipment session is unavailable.");
    }

    // Wait for the modal-open pause checkpoint to finish before calculating the
    // final position. This prevents saving a marker that is ahead of the stored timer.
    await (state.locationAutomationWritePromise || Promise.resolve()).catch(() => {});
    const latestAutomation = window.DeliveryApp.config?.locationAutomation || automation;
    const livePosition = getLiveRoutePosition(latestAutomation);
    const markerPosition = state.currentLocationMarker?.getLatLng?.();
    const stoppedPoint = livePosition?.routePoint || markerPosition;
    if (!stoppedPoint || !Number.isFinite(Number(stoppedPoint.lat)) || !Number.isFinite(Number(stoppedPoint.lng))) {
      throw new Error("The current live-route position could not be determined. Please try again.");
    }

    let addressDetails = null;
    try {
      addressDetails = await reverseGeocodeLocation(stoppedPoint);
    } catch (error) {
      console.warn("Unable to resolve the stopped live-route address:", error);
    }

    const existingLocation = state.committedCurrentLocation
      || window.DeliveryApp.config?.currentLocation
      || {};
    const stoppedLocation = normalizeCurrentLocationData(
      { ...existingLocation, ...(addressDetails || {}) },
      [stoppedPoint.lat, stoppedPoint.lng]
    );
    stoppedLocation.status = getCurrentShipmentStatus() || "In Transit";

    const result = await window.DeliveryApp.data.stopLocationAutomation(shipmentId, {
      routeId,
      currentLocation: stoppedLocation
    });
    const saved = result.currentLocation || stoppedLocation;
    const savedAutomation = result.locationAutomation || {
      ...latestAutomation,
      enabled: false,
      endpoint: null,
      endRouteRatio: null,
      lastResumedAt: null,
      stoppedAt: new Date().toISOString(),
      stoppedRouteId: routeId
    };
    const savedRouteId = String(savedAutomation.routeId || routeId);

    state.committedCurrentLocation = saved;
    state.pendingCurrentLocation = null;
    state.pendingEndpointLocation = null;
    state.currentLocationEditing = false;
    state.pendingLiveRouteEnabled = null;
    state.pendingLiveEndpointStatus = null;
    state.pendingLiveTimerMinutes = null;
    state.liveRouteStartLocation = null;
    window.DeliveryApp.config.currentLocation = saved;
    window.DeliveryApp.config.locationAutomation = savedAutomation;
    if (result.outcome === "completed" && window.DeliveryApp.config.delivery) {
      window.DeliveryApp.config.delivery.status = saved.status || savedAutomation.endStatus || "Delivered";
    }
    const historyEntry = result.historyEntry || {
      ...saved,
      status: saved.status || getCurrentShipmentStatus(),
      routeId,
      source: result.outcome === "completed" ? "live-route" : "live-route-stop",
      updatedAt: saved.updatedAt || new Date().toISOString()
    };
    if (!(window.DeliveryApp.config.history || []).some((item) => item.routeId === savedRouteId && item.source === historyEntry.source)) {
      window.DeliveryApp.config.history = [...(window.DeliveryApp.config.history || []), historyEntry];
    }

    stopLiveRouteAnimation();
    clearEndpointPreviewMarker();
    updateEndpointLabel(null);
    state.currentLocationMarker?.setLatLng([Number(saved.latitude), Number(saved.longitude)], { animate: false });
    updateCurrentLocation({ ...saved, coordinates: [saved.latitude, saved.longitude] });
    dispatchCurrentLocationPreview(saved);
    window.dispatchEvent(new CustomEvent("deliveryStatusUpdated", {
      detail: {
        status: saved.status || getCurrentShipmentStatus(),
        currentLocation: saved,
        locationChanged: true,
        source: result.outcome === "completed" ? "location-automation-complete" : "location-automation-stop"
      }
    }));
    return result.outcome || "stopped";
  }

  function snapCurrentLocationMarkerToRoute(latlng, {verifyFrame = true} = {}) {
    const marker = state.currentLocationMarker;
    if (!marker || !latlng || !Array.isArray(state.routeCoordinates) || state.routeCoordinates.length < 2) return null;

    // Snap against the exact route geometry currently rendered on the map.
    // This moves only the marker; it never changes the map viewport.
    const snapped = getClosestRoutePoint(latlng, state.routeCoordinates);
    if (!snapped) return null;

    const current = marker.getLatLng?.();
    if (!current || current.distanceTo(snapped) > 0.01) {
      marker.setLatLng(snapped, {animate: false});
    }

    // One render-frame correction removes tiny projection/rounding drift
    // without panning, zooming, or otherwise shaking the map.
    if (verifyFrame && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => {
        if (!state.currentLocationMarker || !Array.isArray(state.routeCoordinates)) return;
        const currentPoint = state.currentLocationMarker.getLatLng?.();
        const corrected = currentPoint
          ? getClosestRoutePoint(currentPoint, state.routeCoordinates)
          : null;
        if (corrected && currentPoint.distanceTo(corrected) > 0.01) {
          state.currentLocationMarker.setLatLng(corrected, {animate: false});
        }
      });
    }

    return snapped;
  }

  function getRoutePointAtRatio(ratio, coordinates) {
    if (!Array.isArray(coordinates) || coordinates.length < 2) return null;
    const clampedRatio = Math.max(0, Math.min(1, Number(ratio) || 0));
    if (clampedRatio <= 0) return L.latLng(coordinates[0]);
    if (clampedRatio >= 1) return L.latLng(coordinates[coordinates.length - 1]);

    // Build distance metrics once per route. Reusing them keeps 60fps marker
    // animation inexpensive even when the road geometry contains many points.
    let metrics = state.routeDistanceMetrics;
    if (!metrics || metrics.coordinates !== coordinates) {
      const cumulativeDistances = [0];
      for (let index = 1; index < coordinates.length; index += 1) {
        const start = L.latLng(coordinates[index - 1]);
        const end = L.latLng(coordinates[index]);
        cumulativeDistances.push(cumulativeDistances[index - 1] + start.distanceTo(end));
      }
      metrics = {
        coordinates,
        cumulativeDistances,
        totalDistance: cumulativeDistances[cumulativeDistances.length - 1] || 0
      };
      state.routeDistanceMetrics = metrics;
    }

    if (metrics.totalDistance <= 0) return L.latLng(coordinates[0]);
    const targetDistance = metrics.totalDistance * clampedRatio;
    const cumulative = metrics.cumulativeDistances;
    let low = 1;
    let high = cumulative.length - 1;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (cumulative[middle] < targetDistance) low = middle + 1;
      else high = middle;
    }

    const index = low;
    const segmentDistance = cumulative[index] - cumulative[index - 1];
    const segmentRatio = segmentDistance > 0
      ? Math.max(0, Math.min(1, (targetDistance - cumulative[index - 1]) / segmentDistance))
      : 0;
    const start = L.latLng(coordinates[index - 1]);
    const end = L.latLng(coordinates[index]);
    return L.latLng(
      start.lat + (end.lat - start.lat) * segmentRatio,
      start.lng + (end.lng - start.lng) * segmentRatio
    );
  }

  function getLiveRoutePosition(automation, now = Date.now()) {
    if (!automation?.enabled || !Array.isArray(state.routeCoordinates) || state.routeCoordinates.length < 2) return null;
    const durationSeconds = Math.max(1, Number(automation.durationSeconds) || 1);
    const elapsedSeconds = getLocationAutomationElapsedSeconds(automation, now);
    const progress = Math.max(0, Math.min(1, elapsedSeconds / durationSeconds));
    const startLat = Number(automation.start?.latitude);
    const startLng = Number(automation.start?.longitude);
    const endLat = Number(automation.endpoint?.latitude);
    const endLng = Number(automation.endpoint?.longitude);
    if (![startLat, startLng, endLat, endLng].every(Number.isFinite)) return null;

    const storedStartRatio = automation.startRouteRatio === null || automation.startRouteRatio === undefined || automation.startRouteRatio === ""
      ? NaN
      : Number(automation.startRouteRatio);
    const storedEndRatio = automation.endRouteRatio === null || automation.endRouteRatio === undefined || automation.endRouteRatio === ""
      ? NaN
      : Number(automation.endRouteRatio);
    const startRouteProgress = Number.isFinite(storedStartRatio)
      ? storedStartRatio
      : getRouteProgress(L.latLng(startLat, startLng), state.routeCoordinates)?.ratio;
    const endRouteProgress = Number.isFinite(storedEndRatio)
      ? storedEndRatio
      : getRouteProgress(L.latLng(endLat, endLng), state.routeCoordinates)?.ratio;
    if (!Number.isFinite(startRouteProgress) || !Number.isFinite(endRouteProgress) || endRouteProgress <= startRouteProgress) return null;

    const routeRatio = startRouteProgress + ((endRouteProgress - startRouteProgress) * progress);
    const routePoint = getRoutePointAtRatio(routeRatio, state.routeCoordinates);
    return routePoint ? { routePoint, progress, routeRatio } : null;
  }

  function stopLiveRouteAnimation() {
    if (state.liveRouteAnimationFrame !== null) {
      window.cancelAnimationFrame(state.liveRouteAnimationFrame);
      state.liveRouteAnimationFrame = null;
    }
  }

  function scheduleLiveRouteAnimation() {
    if (state.liveRouteAnimationFrame !== null || document.hidden || !isLocationAutomationRunning()) return;
    if (!state.currentLocationMarker || state.routeCoordinates.length < 2) return;

    const tick = (frameTime) => {
      state.liveRouteAnimationFrame = null;
      animateLocationAutomation(frameTime);
      if (!document.hidden && isLocationAutomationRunning() && state.currentLocationMarker) {
        state.liveRouteAnimationFrame = window.requestAnimationFrame(tick);
      }
    };
    state.liveRouteAnimationFrame = window.requestAnimationFrame(tick);
  }

  function animateLocationAutomation(frameTime = (window.performance?.now?.() || Date.now())) {
    const automation = window.DeliveryApp.config?.locationAutomation;
    const marker = state.currentLocationMarker;
    const currentStatus = window.DeliveryApp.config?.delivery?.status || window.DeliveryApp.config?.currentLocation?.status || "";

    if (!automation?.enabled || !marker || state.locationAutomationCompleting || state.currentLocationEditing || state.readOnlyAutomationAtEndpoint) return;
    if (!isInTransitStatus(currentStatus)) {
      if (automation.lastResumedAt) void reconcileLocationAutomationForStatus(currentStatus);
      return;
    }
    if (!automation.lastResumedAt) {
      void reconcileLocationAutomationForStatus(currentStatus);
      return;
    }

    const livePosition = getLiveRoutePosition(automation);
    if (!livePosition) return;
    const { routePoint, progress } = livePosition;

    // The route point is calculated by distance along the exact route geometry.
    // Updating it on every animation frame avoids the visible 250ms jumps.
    marker.setLatLng(routePoint, { animate: false });
    const existing = state.committedCurrentLocation
      || window.DeliveryApp.config?.currentLocation
      || {};
    const liveLocation = normalizeCurrentLocationData(existing, [routePoint.lat, routePoint.lng]);

    // Do not dispatch DOM updates or reverse-geocode on every frame. The marker
    // moves at display refresh rate; labels and tracking panels update at a
    // lower cadence to avoid unnecessary work and geocoder throttling.
    if (!state.lastLiveRoutePositionBroadcastAt || frameTime - state.lastLiveRoutePositionBroadcastAt >= 500 || progress >= 1) {
      emitCurrentLocationPosition(liveLocation);
      state.lastLiveRoutePositionBroadcastAt = frameTime;
    }
    if (!state.lastLiveRouteGeocodeAt || frameTime - state.lastLiveRouteGeocodeAt >= 2200 || progress >= 1) {
      scheduleCurrentLocationCityState(routePoint);
      state.lastLiveRouteGeocodeAt = frameTime;
    }

    if (progress >= 1) {
      // Finish on the exact route endpoint. Public Track & Trace remains
      // read-only; the dashboard workspace performs the idempotent completion.
      marker.setLatLng(routePoint, { animate: false });
      if (isDashboardMapWorkspace) {
        void completeLocationAutomation();
      } else {
        state.readOnlyAutomationAtEndpoint = true;
      }
      stopLiveRouteAnimation();
    }
  }

  function setCurrentLocationPendingState(isPending) {
    const marker = state.currentLocationMarker;
    if (!marker) return;
    const element = marker.getElement();
    if (!element) return;
    element.classList.toggle('current-location-marker--pending', isPending);
  }

  function getCurrentLocationSaveButton() {
    return document.getElementById("saveCurrentLocationButton");
  }

  function setCurrentLocationSaveButtonVisible(visible = true) {
    const button = getCurrentLocationSaveButton();
    if (!button) return;
    const canEdit = Boolean(window.DeliveryApp.currentLocationEditorAuthenticated);
    const shouldShow = canEdit && visible;
    button.classList.toggle("is-visible", shouldShow);
    button.setAttribute("aria-hidden", shouldShow ? "false" : "true");
  }

  function setCurrentLocationEditorAuthenticated(authenticated) {
    const canEditHere = Boolean(authenticated && isDashboardMapWorkspace);
    window.DeliveryApp.currentLocationEditorAuthenticated = canEditHere;
    const marker = state.currentLocationMarker;
    setCurrentLocationMarkerEndpointPickMode(state.endpointPickerActive);
    if (!canEditHere) {
      state.pendingCurrentLocation = null;
      state.pendingEndpointLocation = null;
      cancelEndpointPicker(false);
      setCurrentLocationSaveButtonVisible(false);
      closeCurrentLocationConfirmation();
    } else {
      setCurrentLocationSaveButtonVisible(true);
    }
  }

  function getSnapCurrentLocationButton() {
    return document.getElementById("snapCurrentLocationButton");
  }

  function updateSnapCurrentLocationButtonVisibility() {
    const button = getSnapCurrentLocationButton();
    const marker = state.currentLocationMarker;
    const canEdit = Boolean(window.DeliveryApp.currentLocationEditorAuthenticated);
    const snapped = marker ? getClosestRoutePoint(marker.getLatLng(), state.routeCoordinates) : null;
    const distanceFromRoute = marker && snapped ? map.distance(marker.getLatLng(), snapped) : 0;
    const shouldShow = canEdit;

    button?.classList.toggle("is-visible", shouldShow);
    button?.setAttribute("aria-hidden", shouldShow ? "false" : "true");
  }

  async function snapCurrentLocationToRoute() {
    if (!window.DeliveryApp.currentLocationEditorAuthenticated || !state.currentLocationMarker) return;
    const snapped = getClosestRoutePoint(state.currentLocationMarker.getLatLng(), state.routeCoordinates);
    const shipmentId = window.DeliveryApp.lastRequestedId || window.DeliveryApp.config?.id;
    const button = getSnapCurrentLocationButton();
    if (!snapped || !shipmentId || !window.DeliveryApp.data?.updateCurrentLocation || button?.classList.contains("is-saving")) return;

    button.classList.add("is-saving");
    button.setAttribute("disabled", "disabled");
    try {
      state.currentLocationMarker.setLatLng(snapped);
      const locationDetails = await reverseGeocodeLocation(snapped);
      const pending = normalizeCurrentLocationData(locationDetails || {}, snapped);
      const selectedStatus = window.DeliveryApp.config?.delivery?.status || "Pending";
      state.pendingCurrentLocation = pending;
      updateCurrentLocation({ ...(locationDetails || {}), coordinates: snapped });
      setCurrentLocationSaveButtonVisible(true);
      const saved = await window.DeliveryApp.data.updateCurrentLocation(shipmentId, { ...pending, status: selectedStatus });
      state.committedCurrentLocation = saved;
      window.DeliveryApp.config.currentLocation = saved;
      if (window.DeliveryApp.config.delivery) window.DeliveryApp.config.delivery.status = selectedStatus;
      window.DeliveryApp.config.history = [...(window.DeliveryApp.config.history || []), { ...saved, status: selectedStatus, updatedAt: new Date().toISOString() }];
      updateCurrentLocation({ ...saved, coordinates: [saved.latitude, saved.longitude] });
      window.dispatchEvent(new CustomEvent("deliveryStatusUpdated", { detail: { status: selectedStatus, currentLocation: saved, locationChanged: true, source: "snap-current-location" } }));
      state.pendingCurrentLocation = null;
    } catch (error) {
      console.error("Current location snap save failed:", error);
      const committed = state.committedCurrentLocation;
      if (committed && state.currentLocationMarker) {
        state.currentLocationMarker.setLatLng([committed.latitude, committed.longitude]);
        updateCurrentLocation({ ...committed, coordinates: [committed.latitude, committed.longitude] });
      }
      state.pendingCurrentLocation = null;
      setCurrentLocationSaveButtonVisible(true);
    } finally {
      button.classList.remove("is-saving");
      button.removeAttribute("disabled");
      }
  }

  function getCurrentLocationFromConfig(config, fallbackCoordinates) {
    const source = config?.currentLocation;
    if (!source) return fallbackCoordinates;

    const latitude = Number(source.latitude ?? source.lat ?? source.coordinates?.lat ?? source.coordinates?.[0]);
    const longitude = Number(source.longitude ?? source.lng ?? source.lon ?? source.coordinates?.lng ?? source.coordinates?.[1]);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return fallbackCoordinates;

    return [latitude, longitude];
  }

  function normalizeCurrentLocationData(location, coordinates) {
    const latlng = coordinates || location?.coordinates;
    return {
      latitude: Number(latlng?.lat ?? latlng?.[0]),
      longitude: Number(latlng?.lng ?? latlng?.[1]),
      city: String(location?.city || ""),
      state: String(location?.state || ""),
      address: String(location?.address || "")
    };
  }

  async function pauseLocationAutomationForEditing() {
    state.currentLocationEditing = true;
    stopLiveRouteAnimation();
    const automation = window.DeliveryApp.config?.locationAutomation;
    if (!automation?.enabled || !automation.lastResumedAt) return;

    const elapsedSeconds = Math.min(
      Math.max(0, Number(automation.durationSeconds) || 0),
      getLocationAutomationElapsedSeconds(automation)
    );
    const pausedAutomation = { ...automation, elapsedSeconds, lastResumedAt: null };
    window.DeliveryApp.config.locationAutomation = pausedAutomation;

    // Freeze the marker at the exact elapsed position before opening the editor.
    // Status changes and manual stops then save the same position the animation reached.
    const pausedPosition = getLiveRoutePosition(pausedAutomation);
    if (pausedPosition?.routePoint && state.currentLocationMarker) {
      const point = pausedPosition.routePoint;
      state.currentLocationMarker.setLatLng(point, { animate: false });
      const existingLocation = state.pendingCurrentLocation
        || state.committedCurrentLocation
        || window.DeliveryApp.config?.currentLocation
        || {};
      const frozenLocation = normalizeCurrentLocationData(existingLocation, [point.lat, point.lng]);
      emitCurrentLocationPosition(frozenLocation);
      dispatchCurrentLocationPreview(frozenLocation);
    }

    const saved = await persistLocationAutomation(pausedAutomation, { silent: true });
    if (!saved) window.DeliveryApp.config.locationAutomation = automation;
  }

  async function resumeLocationAutomationAfterEditing() {
    const automation = window.DeliveryApp.config?.locationAutomation;
    if (!automation?.enabled || !isInTransitStatus(window.DeliveryApp.config?.delivery?.status || window.DeliveryApp.config?.currentLocation?.status || '')) {
      state.currentLocationEditing = false;
      return;
    }

    if (automation.lastResumedAt) {
      state.currentLocationEditing = false;
      return;
    }

    const resumedAutomation = { ...automation, lastResumedAt: new Date().toISOString() };
    window.DeliveryApp.config.locationAutomation = resumedAutomation;
    const saved = await persistLocationAutomation(resumedAutomation, { silent: true });
    if (!saved) window.DeliveryApp.config.locationAutomation = automation;
    state.currentLocationEditing = false;
    scheduleLiveRouteAnimation();
  }

  async function resetLiveRouteStartingPoint() {
    const button = document.getElementById("resetCurrentLocationStartButton");
    if (!button) return;
    const currentMarker = state.currentLocationMarker;
    const current = state.pendingCurrentLocation || state.committedCurrentLocation || window.DeliveryApp.config?.currentLocation;
    if (!currentMarker || !current) return;

    button.setAttribute("disabled", "disabled");
    try {
      const latlng = currentMarker.getLatLng?.();
      const markerAtEndpoint = state.endpointPickerActive === false && latlng
        && Number.isFinite(Number(current.latitude))
        && Math.abs(Number(latlng.lat) - Number(current.latitude)) > 0.000001
        && Math.abs(Number(latlng.lng) - Number(current.longitude)) > 0.000001;
      const resetLocation = markerAtEndpoint ? { ...current } : { ...current };

      if (Number.isFinite(Number(resetLocation.latitude)) && Number.isFinite(Number(resetLocation.longitude))) {
        currentMarker.setLatLng([Number(resetLocation.latitude), Number(resetLocation.longitude)]);
      }

      state.pendingCurrentLocation = normalizeCurrentLocationData(resetLocation, [Number(resetLocation.latitude), Number(resetLocation.longitude)]);
      dispatchCurrentLocationPreview(state.pendingCurrentLocation);
      updateCurrentLocation({ ...state.pendingCurrentLocation, coordinates: [Number(resetLocation.latitude), Number(resetLocation.longitude)] });
      const automation = window.DeliveryApp.config?.locationAutomation;
      if (automation?.enabled) {
        state.pendingEndpointLocation = automation.endpoint ? { ...automation.endpoint } : state.pendingEndpointLocation;
      }
      setCurrentLocationPendingState(false);
      const addressLabel = [resetLocation.city, resetLocation.state].filter(Boolean).join(", ") || "Current location";
      const addressText = document.getElementById("currentLocationModalAddress");
      if (addressText) addressText.textContent = addressLabel;
    } finally {
      button.removeAttribute("disabled");
    }
  }

  function populateCurrentStatusSelect(select, currentStatus) {
    if (!select) return;
    const normalize = normalizeStatusValue;
    let option = Array.from(select.options).find((item) => normalize(item.value) === normalize(currentStatus));
    if (!option && currentStatus) {
      option = document.createElement("option");
      option.value = currentStatus;
      option.textContent = currentStatus;
      select.appendChild(option);
    }
    select.value = option ? option.value : "Pending";
  }

  function getPendingLocationForModal(location) {
    const markerLatLng = state.currentLocationMarker?.getLatLng?.();
    const fallbackLocation = state.pendingCurrentLocation || state.committedCurrentLocation || location || window.DeliveryApp.config?.currentLocation || {};
    const currentLocation = markerLatLng && Number.isFinite(Number(markerLatLng.lat)) && Number.isFinite(Number(markerLatLng.lng))
      ? { ...fallbackLocation, latitude: Number(markerLatLng.lat), longitude: Number(markerLatLng.lng) }
      : fallbackLocation;
    state.pendingCurrentLocation = normalizeCurrentLocationData(currentLocation, [Number(currentLocation.latitude), Number(currentLocation.longitude)]);
    return state.pendingCurrentLocation;
  }

  function showCurrentLocationConfirmation(location) {
    const modal = document.getElementById("currentLocationModal");
    const addressText = document.getElementById("currentLocationModalAddress");
    const statusText = document.getElementById("currentLocationModalStatus");
    if (!modal) return;
    state.currentModalMode = "status";
    if (!state.currentLocationEditing) void pauseLocationAutomationForEditing();
    const pending = getPendingLocationForModal(location);
    const cityState = [pending.city, pending.state].filter(Boolean).join(", ");
    if (addressText) addressText.textContent = cityState || "Current location";
    const currentStatus = String(window.DeliveryApp.config?.delivery?.status || window.DeliveryApp.config?.currentLocation?.status || "Pending").trim();
    populateCurrentStatusSelect(document.getElementById("currentLocationStatusSelect"), currentStatus);
    if (statusText) {
      statusText.textContent = "";
      statusText.classList.remove("is-error", "is-success");
    }
    const liveRouteAvailable = updateLiveRouteEntryAvailability();
    if (!liveRouteAvailable && statusText) {
      statusText.textContent = "Live Route is available only when the shipment status is In Transit.";
      statusText.classList.add("is-error");
    }
    hideLocationModals();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  function showLiveRouteConfirmation(location) {
    const modal = document.getElementById("liveRouteModal");
    const addressText = document.getElementById("liveRouteCurrentLocationAddress");
    const statusText = document.getElementById("liveRouteModalStatus");
    if (!modal) return false;
    if (!canAccessLiveRoute()) {
      state.currentModalMode = "status";
      updateLiveRouteEntryAvailability();
      showCurrentLocationSnackbar("Live Route is available only when the shipment status is In Transit.");
      return false;
    }
    state.currentModalMode = "live-route";
    if (!state.currentLocationEditing) void pauseLocationAutomationForEditing();
    // The live-route editor uses the current map position as its route start,
    // but does not edit or save the shipment's current location/status.
    const pending = getPendingLocationForModal(location);
    state.liveRouteStartLocation = { ...pending };
    const cityState = [pending.city, pending.state].filter(Boolean).join(", ");
    if (addressText) addressText.textContent = cityState || "Current location";
    const automation = window.DeliveryApp.config?.locationAutomation || {};
    const enabled = state.pendingLiveRouteEnabled !== null ? Boolean(state.pendingLiveRouteEnabled) : Boolean(automation.enabled);
    const toggle = document.getElementById("currentLocationMoveToggle");
    if (toggle) toggle.checked = enabled;
    const endpoint = state.pendingEndpointLocation || automation.endpoint || null;
    const endStatus = state.pendingLiveEndpointStatus || automation.endStatus || "Delivered";
    const timerMinutes = state.pendingLiveTimerMinutes || (automation.durationSeconds ? String(Math.max(1, Math.round(Number(automation.durationSeconds) / 60))) : "10");
    const endStatusSelect = document.getElementById("currentLocationEndStatusSelect");
    const timerInput = document.getElementById("currentLocationTimerMinutes");
    if (endStatusSelect) endStatusSelect.value = endStatus;
    if (timerInput) timerInput.value = timerMinutes;
    updateEndpointLabel(endpoint);
    setLiveRouteControlsEnabled(enabled);
    if (!endpoint) clearEndpointPreviewMarker();
    if (statusText) {
      statusText.textContent = "";
      statusText.classList.remove("is-error", "is-success");
    }
    hideLocationModals();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    return true;
  }

  function dispatchCurrentLocationPreview(location) {
    if (!location) return;
    window.dispatchEvent(new CustomEvent("currentLocationPreviewUpdated", {
      detail: { currentLocation: { ...location } }
    }));
  }

  function closeCurrentLocationConfirmation(revert = false, modalToClose = "currentLocationModal") {
    if (state.startLocationPickerActive) cancelStartingPointPicker(false);
    if (state.endpointPickerActive) cancelEndpointPicker(false);
    if (revert && state.committedCurrentLocation && state.currentLocationMarker) {
      const committed = state.committedCurrentLocation;
      state.currentLocationMarker.setLatLng([committed.latitude, committed.longitude]);
      updateCurrentLocation({ ...committed, coordinates: [committed.latitude, committed.longitude] });
      state.pendingCurrentLocation = null;
      state.pendingEndpointLocation = null;
      dispatchCurrentLocationPreview(committed);
      clearEndpointPreviewMarker();
    }
    const modal = document.getElementById(modalToClose);
    modal?.classList.remove("is-open", "is-minimized");
    modal?.setAttribute("aria-hidden", "true");
    if (modalToClose === "currentLocationModal" || modalToClose === "liveRouteModal") {
      void resumeLocationAutomationAfterEditing();
      state.endpointPickerStartProgress = null;
      state.startLocationPickerActive = false;
      state.startLocationPickerOriginal = null;
      state.pendingLiveRouteEnabled = null;
      state.pendingLiveEndpointStatus = null;
      state.pendingLiveTimerMinutes = null;
      state.liveRouteStartLocation = null;
    }
  }

  async function confirmCurrentLocationChange(mode = state.currentModalMode) {
    if (!window.DeliveryApp.currentLocationEditorAuthenticated) return;
    const pendingSource = state.pendingCurrentLocation;
    let pending = pendingSource ? { ...pendingSource } : null;
    if (pending
      && Number.isFinite(Number(pending.latitude))
      && Number.isFinite(Number(pending.longitude))) {
      const snappedPending = constrainCurrentLocationToRoute(L.latLng(
        Number(pending.latitude),
        Number(pending.longitude)
      ));
      if (snappedPending) {
        pending = normalizeCurrentLocationData(pending, snappedPending);
        state.pendingCurrentLocation = pending;
        state.currentLocationMarker?.setLatLng(snappedPending, { animate: false });
      }
    }
    const shipmentId = getShipmentIdForLocationAutomation();
    const isLiveRoute = mode === "live-route";
    if (isLiveRoute && !canAccessLiveRoute()) {
      closeCurrentLocationConfirmation(true, "liveRouteModal");
      state.currentModalMode = "status";
      showCurrentLocationSnackbar("Live Route cannot be saved unless the shipment status is In Transit.");
      return;
    }
    const modal = document.getElementById(isLiveRoute ? "liveRouteModal" : "currentLocationModal");
    const confirmButton = document.getElementById(isLiveRoute ? "confirmLiveRouteButton" : "confirmCurrentLocationButton");
    const cancelButton = document.getElementById(isLiveRoute ? "cancelLiveRouteButton" : "cancelCurrentLocationButton");
    const statusText = document.getElementById(isLiveRoute ? "liveRouteModalStatus" : "currentLocationModalStatus");
    const statusSelect = document.getElementById("currentLocationStatusSelect");
    const moveToggle = document.getElementById("currentLocationMoveToggle");
    const endStatusSelect = document.getElementById("currentLocationEndStatusSelect");
    const timerInput = document.getElementById("currentLocationTimerMinutes");
    const selectedStatus = isLiveRoute
      ? (window.DeliveryApp.config?.delivery?.status || window.DeliveryApp.config?.currentLocation?.status || "Pending")
      : (statusSelect?.value || window.DeliveryApp.config?.delivery?.status || "Pending");
    const routeStartLocation = state.liveRouteStartLocation || pending || state.committedCurrentLocation || window.DeliveryApp.config?.currentLocation || {};
    const shouldMove = isLiveRoute && Boolean(moveToggle?.checked);
    const selectedEndStatus = endStatusSelect?.value || "Delivered";
    const timerMinutes = Number(timerInput?.value);
    const endpoint = state.pendingEndpointLocation || window.DeliveryApp.config?.locationAutomation?.endpoint || null;
    if (!shipmentId || (!isLiveRoute && !window.DeliveryApp.data?.updateCurrentLocation)) return;
    if (!isLiveRoute && !pending) return;
    if (isLiveRoute && shouldMove && (![routeStartLocation.latitude, routeStartLocation.longitude].every((value) => Number.isFinite(Number(value))))) {
      statusText.textContent = "Set and save the current location from Status and Location before enabling a live route.";
      statusText.classList.add("is-error");
      return;
    }

    if (isLiveRoute && shouldMove) {
      if (!endpoint || !Number.isFinite(Number(endpoint.latitude)) || !Number.isFinite(Number(endpoint.longitude))) {
        statusText.textContent = "Pick an ending location on the map first.";
        statusText.classList.add("is-error");
        return;
      }
      if (!Number.isFinite(timerMinutes) || timerMinutes <= 0) {
        statusText.textContent = "Enter a route duration greater than 0 minutes.";
        statusText.classList.add("is-error");
        return;
      }
    }

    confirmButton?.setAttribute("disabled", "disabled");
    cancelButton?.setAttribute("disabled", "disabled");
    if (isLiveRoute) {
      moveToggle?.setAttribute("disabled", "disabled");
      ["pickCurrentLocationEndpointButton", "currentLocationEndStatusSelect", "currentLocationTimerMinutes"].forEach((id) => document.getElementById(id)?.setAttribute("disabled", "disabled"));
    } else {
      document.getElementById("pickCurrentLocationStartButton")?.setAttribute("disabled", "disabled");
      statusSelect?.setAttribute("disabled", "disabled");
    }
    if (statusText) {
      statusText.textContent = isLiveRoute ? "Saving live route…" : "Saving status and location…";
      statusText.classList.remove("is-error", "is-success");
    }
    const saveFeedback = beginCurrentLocationSaveFeedback(
      isLiveRoute ? "Saving live route…" : "Saving changes…",
      isLiveRoute && shouldMove ? "Saved" : "Updated"
    );

    try {
      if (isLiveRoute && !shouldMove) {
        const existing = window.DeliveryApp.config?.locationAutomation || {};
        if (existing.enabled) {
          await stopLocationAutomationAtCurrentPosition(existing);
        } else {
          const disabledAutomation = {
            ...existing,
            enabled: false,
            endpoint: null,
            endRouteRatio: null,
            lastResumedAt: null
          };
          window.DeliveryApp.config.locationAutomation = disabledAutomation;
          await persistLocationAutomation(disabledAutomation);
          stopLiveRouteAnimation();
          state.currentLocationEditing = false;
          state.pendingEndpointLocation = null;
          clearEndpointPreviewMarker();
          updateEndpointLabel(null);
        }
        state.pendingLiveRouteEnabled = null;
        state.pendingLiveEndpointStatus = null;
        state.pendingLiveTimerMinutes = null;
        state.liveRouteStartLocation = null;
        hideLocationModals();
        setCurrentLocationSaveButtonVisible(true);
        return;
      }

      let locationToSave = isLiveRoute ? null : { ...pending, status: selectedStatus };
      let resolvedEndpoint = endpoint;
      let liveRouteStart = null;
      let liveRouteEnd = null;
      let startRouteRatio = null;
      let endRouteRatio = null;

      if (shouldMove) {
        liveRouteStart = getClosestRoutePoint(L.latLng(Number(routeStartLocation.latitude), Number(routeStartLocation.longitude)), state.routeCoordinates);
        liveRouteEnd = getClosestRoutePoint(L.latLng(Number(endpoint.latitude), Number(endpoint.longitude)), state.routeCoordinates);
        startRouteRatio = liveRouteStart ? getRouteProgress(liveRouteStart, state.routeCoordinates)?.ratio : null;
        endRouteRatio = liveRouteEnd ? getRouteProgress(liveRouteEnd, state.routeCoordinates)?.ratio : null;
        if (!liveRouteStart || !liveRouteEnd || !Number.isFinite(startRouteRatio) || !Number.isFinite(endRouteRatio)) {
          statusText.textContent = "Could not place route marker.";
          statusText.classList.add("is-error");
          saveFeedback.fail("Could not place route marker.");
          return;
        }
        if (endRouteRatio <= startRouteRatio + 0.0005) {
          statusText.textContent = "Choose an endpoint ahead on the route.";
          statusText.classList.add("is-error");
          saveFeedback.fail("Choose an endpoint ahead on the route.");
          return;
        }
        if (!isLiveRoute) locationToSave = { ...locationToSave, latitude: liveRouteStart.lat, longitude: liveRouteStart.lng };
        resolvedEndpoint = { ...endpoint, latitude: liveRouteEnd.lat, longitude: liveRouteEnd.lng };
      }

      // Saving a live route only saves automation settings. Current location and
      // shipment status are exclusively saved by the Status and Location action.
      const saved = isLiveRoute
        ? routeStartLocation
        : await window.DeliveryApp.data.updateCurrentLocation(shipmentId, locationToSave);
      if (!isLiveRoute) {
        state.committedCurrentLocation = saved;
        state.pendingCurrentLocation = null;
        if (state.currentLocationMarker) state.currentLocationMarker.setLatLng([saved.latitude, saved.longitude], { animate: false });
        window.DeliveryApp.config.currentLocation = saved;
        if (window.DeliveryApp.config.delivery) window.DeliveryApp.config.delivery.status = selectedStatus;
        window.DeliveryApp.config.history = [...(window.DeliveryApp.config.history || []), { ...saved, status: selectedStatus, updatedAt: new Date().toISOString() }];
        updateCurrentLocation({ ...saved, coordinates: [saved.latitude, saved.longitude] });
      }

      if (isLiveRoute) {
        const previousAutomation = window.DeliveryApp.config.locationAutomation || {};
        const nextAutomation = {
          enabled: true,
          start: { latitude: Number(liveRouteStart.lat), longitude: Number(liveRouteStart.lng), city: String(routeStartLocation.city || ""), state: String(routeStartLocation.state || "") },
          endpoint: { latitude: Number(liveRouteEnd.lat), longitude: Number(liveRouteEnd.lng), city: String(resolvedEndpoint.city || ""), state: String(resolvedEndpoint.state || "") },
          startRouteRatio,
          endRouteRatio,
          endStatus: selectedEndStatus,
          durationSeconds: Math.max(60, Math.round(timerMinutes * 60)),
          elapsedSeconds: 0,
          lastResumedAt: isInTransitStatus(selectedStatus) ? new Date().toISOString() : null
        };
        const sameStart = Math.abs(Number(previousAutomation.start?.latitude) - Number(liveRouteStart.lat)) < 0.000001 && Math.abs(Number(previousAutomation.start?.longitude) - Number(liveRouteStart.lng)) < 0.000001;
        const sameEndpoint = Math.abs(Number(previousAutomation.endpoint?.latitude) - Number(resolvedEndpoint.latitude)) < 0.000001 && Math.abs(Number(previousAutomation.endpoint?.longitude) - Number(resolvedEndpoint.longitude)) < 0.000001;
        if (previousAutomation.enabled && sameStart && sameEndpoint && Number(previousAutomation.durationSeconds) === nextAutomation.durationSeconds) {
          nextAutomation.elapsedSeconds = Math.min(Number(previousAutomation.durationSeconds) || 0, getLocationAutomationElapsedSeconds(previousAutomation));
        }
        window.DeliveryApp.config.locationAutomation = nextAutomation;
        await persistLocationAutomation(nextAutomation);
        await reconcileLocationAutomationForStatus(selectedStatus);
        scheduleLiveRouteAnimation();
      }

      state.currentLocationEditing = false;
      if (!isLiveRoute) await resumeLocationAutomationAfterEditing();
      scheduleLiveRouteAnimation();
      state.pendingEndpointLocation = null;
      state.pendingLiveRouteEnabled = null;
      state.pendingLiveEndpointStatus = null;
      state.pendingLiveTimerMinutes = null;
      state.liveRouteStartLocation = null;
      clearEndpointPreviewMarker();
      updateEndpointLabel(null);
      if (state.currentLocationMarker) setCurrentLocationMarkerEndpointPickMode(false);
      if (!isLiveRoute) {
        window.dispatchEvent(new CustomEvent("deliveryStatusUpdated", {
          detail: { status: selectedStatus, currentLocation: saved, locationChanged: true, source: "status-location-modal" }
        }));
      }
      hideLocationModals();
      setCurrentLocationSaveButtonVisible(true);
    } catch (error) {
      console.error("Shipment status/location update failed:", error);
      const errorMessage = error?.message && error.message.length <= 72
        ? error.message
        : (isLiveRoute ? "Could not save live route. Try again." : "Could not save changes. Try again.");
      saveFeedback.fail(errorMessage);
      if (statusText) {
        statusText.textContent = errorMessage;
        statusText.classList.add("is-error");
      }
    } finally {
      confirmButton?.removeAttribute("disabled");
      cancelButton?.removeAttribute("disabled");
      if (isLiveRoute) {
        moveToggle?.removeAttribute("disabled");
        setLiveRouteControlsEnabled(Boolean(moveToggle?.checked));
      } else {
        document.getElementById("pickCurrentLocationStartButton")?.removeAttribute("disabled");
        statusSelect?.removeAttribute("disabled");
      }
    }
  }

  function updateCurrentLocation(location) {
    if (state.routeInvalid || !state.routeAddressesValidated) return;

    const coordinates = location?.coordinates || [location?.latitude, location?.longitude];
    let latitude = Number(coordinates?.lat ?? coordinates?.[0]);
    let longitude = Number(coordinates?.lng ?? coordinates?.[1]);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    // Normalize every incoming current-location update onto the actual route
    // geometry, including saved locations received from Firestore and manual
    // edits made after a live route has stopped or completed.
    const constrainedPoint = constrainCurrentLocationToRoute(L.latLng(latitude, longitude));
    if (constrainedPoint) {
      latitude = constrainedPoint.lat;
      longitude = constrainedPoint.lng;
    }

    const normalized = normalizeCurrentLocationData(location, [latitude, longitude]);
    const cityState = formatCurrentLocationCityState(normalized);

    if (!state.currentLocationMarker) {
      state.currentLocationMarker = L.marker([latitude, longitude], {
        icon: createCurrentLocationIcon(isPendingStatus(window.DeliveryApp.config?.delivery?.status || window.DeliveryApp.config?.currentLocation?.status)),
        zIndexOffset: 10000,
        draggable: false
      }).addTo(map);
      installCurrentLocationRouteConstraint(state.currentLocationMarker);

      state.currentLocationMarker.on('drag', (event) => {
        if (state.startLocationPickerActive) {
          const snapped = constrainCurrentLocationToRoute(event.target.getLatLng());
          if (snapped) event.target.setLatLng(snapped, { animate: false });
          const draggedPoint = snapped || event.target.getLatLng();
          const dragBase = state.pendingCurrentLocation
            || state.committedCurrentLocation
            || window.DeliveryApp.config?.currentLocation
            || normalized;
          const draggedLocation = normalizeCurrentLocationData(dragBase, [draggedPoint.lat, draggedPoint.lng]);
          // Keep the in-progress location authoritative throughout the drag;
          // the async geocoder and background status poll must not restore the
          // previously committed coordinates between pointer events.
          state.pendingCurrentLocation = draggedLocation;
          emitCurrentLocationPosition(draggedLocation);
          dispatchCurrentLocationPreview(draggedLocation);
          scheduleCurrentLocationCityState(draggedPoint);
          return;
        }
        if (!state.endpointPickerActive) return;
        const snapped = getClosestRoutePoint(event.target.getLatLng(), state.routeCoordinates);
        if (!snapped) return;

        const candidateProgress = getRouteProgress(snapped, state.routeCoordinates);
        const startProgress = Number.isFinite(state.endpointPickerStartProgress)
          ? state.endpointPickerStartProgress
          : 0;

        if (candidateProgress && candidateProgress.ratio < startProgress) {
          const startLocation = state.pendingCurrentLocation || state.committedCurrentLocation || window.DeliveryApp.config?.currentLocation;
          if (startLocation && Number.isFinite(Number(startLocation.latitude)) && Number.isFinite(Number(startLocation.longitude))) {
            event.target.setLatLng([Number(startLocation.latitude), Number(startLocation.longitude)], { animate: false });
            emitCurrentLocationPosition(startLocation);
          }
          return;
        }

        event.target.setLatLng(snapped, { animate: false });
        emitCurrentLocationPosition({
          ...normalized,
          latitude: snapped.lat,
          longitude: snapped.lng
        });
        scheduleCurrentLocationCityState(snapped);
      });

      state.currentLocationMarker.on('dragend', (event) => {
        if (state.startLocationPickerActive) {
          void pickStartingPointFromMarker(event);
          return;
        }
        if (!state.endpointPickerActive) {
          restoreCommittedCurrentLocationMarker();
          return;
        }
        void pickEndpointFromMarker(event);
        scheduleCurrentLocationCityState(event.target.getLatLng(), { immediate: true });
      });

      syncCurrentLocationMarkerPickMode();
    } else {
      state.currentLocationMarker.setLatLng([latitude, longitude], { animate: false });
    }

    const noHistory = !Array.isArray(window.DeliveryApp.config?.history) || window.DeliveryApp.config.history.length === 0;
    const markerElement = state.currentLocationMarker.getElement();
    markerElement?.classList.toggle('current-location-marker--at-origin', noHistory);
    state.currentLocationMarker.setZIndexOffset(10000);
    setCurrentLocationPendingState(isPendingStatus(window.DeliveryApp.config?.delivery?.status || window.DeliveryApp.config?.currentLocation?.status));

    emitCurrentLocationPosition(normalized);
    scheduleCurrentLocationCityState(state.currentLocationMarker.getLatLng());
  }

  async function reverseGeocodeLocation(latlng) {
    try {
      const response = await fetchNominatim(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latlng.lat}&lon=${latlng.lng}&zoom=12&addressdetails=1`);
      if (!response.ok) throw new Error("Could not find location.");

      const data = await response.json();
      const address = data.address || {};
      return {
        city: address.city || address.town || address.village || address.municipality || address.county || data.name || "",
        state: address.state || address.state_district || "",
        address: data.display_name || ""
      };
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  function getRouteProgress(latlng, coordinates) {
    if (!latlng || !Array.isArray(coordinates) || coordinates.length < 2) return null;

    const target = map.latLngToLayerPoint(latlng);
    let best = null;
    let cumulative = 0;

    for (let index = 1; index < coordinates.length; index += 1) {
      const startLatLng = L.latLng(coordinates[index - 1]);
      const endLatLng = L.latLng(coordinates[index]);
      const start = map.latLngToLayerPoint(startLatLng);
      const end = map.latLngToLayerPoint(endLatLng);
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const lengthSquared = dx * dx + dy * dy;
      const segmentDistance = startLatLng.distanceTo(endLatLng);
      const progress = lengthSquared
        ? Math.max(0, Math.min(1, ((target.x - start.x) * dx + (target.y - start.y) * dy) / lengthSquared))
        : 0;
      const point = L.point(start.x + progress * dx, start.y + progress * dy);
      const distance = target.distanceTo(point);

      if (!best || distance < best.distance) {
        best = {
          distance,
          progress: cumulative + (segmentDistance * progress),
          segmentIndex: index - 1,
          point: map.layerPointToLatLng(point)
        };
      }

      cumulative += segmentDistance;
    }

    if (!best || cumulative <= 0) return null;
    return { ...best, ratio: Math.max(0, Math.min(1, best.progress / cumulative)) };
  }

  function getClosestRoutePoint(latlng, coordinates) {
    if (!latlng || !Array.isArray(coordinates) || coordinates.length < 2) return null;

    const target = map.latLngToLayerPoint(latlng);
    let closestPoint = null;
    let closestDistance = Infinity;

    for (let index = 1; index < coordinates.length; index += 1) {
      const start = map.latLngToLayerPoint(coordinates[index - 1]);
      const end = map.latLngToLayerPoint(coordinates[index]);
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const lengthSquared = dx * dx + dy * dy;
      const progress = lengthSquared
        ? Math.max(0, Math.min(1, ((target.x - start.x) * dx + (target.y - start.y) * dy) / lengthSquared))
        : 0;
      const point = L.point(start.x + progress * dx, start.y + progress * dy);
      const distance = target.distanceTo(point);

      if (distance < closestDistance) {
        closestDistance = distance;
        closestPoint = map.layerPointToLatLng(point);
      }
    }

    return closestPoint;
  }

  function constrainCurrentLocationToRoute(latlng) {
    if (!latlng || !Array.isArray(state.routeCoordinates) || state.routeCoordinates.length < 2) return null;

    let point;
    try {
      point = L.latLng(latlng);
    } catch (error) {
      return null;
    }
    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) return null;

    const closest = getClosestRoutePoint(point, state.routeCoordinates);
    if (!closest) return point;

    // Preserve an already-on-line coordinate instead of repeatedly
    // re-projecting it. This avoids tiny frame-to-frame changes and keeps the
    // live animation smooth, especially on routes with nearby parallel legs.
    return point.distanceTo(closest) <= 0.05 ? point : closest;
  }

  function installCurrentLocationRouteConstraint(marker) {
    if (!marker || marker.__routePositionConstraintInstalled) return;

    const originalSetLatLng = marker.setLatLng;
    marker.setLatLng = function setRouteConstrainedLatLng(latlng, options) {
      const constrained = constrainCurrentLocationToRoute(latlng);
      return originalSetLatLng.call(this, constrained || latlng, options);
    };
    marker.__routePositionConstraintInstalled = true;
  }

  async function setInitialCurrentLocation(coordinates) {
    state.routeCoordinates = coordinates;
    state.routeDistanceMetrics = null;
    const config = window.DeliveryApp.config;
    const configured = config?.currentLocation;
    const hasSavedCurrentLocation = Boolean(configured)
      && Number.isFinite(Number(configured.latitude ?? configured.lat ?? configured.coordinates?.[0]))
      && Number.isFinite(Number(configured.longitude ?? configured.lng ?? configured.coordinates?.[1]));
    const hasHistory = (Array.isArray(config?.history) && config.history.length > 0) || hasSavedCurrentLocation;
    const originCoordinates = coordinates[0];
    const midpoint = coordinates[Math.floor(coordinates.length / 2)];
    const configuredCoordinates = getCurrentLocationFromConfig(config, midpoint);
    let initialCoordinates = hasHistory ? (configuredCoordinates || midpoint) : originCoordinates;
    const activeAutomation = config?.locationAutomation;
    const activeStatus = config?.delivery?.status || configured?.status || "";
    if (activeAutomation?.enabled && activeAutomation.lastResumedAt && isInTransitStatus(activeStatus)) {
      const livePosition = getLiveRoutePosition(activeAutomation);
      if (livePosition?.routePoint) {
        // Render at the current elapsed position from the first paint instead
        // of flashing at the saved start location and jumping on the next tick.
        initialCoordinates = [livePosition.routePoint.lat, livePosition.routePoint.lng];
      }
    }
    const initialRoutePoint = constrainCurrentLocationToRoute(L.latLng(initialCoordinates));
    if (initialRoutePoint) initialCoordinates = [initialRoutePoint.lat, initialRoutePoint.lng];
    const location = !hasHistory
      ? {
          city: config?.delivery?.origin?.city || "",
          state: config?.delivery?.origin?.state || "",
          address: config?.originAddress || ""
        }
      : configured
        ? {
            city: configured.city || "",
            state: configured.state || "",
            address: configured.address || ""
          }
        : await reverseGeocodeLocation({ lat: initialCoordinates[0], lng: initialCoordinates[1] });

    if (location) {
      state.committedCurrentLocation = normalizeCurrentLocationData(location, { lat: initialCoordinates[0], lng: initialCoordinates[1] });
      updateCurrentLocation({ ...location, coordinates: initialCoordinates });

      // A saved current location can be outside the origin-to-destination
      // route. Include it in the viewport so its marker is never off-screen.
      const routeBounds = state.routePolyline?.getBounds?.();
      if (routeBounds?.isValid?.()) {
        routeBounds.extend(initialCoordinates);
        fitRouteToMap(routeBounds);
      }
    }
  }

  async function geocodeAddress(query) {
    const original = String(query || "").trim();
    if (!original) {
      const error = new Error("Address is missing.");
      error.code = "address_missing";
      throw error;
    }

    // Try the exact user-entered address first. If the geocoder has no match,
    // retry normalized variants and a version without a postal-code-only part.
    // This supports international address formats without assuming US fields.
    const normalizeAddressQuery = (value) => value
      .normalize("NFKC")
      .replace(/[’‘`]/g, "'")
      .replace(/[，、]/g, ",")
      .replace(/\s+/g, " ")
      .replace(/\s*,\s*/g, ", ")
      .trim();
    const normalized = normalizeAddressQuery(original);
    const parts = normalized.split(",").map((part) => part.trim()).filter(Boolean);

    // Keep the exact user address first, but also build useful international
    // variants. Some addresses use "District - City", and some geocoders index
    // Chinese addresses as "No. 132 Yizhou Road, Lanshan District, Linyi, Shandong".
    const splitAdministrativeDash = (part) => part
      .split(/\s+[-–—]\s+/)
      .map((value) => value.trim())
      .filter(Boolean);
    const expandedParts = parts.flatMap(splitAdministrativeDash);
    const postalCodePattern = /\b\d{4,10}\b/g;
    const postalCodes = [];
    const withoutPostalParts = expandedParts.map((part, index) => {
      if (index > 0) {
        const matches = part.match(postalCodePattern) || [];
        postalCodes.push(...matches);
      }
      return index === 0 ? part : part.replace(postalCodePattern, "").replace(/\s+/g, " ").trim();
    }).filter(Boolean);
    const cleanAdministrativePart = (part) => part
      .replace(/\b(?:city|province)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    const cleanParts = withoutPostalParts.map((part, index) =>
      index === 0 || index === withoutPostalParts.length - 1
        ? part
        : cleanAdministrativePart(part)
    ).filter(Boolean);
    const country = cleanParts.length > 1 ? cleanParts[cleanParts.length - 1] : "";
    const street = cleanParts[0] || "";
    const adminParts = cleanParts.slice(1, -1);
    const uniquePostalCodes = [...new Set(postalCodes)];
    const postalCodeOnly = (part) => /^[A-Z0-9][A-Z0-9 -]{2,11}$/i.test(part)
      && /\d/.test(part)
      && !/\b(road|street|st|avenue|ave|district|city|province|state|county|country|port|autonome|abidjan|china|côte|ivoire)\b/i.test(part);
    const withoutPostal = parts.filter((part) => !postalCodeOnly(part)).join(", ");
    const removeLeadingPlaceName = parts.length >= 4 ? parts.slice(1).join(", ") : "";
    const administrativeTail = parts.length >= 3 ? parts.slice(-3).join(", ") : "";
    const isAbidjanPortAddress = /port\s+(?:autonome\s+)?d[''’]?abidjan|port\s+of\s+abidjan/i.test(normalized)
      || (/\babidjan\b/i.test(normalized) && /\btreichville\b/i.test(normalized) && /\bc[oô]te\s+d[''’]?ivoire\b/i.test(normalized));
    const internationalAliases = isAbidjanPortAddress ? [
      "Port Autonome d'Abidjan, Abidjan, Côte d'Ivoire",
      "Port of Abidjan, Abidjan, Côte d'Ivoire",
      "Port of Abidjan, Côte d'Ivoire",
      "Treichville, Abidjan, Côte d'Ivoire",
      "Abidjan, Côte d'Ivoire"
    ] : [];

    const internationalVariants = [];
    const pushVariant = (...components) => {
      const query = components.map((component) => String(component || "").trim()).filter(Boolean).join(", ");
      if (query) internationalVariants.push(query);
    };

    // A concise origin can contain only one comma, for example:
    // "City, State", "State ZIP, Country", or "State, Country".
    // Keep the exact phrase first, then retry a state/country phrase without
    // a trailing postal code when the geocoder does not index that combination.
    if (parts.length === 2) {
      const [locationPart, regionOrCountryPart] = parts;
      const postalSuffixPattern = /\s+(?:\d{4,10}(?:-\d{3,4})?|[A-Z]\d[A-Z]\s?\d[A-Z]\d|[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})$/i;
      const locationWithoutPostal = locationPart.replace(postalSuffixPattern, "").trim();
      const regionWithoutPostal = regionOrCountryPart.replace(postalSuffixPattern, "").trim();
      if (locationWithoutPostal && locationWithoutPostal !== locationPart) {
        pushVariant(locationWithoutPostal, regionOrCountryPart);
      }
      if (regionWithoutPostal && regionWithoutPostal !== regionOrCountryPart) {
        pushVariant(locationPart, regionWithoutPostal);
      }
    }

    if (expandedParts.length > parts.length) {
      pushVariant(...expandedParts);
    }
    if (street && country && adminParts.length) {
      // Complete address, with postal code moved to its own component where present.
      pushVariant(street, ...adminParts, ...uniquePostalCodes, country);
      // Common international style with suffixes such as "City" and "Province" removed.
      pushVariant(street, ...adminParts, country);

      // Chinese addresses are often indexed with a "No." prefix and without
      // the words "City" and "Province". Try those street-level forms before
      // falling back to city-level coordinates.
      const numberStreet = street.match(/^(\d+)\s+(.+)$/);
      if (numberStreet) {
        const prefixedStreet = `No. ${numberStreet[1]} ${numberStreet[2]}`;
        pushVariant(prefixedStreet, ...adminParts, ...uniquePostalCodes, country);
        pushVariant(prefixedStreet, ...adminParts, country);
        if (adminParts.length >= 3) {
          pushVariant(prefixedStreet, ...adminParts.slice(-3), country);
        }
        pushVariant(prefixedStreet, ...adminParts.slice(-2), country);
      }

      // Street + city/province/country variants tolerate sparse street-level data.
      if (adminParts.length >= 2) {
        pushVariant(street, ...adminParts.slice(-2), country);
        pushVariant(street, adminParts[adminParts.length - 2], cleanAdministrativePart(adminParts[adminParts.length - 1]), country);
      }
      if (adminParts.length >= 3) {
        pushVariant(...adminParts.slice(-3), country);
      }
      if (adminParts.length >= 2) {
        pushVariant(...adminParts.slice(-2), country);
      }
    }

    const candidates = [...new Set([
      original,
      normalized,
      withoutPostal,
      removeLeadingPlaceName,
      administrativeTail,
      ...internationalVariants,
      ...internationalAliases
    ].filter(Boolean))];
    let lastError = null;

    for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex += 1) {
      const candidate = candidates[candidateIndex];
      try {
        const url = new URL("https://nominatim.openstreetmap.org/search");
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("addressdetails", "1");
        url.searchParams.set("q", candidate);
        url.searchParams.set("limit", "5");
        url.searchParams.set("dedupe", "1");
        const response = await fetchNominatim(url.toString());
        if (!response.ok) throw new Error("Address search unavailable.");
        const data = await response.json();
        const match = Array.isArray(data) && data.find((item) =>
          Number.isFinite(Number(item.lat))
          && Number.isFinite(Number(item.lon))
          && Number(item.lat) >= -90 && Number(item.lat) <= 90
          && Number(item.lon) >= -180 && Number(item.lon) <= 180
        );
        if (match) return [Number(match.lat), Number(match.lon)];
      } catch (error) {
        lastError = error;
      }
    }

    if (lastError) {
      const error = new Error("The address lookup service is temporarily unavailable.");
      error.code = "geocoding_unavailable";
      error.cause = lastError;
      throw error;
    }
    const error = new Error("Address not found. Check the address.");
    error.code = "address_not_found";
    throw error;
  }

  function describeAddressLookupFailure(label, address, result) {
    const cleanAddress = String(address || "").trim();
    if (result?.reason?.code === "address_missing" || !cleanAddress) {
      return `${label} address is missing. Add an address and try again.`;
    }
    const displayAddress = cleanAddress.length > 220
      ? `${cleanAddress.slice(0, 217)}...`
      : cleanAddress;
    if (result?.reason?.code === "geocoding_unavailable") {
      return `Could not verify the ${label.toLowerCase()} address "${displayAddress}" because the address lookup service is temporarily unavailable. Please try again.`;
    }
    return `The ${label.toLowerCase()} address could not be found: "${displayAddress}". Check the spelling or add more address details.`;
  }

  function generateFlightPath(start, end) {
    const midLat = (start[0] + end[0]) / 2;
    const midLon = (start[1] + end[1]) / 2;
    const dLat = end[0] - start[0];
    const dLon = end[1] - start[1];
    const control = [midLat + dLon * 0.15, midLon + dLat * 0.15];
    const points = [];

    for (let i = 0; i <= 50; i++) {
      const t = i / 50;
      points.push([
        (1 - t) * (1 - t) * start[0] + 2 * (1 - t) * t * control[0] + t * t * end[0],
        (1 - t) * (1 - t) * start[1] + 2 * (1 - t) * t * control[1] + t * t * end[1]
      ]);
    }

    return points;
  }

  function getVisibleMapPadding() {
    const mapRect = map.getContainer().getBoundingClientRect();
    const panel = document.getElementById("deliveryPanel");
    const panelRect = panel?.getBoundingClientRect();
    const overlapsMap = panelRect
      && panelRect.left < mapRect.right
      && panelRect.right > mapRect.left
      && panelRect.top < mapRect.bottom
      && panelRect.bottom > mapRect.top;
    const panelOverlap = overlapsMap
      ? Math.max(0, mapRect.bottom - Math.max(mapRect.top, panelRect.top))
      : 0;

    return {
      topLeft: [18, 18],
      bottomRight: [18, 18 + panelOverlap]
    };
  }

  function positionRouteLoader() {
    const loader = document.querySelector(".route-loader");
    if (!loader) return;

    const mapRect = map.getContainer().getBoundingClientRect();
    const panel = document.getElementById("deliveryPanel");
    const panelRect = panel?.getBoundingClientRect();
    const visibleBottom = panelRect && panelRect.top > mapRect.top && panelRect.top < mapRect.bottom
      ? panelRect.top
      : mapRect.bottom;
    const visibleCenterY = mapRect.top + (visibleBottom - mapRect.top) / 2;

    loader.style.left = `${mapRect.left + mapRect.width / 2}px`;
    loader.style.top = `${visibleCenterY}px`;
  }

  let currentLocationSnackbarTimer = null;
  let currentLocationSnackbarAction = null;
  let currentLocationSaveTransitionTimer = null;

  function hideCurrentLocationSnackbar() {
    const snackbar = document.getElementById("currentLocationSnackbar");
    const actionButton = document.getElementById("currentLocationSnackbarAction");
    if (currentLocationSaveTransitionTimer) {
      window.clearTimeout(currentLocationSaveTransitionTimer);
      currentLocationSaveTransitionTimer = null;
    }
    if (currentLocationSnackbarTimer) {
      window.clearTimeout(currentLocationSnackbarTimer);
      currentLocationSnackbarTimer = null;
    }
    currentLocationSnackbarAction = null;
    actionButton?.classList.remove("is-visible");
    actionButton?.setAttribute("hidden", "");
    snackbar?.classList.remove("is-visible");
  }

  function showCurrentLocationSnackbar(message, duration = 2600, actionText = "", action = null) {
    const snackbar = document.getElementById("currentLocationSnackbar");
    const messageElement = document.getElementById("currentLocationSnackbarMessage");
    const actionButton = document.getElementById("currentLocationSnackbarAction");
    if (!snackbar || !messageElement) return;
    if (currentLocationSaveTransitionTimer) {
      window.clearTimeout(currentLocationSaveTransitionTimer);
      currentLocationSaveTransitionTimer = null;
    }
    if (currentLocationSnackbarTimer) {
      window.clearTimeout(currentLocationSnackbarTimer);
      currentLocationSnackbarTimer = null;
    }
    currentLocationSnackbarAction = typeof action === "function" ? action : null;
    messageElement.textContent = message;
    if (actionButton) {
      if (actionText && currentLocationSnackbarAction) {
        if (actionText.toLowerCase() === "cancel") {
          actionButton.innerHTML = `
            <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none">
              <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>`;
          actionButton.setAttribute("aria-label", "Cancel endpoint selection");
          actionButton.setAttribute("title", "Cancel");
          actionButton.classList.add("is-icon-only");
        } else {
          actionButton.textContent = actionText;
          actionButton.removeAttribute("aria-label");
          actionButton.removeAttribute("title");
          actionButton.classList.remove("is-icon-only");
        }
        actionButton.removeAttribute("hidden");
        actionButton.classList.add("is-visible");
      } else {
        actionButton.classList.remove("is-visible", "is-icon-only");
        actionButton.setAttribute("hidden", "");
        actionButton.innerHTML = "";
        actionButton.removeAttribute("aria-label");
        actionButton.removeAttribute("title");
      }
    }
    snackbar.classList.add("is-visible");
    if (duration > 0) {
      currentLocationSnackbarTimer = window.setTimeout(() => {
        hideCurrentLocationSnackbar();
      }, duration);
    }
  }

  function beginCurrentLocationSaveFeedback(pendingMessage, successMessage) {
    showCurrentLocationSnackbar(pendingMessage, 0);
    currentLocationSaveTransitionTimer = window.setTimeout(() => {
      currentLocationSaveTransitionTimer = null;
      showCurrentLocationSnackbar(successMessage, 2400);
    }, 1000);

    return {
      fail(message) {
        if (currentLocationSaveTransitionTimer) {
          window.clearTimeout(currentLocationSaveTransitionTimer);
          currentLocationSaveTransitionTimer = null;
        }
        showCurrentLocationSnackbar(message, 5200);
      }
    };
  }

  document.getElementById("currentLocationSnackbarAction")?.addEventListener("click", () => {
    const action = currentLocationSnackbarAction;
    hideCurrentLocationSnackbar();
    action?.();
  });

  function positionRouteErrorNotice() {
    const notice = document.getElementById("routeErrorNotice");
    if (!notice || notice.hidden) return;

    const mapElement = map.getContainer();
    const mapRect = mapElement.getBoundingClientRect();
    const appRect = appContainer?.getBoundingClientRect?.() || { left: 0, top: 0 };

    // On mobile the delivery sheet sits over the lower half of the map.
    // Center the error in the visible map area above the sheet so the notice
    // stays visible instead of landing underneath the sheet. On desktop the
    // map itself already represents the complete visible viewport.
    let visibleBottom = mapRect.bottom;
    if (window.innerWidth < 701) {
      const panel = document.querySelector('.delivery-panel');
      const panelRect = panel?.getBoundingClientRect?.();
      if (panelRect && panelRect.top > mapRect.top && panelRect.top < mapRect.bottom) {
        visibleBottom = panelRect.top;
      }
    }

    const visibleHeight = Math.max(0, visibleBottom - mapRect.top);
    notice.style.left = `${mapRect.left - appRect.left + mapRect.width / 2}px`;
    notice.style.top = `${mapRect.top - appRect.top + visibleHeight / 2}px`;
  }

  function setRouteError(message = "") {
    const notice = document.getElementById("routeErrorNotice");
    const messageElement = document.getElementById("routeErrorMessage");
    if (!notice || !messageElement) return;

    const hasError = Boolean(message);
    messageElement.textContent = message;
    notice.hidden = !hasError;

    document.body.classList.toggle("route-error-active", hasError);
    appContainer?.classList.toggle("route-error-active", hasError);

    if (hasError) {
      hideCurrentLocationSnackbar();
      setMapInteractionsEnabled(false);
    }

    // Keep the mobile delivery sheet at its normal/default height while the
    // route error is visible and prevent it from expanding.
    window.DeliveryApp.sheet?.setRouteErrorState?.(hasError);
    window.dispatchEvent(new CustomEvent("routeErrorStateChanged", {
      detail: { active: hasError }
    }));

    if (hasError) positionRouteErrorNotice();
  }

  function fitRouteToMap(bounds, options = {}) {
    const padding = getVisibleMapPadding();

    map.fitBounds(bounds, {
      paddingTopLeft: padding.topLeft,
      paddingBottomRight: padding.bottomRight,
      animate: options.animate ?? true
    });

  }

  function isRouteReady() {
    const routePoints = state.routePolyline?.getLatLngs?.() || [];
    const routeBounds = state.routePolyline?.getBounds?.();
    return routePoints.length > 1 && routeBounds?.isValid?.();
  }

  function setRouteLoading(isLoading) {
    state.routeLoading = isLoading;
    appContainer.classList.toggle("route-loading", isLoading);
    if (!isLoading && isDashboardMapWorkspace) {
      // The route-load phase has finished (success or handled route error).
      // In dashboard mode, this removes the startup spinner; the generic page
      // loader stays suppressed for the lifetime of the embedded map.
      document.documentElement.classList.remove("dashboard-map-initializing");
    }
    positionRouteLoader();

    if (isLoading) {
      [state.routeOutline, state.routePolyline, state.originMarker, state.destinationMarker, state.currentLocationMarker].forEach((layer) => {
        if (layer) map.removeLayer(layer);
      });
      clearRouteLegLayers();

      state.routeOutline = null;
      state.routePolyline = null;
      state.originMarker = null;
      state.destinationMarker = null;
      state.currentLocationMarker = null;

      map.setView([20, 0], 2, { animate: false });
    }
  }

  function clearRouteLegLayers() {
    for (const layer of state.routeLegLayers || []) {
      if (layer) map.removeLayer(layer);
    }
    state.routeLegLayers = [];
  }

  async function calculateDeliveryRoute() {
    state.routeInvalid = false;
    state.routeAddressesValidated = false;
    setRouteError();
    setRouteLoading(true);

    try {
      const currentConfig = window.DeliveryApp.config;
      if (!currentConfig) throw new Error("Shipment data is not available.");
      state.routeMode = Number(currentConfig.routeMode) === 1 ? 1 : 0;

      const [originResult, destinationResult] = await Promise.allSettled([
        geocodeAddress(currentConfig.originAddress),
        geocodeAddress(currentConfig.destinationAddress)
      ]);
      const invalidOrigin = originResult.status === "rejected";
      const invalidDestination = destinationResult.status === "rejected";
      if (invalidOrigin || invalidDestination) {
        state.routeInvalid = true;
        state.routeAddressesValidated = false;
        const failures = [];
        if (invalidOrigin) {
          failures.push(describeAddressLookupFailure("Origin", currentConfig.originAddress, originResult));
        }
        if (invalidDestination) {
          failures.push(describeAddressLookupFailure("Destination", currentConfig.destinationAddress, destinationResult));
        }
        const message = failures.join("\n");
        [ state.routeOutline, state.routePolyline, state.originMarker, state.destinationMarker, state.currentLocationMarker ].forEach((layer) => {
          if (layer) map.removeLayer(layer);
        });
        clearRouteLegLayers();
        state.routeOutline = null;
        state.routePolyline = null;
        state.originMarker = null;
        state.destinationMarker = null;
        state.currentLocationMarker = null;
        state.committedCurrentLocation = null;
        state.pendingCurrentLocation = null;
        setCurrentLocationSaveButtonVisible(Boolean(window.DeliveryApp.currentLocationEditorAuthenticated));
            setRouteLoading(false);
        setRouteError(message);
        return;
      }
      const start = originResult.value;
      state.routeAddressesValidated = true;
      const end = destinationResult.value;

      if (state.originMarker) map.removeLayer(state.originMarker);
      if (state.destinationMarker) map.removeLayer(state.destinationMarker);
      if (state.routeOutline) map.removeLayer(state.routeOutline);
      if (state.routePolyline) map.removeLayer(state.routePolyline);
      clearRouteLegLayers();

      let coordinates;

      if (state.routeMode === 1) {
        coordinates = generateFlightPath(start, end);
        state.routeOutline = L.polyline(coordinates, {
          color: "#111",
          weight: 4,
          opacity: 0.98,
          dashArray: "9 12",
          lineCap: "round",
          lineJoin: "round"
        }).addTo(map);

        state.routePolyline = L.polyline(coordinates, {
          color: "#d9f43d",
          weight: 2,
          opacity: 0.98,
          dashArray: "9 12",
          lineCap: "round",
          lineJoin: "round"
        }).addTo(map);
      } else {
        const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`);
        const data = await response.json();

        if (!data.routes?.length) throw new Error("Route not found.");

        coordinates = data.routes[0].geometry.coordinates.map(([lon, lat]) => [lat, lon]);

        state.routeOutline = L.polyline(coordinates, {
          color: "#111",
          weight: 4,
          opacity: 0.98,
          lineCap: "round",
          lineJoin: "round"
        }).addTo(map);

        state.routePolyline = L.polyline(coordinates, {
          color: "#d9f43d",
          weight: 2,
          opacity: 0.98,
          lineCap: "round",
          lineJoin: "round"
        }).addTo(map);
      }

      if (!coordinates?.length || !state.routePolyline?.getBounds?.().isValid?.()) {
        throw new Error("Route is not ready.");
      }

      state.originMarker = L.marker(start, { icon: createRouteIcon("origin") })
        .addTo(map)
        .bindTooltip("ORIGIN", {
          direction: "top",
          offset: [0, -16],
          className: "current-location-tooltip"
        });

      state.destinationMarker = L.marker(end, { icon: createRouteIcon("destination") })
        .addTo(map)
        .bindTooltip("DESTINATION", {
          direction: "top",
          offset: [0, -16],
          className: "current-location-tooltip"
        });

      fitRouteToMap(state.routePolyline.getBounds());
      await setInitialCurrentLocation(coordinates);

      // If a live route is already active, settle the current marker directly
      // onto the rendered route geometry without moving the map viewport.
      const existingAutomation = window.DeliveryApp.config?.locationAutomation;
      if (existingAutomation?.enabled && state.currentLocationMarker) {
        snapCurrentLocationMarkerToRoute(state.currentLocationMarker.getLatLng?.(), {verifyFrame: true});
      }

      // Keep the loader active until the completed route has usable geometry.
      if (isRouteReady()) {
        setRouteLoading(false);
        setMapInteractionsEnabled(true);
        scheduleLiveRouteAnimation();
      }
    } catch (error) {
      console.error(error);
      [ state.routeOutline, state.routePolyline, state.originMarker, state.destinationMarker, state.currentLocationMarker ].forEach((layer) => {
          if (layer) map.removeLayer(layer);
        });
        clearRouteLegLayers();
        state.routeOutline = null;
        state.routePolyline = null;
        state.originMarker = null;
        state.destinationMarker = null;
        state.currentLocationMarker = null;
        state.committedCurrentLocation = null;
        state.pendingCurrentLocation = null;
        setCurrentLocationSaveButtonVisible(Boolean(window.DeliveryApp.currentLocationEditorAuthenticated));
            setRouteLoading(false);
      setRouteError("The addresses were found, but the route could not be displayed. The routing service may be temporarily unavailable. Please try again.");
    }
  }

  document.getElementById("saveCurrentLocationButton")?.addEventListener("click", () => {
    if (!window.DeliveryApp.currentLocationEditorAuthenticated) return;
    const fallbackCoordinates = state.committedCurrentLocation && Number.isFinite(Number(state.committedCurrentLocation.latitude)) && Number.isFinite(Number(state.committedCurrentLocation.longitude))
      ? { lat: Number(state.committedCurrentLocation.latitude), lng: Number(state.committedCurrentLocation.longitude) }
      : state.currentLocationMarker?.getLatLng?.() || null;
    const existing = state.pendingCurrentLocation || state.committedCurrentLocation || window.DeliveryApp.config?.currentLocation;
    let location = existing ? { ...existing } : null;
    if (!location && fallbackCoordinates) location = normalizeCurrentLocationData({}, fallbackCoordinates);
    if (!location || !Number.isFinite(Number(location.latitude)) || !Number.isFinite(Number(location.longitude))) return;
    const markerPosition = state.currentLocationMarker?.getLatLng?.()
      || L.latLng(Number(location.latitude), Number(location.longitude));
    const constrainedPosition = constrainCurrentLocationToRoute(markerPosition) || markerPosition;
    state.currentLocationMarker?.setLatLng(constrainedPosition, { animate: false });
    state.pendingCurrentLocation = normalizeCurrentLocationData(location, constrainedPosition);
    showCurrentLocationConfirmation(state.pendingCurrentLocation);
    setCurrentLocationSaveButtonVisible(true);
  });

  document.getElementById("openLiveRouteModalButton")?.addEventListener("click", () => {
    if (!window.DeliveryApp.currentLocationEditorAuthenticated) return;
    if (!updateLiveRouteEntryAvailability()) {
      showCurrentLocationSnackbar("Live Route is available only when the shipment status is In Transit.");
      return;
    }
    const current = state.pendingCurrentLocation || state.committedCurrentLocation || window.DeliveryApp.config?.currentLocation || {};
    showLiveRouteConfirmation(current);
  });

  document.getElementById("backToStatusLocationButton")?.addEventListener("click", () => {
    state.liveRouteStartLocation = null;
    const current = state.pendingCurrentLocation || state.committedCurrentLocation || window.DeliveryApp.config?.currentLocation || {};
    showCurrentLocationConfirmation(current);
  });

  document.getElementById("currentLocationMoveToggle")?.addEventListener("change", (event) => {
    const enabled = Boolean(event.target.checked);
    state.pendingLiveRouteEnabled = enabled;
    setLiveRouteControlsEnabled(enabled);
  });

  document.getElementById("pickCurrentLocationStartButton")?.addEventListener("click", () => {
    if (!window.DeliveryApp.currentLocationEditorAuthenticated) return;
    state.currentModalMode = "status";
    startStartingPointPicker();
  });
  document.getElementById("currentLocationEndStatusSelect")?.addEventListener("change", (event) => { state.pendingLiveEndpointStatus = event.target.value; });
  document.getElementById("currentLocationTimerMinutes")?.addEventListener("input", (event) => { state.pendingLiveTimerMinutes = event.target.value; });
  document.getElementById("pickCurrentLocationEndpointButton")?.addEventListener("click", () => {
    if (document.getElementById("currentLocationMoveToggle")?.checked !== true || !canAccessLiveRoute()) return;
    state.currentModalMode = "live-route";
    startEndpointPicker();
  });

  document.getElementById("confirmCurrentLocationButton")?.addEventListener("click", () => confirmCurrentLocationChange("status"));
  document.getElementById("confirmLiveRouteButton")?.addEventListener("click", () => confirmCurrentLocationChange("live-route"));
  document.getElementById("cancelCurrentLocationButton")?.addEventListener("click", () => closeCurrentLocationConfirmation(true, "currentLocationModal"));
  document.querySelector("[data-current-location-close]")?.addEventListener("click", () => closeCurrentLocationConfirmation(true, "currentLocationModal"));
  document.querySelector("[data-live-route-close]")?.addEventListener("click", () => closeCurrentLocationConfirmation(true, "liveRouteModal"));
  document.getElementById("cancelEndpointPickerButton")?.addEventListener("click", () => {
    cancelEndpointPicker(false);
    showCurrentLocationSnackbar("Endpoint selection canceled");
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopLiveRouteAnimation();
    else scheduleLiveRouteAnimation();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (state.startLocationPickerActive) {
      cancelStartingPointPicker(false);
      showCurrentLocationSnackbar("Starting point selection canceled");
      return;
    }
    if (state.endpointPickerActive) {
      cancelEndpointPicker(false);
      showCurrentLocationSnackbar("Endpoint selection canceled");
      return;
    }
    if (document.getElementById("liveRouteModal")?.classList.contains("is-open")) {
      closeCurrentLocationConfirmation(true, "liveRouteModal");
      return;
    }
    if (document.getElementById("currentLocationModal")?.classList.contains("is-open")) {
      closeCurrentLocationConfirmation(true, "currentLocationModal");
    }
  });

  state.mapLoaded = true;
  setMapInteractionsEnabled(true);

  window.DeliveryApp.data?.onAuthStateChanged?.((user) => {
    setCurrentLocationEditorAuthenticated(Boolean(user));
  });

  window.addEventListener("resize", () => {
    if (!document.getElementById("routeErrorNotice")?.hidden) {
      positionRouteErrorNotice();
    }
  });

  window.DeliveryApp.map = {
    map,
    state,
    setMapInteractionsEnabled,
    fitRouteToMap,
    positionRouteLoader,
    calculateDeliveryRoute,
    createRouteIcon,
    updateCurrentLocation
  };

  window.addEventListener('deliveryStatusUpdated', (event) => {
    if (event.detail?.locationAutomationChanged) state.readOnlyAutomationAtEndpoint = false;
    // Always use the newest status from the update event, then immediately
    // restore the saved city/state whenever the status is no longer On Hold.
    const status = event.detail?.status ?? window.DeliveryApp.config?.delivery?.status ?? '';
    const liveRouteAllowed = isInTransitStatus(status);
    updateLiveRouteEntryAvailability();
    if (!liveRouteAllowed && (
      document.getElementById("liveRouteModal")?.classList.contains("is-open")
      || state.endpointPickerActive
      || state.currentModalMode === "live-route"
    )) {
      closeCurrentLocationConfirmation(true, "liveRouteModal");
      state.currentModalMode = "status";
      showCurrentLocationSnackbar("Live Route was closed because the shipment is no longer In Transit.");
    }
    void reconcileLocationAutomationForStatus(status);
    if (isInTransitStatus(status)) scheduleLiveRouteAnimation();
    else stopLiveRouteAnimation();
    const mapState = window.DeliveryApp.map?.state;
    const marker = mapState?.currentLocationMarker;
    const markerElement = marker?.getElement?.();
    markerElement?.classList.toggle('current-location-marker--pending', isPendingStatus(status));

    // Do not reset the live marker when only the automation settings or status
    // changed. The persisted currentLocation can intentionally lag behind the
    // animated route; only a real location write should reposition the marker.
    const isEditingMarker = Boolean(
      state.currentLocationEditing
      || state.startLocationPickerActive
      || state.endpointPickerActive
    );
    const isStalePollingLocation = event.detail?.source === "ajax" && isEditingMarker;
    const eventLocation = event.detail?.locationChanged === true && !isStalePollingLocation
      ? event.detail?.currentLocation
      : null;
    const committed = eventLocation || mapState?.committedCurrentLocation || window.DeliveryApp.config?.currentLocation;

    // When the current location was explicitly changed, move the map marker to
    // the newly saved coordinates as well as updating the label.
    if (eventLocation && marker) {
      const latitude = Number(eventLocation.latitude);
      const longitude = Number(eventLocation.longitude);
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        marker.setLatLng([latitude, longitude]);
      }
      if (mapState) mapState.committedCurrentLocation = eventLocation;
    }

    if (eventLocation) {
      const latitude = Number(eventLocation.latitude);
      const longitude = Number(eventLocation.longitude);
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        window.DeliveryApp.map?.updateCurrentLocation?.({
          ...eventLocation,
          coordinates: [latitude, longitude]
        });
      }
    }

    const cityState = committed
      ? formatCurrentLocationCityState(committed)
      : "Current location";
    updateCurrentLocationSectionLabel();

    const label = document.getElementById("currentLocationLabel");
    if (label) label.textContent = cityState;

    const sidebarLabel = document.getElementById("currentLocationCity");
    if (sidebarLabel) sidebarLabel.textContent = cityState;

    if (marker) {
      const tooltip = marker.getTooltip?.();
      if (tooltip) tooltip.setContent(cityState);
      else marker.bindTooltip(cityState, {
        direction: "top",
        offset: [0, -16],
        className: "current-location-tooltip"
      });
    }
  });

    calculateDeliveryRoute();
  }



  if (window.DeliveryApp.ready) initMap();
  else window.addEventListener("deliveryDataReady", initMap, { once: true });
})();
