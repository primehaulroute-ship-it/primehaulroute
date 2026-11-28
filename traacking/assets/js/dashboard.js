(() => {
  const signOutButton = document.getElementById("signOutButton");
  const dashboardPage = document.querySelector(".dashboard-page");
  const sidebar = document.getElementById("dashboardSidebar");
  const resizeHandle = document.getElementById("dashboardSidebarHandle");
  const menuToggle = document.getElementById("dashboardMenuToggle");
  const sidebarBackdrop = document.getElementById("dashboardSidebarBackdrop");
  const logoutModal = document.getElementById("logoutModal");
  const confirmLogoutButton = document.getElementById("confirmLogoutButton");
  const sidebarNav = document.querySelector(".dashboard-sidebar-nav");
  const dashboardTitle = document.getElementById("dashboardTitle");
  const dashboardOfflineSyncStatus = document.getElementById("dashboardOfflineSyncStatus");
  const dashboardPanel = document.getElementById("dashboardPanel");
  const testimonialsPanel = document.getElementById("testimonialsPanel");
  const archivesPanel = document.getElementById("archivesPanel");
  const appearancePanel = document.getElementById("appearancePanel");
  const appearanceSettingsMessage = document.getElementById("appearanceSettingsMessage");
  const appearanceSaveButton = document.getElementById("appearanceSaveButton");
  const appearanceModeInputs = document.querySelectorAll('input[name="appearanceMode"]');
  const appearanceResetColorsButton = document.getElementById("appearanceResetColorsButton");
  const DEFAULT_APPEARANCE_COLORS = Object.freeze({ lemon: "#D9F43D", olive: "#3F4800", black: "#111111", forest: "#101511" });
  const APPEARANCE_COLOR_FIELDS = Object.freeze([
    { key: "lemon", picker: "appearanceColorLemon", trigger: "appearanceColorLemonTrigger", hex: "appearanceColorLemonHex", swatch: "appearanceColorLemonSwatch" },
    { key: "olive", picker: "appearanceColorOlive", trigger: "appearanceColorOliveTrigger", hex: "appearanceColorOliveHex", swatch: "appearanceColorOliveSwatch" },
    { key: "black", picker: "appearanceColorBlack", trigger: "appearanceColorBlackTrigger", hex: "appearanceColorBlackHex", swatch: "appearanceColorBlackSwatch" },
    { key: "forest", picker: "appearanceColorForest", trigger: "appearanceColorForestTrigger", hex: "appearanceColorForestHex", swatch: "appearanceColorForestSwatch" }
  ]);
  const appearanceColorControls = APPEARANCE_COLOR_FIELDS.map((field) => ({
    ...field,
    pickerElement: document.getElementById(field.picker),
    triggerElement: document.getElementById(field.trigger),
    hexElement: document.getElementById(field.hex),
    swatchElement: document.getElementById(field.swatch)
  }));
  let appearanceSettingsLoaded = false;
  let appearanceSettingsPromise = null;
  const dashboardCardList = document.getElementById("dashboardCardList");
  const testimonialsCardList = document.getElementById("testimonialsCardList");
  const archivesCardList = document.getElementById("archivesCardList");
  const dashboardSelectionSnackbar = document.getElementById("dashboardSelectionSnackbar");
  const shipmentSelectionActionModal = document.getElementById("shipmentSelectionActionModal");
  const shipmentSelectionActionModalId = document.getElementById("shipmentSelectionActionModalId");
  const shipmentSelectionMessageButton = document.getElementById("shipmentSelectionMessageButton");
  const shipmentSelectionStatusButton = document.getElementById("shipmentSelectionStatusButton");
  const dashboardSelectionCount = document.getElementById("dashboardSelectionCount");
  const selectAllCardsButton = document.getElementById("selectAllCardsButton");
  const archiveSelectedCardsButton = document.getElementById("archiveSelectedCardsButton");
  const deleteSelectedCardsButton = document.getElementById("deleteSelectedCardsButton");
  const clearSelectedCardsButton = document.getElementById("clearSelectedCardsButton");
  const dashboardSaveSnackbar = document.getElementById("dashboardSaveSnackbar");
  const dashboardSaveMessage = document.getElementById("dashboardSaveMessage");
  const dashboardSendingSnackbar = document.getElementById("dashboardSendingSnackbar");
  const dashboardSendingMessage = document.getElementById("dashboardSendingMessage");
  const dashboardEmailUndoSnackbar = document.getElementById("dashboardEmailUndoSnackbar");
  const dashboardEmailUndoMessage = document.getElementById("dashboardEmailUndoMessage");
  const dashboardEmailUndoCountdown = document.getElementById("dashboardEmailUndoCountdown");
  const dashboardEmailUndoButton = document.getElementById("dashboardEmailUndoButton");
  const dashboardUndoSnackbar = document.getElementById("dashboardUndoSnackbar");
  const dashboardUndoMessage = document.getElementById("dashboardUndoMessage");
  const dashboardUndoCountdown = document.getElementById("dashboardUndoCountdown");
  const dashboardUndoButton = document.getElementById("dashboardUndoButton");
  const dashboardUndoClose = document.getElementById("dashboardUndoClose");
  const dashboardNoticeSnackbar = document.getElementById("dashboardNoticeSnackbar");
  const dashboardNoticeMessage = document.getElementById("dashboardNoticeMessage");
  const dashboardNoticeClose = document.getElementById("dashboardNoticeClose");
  const preferencesPanel = document.getElementById("preferencesPanel");
  const advancedPanel = document.getElementById("advancedPanel");
  const systemAccessTabs = document.getElementById("systemAccessTabs");
  const systemAccessTabButtons = document.querySelectorAll("[data-system-access-tab]");
  const preferencesForm = document.getElementById("preferencesForm");
  const languagesPanel = document.getElementById("languagesPanel");
  const languageSettingsForm = document.getElementById("languageSettingsForm");
  const translatorEnabledField = document.getElementById("translatorEnabledField");
  const defaultLanguageField = document.getElementById("translatorDefaultLanguageField");
  const languageOptions = document.getElementById("languageOptions");
  const languageSelectAllButton = document.getElementById("languageSelectAllButton");
  const languageSettingsSaveButton = document.getElementById("languageSettingsSaveButton");
  const firstRunSetupPanel = document.getElementById("firstRunSetupPanel");
  const setupVerificationPanel = document.getElementById("setupVerificationPanel");
  const retrySetupVerificationButton = document.getElementById("retrySetupVerificationButton");
  const firstRunSetupForm = document.getElementById("firstRunSetupForm");
  const firstRunSiteTitle = document.getElementById("firstRunSiteTitle");
  const firstRunSiteBranding = document.getElementById("firstRunSiteBranding");
  const firstRunContactEmail = document.getElementById("firstRunContactEmail");
  const firstRunPreferredLanguage = document.getElementById("firstRunPreferredLanguage");
  const firstRunPrefix = document.getElementById("firstRunPrefix");
  const firstRunLength = document.getElementById("firstRunLength");
  const firstRunSetupMessage = document.getElementById("firstRunSetupMessage");
  const firstRunSetupSubmit = document.getElementById("firstRunSetupSubmit");
  const siteAssetsPanel = document.getElementById("siteAssetsPanel");
  const siteAssetsForm = document.getElementById("siteAssetsForm");
  const siteAssetsSaveButton = document.getElementById("siteAssetsSaveButton");
  const siteTitleField = document.getElementById("siteTitleField");
  const siteBrandingField = document.getElementById("siteBrandingField");
  const siteDescriptionField = document.getElementById("siteDescriptionField");
  const contactEmailField = document.getElementById("contactEmailField");
  const contactPhoneField = document.getElementById("contactPhoneField");
  const brandingLockButtons = document.querySelectorAll(".preferences-lock-toggle[data-lock-target]");
  const scriptsField = document.getElementById("scriptsField");
  const prefixField = document.getElementById("prefixField");
  const lengthField = document.getElementById("lengthField");
  const logoField = document.getElementById("logoField");
  const logoFileName = document.getElementById("logoFileName");
  const logoPreviewImage = document.getElementById("logoPreviewImage");
  const logoPreviewLabel = document.getElementById("logoPreviewLabel");
  const logoUploadClear = document.getElementById("logoUploadClear");
  const ogImageField = document.getElementById("ogImageField");
  const ogImageUploadField = document.getElementById("ogImageUploadField");
  const ogImagePreview = document.getElementById("ogImagePreview");
  const ogImagePreviewImage = document.getElementById("ogImagePreviewImage");
  const ogImagePreviewEmpty = document.getElementById("ogImagePreviewEmpty");
  const ogImageUploadButton = document.getElementById("ogImageUploadButton");
  const ogImageRemoveButton = document.getElementById("ogImageRemoveButton");
  const ogImageNewPreviewImage = document.getElementById("ogImageNewPreviewImage");
  const ogImageNewPreviewEmpty = document.getElementById("ogImageNewPreviewEmpty");
  const ogImageDiscardButton = document.getElementById("ogImageDiscardButton");
  const ogImageFileName = document.getElementById("ogImageFileName");
  const preferencesSaveButton = document.getElementById("preferencesSaveButton") || document.querySelector("#preferencesPanel .preferences-save-button");
  const savePreferencesModal = document.getElementById("savePreferencesModal");
  const confirmPreferencesSaveButton = document.getElementById("confirmPreferencesSaveButton");
  const discardPreferencesButton = document.querySelector("[data-save-preferences-discard]");
  const siteAssetInputFields = document.querySelectorAll("[data-site-asset-input]");
  const siteAssetPickButtons = document.querySelectorAll("[data-site-asset-pick]");
  const siteAssetResetButtons = document.querySelectorAll("[data-site-asset-reset]");
  // Site asset inputs intentionally accept exactly one image per field.
  [logoField, ogImageField, ...Array.from(siteAssetInputFields)].filter(Boolean).forEach((input) => {
    input.multiple = false;
    input.removeAttribute("multiple");
  });
  const savePreferencesModalTitle = document.getElementById("savePreferencesModalTitle");
  const savePreferencesModalMessage = savePreferencesModal?.querySelector(".preferences-confirmation-card p");
  const createdTabPanel = document.getElementById("createdTabPanel");
  const createdTabCancel = document.querySelector(".created-tab-cancel");
  const createdTabCreate = document.getElementById("createdTabCreate");
  const createdTabMessage = document.getElementById("createdTabMessage");
  const createdTabStickyActions = document.querySelector(".created-tab-sticky-actions");
  const shipmentMapWorkspace = document.getElementById("shipmentMapWorkspace");
  const shipmentMapFrame = document.getElementById("shipmentMapFrame");
  let shipmentMapOpen = false;
  let shipmentMapShipmentId = "";
  let shipmentMapFrameShipmentId = "";
  let shipmentMapFrameLoaded = false;
  let shipmentMapShouldPushHistory = true;
  const shipmentForm = document.getElementById("shipmentForm");
  const shipmentTrackingCard = document.getElementById("shipmentTrackingCard");
  const shipmentTrackingNumber = document.getElementById("shipmentTrackingNumber");
  const shipmentTrackingActions = document.getElementById("shipmentTrackingActions");
  const shipmentTrackingCopy = document.getElementById("shipmentTrackingCopy");
  const shipmentTrackingNotifyButton = document.getElementById("shipmentTrackingNotifyButton");
  const shipmentTrackingLocationButton = document.getElementById("shipmentTrackingLocationButton");
  const testimonialForm = document.getElementById("testimonialForm");
  const discardCreatedTabModal = document.getElementById("discardCreatedTabModal");
  const discardCreatedTabButton = document.getElementById("discardCreatedTabButton");
  const continueCreatedTabButton = document.getElementById("continueCreatedTabButton");
  const leaveDashboardModal = document.getElementById("leaveDashboardModal");
  const goHomeModal = document.getElementById("goHomeModal");
  const confirmGoHomeButton = document.getElementById("confirmGoHomeButton");
  const leaveDashboardButton = document.getElementById("leaveDashboardButton");
  const stayDashboardButton = document.getElementById("stayDashboardButton");
  const shipmentAddressFields = document.querySelectorAll(".shipment-address-field");
  const shipmentDateTimeFields = document.querySelectorAll(".shipment-datetime-field");
  shipmentDateTimeFields.forEach((field) => {
    field.readOnly = true;
    field.setAttribute("aria-readonly", "true");
  });
  const shipmentImagesField = document.getElementById("shipmentImages");
  const shipmentImagesName = document.getElementById("shipmentImagesName");
  const shipmentImagesClear = document.getElementById("shipmentImagesClear");
  const shipmentImagesUpload = document.getElementById("shipmentImagesUpload");
  const shipmentImagePills = document.getElementById("shipmentImagePills");
  const shipmentImagePreviewModal = document.getElementById("shipmentImagePreviewModal");
  const shipmentImagePreviewImage = document.getElementById("shipmentImagePreviewImage");
  const shipmentImagePreviewTitle = document.getElementById("shipmentImagePreviewTitle");
  let shipmentImagePreviewReturnFocus = null;
  const dashboardCreateFab = document.getElementById("dashboardCreateFab");
  const openTranslatorSettingsButton = document.getElementById("openTranslatorSettingsButton");
  const openAdvancedSettingsButton = document.getElementById("openAdvancedSettingsButton");
  let translatorSettingsPageOpen = false;
  let advancedSettingsPageOpen = false;
  let activeSystemAccessTab = "preferences";
  const advancedSettingsTabs = document.querySelectorAll("[data-advanced-tab]");
  const advancedSettingsPanels = document.querySelectorAll(".advanced-settings-tab-panel");
  const passwordForm = document.getElementById("passwordForm");
  const advancedSettingsMessage = document.getElementById("advancedSettingsMessage");
  const currentPasswordField = document.getElementById("currentPasswordField");
  const newPasswordField = document.getElementById("newPasswordField");
  const confirmPasswordField = document.getElementById("confirmPasswordField");
  const confirmPasswordButton = document.getElementById("confirmPasswordButton");
  const passwordToggles = document.querySelectorAll("[data-password-toggle]");
  const smtpSettingsForm = document.getElementById("smtpSettingsForm");
  const smtpHostField = document.getElementById("smtpHostField");
  const smtpPortField = document.getElementById("smtpPortField");
  const smtpUsernameField = document.getElementById("smtpUsernameField");
  const smtpPasswordField = document.getElementById("smtpPasswordField");
  const smtpFromEmailModeField = document.getElementById("smtpFromEmailModeField");
  const smtpFromEmailCustomEntry = document.getElementById("smtpFromEmailCustomEntry");
  const smtpFromEmailCustomField = document.getElementById("smtpFromEmailCustomField");
  const smtpSettingsMessage = document.getElementById("smtpSettingsMessage");
  const smtpSaveButton = document.getElementById("smtpSaveButton");
  const smtpTestButton = document.getElementById("smtpTestButton");
  let smtpSettingsLoaded = false;
  let smtpSettingsLoading = false;
  let smtpPasswordConfigured = false;
  let smtpTesting = false;
  let lastFocusedElement = null;

  // SMTP credentials are service credentials, not dashboard login credentials.
  // Keep them out of browser credential-manager heuristics until the operator edits them.
  [smtpUsernameField, smtpPasswordField].forEach((field) => {
    field?.addEventListener("focus", () => field.removeAttribute("readonly"), { once: true });
  });

  const resetSmtpPasswordVisibility = () => {
    if (smtpPasswordField) smtpPasswordField.type = "password";
    const toggle = document.querySelector('[data-password-toggle="smtpPasswordField"]');
    toggle?.classList.remove("is-visible");
    toggle?.setAttribute("aria-label", "Show SMTP password");
  };
  let lastPreferencesModalFocus = null;
  let pendingSaveType = "preferences";
  let savedPreferences = {};
  let savedPrivateSettings = {};
  const DEFAULT_CONTACT_EMAIL = "";
  const DEFAULT_CONTACT_PHONE = "";
  let selectedLogo = null;
  let hasSavedLogo = false;
  let isCompressingLogo = false;
  let selectedOgImage = null;
  let savedOgImageDataUrl = "";
  let isCompressingOgImage = false;
  let logoShouldClear = false;
  let ogImageShouldClear = false;
  const siteAssetKeys = ["homeHero", "airFreightService", "trackTraceBackground", "oceanFreight", "roadFreight", "warehouseOperations", "petDelivery", "notFound", "siteIcon"];
  const selectedSiteAssets = {};
  let savedSiteAssets = {};
  let siteAssetsLoaded = false;
  let siteAssetsLoading = false;

  // Turn each asset card into a side-by-side comparison: the saved image stays
  // visible on the left while a separate upload/preview field is shown on the right.
  const initializeSiteAssetPreviewPairs = () => {
    siteAssetKeys.forEach((key) => {
      const card = document.querySelector(`[data-site-asset-card="${key}"]`);
      const mediaRow = card?.querySelector('.site-assets-media-row');
      const currentPreview = mediaRow?.querySelector('.site-asset-preview');
      const uploadField = mediaRow?.querySelector('.site-assets-upload-field');
      if (!card || !mediaRow || !currentPreview || !uploadField || mediaRow.dataset.previewPairReady === 'true') return;

      const input = uploadField.querySelector(`[data-site-asset-input="${key}"]`);
      const pickerButton = uploadField.querySelector(`[data-site-asset-pick="${key}"]`);
      const fileName = uploadField.querySelector(`[data-site-asset-name="${key}"]`);
      const resetButton = uploadField.querySelector(`[data-site-asset-reset="${key}"]`);
      if (!input || !pickerButton) return;

      const pair = document.createElement('div');
      pair.className = 'site-asset-preview-pair';

      const currentColumn = document.createElement('div');
      currentColumn.className = 'site-asset-preview-column';
      const currentLabel = document.createElement('span');
      currentLabel.className = 'site-asset-preview-heading';
      currentLabel.textContent = 'Current image';
      currentPreview.classList.add('site-asset-current-preview');
      currentColumn.append(currentLabel, currentPreview);

      if (resetButton) {
        resetButton.classList.add('site-asset-restore-default');
        resetButton.textContent = 'Restore default';
        resetButton.setAttribute('aria-label', `Restore default ${key === 'siteIcon' ? 'site icon' : 'image'}`);
        currentColumn.append(resetButton);
      }

      const newColumn = document.createElement('div');
      newColumn.className = 'site-asset-preview-column';
      const newLabel = document.createElement('span');
      newLabel.className = 'site-asset-preview-heading';
      newLabel.textContent = 'New image';

      const newPreview = document.createElement('div');
      newPreview.className = 'site-asset-preview site-asset-new-preview';
      newPreview.dataset.siteAssetNewPreview = key;

      const newImage = document.createElement('img');
      newImage.alt = '';
      newImage.setAttribute('aria-hidden', 'true');
      newImage.loading = 'lazy';
      newImage.decoding = 'async';
      newImage.hidden = true;
      newImage.dataset.siteAssetNewImage = key;

      const emptyState = document.createElement('div');
      emptyState.className = 'site-asset-new-empty';
      const emptyText = document.createElement('span');
      emptyText.textContent = 'No new image selected';
      emptyState.append(emptyText);

      pickerButton.classList.add('site-asset-new-pick');
      pickerButton.textContent = key === 'siteIcon' ? 'Choose icon' : 'Choose image';
      pickerButton.setAttribute('aria-label', `Choose new ${key === 'siteIcon' ? 'site icon' : 'image'}`);

      if (fileName) {
        fileName.dataset.siteAssetNewName = key;
        fileName.classList.add('site-asset-new-name');
        fileName.hidden = true;
      }

      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.className = 'site-asset-new-remove';
      removeButton.dataset.siteAssetRemovePending = key;
      removeButton.setAttribute('aria-label', `Remove selected new ${key === 'siteIcon' ? 'site icon' : 'image'}`);
      removeButton.title = 'Remove selected image';
      removeButton.textContent = '×';
      removeButton.hidden = true;

      input.classList.add('site-asset-new-input');
      newPreview.append(newImage, emptyState, pickerButton);
      if (fileName) newPreview.append(fileName);
      newPreview.append(removeButton, input);
      newColumn.append(newLabel, newPreview);

      const arrow = document.createElement('span');
      arrow.className = 'site-asset-preview-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';

      pair.append(currentColumn, arrow, newColumn);
      mediaRow.replaceChildren(pair);
      mediaRow.classList.add('site-assets-preview-pair-row');
      mediaRow.dataset.previewPairReady = 'true';
    });
  };
  initializeSiteAssetPreviewPairs();
  let preferencesLoaded = false;
  let preferencesLoading = false;
  let preferencesLoadPromise = null;
  let translatorSettingsLoaded = false;
  let translatorSettingsLoading = false;
  let translatorSettingsSaving = false;
  // The selected tab is restored during startup, before Firebase Auth has
  // necessarily finished restoring the signed-in user. Wait for the first
  // auth-state callback before requesting protected Preferences/SMTP data.
  let resolveDashboardAuthReady;
  const dashboardAuthReady = new Promise((resolve) => {
    resolveDashboardAuthReady = resolve;
  });
  let resolveDashboardSetupReady;
  const dashboardSetupReady = new Promise((resolve) => {
    resolveDashboardSetupReady = resolve;
  });
  let dashboardSetupReleased = false;
  let dashboardAuthenticated = false;
  let createdTabView = "";
  let editingRecord = null;
  let shipmentEditLoadSequence = 0;
  let testimonialEditLoadSequence = 0;
  let createdTabInitialState = "";
  let shipmentTrackingCopyResetTimer = null;
  let lastCreatedTabModalFocus = null;
  let lastLeaveDashboardFocus = null;
  let lastShipmentSelectionActionModalFocus = null;
  let shipmentSelectionActionRecord = null;
  let dashboardSaveSnackbarTimer = null;
  let dashboardSaveSnackbarSequence = 0;
  let dashboardNoticeSnackbarTimer = null;
  let dashboardEmailUndoTimer = null;
  let dashboardEmailUndoDismissTimer = null;
  let dashboardEmailUndoCountdownFrame = null;
  let pendingDashboardEmailSend = null;
  let dashboardUndoTimer = null;
  let dashboardUndoCountdownFrame = null;
  let pendingDashboardUndo = null;
  let visibleDashboardUndoOperation = null;
  let dashboardSnackbarEntryOrder = 0;
  const recentlySavedDataCards = new Map();
  const recentlySavedDataCardTimers = new Map();
  let selectedShipmentImages = [];
  let isCompressingShipmentImages = false;
  const loadingDataTabs = new Set();
  const selectedDataCards = new Map();
  // A swipe that starts on one card can finish over another card. Track touch
  // movement at document level so a synthetic click generated after scrolling
  // can never select (or open) whichever card happens to receive that click.
  const longPressActivatedDataCards = new WeakSet();
  let activeDataCardTouchGesture = null;
  let suppressDataCardClickAfterTouchDrag = null;
  document.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch" || event.isPrimary === false) return;
    suppressDataCardClickAfterTouchDrag = null;
    const target = event.target instanceof Element ? event.target.closest(".dashboard-data-card[data-selection-key]") : null;
    activeDataCardTouchGesture = target
      ? { pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
      : null;
  }, true);
  document.addEventListener("pointermove", (event) => {
    const gesture = activeDataCardTouchGesture;
    if (!gesture || event.pointerId !== gesture.pointerId || gesture.moved) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if ((dx * dx) + (dy * dy) > 100) gesture.moved = true;
  }, true);
  const finishDataCardTouchGesture = (event) => {
    const gesture = activeDataCardTouchGesture;
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    if (gesture.moved) {
      const completedGesture = {
        x: event.clientX,
        y: event.clientY,
        endedAt: Date.now()
      };
      suppressDataCardClickAfterTouchDrag = completedGesture;
      window.setTimeout(() => {
        if (suppressDataCardClickAfterTouchDrag === completedGesture) {
          suppressDataCardClickAfterTouchDrag = null;
        }
      }, 400);
    }
    activeDataCardTouchGesture = null;
  };
  document.addEventListener("pointerup", finishDataCardTouchGesture, true);
  document.addEventListener("pointercancel", finishDataCardTouchGesture, true);
  document.addEventListener("click", (event) => {
    if (event.detail === 0) return;
    const target = event.target instanceof Element ? event.target.closest(".dashboard-data-card[data-selection-key]") : null;
    const gesture = suppressDataCardClickAfterTouchDrag;
    if (!target || !gesture) return;
    const age = Date.now() - gesture.endedAt;
    if (age < 0 || age > 350) {
      suppressDataCardClickAfterTouchDrag = null;
      return;
    }
    const distance = Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y);
    if (distance > 48) return;
    // A deliberate long-press already selected its origin card. Let that
    // click reach the card handler so it can consume the long-press click.
    if (longPressActivatedDataCards.has(target)) {
      suppressDataCardClickAfterTouchDrag = null;
      return;
    }
    suppressDataCardClickAfterTouchDrag = null;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  }, true);
  // Optimistic archive/restore updates stay authoritative while older list
  // requests are in flight. A fresh request started after the server commit
  // reconciles and clears the matching override.
  const localDataActionOverrides = new Map();
  let localDataActionRevision = 0;
  const maxImageSourceBytes = 15 * 1024 * 1024;
  const maxAssetBase64Bytes = 200 * 1024;
  const maxLogoBase64Bytes = maxAssetBase64Bytes;
  const maxOgImageBase64Bytes = maxAssetBase64Bytes;
  const maxSiteAssetBase64Bytes = maxAssetBase64Bytes;
  const maxShipmentImageBase64Bytes = 200 * 1024;
  const dashboardTabStorageKey = "logistics-dashboard-active-tab";
  const sidebarWidthStorageKey = "logistics-dashboard-sidebar-width";

  let dashboardFabOverlayFrame = 0;
  const dashboardFabSnackbarSelector = [
    ".dashboard-selection-snackbar.is-visible",
    ".dashboard-save-snackbar.is-visible",
    ".dashboard-undo-snackbar.is-visible",
    ".dashboard-notice-snackbar.is-visible",
    ".snackbar.is-visible",
    ".snack-bar.is-visible",
    "[data-snackbar].is-visible",
    ".toast.show"
  ].join(",");
  const dashboardBottomSheetSelector = [
    "[data-bottom-sheet]",
    ".bottom-sheet",
    ".dashboard-bottom-sheet",
    ".dashboard-sheet",
    ".delivery-panel"
  ].join(",");

  const updateDashboardCreateFabClearance = () => {
    dashboardFabOverlayFrame = 0;
    if (!dashboardCreateFab) return;

    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    let occupiedBottomSpace = 0;

    // Dashboard snackbars stack using --dashboard-snackbar-offset. Read every
    // visible bar's bottom + height so the FAB clears the entire stack.
    document.querySelectorAll(dashboardFabSnackbarSelector).forEach((snackbar) => {
      if (snackbar.hidden) return;
      const styles = window.getComputedStyle(snackbar);
      if (styles.display === "none" || styles.visibility === "hidden") return;
      const height = snackbar.getBoundingClientRect().height || snackbar.offsetHeight;
      const bottom = Number.parseFloat(styles.bottom);
      if (!height || !Number.isFinite(bottom)) return;
      occupiedBottomSpace = Math.max(occupiedBottomSpace, Math.max(0, bottom) + height);
    });

    // Also support bottom sheets that are opened now or added in the future.
    // Fixed sheets use their target bottom + height; other bottom-aligned
    // sheets use their visible top edge relative to the viewport.
    document.querySelectorAll(dashboardBottomSheetSelector).forEach((sheet) => {
      if (sheet.hidden || sheet.getAttribute("aria-hidden") === "true") return;
      const styles = window.getComputedStyle(sheet);
      if (styles.display === "none" || styles.visibility === "hidden") return;
      const rect = sheet.getBoundingClientRect();
      if (!rect.height || rect.top >= viewportHeight || rect.bottom <= 0) return;

      const bottom = Number.parseFloat(styles.bottom);
      const extent = styles.position === "fixed" && Number.isFinite(bottom)
        ? Math.max(0, bottom) + (sheet.offsetHeight || rect.height)
        : Math.max(0, viewportHeight - rect.top);
      occupiedBottomSpace = Math.max(occupiedBottomSpace, extent);
    });

    const nextClearance = `${Math.ceil(occupiedBottomSpace)}px`;
    if (dashboardCreateFab.style.getPropertyValue("--dashboard-fab-overlay-clearance") !== nextClearance) {
      dashboardCreateFab.style.setProperty("--dashboard-fab-overlay-clearance", nextClearance);
    }
  };

  const scheduleDashboardCreateFabClearance = () => {
    if (dashboardFabOverlayFrame) return;
    dashboardFabOverlayFrame = window.requestAnimationFrame(updateDashboardCreateFabClearance);
  };

  const showCreatedTabError = (message) => {
    if (!createdTabMessage) return;
    createdTabMessage.classList.remove("is-success");
    createdTabMessage.textContent = message;
    window.requestAnimationFrame(() => {
      createdTabPanel?.scrollTo({ top: createdTabPanel.scrollHeight, behavior: "smooth" });
    });
  };
  const getCreatedTabState = () => {
    const form = createdTabView === "Shipment" ? shipmentForm : testimonialForm;
    return JSON.stringify({
      values: form ? [...new FormData(form).entries()] : [],
      images: createdTabView === "Shipment" ? selectedShipmentImages.map((image) => image.dataUrl) : []
    });
  };
  const captureCreatedTabState = () => {
    createdTabInitialState = getCreatedTabState();
  };
  const hasCreatedTabChanges = () => Boolean(createdTabView) && getCreatedTabState() !== createdTabInitialState;
  const updateDashboardSnackbarLayout = () => {
    const selectionIsVisible = dashboardSelectionSnackbar?.classList.contains("is-visible");
    const normalSnackbars = [dashboardSaveSnackbar, dashboardSendingSnackbar, dashboardEmailUndoSnackbar, dashboardUndoSnackbar, dashboardNoticeSnackbar]
      .filter((snackbar) => snackbar?.classList.contains("is-visible"))
      .sort((first, second) => Number(first.dataset.snackbarOrder) - Number(second.dataset.snackbarOrder));
    let offset = selectionIsVisible ? (dashboardSelectionSnackbar.getBoundingClientRect().height + 12) : 0;
    normalSnackbars.forEach((snackbar) => {
      snackbar.style.setProperty("--dashboard-snackbar-offset", `${offset}px`);
      offset += snackbar.getBoundingClientRect().height + 12;
    });
    [dashboardSaveSnackbar, dashboardSendingSnackbar, dashboardEmailUndoSnackbar, dashboardUndoSnackbar, dashboardNoticeSnackbar]
      .filter((snackbar) => !normalSnackbars.includes(snackbar))
      .forEach((snackbar) => snackbar?.style.setProperty("--dashboard-snackbar-offset", "0px"));
    scheduleDashboardCreateFabClearance();
  };
  const showDashboardSaveSnackbar = (message, successMessage = "") => {
    if (dashboardSaveSnackbarTimer) window.clearTimeout(dashboardSaveSnackbarTimer);
    const sequence = ++dashboardSaveSnackbarSequence;
    if (dashboardSaveMessage) dashboardSaveMessage.textContent = message;
    if (!dashboardSaveSnackbar?.classList.contains("is-visible")) {
      dashboardSaveSnackbar.dataset.snackbarOrder = String(++dashboardSnackbarEntryOrder);
    }
    dashboardSaveSnackbar?.classList.remove("is-success");
    dashboardSaveSnackbar?.classList.add("is-visible");
    window.requestAnimationFrame(updateDashboardSnackbarLayout);

    // Acknowledge the save after one second without waiting for the server
    // request to finish. The request continues independently, and its catch
    // handler can still replace this confirmation with an error at any time.
    if (successMessage) {
      dashboardSaveSnackbarTimer = window.setTimeout(() => {
        if (sequence !== dashboardSaveSnackbarSequence) return;
        dashboardSaveSnackbarTimer = null;
        if (!dashboardSaveSnackbar?.classList.contains("is-visible")) return;
        if (dashboardSaveMessage) dashboardSaveMessage.textContent = successMessage;
        dashboardSaveSnackbar?.classList.add("is-success");
        window.requestAnimationFrame(updateDashboardSnackbarLayout);
        dashboardSaveSnackbarTimer = window.setTimeout(() => {
          if (sequence !== dashboardSaveSnackbarSequence) return;
          dashboardSaveSnackbarTimer = null;
          hideDashboardSaveSnackbar(sequence);
        }, 1800);
      }, 1000);
    }
    return { hide: () => hideDashboardSaveSnackbar(sequence) };
  };
  const hideDashboardSaveSnackbar = (sequence = null) => {
    if (sequence !== null && sequence !== dashboardSaveSnackbarSequence) return;
    if (dashboardSaveSnackbarTimer) window.clearTimeout(dashboardSaveSnackbarTimer);
    dashboardSaveSnackbarTimer = null;
    dashboardSaveSnackbarSequence += 1;
    dashboardSaveSnackbar?.classList.remove("is-visible", "is-success");
    window.requestAnimationFrame(updateDashboardSnackbarLayout);
  };
  const showDashboardSendingSnackbar = (message = "Sending email…") => {
    if (dashboardSendingMessage) dashboardSendingMessage.textContent = message;
    if (!dashboardSendingSnackbar?.classList.contains("is-visible")) {
      dashboardSendingSnackbar.dataset.snackbarOrder = String(++dashboardSnackbarEntryOrder);
    }
    dashboardSendingSnackbar?.classList.add("is-visible");
    window.requestAnimationFrame(updateDashboardSnackbarLayout);
  };
  const hideDashboardSendingSnackbar = () => {
    dashboardSendingSnackbar?.classList.remove("is-visible", "is-success");
    window.requestAnimationFrame(updateDashboardSnackbarLayout);
  };
  const showDashboardNotice = (message, timeout = 1800) => {
    if (dashboardNoticeSnackbarTimer) window.clearTimeout(dashboardNoticeSnackbarTimer);
    if (dashboardNoticeMessage) dashboardNoticeMessage.textContent = message;
    if (!dashboardNoticeSnackbar?.classList.contains("is-visible")) {
      dashboardNoticeSnackbar.dataset.snackbarOrder = String(++dashboardSnackbarEntryOrder);
    }
    dashboardNoticeSnackbar?.classList.add("is-visible");
    window.requestAnimationFrame(updateDashboardSnackbarLayout);
    dashboardNoticeSnackbarTimer = window.setTimeout(() => {
      dashboardNoticeSnackbar?.classList.remove("is-visible");
      window.requestAnimationFrame(updateDashboardSnackbarLayout);
    }, timeout);
  };
  const hideDashboardEmailUndo = () => {
    if (dashboardEmailUndoTimer) window.clearTimeout(dashboardEmailUndoTimer);
    if (dashboardEmailUndoDismissTimer) window.clearTimeout(dashboardEmailUndoDismissTimer);
    if (dashboardEmailUndoCountdownFrame) window.cancelAnimationFrame(dashboardEmailUndoCountdownFrame);
    dashboardEmailUndoTimer = null;
    dashboardEmailUndoDismissTimer = null;
    dashboardEmailUndoCountdownFrame = null;
    dashboardEmailUndoSnackbar?.classList.remove("is-visible", "is-complete");
    if (dashboardEmailUndoCountdown) dashboardEmailUndoCountdown.hidden = false;
    if (dashboardEmailUndoButton) dashboardEmailUndoButton.hidden = false;
    window.requestAnimationFrame(updateDashboardSnackbarLayout);
  };
  const showDashboardEmailUndo = (sendingMessage, sentMessage, onSend, onUndo) => {
    hideDashboardEmailUndo();
    const operation = { onSend, onUndo };
    pendingDashboardEmailSend = operation;
    const duration = 5000;
    const startedAt = Date.now();
    if (dashboardEmailUndoMessage) dashboardEmailUndoMessage.textContent = sendingMessage;
    if (dashboardEmailUndoCountdown) dashboardEmailUndoCountdown.hidden = false;
    if (dashboardEmailUndoButton) dashboardEmailUndoButton.hidden = false;
    dashboardEmailUndoSnackbar?.classList.remove("is-complete");
    if (!dashboardEmailUndoSnackbar?.classList.contains("is-visible")) {
      dashboardEmailUndoSnackbar.dataset.snackbarOrder = String(++dashboardSnackbarEntryOrder);
    }
    dashboardEmailUndoSnackbar?.classList.add("is-visible");
    const updateCountdown = () => {
      const remainingMilliseconds = Math.max(0, duration - (Date.now() - startedAt));
      if (dashboardEmailUndoCountdown) dashboardEmailUndoCountdown.textContent = String(Math.ceil(remainingMilliseconds / 1000));
      dashboardEmailUndoCountdown?.style.setProperty(
        "--dashboard-undo-progress",
        `${(remainingMilliseconds / duration) * 360}deg`
      );
      if (remainingMilliseconds > 0) {
        dashboardEmailUndoCountdownFrame = window.requestAnimationFrame(updateCountdown);
      }
    };
    updateCountdown();
    dashboardEmailUndoTimer = window.setTimeout(() => {
      if (pendingDashboardEmailSend !== operation) return;
      pendingDashboardEmailSend = null;
      dashboardEmailUndoTimer = null;
      if (dashboardEmailUndoCountdownFrame) window.cancelAnimationFrame(dashboardEmailUndoCountdownFrame);
      dashboardEmailUndoCountdownFrame = null;
      if (dashboardEmailUndoMessage) dashboardEmailUndoMessage.textContent = sentMessage;
      if (dashboardEmailUndoCountdown) dashboardEmailUndoCountdown.hidden = true;
      if (dashboardEmailUndoButton) dashboardEmailUndoButton.hidden = true;
      dashboardEmailUndoSnackbar?.classList.add("is-complete");
      window.requestAnimationFrame(updateDashboardSnackbarLayout);
      dashboardEmailUndoDismissTimer = window.setTimeout(hideDashboardEmailUndo, 1600);
      // Start delivery in the background after the Undo window closes.
      void operation.onSend();
    }, duration);
    window.requestAnimationFrame(updateDashboardSnackbarLayout);
  };
  dashboardEmailUndoButton?.addEventListener("click", () => {
    const operation = pendingDashboardEmailSend;
    if (!operation) return;
    pendingDashboardEmailSend = null;
    hideDashboardEmailUndo();
    operation.onUndo?.();
    showDashboardNotice("Email cancelled", 2200);
  });

  const hideDashboardUndo = () => {
    if (dashboardUndoTimer) window.clearTimeout(dashboardUndoTimer);
    if (dashboardUndoCountdownFrame) window.cancelAnimationFrame(dashboardUndoCountdownFrame);
    dashboardUndoTimer = null;
    dashboardUndoCountdownFrame = null;
    pendingDashboardUndo = null;
    visibleDashboardUndoOperation = null;
    dashboardUndoSnackbar?.classList.remove("is-visible", "is-complete");
    window.requestAnimationFrame(updateDashboardSnackbarLayout);
  };

  const finishDashboardUndoNotice = (operation) => {
    if (visibleDashboardUndoOperation !== operation) return;
    pendingDashboardUndo = null;
    if (dashboardUndoCountdownFrame) window.cancelAnimationFrame(dashboardUndoCountdownFrame);
    dashboardUndoCountdownFrame = null;
    const actionLabel = operation.actionName === "archive"
      ? "archived"
      : operation.actionName === "unarchive"
        ? "restored"
        : "deleted";
    if (dashboardUndoMessage) dashboardUndoMessage.textContent = `${describeActionRecords(operation.records)} ${actionLabel}.`;
    dashboardUndoSnackbar?.classList.add("is-complete");
    if (dashboardUndoTimer) window.clearTimeout(dashboardUndoTimer);
    dashboardUndoTimer = window.setTimeout(hideDashboardUndo, 1800);
    window.requestAnimationFrame(updateDashboardSnackbarLayout);
  };

  const completeDashboardUndo = (operation) => {
    if (pendingDashboardUndo !== operation) return;
    if (dashboardUndoCountdownFrame) window.cancelAnimationFrame(dashboardUndoCountdownFrame);
    dashboardUndoCountdownFrame = null;
    pendingDashboardUndo = null;
    operation.countdownFinished = true;
    if (!operation.commitSettled) {
      // The undo window has ended, but shipment archives may still be copying
      // their related images/history. Never announce completion before the API
      // confirms the operation.
      if (dashboardUndoMessage) dashboardUndoMessage.textContent = `Finishing ${describeActionRecords(operation.records)}…`;
      if (dashboardUndoButton) dashboardUndoButton.disabled = true;
      dashboardUndoSnackbar?.classList.add("is-complete");
      window.requestAnimationFrame(updateDashboardSnackbarLayout);
      return;
    }
    finishDashboardUndoNotice(operation);
  };
  const showDashboardUndo = (operation) => {
    hideDashboardUndo();
    pendingDashboardUndo = operation;
    visibleDashboardUndoOperation = operation;
    if (dashboardUndoButton) dashboardUndoButton.disabled = false;
    const duration = 5000;
    const startedAt = Date.now();
    if (dashboardUndoMessage) dashboardUndoMessage.textContent = operation.message;
    if (!dashboardUndoSnackbar?.classList.contains("is-visible")) {
      dashboardUndoSnackbar.dataset.snackbarOrder = String(++dashboardSnackbarEntryOrder);
    }
    dashboardUndoSnackbar?.classList.remove("is-complete");
    dashboardUndoSnackbar?.classList.add("is-visible");
    const updateCountdown = () => {
      const remainingMilliseconds = Math.max(0, duration - (Date.now() - startedAt));
      const remaining = Math.ceil(remainingMilliseconds / 1000);
      if (dashboardUndoCountdown) dashboardUndoCountdown.textContent = String(remaining);
      dashboardUndoCountdown?.style.setProperty(
        "--dashboard-undo-progress",
        `${(remainingMilliseconds / duration) * 360}deg`
      );
      if (remainingMilliseconds > 0) {
        dashboardUndoCountdownFrame = window.requestAnimationFrame(updateCountdown);
      }
    };
    updateCountdown();
    dashboardUndoTimer = window.setTimeout(() => completeDashboardUndo(operation), duration);
    window.requestAnimationFrame(updateDashboardSnackbarLayout);
  };
  dashboardUndoClose?.addEventListener("click", hideDashboardUndo);
  dashboardUndoButton?.addEventListener("click", async () => {
    const operation = pendingDashboardUndo;
    if (!operation) return;
    hideDashboardUndo();
    dashboardUndoButton.disabled = true;
    const saveFeedback = showDashboardSaveSnackbar("Restoring record…", "Restored");
    try {
      // The user may press Undo while the archive/delete write is still
      // finishing. Complete that write first, then reliably restore it.
      if (operation.commit) {
        const contacts = await operation.commit;
        if (Array.isArray(contacts)) operation.contacts = contacts;
      }
      if (operation.actionName === "archive") {
        await window.DeliveryApp.data.undoArchiveDashboardRecords(operation.records);
      } else if (operation.actionName === "unarchive") {
        await window.DeliveryApp.data.undoUnarchiveDashboardRecords(operation.records);
      } else if (operation.actionName === "deleteArchive") {
        await window.DeliveryApp.data.undoDeleteArchivedDashboardRecords(operation.records, operation.contacts);
      } else {
        await window.DeliveryApp.data.undoDeleteDashboardRecords(operation.records, operation.contacts);
      }
      updateLocalDataAfterUndo(operation);
      registerUndoLocalDataActionOverrides(operation);
    } catch (error) {
      saveFeedback.hide();
      showDashboardNotice(error?.message || "Could not restore item.", 3200);
    } finally {
      dashboardUndoButton.disabled = false;
    }
  });
  dashboardNoticeClose?.addEventListener("click", () => {
    if (dashboardNoticeSnackbarTimer) window.clearTimeout(dashboardNoticeSnackbarTimer);
    dashboardNoticeSnackbar?.classList.remove("is-visible");
    window.requestAnimationFrame(updateDashboardSnackbarLayout);
  });
  window.addEventListener("resize", updateDashboardSnackbarLayout);
  window.visualViewport?.addEventListener("resize", scheduleDashboardCreateFabClearance);
  window.addEventListener("orientationchange", scheduleDashboardCreateFabClearance);

  // Catch any other show/hide path, including dynamically-created bottom
  // sheets and snackbars controlled outside dashboard.js.
  if (document.body && "MutationObserver" in window) {
    const dashboardOverlayObserver = new MutationObserver((mutations) => {
      if (mutations.every((mutation) => mutation.target === dashboardCreateFab)) return;
      scheduleDashboardCreateFabClearance();
    });
    dashboardOverlayObserver.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "aria-hidden", "data-state", "data-open"]
    });
  }
  document.body?.addEventListener("transitionend", (event) => {
    if (event.target?.matches?.(`${dashboardBottomSheetSelector}, ${dashboardFabSnackbarSelector}`)) {
      scheduleDashboardCreateFabClearance();
    }
  }, true);
  scheduleDashboardCreateFabClearance();

  const dataCardSelectionKey = (tabName, record) => `${tabName}:${record.id}`;
  const setArchiveActionIcon = (isUnarchive) => {
    const icon = archiveSelectedCardsButton?.querySelector("svg");
    if (!icon) return;
    icon.innerHTML = isUnarchive
      ? '<path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v8h14v-8" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/>'
      : '<path d="M4 7h16v13H4zM3 4h18v3H3zM10 11h4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/>';
  };
  const applyDataCardHighlight = () => {
    const now = Date.now();
    const cards = [...document.querySelectorAll(".dashboard-data-card[data-selection-key]")];
    for (const [key, expiresAt] of recentlySavedDataCards) {
      const matchingCards = cards.filter((card) => card.dataset.selectionKey === key);
      if (expiresAt <= now) {
        matchingCards.forEach((card) => card.classList.remove("is-recently-saved"));
        recentlySavedDataCards.delete(key);
        const timer = recentlySavedDataCardTimers.get(key);
        if (timer) window.clearTimeout(timer);
        recentlySavedDataCardTimers.delete(key);
        continue;
      }
      matchingCards.forEach((card) => card.classList.add("is-recently-saved"));
    }
  };
  const updateDataCardSelectionUI = () => {
    const count = selectedDataCards.size;
    const selectedArchives = count > 0 && [...selectedDataCards.values()].every(({ tabName }) => tabName === "Archives");
    if (dashboardSelectionCount) dashboardSelectionCount.textContent = String(count);
    if (archiveSelectedCardsButton) {
      archiveSelectedCardsButton.title = selectedArchives ? "Unarchive" : "Archive";
      archiveSelectedCardsButton.setAttribute("aria-label", selectedArchives ? "Unarchive selected cards" : "Archive selected cards");
    }
    setArchiveActionIcon(selectedArchives);
    dashboardSelectionSnackbar?.classList.toggle("is-visible", count > 0);
    window.requestAnimationFrame(updateDashboardSnackbarLayout);
    document.querySelectorAll(".dashboard-data-card[data-selection-key]").forEach((card) => {
      card.classList.toggle("is-selected", selectedDataCards.has(card.dataset.selectionKey));
    });
  };
  const clearDataCardSelection = () => {
    selectedDataCards.clear();
    updateDataCardSelectionUI();
  };
  const toggleDataCardSelection = (tabName, record) => {
    const key = dataCardSelectionKey(tabName, record);
    if (selectedDataCards.has(key)) selectedDataCards.delete(key);
    else selectedDataCards.set(key, { tabName, record });
    updateDataCardSelectionUI();
  };
  const getVisibleSelectableRecords = () => {
    const activeTab = sidebarNav?.querySelector('[role="tab"].is-active')?.dataset.tabName;
    return (dataTabPages.get(activeTab)?.records || [])
      .map((record) => ({ tabName: activeTab, record }));
  };

  const setStablePreviewImage = (image, source) => {
    if (!image) return;
    const cleanSource = String(source || '').trim();
    if (!cleanSource) {
      if (image.hasAttribute('src')) image.removeAttribute('src');
      delete image.dataset.pendingPreviewSrc;
      return;
    }

    let nextUrl;
    try { nextUrl = new URL(cleanSource, document.baseURI).href; }
    catch { nextUrl = cleanSource; }
    let currentUrl = '';
    try { currentUrl = image.getAttribute('src') ? new URL(image.getAttribute('src'), document.baseURI).href : ''; }
    catch { currentUrl = image.getAttribute('src') || ''; }
    if (currentUrl === nextUrl) {
      delete image.dataset.pendingPreviewSrc;
      return;
    }
    if (image.dataset.pendingPreviewSrc === nextUrl) return;
    image.dataset.pendingPreviewSrc = nextUrl;

    if (!currentUrl) {
      image.setAttribute('src', nextUrl);
      delete image.dataset.pendingPreviewSrc;
      return;
    }

    const preloader = new Image();
    preloader.decoding = 'async';
    preloader.onload = async () => {
      try { if (typeof preloader.decode === 'function') await preloader.decode(); } catch (_) {}
      if (image.dataset.pendingPreviewSrc !== nextUrl) return;
      image.setAttribute('src', nextUrl);
      delete image.dataset.pendingPreviewSrc;
    };
    preloader.onerror = () => {
      if (image.dataset.pendingPreviewSrc === nextUrl) delete image.dataset.pendingPreviewSrc;
    };
    preloader.src = nextUrl;
  };

  const updateLogoField = () => {
    const pendingLogoClear = logoShouldClear;
    const savedLogo = typeof savedPreferences.logo === "string" ? savedPreferences.logo : "";
    const previewSource = selectedLogo?.dataUrl || (!pendingLogoClear && savedLogo ? savedLogo : "../assets/favicon.svg");
    const hasLogo = Boolean(selectedLogo || (hasSavedLogo && !pendingLogoClear));
    if (logoFileName) logoFileName.textContent = selectedLogo
      ? `${selectedLogo.name} · ${Math.ceil(selectedLogo.size / 1024)} KB`
      : (hasLogo ? "Saved logo" : (pendingLogoClear ? "Will use default brand mark" : "No file selected"));
    if (logoPreviewImage) setStablePreviewImage(logoPreviewImage, previewSource);
    if (logoPreviewLabel) logoPreviewLabel.textContent = selectedLogo
      ? "New logo selected"
      : (hasLogo ? "Using custom logo" : "Using default brand mark");
    logoField?.closest(".logo-upload-field")?.classList.toggle("has-file", hasLogo || Boolean(selectedLogo));
  };

  const updateSiteAssetCard = (key) => {
    const card = document.querySelector(`[data-site-asset-card="${key}"]`);
    if (!card) return;

    const currentPreview = card.querySelector('.site-asset-current-preview img');
    const currentStatus = card.querySelector('.site-asset-current-preview .site-asset-preview-label');
    const resetButton = card.querySelector(`[data-site-asset-reset="${key}"]`);
    const newPreview = card.querySelector(`[data-site-asset-new-preview="${key}"]`);
    const newImage = card.querySelector(`[data-site-asset-new-image="${key}"]`);
    const emptyState = newPreview?.querySelector('.site-asset-new-empty');
    const pickerButton = newPreview?.querySelector(`[data-site-asset-pick="${key}"]`);
    const fileName = card.querySelector(`[data-site-asset-new-name="${key}"]`);
    const removeButton = card.querySelector(`[data-site-asset-remove-pending="${key}"]`);
    const defaultSource = card.dataset.defaultSrc || '';
    const hasPending = Object.prototype.hasOwnProperty.call(selectedSiteAssets, key);
    const pendingAsset = hasPending ? selectedSiteAssets[key] : undefined;
    const savedDataUrl = String(savedSiteAssets[key] || '').trim();
    const currentSource = savedDataUrl || defaultSource;

    // The current preview always remains the last saved version until Save succeeds.
    if (currentPreview) {
      currentPreview.onerror = () => {
        if (currentPreview.dataset.fallbackAttempted === 'true') return;
        currentPreview.dataset.fallbackAttempted = 'true';
        if (defaultSource && currentPreview.src !== new URL(defaultSource, document.baseURI).href) {
          setStablePreviewImage(currentPreview, defaultSource);
        } else {
          currentPreview.classList.add('site-asset-preview-unavailable');
          if (currentStatus) currentStatus.textContent = 'Current preview unavailable';
        }
      };
      currentPreview.onload = () => {
        delete currentPreview.dataset.fallbackAttempted;
        currentPreview.classList.remove('site-asset-preview-unavailable');
      };
      setStablePreviewImage(currentPreview, currentSource);
    }
    if (currentStatus) {
      currentStatus.textContent = savedDataUrl
        ? 'Saved image'
        : (key === 'siteIcon' ? 'Default site icon' : 'Default image');
    }
    card.classList.toggle('has-custom-asset', Boolean(savedDataUrl));

    // The right-hand field previews only the pending replacement (or a staged
    // restore-to-default). Its × button discards that pending change without
    // touching the saved image on the left.
    if (hasPending) {
      const nextSource = pendingAsset?.dataUrl || defaultSource;
      if (newImage) {
        newImage.hidden = !nextSource;
        setStablePreviewImage(newImage, nextSource);
      }
      if (emptyState) emptyState.hidden = true;
      if (removeButton) removeButton.hidden = false;
      if (fileName) {
        fileName.hidden = false;
        fileName.textContent = pendingAsset?.dataUrl
          ? (pendingAsset.name || 'New image selected')
          : 'Default image will be restored';
      }
      if (pickerButton) pickerButton.textContent = 'Change image';
    } else {
      if (newImage) {
        newImage.hidden = true;
        setStablePreviewImage(newImage, '');
      }
      if (emptyState) emptyState.hidden = false;
      if (removeButton) removeButton.hidden = true;
      if (fileName) {
        fileName.hidden = true;
        fileName.textContent = 'No new image selected';
      }
      if (pickerButton) pickerButton.textContent = key === 'siteIcon' ? 'Choose icon' : 'Choose image';
    }

    if (resetButton) {
      resetButton.disabled = !savedDataUrl || (hasPending && !pendingAsset?.dataUrl);
    }
  };

  const updateAllSiteAssetCards = () => siteAssetKeys.forEach(updateSiteAssetCard);

  const validateAssetSourceFile = (file) => {
    if (!file) throw new Error("Choose one image to continue.");
    if (file.size > maxImageSourceBytes) {
      throw new Error("Image is too large.");
    }
    const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name || "");
    if (!isSvg && !String(file.type || "").startsWith("image/")) {
      throw new Error("Please choose a valid image file.");
    }
    return isSvg;
  };

  const minifySafeSvg = async (file) => {
    const svgText = await file.text();
    if (!/<svg\b/i.test(svgText) || /<script\b|<foreignObject\b|\bon[a-z]+\s*=|javascript:/i.test(svgText)) {
      throw new Error("This SVG contains invalid or unsafe markup.");
    }
    // Remove comments and whitespace between tags without changing text values.
    return svgText.replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><").trim();
  };

  const readSiteAssetFile = async (file, key) => processImageFile(file, maxSiteAssetBase64Bytes, { preserveSvg: true });

  siteAssetPickButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.querySelector(`[data-site-asset-input="${button.dataset.siteAssetPick}"]`);
      input?.click();
    });
  });

  siteAssetResetButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.siteAssetReset;
      if (!siteAssetKeys.includes(key)) return;
      selectedSiteAssets[key] = null;
      const input = document.querySelector(`[data-site-asset-input="${key}"]`);
      if (input) input.value = "";
      updateSiteAssetCard(key);
    });
  });

  document.querySelectorAll('[data-site-asset-remove-pending]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.siteAssetRemovePending;
      if (!siteAssetKeys.includes(key)) return;
      delete selectedSiteAssets[key];
      const input = document.querySelector(`[data-site-asset-input="${key}"]`);
      if (input) input.value = '';
      updateSiteAssetCard(key);
    });
  });

  siteAssetInputFields.forEach((input) => {
    input.addEventListener("change", async () => {
      const key = input.dataset.siteAssetInput;
      const file = input.files?.[0];
      if (!file || !siteAssetKeys.includes(key)) return;
      if (file.size > maxImageSourceBytes) {
        // Reject only this file. Do not change the staged/saved asset, because
        // an oversized selection must never be interpreted as a removal.
        input.value = "";
        showDashboardNotice("This image is too large. Please choose a smaller image.", 3200);
        return;
      }
      if (input.files.length > 1) {
        input.value = "";
        const errorStatus = input.closest(".site-asset-card")?.querySelector(`[data-site-asset-new-name="${key}"]`);
        if (errorStatus) { errorStatus.hidden = false; errorStatus.textContent = "Choose only one image."; }
        return;
      }
      const card = input.closest(".site-asset-card");
      const status = card?.querySelector(`[data-site-asset-new-name="${key}"]`);
      if (status) { status.hidden = false; status.textContent = "Processing image..."; }
      input.disabled = true;
      try {
        selectedSiteAssets[key] = await readSiteAssetFile(file, key);
        updateSiteAssetCard(key);
      } catch (error) {
        if (status) status.textContent = error.message || "Could not process image.";
        input.value = "";
      } finally {
        input.disabled = false;
      }
    });
  });

  const readAsDataUrl = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(blob);
  });

  const compressImageToBase64 = async (file, maxBytes, originalName = file.name || "image") => {
    if (file.size > maxImageSourceBytes) {
      throw new Error("Image is too large.");
    }
    const imageUrl = URL.createObjectURL(file);
    const image = new Image();
    try {
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error("Use a valid JPG, PNG, WebP, or SVG image."));
        image.src = imageUrl;
      });

      let width = image.naturalWidth;
      let height = image.naturalHeight;
      if (!width || !height) throw new Error("The selected file is not a readable image.");
      const maxDimension = 1800;
      if (Math.max(width, height) > maxDimension) {
        const scale = maxDimension / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image conversion is not supported in this browser.");

      for (let attempt = 0; attempt < 16; attempt += 1) {
        canvas.width = width;
        canvas.height = height;
        context.clearRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        const quality = Math.max(.28, .9 - (attempt * .045));
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
        if (!blob) throw new Error("Could not convert image.");
        const dataUrl = await readAsDataUrl(blob);
        if (dataUrl.length <= maxBytes) {
          return { name: originalName, dataUrl, size: dataUrl.length };
        }
        width = Math.max(96, Math.round(width * .82));
        height = Math.max(96, Math.round(height * .82));
      }
      throw new Error(`The converted image is still larger than ${Math.round(maxBytes / 1024)} KB. Choose a simpler or smaller image.`);
    } finally {
      URL.revokeObjectURL(imageUrl);
    }
  };

  const processImageFile = async (file, maxBytes, { preserveSvg = true } = {}) => {
    const isSvg = validateAssetSourceFile(file);
    if (isSvg) {
      const svgText = await minifySafeSvg(file);
      const svgBlob = new Blob([svgText], { type: "image/svg+xml" });
      const estimatedDataUrlLength = Math.ceil(svgBlob.size / 3) * 4 + 32;
      if (preserveSvg && estimatedDataUrlLength <= maxBytes) {
        const dataUrl = await readAsDataUrl(svgBlob);
        if (dataUrl.length <= maxBytes) return { name: file.name, dataUrl, size: dataUrl.length };
      }
      return compressImageToBase64(svgBlob, maxBytes, file.name);
    }
    return compressImageToBase64(file, maxBytes, file.name);
  };

  const compressLogoToBase64 = (file) => processImageFile(file, maxLogoBase64Bytes, { preserveSvg: true });
  // OG previews/social cards use raster output because the public endpoint emits
  // a real image response and intentionally serves JPEG/PNG/WebP/AVIF/GIF only.
  const compressOgImageToBase64 = (file) => processImageFile(file, maxOgImageBase64Bytes, { preserveSvg: false });

  const updateOgImageField = () => {
    const hasSavedImage = Boolean(savedOgImageDataUrl);
    const hasNewImage = Boolean(selectedOgImage?.dataUrl);

    // Keep the saved image in the Current column until the save is confirmed.
    if (ogImagePreviewImage) {
      setStablePreviewImage(ogImagePreviewImage, hasSavedImage ? savedOgImageDataUrl : "");
    }
    ogImagePreview?.classList.toggle("has-image", hasSavedImage);
    if (ogImagePreviewEmpty) {
      ogImagePreviewEmpty.textContent = hasSavedImage ? "" : "No saved OG image";
    }

    if (ogImageNewPreviewImage) {
      ogImageNewPreviewImage.hidden = !hasNewImage;
      setStablePreviewImage(ogImageNewPreviewImage, hasNewImage ? selectedOgImage.dataUrl : "");
    }
    if (ogImageNewPreviewEmpty) {
      ogImageNewPreviewEmpty.hidden = hasNewImage;
      ogImageNewPreviewEmpty.textContent = isCompressingOgImage ? "Processing image..." : "No new image selected";
    }
    if (ogImageFileName) {
      ogImageFileName.hidden = !hasNewImage && !isCompressingOgImage;
      ogImageFileName.textContent = isCompressingOgImage
        ? "Processing image..."
        : (selectedOgImage?.name || "No new image selected");
    }
    if (ogImageDiscardButton) {
      ogImageDiscardButton.hidden = !hasNewImage || isCompressingOgImage;
    }
    if (ogImageUploadButton) {
      ogImageUploadButton.textContent = hasNewImage ? "Change image" : "Choose image";
    }
    ogImageUploadField?.classList.toggle("has-file", hasNewImage && !isCompressingOgImage);
    if (ogImageRemoveButton) {
      ogImageRemoveButton.disabled = !hasSavedImage || ogImageShouldClear || isCompressingOgImage;
      ogImageRemoveButton.textContent = ogImageShouldClear ? "Removal staged" : "Remove current image";
    }
  };

  ogImageUploadButton?.addEventListener("click", () => ogImageField?.click());
  ogImageField?.addEventListener("change", async () => {
    const file = ogImageField.files?.[0];
    if (!file) return;
    if (file.size > maxImageSourceBytes) {
      ogImageField.value = "";
      showDashboardNotice("This image is too large. Please choose a smaller image.", 3200);
      return;
    }
    if (ogImageField.files.length > 1) {
      ogImageField.value = "";
      if (ogImageFileName) ogImageFileName.textContent = "Choose only one image.";
      return;
    }
    isCompressingOgImage = true;
    let processingError = "";
    updateOgImageField();
    try {
      selectedOgImage = await compressOgImageToBase64(file);
      ogImageShouldClear = false;
    } catch (error) {
      selectedOgImage = null;
      if (ogImageField) ogImageField.value = "";
      processingError = error.message || "Could not process image.";
    } finally {
      isCompressingOgImage = false;
      updateOgImageField();
      if (processingError && ogImageFileName) {
        ogImageFileName.hidden = false;
        ogImageFileName.textContent = processingError;
      }
    }
  });

  ogImageRemoveButton?.addEventListener("click", () => {
    if (isCompressingOgImage) return;
    selectedOgImage = null;
    ogImageShouldClear = true;
    if (ogImageField) ogImageField.value = "";
    updateOgImageField();
  });

  ogImageDiscardButton?.addEventListener("click", () => {
    if (isCompressingOgImage) return;
    selectedOgImage = null;
    if (ogImageField) ogImageField.value = "";
    updateOgImageField();
  });

  logoField?.addEventListener("change", async () => {
    const file = logoField.files?.[0];
    if (!file) return;
    if (file.size > maxImageSourceBytes) {
      logoField.value = "";
      showDashboardNotice("This image is too large. Please choose a smaller image.", 3200);
      return;
    }
    if (logoField.files.length > 1) {
      logoField.value = "";
      if (logoFileName) logoFileName.textContent = "Choose only one image.";
      return;
    }
    isCompressingLogo = true;
    let processingError = "";
    if (logoFileName) logoFileName.textContent = "Compressing logo...";
    try {
      selectedLogo = await compressLogoToBase64(file);
      logoShouldClear = false;
      hasSavedLogo = Boolean(savedPreferences.logo);
    } catch (error) {
      selectedLogo = null;
      if (logoField) logoField.value = "";
      processingError = error.message || "Could not process image.";
    } finally {
      isCompressingLogo = false;
      updateLogoField();
      if (processingError && logoFileName) logoFileName.textContent = processingError;
    }
  });
  logoUploadClear?.addEventListener("click", () => {
    if (logoField) logoField.value = "";
    selectedLogo = null;
    logoShouldClear = true;
    hasSavedLogo = false;
    updateLogoField();
  });

  const closeShipmentImagePreview = ({ restoreFocus = true } = {}) => {
    if (!shipmentImagePreviewModal?.classList.contains("is-open")) return;
    shipmentImagePreviewModal.classList.remove("is-open");
    shipmentImagePreviewModal.setAttribute("aria-hidden", "true");
    if (shipmentImagePreviewImage) {
      shipmentImagePreviewImage.removeAttribute("src");
      shipmentImagePreviewImage.alt = "Shipment image preview";
    }
    const returnFocus = shipmentImagePreviewReturnFocus;
    shipmentImagePreviewReturnFocus = null;
    if (restoreFocus && returnFocus?.isConnected) returnFocus.focus();
  };

  const openShipmentImagePreview = (index, trigger) => {
    const image = selectedShipmentImages[index];
    if (!image?.dataUrl || !shipmentImagePreviewModal || !shipmentImagePreviewImage) return;
    shipmentImagePreviewReturnFocus = trigger || document.activeElement;
    const imageName = String(image.name || `Image ${index + 1}`);
    if (shipmentImagePreviewTitle) shipmentImagePreviewTitle.textContent = imageName;
    shipmentImagePreviewImage.alt = imageName;
    shipmentImagePreviewImage.src = image.dataUrl;
    shipmentImagePreviewModal.classList.add("is-open");
    shipmentImagePreviewModal.setAttribute("aria-hidden", "false");
    shipmentImagePreviewModal.querySelector(".shipment-image-preview-dialog")?.focus();
  };

  shipmentImagePreviewModal?.addEventListener("click", (event) => {
    if (event.target.closest("[data-shipment-image-preview-close]")) {
      closeShipmentImagePreview();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && shipmentImagePreviewModal?.classList.contains("is-open")) {
      event.preventDefault();
      closeShipmentImagePreview();
    }
  });

  const updateShipmentImagesField = () => {
    const hasImages = selectedShipmentImages.length > 0;
    if (shipmentImagesName) shipmentImagesName.textContent = hasImages
      ? `${selectedShipmentImages.length} image${selectedShipmentImages.length === 1 ? "" : "s"} selected`
      : "No images selected";
    shipmentImagesUpload?.classList.toggle("has-file", hasImages);
    if (shipmentImagePills) {
      shipmentImagePills.replaceChildren(...selectedShipmentImages.map((image, index) => {
        const card = document.createElement("article");
        card.className = "shipment-image-preview-card";

        const preview = document.createElement("button");
        preview.type = "button";
        preview.className = "shipment-image-preview-trigger";
        preview.dataset.previewShipmentImage = String(index);
        preview.setAttribute("aria-label", `Preview ${image.name || `image ${index + 1}`}`);
        const thumbnail = document.createElement("img");
        thumbnail.src = image.dataUrl;
        thumbnail.alt = image.name || `Shipment image ${index + 1}`;
        thumbnail.loading = "lazy";
        thumbnail.decoding = "async";
        const caption = document.createElement("span");
        caption.className = "shipment-image-preview-caption";
        caption.textContent = image.name || `Image ${index + 1}`;
        const hint = document.createElement("span");
        hint.className = "shipment-image-preview-hint";
        hint.textContent = "Click to preview";
        preview.append(thumbnail, caption, hint);

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "shipment-image-preview-remove";
        remove.setAttribute("aria-label", `Remove ${image.name || `image ${index + 1}`}`);
        remove.dataset.removeShipmentImage = String(index);
        remove.textContent = "×";
        card.append(preview, remove);
        return card;
      }));
    }
  };

  shipmentImagesField?.addEventListener("change", async () => {
    const files = Array.from(shipmentImagesField.files || []);
    if (!files.length) return;
    const availableSlots = 3 - selectedShipmentImages.length;
    if (availableSlots <= 0) {
      if (shipmentImagesName) shipmentImagesName.textContent = "Maximum of 3 images selected";
      shipmentImagesField.value = "";
      return;
    }
    const acceptedFiles = files.slice(0, availableSlots);
    isCompressingShipmentImages = true;
    if (shipmentImagesName) shipmentImagesName.textContent = "Compressing images...";
    try {
      const compressedImages = await Promise.all(
        acceptedFiles.map((file) => compressImageToBase64(file, maxShipmentImageBase64Bytes))
      );
      selectedShipmentImages = [...selectedShipmentImages, ...compressedImages];
      updateShipmentImagesField();
    } catch (error) {
      if (shipmentImagesName) shipmentImagesName.textContent = error.message || "Could not process images.";
    } finally {
      isCompressingShipmentImages = false;
      shipmentImagesField.value = "";
    }
  });
  shipmentImagePills?.addEventListener("click", (event) => {
    const remove = event.target.closest("[data-remove-shipment-image]");
    if (remove) {
      const index = Number(remove.dataset.removeShipmentImage);
      selectedShipmentImages = selectedShipmentImages.filter((_, imageIndex) => imageIndex !== index);
      updateShipmentImagesField();
      return;
    }
    const preview = event.target.closest("[data-preview-shipment-image]");
    if (preview) openShipmentImagePreview(Number(preview.dataset.previewShipmentImage), preview);
  });
  shipmentImagesClear?.addEventListener("click", () => {
    if (shipmentImagesField) shipmentImagesField.value = "";
    selectedShipmentImages = [];
    updateShipmentImagesField();
  });

  // Live Chat Script is a normal text field so users can inspect and edit the embed code.
  scriptsField?.addEventListener("input", () => {
    scriptsField.dataset.scripts = scriptsField.value;
  });

  prefixField?.addEventListener("input", () => {
    prefixField.value = prefixField.value.replace(/[^a-z]/gi, "").slice(0, 3);
  });
  lengthField?.addEventListener("input", () => {
    lengthField.value = lengthField.value.replace(/\D/g, "").slice(0, 2);
  });

  const validateShipmentAddress = (field) => {
    const value = String(field.value || "")
      .normalize("NFKC")
      .replace(/[，、]/g, ",")
      .trim();
    const parts = value.split(",").map((part) => part.trim());
    const isOrigin = field.name === "origin";
    // Origin accepts concise two-part locations such as "City, State",
    // "State ZIP, Country", and "State, Country", as well as fuller addresses.
    // Destination keeps the existing street/city/region format.
    const minimumParts = isOrigin ? 2 : 3;
    const isValid = value === ""
      || (parts.length >= minimumParts && parts.length <= 4 && parts.every(Boolean));
    const fieldName = isOrigin ? "Origin address" : "Destination address";
    const formatHint = isOrigin
      ? "Use City, State; State ZIP, Country; or State, Country. You can also enter a fuller address, separated by commas."
      : "Use street address, city, and state/province, followed by postal code or country when supplied.";
    field.setCustomValidity(isValid ? "" : `${fieldName}: ${formatHint}`);
    return isValid;
  };
  const normalizeShipmentAddressSpacing = (field) => {
    const normalized = field.value
      .normalize("NFKC")
      .replace(/[，、]/g, ",")
      .replace(/\s+/g, " ")
      .replace(/\s*,\s*/g, ", ")
      .trimStart();
    if (field.value !== normalized) field.value = normalized;
  };
  shipmentAddressFields.forEach((field) => {
    field.addEventListener("input", () => {
      normalizeShipmentAddressSpacing(field);
      validateShipmentAddress(field);
    });
    field.addEventListener("blur", () => {
      normalizeShipmentAddressSpacing(field);
      validateShipmentAddress(field);
    });
  });
  const addressBuilderModal = document.getElementById("addressBuilderModal");
  const addressBuilderForm = document.getElementById("addressBuilderForm");
  const addressBuilderTitle = document.getElementById("addressBuilderTitle");
  const addressBuilderPreview = document.getElementById("addressBuilderPreview");
  const addressBuilderError = document.getElementById("addressBuilderError");
  const addressBuilderApply = document.getElementById("addressBuilderApply");
  const addressBuilderStreet = document.getElementById("addressBuilderStreet");
  const addressBuilderCity = document.getElementById("addressBuilderCity");
  const addressBuilderState = document.getElementById("addressBuilderState");
  const addressBuilderZip = document.getElementById("addressBuilderZip");
  const addressBuilderCountry = document.getElementById("addressBuilderCountry");
  const addressBuilderInputs = [addressBuilderStreet, addressBuilderCity, addressBuilderState, addressBuilderZip, addressBuilderCountry];
  let addressBuilderTargetField = null;
  let addressBuilderReturnFocus = null;
  const addressBuilderSavedValues = new WeakMap();

  const cleanAddressComponent = (value) => String(value || "")
    .normalize("NFKC")
    .replace(/[，、]/g, ",")
    .replace(/,/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const readAddressBuilderValues = () => ({
    street: cleanAddressComponent(addressBuilderStreet?.value),
    city: cleanAddressComponent(addressBuilderCity?.value),
    state: cleanAddressComponent(addressBuilderState?.value),
    zip: cleanAddressComponent(addressBuilderZip?.value),
    country: cleanAddressComponent(addressBuilderCountry?.value)
  });

  const formatAddressBuilderValue = (values = readAddressBuilderValues()) => {
    const stateAndZip = [values.state, values.zip].filter(Boolean).join(" ");
    return [values.street, values.city, stateAndZip, values.country].filter(Boolean).join(", ");
  };

  const addressBuilderFieldLabels = {
    street: "street address",
    city: "city",
    state: "state or province",
    zip: "ZIP / postal code",
    country: "country"
  };

  const getAddressBuilderValidation = (values = readAddressBuilderValues(), isOrigin = addressBuilderTargetField?.name === "origin") => {
    const hasAnyValue = Object.values(values).some(Boolean);
    const requiredFields = new Set();

    if (!isOrigin) {
      ["street", "city", "state"].forEach((name) => requiredFields.add(name));
      if (!values.street || !values.city || !values.state) {
        const missing = ["street", "city", "state"].filter((name) => !values[name]);
        return {
          valid: false,
          hasAnyValue,
          requiredFields,
          message: hasAnyValue
            ? `Complete the destination address: enter the ${missing.map((name) => addressBuilderFieldLabels[name]).join(", ")}.`
            : "",
          focusField: missing[0] || "street"
        };
      }
      return { valid: true, hasAnyValue, requiredFields, message: "", focusField: null };
    }

    // Every origin needs a state/region. The remaining required components
    // depend on whether the user is entering a concise location or a full address.
    requiredFields.add("state");
    if (!values.state) {
      return {
        valid: false,
        hasAnyValue,
        requiredFields,
        message: hasAnyValue ? "Enter the state or province." : "",
        focusField: "state"
      };
    }

    if (values.street) {
      requiredFields.add("street");
      requiredFields.add("city");
      if (!values.city) {
        return {
          valid: false,
          hasAnyValue,
          requiredFields,
          message: "For a full origin address, enter the street address, city and state or province.",
          focusField: "city"
        };
      }
      return { valid: true, hasAnyValue, requiredFields, message: "", focusField: null };
    }

    if (values.city) {
      requiredFields.add("city");
      return { valid: true, hasAnyValue, requiredFields, message: "", focusField: null };
    }

    if (values.country) {
      requiredFields.add("country");
      return { valid: true, hasAnyValue, requiredFields, message: "", focusField: null };
    }

    if (values.zip) {
      requiredFields.add("country");
      return {
        valid: false,
        hasAnyValue,
        requiredFields,
        message: "Add the country with the ZIP/postal code (for example: State ZIP, Country).",
        focusField: "country"
      };
    }

    return {
      valid: false,
      hasAnyValue,
      requiredFields,
      message: hasAnyValue ? "Add a city or country to complete the origin address." : "",
      focusField: "city"
    };
  };

  const updateAddressBuilderRequirements = (isOrigin, values = readAddressBuilderValues()) => {
    const validation = getAddressBuilderValidation(values, isOrigin);
    addressBuilderInputs.forEach((input) => {
      if (!input) return;
      const required = validation.requiredFields.has(input.name);
      // Keep semantic validation for keyboard and assistive-technology users,
      // but do not display visual "Required" labels beside the fields.
      input.required = required;
      input.setAttribute("aria-required", String(required));
    });
    return validation;
  };

  const updateAddressBuilderPreview = () => {
    const values = readAddressBuilderValues();
    const formatted = formatAddressBuilderValue(values);
    if (addressBuilderPreview) addressBuilderPreview.textContent = formatted || "Your address will appear here";

    if (!addressBuilderTargetField) return;
    const isOrigin = addressBuilderTargetField.name === "origin";
    const validation = updateAddressBuilderRequirements(isOrigin, values);
    addressBuilderInputs.forEach((input) => {
      if (!input) return;
      const missingRequired = validation.requiredFields.has(input.name) && !values[input.name];
      const suggestedNextField = validation.focusField === input.name;
      input.setAttribute("aria-invalid", String(validation.hasAnyValue && !validation.valid && (missingRequired || suggestedNextField)));
    });
    if (addressBuilderError) addressBuilderError.textContent = validation.message;
    if (addressBuilderApply) addressBuilderApply.disabled = !validation.valid;
  };

  const normalizeAddressLookupValue = (value) => cleanAddressComponent(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  // Used only to distinguish the concise "State, Country" origin format
  // from "City, State" when the modal is reopened from a saved address.
  const knownCountryNames = new Set(["Aruba","Afghanistan","Islamic Republic of Afghanistan","Angola","Republic of Angola","Anguilla","Åland Islands","Albania","Republic of Albania","Andorra","Principality of Andorra","United Arab Emirates","Argentina","Argentine Republic","Armenia","Republic of Armenia","American Samoa","Antarctica","French Southern Territories","Antigua and Barbuda","Australia","Austria","Republic of Austria","Azerbaijan","Republic of Azerbaijan","Burundi","Republic of Burundi","Belgium","Kingdom of Belgium","Benin","Republic of Benin","Bonaire, Sint Eustatius and Saba","Burkina Faso","Bangladesh","People's Republic of Bangladesh","Bulgaria","Republic of Bulgaria","Bahrain","Kingdom of Bahrain","Bahamas","Commonwealth of the Bahamas","Bosnia and Herzegovina","Republic of Bosnia and Herzegovina","Saint Barthélemy","Belarus","Republic of Belarus","Belize","Bermuda","Bolivia, Plurinational State of","Plurinational State of Bolivia","Bolivia","Brazil","Federative Republic of Brazil","Barbados","Brunei Darussalam","Bhutan","Kingdom of Bhutan","Bouvet Island","Botswana","Republic of Botswana","Central African Republic","Canada","Cocos (Keeling) Islands","Switzerland","Swiss Confederation","Chile","Republic of Chile","China","People's Republic of China","Côte d'Ivoire","Republic of Côte d'Ivoire","Cameroon","Republic of Cameroon","Congo, The Democratic Republic of the","Congo","Republic of the Congo","Cook Islands","Colombia","Republic of Colombia","Comoros","Union of the Comoros","Cabo Verde","Republic of Cabo Verde","Costa Rica","Republic of Costa Rica","Cuba","Republic of Cuba","Curaçao","Christmas Island","Cayman Islands","Cyprus","Republic of Cyprus","Czechia","Czech Republic","Germany","Federal Republic of Germany","Djibouti","Republic of Djibouti","Dominica","Commonwealth of Dominica","Denmark","Kingdom of Denmark","Dominican Republic","Algeria","People's Democratic Republic of Algeria","Ecuador","Republic of Ecuador","Egypt","Arab Republic of Egypt","Eritrea","the State of Eritrea","Western Sahara","Spain","Kingdom of Spain","Estonia","Republic of Estonia","Ethiopia","Federal Democratic Republic of Ethiopia","Finland","Republic of Finland","Fiji","Republic of Fiji","Falkland Islands (Malvinas)","France","French Republic","Faroe Islands","Micronesia, Federated States of","Federated States of Micronesia","Gabon","Gabonese Republic","United Kingdom","United Kingdom of Great Britain and Northern Ireland","Georgia","Guernsey","Ghana","Republic of Ghana","Gibraltar","Guinea","Republic of Guinea","Guadeloupe","Gambia","Republic of the Gambia","Guinea-Bissau","Republic of Guinea-Bissau","Equatorial Guinea","Republic of Equatorial Guinea","Greece","Hellenic Republic","Grenada","Greenland","Guatemala","Republic of Guatemala","French Guiana","Guam","Guyana","Republic of Guyana","Hong Kong","Hong Kong Special Administrative Region of China","Heard Island and McDonald Islands","Honduras","Republic of Honduras","Croatia","Republic of Croatia","Haiti","Republic of Haiti","Hungary","Indonesia","Republic of Indonesia","Isle of Man","India","Republic of India","British Indian Ocean Territory","Ireland","Iran, Islamic Republic of","Islamic Republic of Iran","Iran","Iraq","Republic of Iraq","Iceland","Republic of Iceland","Israel","State of Israel","Italy","Italian Republic","Jamaica","Jersey","Jordan","Hashemite Kingdom of Jordan","Japan","Kazakhstan","Republic of Kazakhstan","Kenya","Republic of Kenya","Kyrgyzstan","Kyrgyz Republic","Cambodia","Kingdom of Cambodia","Kiribati","Republic of Kiribati","Saint Kitts and Nevis","Korea, Republic of","South Korea","Kuwait","State of Kuwait","Lao People's Democratic Republic","Laos","Lebanon","Lebanese Republic","Liberia","Republic of Liberia","Libya","Saint Lucia","Liechtenstein","Principality of Liechtenstein","Sri Lanka","Democratic Socialist Republic of Sri Lanka","Lesotho","Kingdom of Lesotho","Lithuania","Republic of Lithuania","Luxembourg","Grand Duchy of Luxembourg","Latvia","Republic of Latvia","Macao","Macao Special Administrative Region of China","Saint Martin (French part)","Morocco","Kingdom of Morocco","Monaco","Principality of Monaco","Moldova, Republic of","Republic of Moldova","Moldova","Madagascar","Republic of Madagascar","Maldives","Republic of Maldives","Mexico","United Mexican States","Marshall Islands","Republic of the Marshall Islands","North Macedonia","Republic of North Macedonia","Mali","Republic of Mali","Malta","Republic of Malta","Myanmar","Republic of Myanmar","Montenegro","Mongolia","Northern Mariana Islands","Commonwealth of the Northern Mariana Islands","Mozambique","Republic of Mozambique","Mauritania","Islamic Republic of Mauritania","Montserrat","Martinique","Mauritius","Republic of Mauritius","Malawi","Republic of Malawi","Malaysia","Mayotte","Namibia","Republic of Namibia","New Caledonia","Niger","Republic of the Niger","Norfolk Island","Nigeria","Federal Republic of Nigeria","Nicaragua","Republic of Nicaragua","Niue","Netherlands","Kingdom of the Netherlands","Norway","Kingdom of Norway","Nepal","Federal Democratic Republic of Nepal","Nauru","Republic of Nauru","New Zealand","Oman","Sultanate of Oman","Pakistan","Islamic Republic of Pakistan","Panama","Republic of Panama","Pitcairn","Peru","Republic of Peru","Philippines","Republic of the Philippines","Palau","Republic of Palau","Papua New Guinea","Independent State of Papua New Guinea","Poland","Republic of Poland","Puerto Rico","Korea, Democratic People's Republic of","Democratic People's Republic of Korea","North Korea","Portugal","Portuguese Republic","Paraguay","Republic of Paraguay","Palestine, State of","the State of Palestine","French Polynesia","Qatar","State of Qatar","Réunion","Romania","Russian Federation","Rwanda","Rwandese Republic","Saudi Arabia","Kingdom of Saudi Arabia","Sudan","Republic of the Sudan","Senegal","Republic of Senegal","Singapore","Republic of Singapore","South Georgia and the South Sandwich Islands","Saint Helena, Ascension and Tristan da Cunha","Svalbard and Jan Mayen","Solomon Islands","Sierra Leone","Republic of Sierra Leone","El Salvador","Republic of El Salvador","San Marino","Republic of San Marino","Somalia","Federal Republic of Somalia","Saint Pierre and Miquelon","Serbia","Republic of Serbia","South Sudan","Republic of South Sudan","Sao Tome and Principe","Democratic Republic of Sao Tome and Principe","Suriname","Republic of Suriname","Slovakia","Slovak Republic","Slovenia","Republic of Slovenia","Sweden","Kingdom of Sweden","Eswatini","Kingdom of Eswatini","Sint Maarten (Dutch part)","Seychelles","Republic of Seychelles","Syrian Arab Republic","Syria","Turks and Caicos Islands","Chad","Republic of Chad","Togo","Togolese Republic","Thailand","Kingdom of Thailand","Tajikistan","Republic of Tajikistan","Tokelau","Turkmenistan","Timor-Leste","Democratic Republic of Timor-Leste","Tonga","Kingdom of Tonga","Trinidad and Tobago","Republic of Trinidad and Tobago","Tunisia","Republic of Tunisia","Türkiye","Republic of Türkiye","Tuvalu","Taiwan, Province of China","Taiwan","Tanzania, United Republic of","United Republic of Tanzania","Tanzania","Uganda","Republic of Uganda","Ukraine","United States Minor Outlying Islands","Uruguay","Eastern Republic of Uruguay","United States","United States of America","Uzbekistan","Republic of Uzbekistan","Holy See (Vatican City State)","Saint Vincent and the Grenadines","Venezuela, Bolivarian Republic of","Bolivarian Republic of Venezuela","Venezuela","Virgin Islands, British","British Virgin Islands","Virgin Islands, U.S.","Virgin Islands of the United States","Viet Nam","Socialist Republic of Viet Nam","Vietnam","Vanuatu","Republic of Vanuatu","Wallis and Futuna","Samoa","Independent State of Samoa","Yemen","Republic of Yemen","South Africa","Republic of South Africa","Zambia","Republic of Zambia","Zimbabwe","Republic of Zimbabwe","USA","US","U.S.","UK","U.K.","Great Britain","Britain","UAE","Ivory Coast","Cote d Ivoire","DR Congo","DRC","D.R. Congo","Congo-Kinshasa","Congo-Brazzaville","Democratic Republic of the Congo","Turkey"].map(normalizeAddressLookupValue));

  const isKnownCountryName = (value) => knownCountryNames.has(normalizeAddressLookupValue(value));

  const splitStateAndPostalCode = (value) => {
    const segment = cleanAddressComponent(value);
    const postalSuffixPatterns = [
      /^(.*\S)\s+((?:B\.?P\.?|P\.?O\.?\s*BOX)\s*[A-Z0-9][A-Z0-9 -]{1,12})$/i,
      /^(.*\S)\s+([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})$/i,
      /^(.*\S)\s+([A-Z]\d[A-Z]\s?\d[A-Z]\d)$/i,
      /^(.*\S)\s+(\d{4,6}(?:-\d{4})?)$/,
      /^(.*\S)\s+(\d{4}\s?[A-Z]{2})$/i,
      /^(.*\S)\s+([A-Z0-9][A-Z0-9-]{2,11})$/i
    ];

    for (const pattern of postalSuffixPatterns) {
      const match = segment.match(pattern);
      if (match && /\d/.test(match[2])) {
        return { state: cleanAddressComponent(match[1]), zip: cleanAddressComponent(match[2]) };
      }
    }
    return { state: segment, zip: "" };
  };

  const looksLikeStreetAddress = (value) => /(?:^|\s)(?:\d+|street|st\.?|road|rd\.?|avenue|ave\.?|boulevard|blvd\.?|lane|ln\.?|drive|dr\.?|highway|hwy\.?|route|rte\.?|po box|post office box)(?:\s|$)/i.test(String(value || "").trim());

  const applyParsedStateSegment = (segment) => {
    const parsed = splitStateAndPostalCode(segment);
    addressBuilderState.value = parsed.state;
    addressBuilderZip.value = parsed.zip;
  };

  const populateAddressBuilderFromField = (field, isOrigin) => {
    addressBuilderInputs.forEach((input) => { if (input) input.value = ""; });
    const rawValue = String(field?.value || "").trim();
    if (!rawValue) return;

    // Preserve exact field-by-field values created by this modal while the
    // current page remains open; fall back to parsing persisted text otherwise.
    const saved = field ? addressBuilderSavedValues.get(field) : null;
    if (saved && saved.formatted === rawValue) {
      addressBuilderStreet.value = saved.values.street;
      addressBuilderCity.value = saved.values.city;
      addressBuilderState.value = saved.values.state;
      addressBuilderZip.value = saved.values.zip;
      addressBuilderCountry.value = saved.values.country;
      return;
    }

    const parts = rawValue
      .normalize("NFKC")
      .replace(/[，、]/g, ",")
      .split(",")
      .map((part) => cleanAddressComponent(part))
      .filter(Boolean);
    if (!parts.length) return;

    if (parts.length >= 4) {
      // Full form: Street, City, State ZIP, Country.
      addressBuilderStreet.value = parts[0];
      addressBuilderCity.value = parts[1];
      applyParsedStateSegment(parts[2]);
      addressBuilderCountry.value = parts.slice(3).join(", ");
      return;
    }

    if (parts.length === 3) {
      if (isOrigin && isKnownCountryName(parts[2]) && !looksLikeStreetAddress(parts[0])) {
        // Concise extended form: City, State ZIP, Country.
        addressBuilderCity.value = parts[0];
        applyParsedStateSegment(parts[1]);
        addressBuilderCountry.value = parts[2];
      } else {
        // Full form without a country: Street, City, State ZIP.
        // Destination addresses always use this full-address interpretation.
        addressBuilderStreet.value = parts[0];
        addressBuilderCity.value = parts[1];
        applyParsedStateSegment(parts[2]);
      }
      return;
    }

    if (parts.length === 2 && isOrigin) {
      // State ZIP, Country.
      const stateAndZip = splitStateAndPostalCode(parts[0]);
      if (stateAndZip.zip) {
        addressBuilderState.value = stateAndZip.state;
        addressBuilderZip.value = stateAndZip.zip;
        addressBuilderCountry.value = parts[1];
        return;
      }

      // State, Country. The country-name check prevents this from being
      // mistaken for the equally short City, State format.
      if (isKnownCountryName(parts[1])) {
        addressBuilderState.value = parts[0];
        addressBuilderCountry.value = parts[1];
        return;
      }

      // City, State.
      addressBuilderCity.value = parts[0];
      addressBuilderState.value = parts[1];
      return;
    }

    if (parts.length === 2) {
      // Keep incomplete destination values visible so the user can complete
      // them instead of silently discarding what they entered.
      addressBuilderCity.value = parts[0];
      addressBuilderState.value = parts[1];
      return;
    }

    // A single-segment value is incomplete, but retaining it in the street
    // field makes the existing content recoverable in the modal.
    addressBuilderStreet.value = parts[0];
  };

  const openAddressBuilder = (field, trigger) => {
    if (!field || !addressBuilderModal || !addressBuilderForm) return;
    addressBuilderTargetField = field;
    addressBuilderReturnFocus = trigger || field;
    const isOrigin = field.name === "origin";
    populateAddressBuilderFromField(field, isOrigin);
    addressBuilderTitle.textContent = isOrigin ? "Origin address" : "Destination address";
    addressBuilderError.textContent = "";
    updateAddressBuilderPreview();
    addressBuilderModal.classList.add("is-open");
    addressBuilderModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("address-builder-open");
    const firstField = isOrigin ? addressBuilderState : addressBuilderStreet;
    window.setTimeout(() => firstField?.focus(), 0);
  };

  const closeAddressBuilder = (restoreFocus = true) => {
    if (!addressBuilderModal) return;
    addressBuilderModal.classList.remove("is-open");
    addressBuilderModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("address-builder-open");
    addressBuilderTargetField = null;
    if (restoreFocus && addressBuilderReturnFocus?.isConnected) addressBuilderReturnFocus.focus();
    addressBuilderReturnFocus = null;
  };

  document.querySelectorAll("[data-address-paste]").forEach((button) => {
    button.addEventListener("click", () => {
      const field = document.getElementById(button.dataset.addressPaste);
      openAddressBuilder(field, button);
    });
  });

  addressBuilderInputs.forEach((input) => input?.addEventListener("input", updateAddressBuilderPreview));
  addressBuilderModal?.querySelectorAll("[data-address-builder-close]").forEach((button) => {
    button.addEventListener("click", () => closeAddressBuilder());
  });

  addressBuilderModal?.addEventListener("click", (event) => {
    if (event.target === addressBuilderModal) closeAddressBuilder();
  });

  addressBuilderForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!addressBuilderTargetField) return;
    const isOrigin = addressBuilderTargetField.name === "origin";
    const values = readAddressBuilderValues();
    const validation = updateAddressBuilderRequirements(isOrigin, values);
    const formatted = formatAddressBuilderValue(values);
    if (!validation.valid) {
      addressBuilderError.textContent = validation.message || (isOrigin
        ? "Enter a valid origin address."
        : "Enter the street address, city and state or province.");
      const focusTarget = addressBuilderForm.elements.namedItem(validation.focusField || "state");
      focusTarget?.focus();
      return;
    }

    const targetField = addressBuilderTargetField;
    addressBuilderSavedValues.set(targetField, { formatted, values });
    targetField.value = formatted;
    targetField.dispatchEvent(new Event("input", { bubbles: true }));
    targetField.dispatchEvent(new Event("change", { bubbles: true }));
    closeAddressBuilder();
  });

  document.addEventListener("keydown", (event) => {
    if (!addressBuilderModal?.classList.contains("is-open")) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeAddressBuilder();
      return;
    }
    if (event.key === "Tab") {
      const focusable = Array.from(addressBuilderModal.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), input:not([disabled])'))
        .filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  const formatShipmentDateTime = (value) => {
    const digits = String(value || "").replace(/\D/g, "").slice(0, 12);
    if (digits.length <= 4) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
    if (digits.length <= 8) return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
    const date = `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
    const time = digits.slice(8);
    if (time.length <= 2) return `${date} ${time}`;
    if (time.length === 3) return `${date} ${time.slice(0, 1)}:${time.slice(1)}`;
    return `${date} ${time.slice(0, 2)}:${time.slice(2)}`;
  };
  const toShipmentDateTimeValue = (value, meridiem = "AM") => {
    const match = String(value || "").trim().match(/^(\d{2}|\d{4})-(\d{2})-(\d{2}) (\d{1,2}):(\d{2})(?:\s+(AM|PM))?$/i);
    if (!match) return "";
    const yearPart = match[1];
    const fullYear = yearPart.length === 2 ? 2000 + Number(yearPart) : Number(yearPart);
    const selectedMeridiem = String(match[6] || meridiem || "AM").toUpperCase();
    let hour = Number(match[4]);
    if (selectedMeridiem === "PM" && hour < 12) hour += 12;
    if (selectedMeridiem === "AM" && hour === 12) hour = 0;
    return `${String(fullYear).padStart(4, "0")}-${match[2]}-${match[3]}T${String(hour).padStart(2, "0")}:${match[5]}:00`;
  };
  const getShipmentDateTimeMeridiem = (value) => {
    const hour = String(value || "").match(/T(\d{2}):/)?.[1];
    return hour && Number(hour) >= 12 ? "PM" : "AM";
  };
  const toShipmentDateTimeDisplay = (value) => {
    const source = String(value || "").trim();
    const isoMatch = source.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (isoMatch) {
      const hour24 = Number(isoMatch[4]);
      const meridiem = hour24 >= 12 ? "PM" : "AM";
      const hour12 = hour24 % 12 || 12;
      return `${isoMatch[1].slice(-2)}-${isoMatch[2]}-${isoMatch[3]} ${hour12}:${isoMatch[5]} ${meridiem}`;
    }

    const existingDisplay = source.match(/^(\d{2}|\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})\s+(AM|PM)$/i);
    if (existingDisplay) {
      return `${existingDisplay[1].slice(-2)}-${existingDisplay[2]}-${existingDisplay[3]} ${Number(existingDisplay[4])}:${existingDisplay[5]} ${existingDisplay[6].toUpperCase()}`;
    }

    const formatted = formatShipmentDateTime(source);
    const legacyMatch = formatted.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{1,2}):(\d{2})$/);
    if (!legacyMatch) return formatted;
    const rawHour = Number(legacyMatch[4]);
    const meridiem = rawHour >= 12 ? "PM" : "AM";
    const hour12 = rawHour % 12 || 12;
    return `${legacyMatch[1].slice(-2)}-${legacyMatch[2]}-${legacyMatch[3]} ${hour12}:${legacyMatch[5]} ${meridiem}`;
  };
  const updateDateTimeMaskPreview = (field) => {
    const preview = document.querySelector(`[data-datetime-mask-preview="${field.id}"]`);
    if (!preview) return;
    const mask = "YY-MM-DD H:MM";
    const prefix = document.createElement("span");
    prefix.className = "datetime-mask-preview-prefix";
    prefix.textContent = field.value;
    const remaining = document.createElement("span");
    remaining.textContent = field.value ? "" : mask;
    preview.replaceChildren(prefix, remaining);
  };
  const isValidShipmentDateTime = (value) => {
    const match = String(value || "").trim().match(/^(\d{2})-(\d{2})-(\d{2}) (\d{1,2}):(\d{2}) (AM|PM)$/i);
    if (!match) return false;
    const year = 2000 + Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    if (hour < 1 || hour > 12 || minute > 59) return false;
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year
      && date.getMonth() === month - 1
      && date.getDate() === day;
  };
  const validateShipmentDateTime = (field) => {
    if (!field.value) {
      field.setCustomValidity("");
      return true;
    }
    const isValid = isValidShipmentDateTime(field.value);
    const fieldName = field.name === "departure" ? "Departure" : "Delivery";
    field.setCustomValidity(isValid ? "" : `${fieldName} must have a valid date and time, including AM or PM.`);
    return isValid;
  };
  const shipmentRequiredFieldLabels = {
    routeMode: "Shipment type",
    deliveryType: "Delivery type",
    sender: "Sender name",
    receiver: "Receiver name",
    origin: "Origin address",
    destination: "Destination address",
    email: "Email",
    departure: "Departure",
    delivery: "Delivery"
  };
  const validateShipmentFormBeforeSave = () => {
    if (!shipmentForm) return false;

    // Synchronize formatted/custom fields immediately before validation. This
    // avoids validating an old value after a picker, autofill, or programmatic
    // edit-form population has updated the visible control.
    shipmentAddressFields.forEach((field) => {
      normalizeShipmentAddressSpacing(field);
      validateShipmentAddress(field);
    });

    shipmentDateTimeFields.forEach((field) => {
      let value = toShipmentDateTimeDisplay(field.value);
      const withoutMeridiem = value.match(/^(\d{2}-\d{2}-\d{2} \d{1,2}:\d{2})$/);
      if (withoutMeridiem) value = `${withoutMeridiem[1]} ${String(field.dataset.meridiem || "AM").toUpperCase()}`;
      field.value = value;
      validateShipmentDateTime(field);
      syncDateTimeMeridiem(field);
      updateDateTimeMaskPreview(field);
    });

    const missingField = Array.from(shipmentForm.querySelectorAll("[required]"))
      .find((field) => !String(field.value ?? "").trim());
    if (missingField) {
      const label = shipmentRequiredFieldLabels[missingField.name] || "This field";
      showCreatedTabError(`${label} is required.`);
      missingField.focus?.();
      return false;
    }

    const invalidAddressField = Array.from(shipmentAddressFields).find((field) => !validateShipmentAddress(field));
    if (invalidAddressField) {
      showCreatedTabError(invalidAddressField.name === "origin"
        ? "Check the origin address format."
        : "Check the destination address format.");
      invalidAddressField.focus();
      return false;
    }

    const invalidDateTimeField = Array.from(shipmentDateTimeFields).find((field) => !validateShipmentDateTime(field));
    if (invalidDateTimeField) {
      showCreatedTabError(invalidDateTimeField.name === "departure"
        ? "Enter a valid departure date and time."
        : "Enter a valid delivery date and time.");
      invalidDateTimeField.focus();
      return false;
    }

    // Check native constraints (email type, address pattern, etc.) without
    // invoking the browser's stale/duplicate validation popover.
    const invalidControl = Array.from(shipmentForm.elements)
      .find((field) => field.willValidate && !field.validity.valid);
    if (invalidControl) {
      const message = invalidControl.type === "email"
        ? "Enter a valid email address."
        : (invalidControl.name === "origin"
          ? "Check the origin address format."
          : (invalidControl.name === "destination" ? "Check the destination address format." : "Check the highlighted field."));
      showCreatedTabError(message);
      invalidControl.focus?.();
      return false;
    }

    return true;
  };
  const updateDateTimeMeridiemToggle = (field, meridiem) => {
    field.dataset.meridiem = meridiem;
    document.querySelectorAll(`[data-datetime-meridiem-toggle="${field.id}"]`).forEach((button) => {
      const isPm = meridiem === "PM";
      button.classList.toggle("is-pm", isPm);
      button.setAttribute("aria-label", `Set ${field.name} to ${isPm ? "AM" : "PM"}`);
    });
  };
  const syncDateTimeMeridiem = (field) => {
    const match = field.value.match(/^\d{2}-\d{2}-\d{2} (\d{1,2}):\d{2}(?:\s+(AM|PM))?$/i);
    const hour = match?.[1];
    const meridiem = match?.[2]?.toUpperCase() || (hour && Number(hour) > 12 ? "PM" : (field.dataset.meridiem || "AM"));
    updateDateTimeMeridiemToggle(field, meridiem);
  };
  const setDateTimeMeridiem = (field, meridiem) => {
    updateDateTimeMeridiemToggle(field, meridiem);
  };
  shipmentForm?.addEventListener("reset", () => {
    window.requestAnimationFrame(() => {
      [...shipmentAddressFields, ...shipmentDateTimeFields].forEach((field) => field.setCustomValidity(""));
      shipmentAddressFields.forEach((field) => validateShipmentAddress(field));
      shipmentDateTimeFields.forEach((field) => {
        validateShipmentDateTime(field);
        updateDateTimeMaskPreview(field);
      });
    });
  });
  shipmentDateTimeFields.forEach((field) => {
    field.addEventListener("beforeinput", (event) => event.preventDefault());
    field.addEventListener("paste", (event) => event.preventDefault());
    const scrollDateTimeFieldToEnd = () => {
      window.requestAnimationFrame(() => {
        field.scrollLeft = field.scrollWidth;
      });
    };
    field.addEventListener("input", () => {
      field.value = formatShipmentDateTime(field.value);
      validateShipmentDateTime(field);
      syncDateTimeMeridiem(field);
      updateDateTimeMaskPreview(field);
      scrollDateTimeFieldToEnd();
    });
    field.addEventListener("focus", scrollDateTimeFieldToEnd);
    field.addEventListener("click", scrollDateTimeFieldToEnd);
    field.addEventListener("blur", () => {
      const enteredMeridiem = field.value.match(/^\d{2}-\d{2}-\d{2} \d{1,2}:\d{2}\s+(AM|PM)$/i)?.[1];
      if (enteredMeridiem) updateDateTimeMeridiemToggle(field, enteredMeridiem.toUpperCase());
      field.value = toShipmentDateTimeDisplay(field.value);
      if (field.value && !validateShipmentDateTime(field)) field.value = "";
      validateShipmentDateTime(field);
      updateDateTimeMaskPreview(field);
    });
    syncDateTimeMeridiem(field);
    updateDateTimeMaskPreview(field);
  });
  const localDateString = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const setShipmentDateTimeFromPicker = (field, dateValue, timeValue) => {
    if (!dateValue) return;
    const [hoursRaw, minutesRaw] = (timeValue || "00:00").split(":");
    const hours24 = Number(hoursRaw || 0);
    const meridiem = hours24 >= 12 ? "PM" : "AM";
    const hours12 = hours24 % 12 || 12;
    field.dataset.meridiem = meridiem;
    field.value = `${String(dateValue).slice(2, 4)}-${String(dateValue).slice(5, 7)}-${String(dateValue).slice(8, 10)} ${hours12}:${String(minutesRaw || "00").padStart(2, "0")} ${meridiem}`;
    validateShipmentDateTime(field);
    syncDateTimeMeridiem(field);
    updateDateTimeMaskPreview(field);
    field.dispatchEvent(new Event("change", { bubbles: true }));
  };
  // Keep native date/time controls directly touchable. iOS Safari does not
  // implement showPicker() for date/time inputs, so the transparent native
  // input is layered over the visible Date/Time chip and receives the user's
  // actual tap. Seed its value before the native control takes focus.
  const prepareShipmentNativePicker = (picker) => {
    if (!picker || picker.disabled) return;
    const fieldId = picker.dataset.nativeDate || picker.dataset.nativeTime;
    const field = fieldId ? document.getElementById(fieldId) : null;
    if (!field) return;
    const match = field.value.match(/^(\d{2})-(\d{2})-(\d{2}) (\d{1,2}):(\d{2})(?:\s+(AM|PM))?$/i);
    if (picker.hasAttribute("data-native-date")) {
      picker.value = match ? `20${match[1]}-${match[2]}-${match[3]}` : localDateString();
      return;
    }
    const meridiem = String(match?.[6] || field.dataset.meridiem || "PM").toUpperCase();
    const hour = match ? Number(match[4]) % 12 + (meridiem === "PM" ? 12 : 0) : 12;
    picker.value = `${String(hour).padStart(2, "0")}:${match?.[5] || "00"}`;
  };
  document.querySelectorAll(".native-datetime-picker").forEach((picker) => {
    const prepare = () => prepareShipmentNativePicker(picker);
    // pointerdown runs before the native focus/picker sequence on current iOS.
    picker.addEventListener("pointerdown", prepare, { passive: true });
    // Also prepare keyboard focus and older iOS versions without Pointer Events.
    picker.addEventListener("focus", prepare);
    if (!("PointerEvent" in window)) picker.addEventListener("touchstart", prepare, { passive: true });
  });
  document.querySelectorAll("[data-native-date]").forEach((picker) => {
    picker.addEventListener("change", () => {
      const field = document.getElementById(picker.dataset.nativeDate);
      if (!field || !picker.value) return;
      const match = field.value.match(/^\d{2}-\d{2}-\d{2} (\d{1,2}):(\d{2})(?:\s+(AM|PM))?$/i);
      const meridiem = String(match?.[3] || field.dataset.meridiem || "AM").toUpperCase();
      setShipmentDateTimeFromPicker(field, picker.value, `${String((Number(match?.[1] || 12) % 12) + (meridiem === "PM" ? 12 : 0)).padStart(2, "0")}:${match?.[2] || "00"}`);
    });
  });
  document.querySelectorAll("[data-native-time]").forEach((picker) => {
    picker.addEventListener("change", () => {
      const field = document.getElementById(picker.dataset.nativeTime);
      if (!field || !picker.value) return;
      const dateMatch = field.value.match(/^(\d{2})-(\d{2})-(\d{2})/);
      const dateValue = dateMatch ? `20${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}` : localDateString();
      setShipmentDateTimeFromPicker(field, dateValue, picker.value);
    });
  });
  const setBrandingFieldLock = (field, button, locked, focusField = false) => {
    if (!field || !button) return;

    if ("readOnly" in field) field.readOnly = locked;
    else field.disabled = locked;
    field.classList.toggle("is-locked", locked);
    button.classList.toggle("is-locked", locked);
    button.classList.toggle("is-unlocked", !locked);
    button.setAttribute("aria-pressed", locked ? "false" : "true");
    button.setAttribute("aria-label", locked ? `Unlock ${field.labels?.[0]?.childNodes?.[0]?.textContent?.trim() || "field"}` : `Lock ${field.labels?.[0]?.childNodes?.[0]?.textContent?.trim() || "field"}`);
    button.title = locked ? button.getAttribute("aria-label") : button.getAttribute("aria-label");

    if (!locked && focusField) {
      field.focus();
      // Selection is not supported by every input type (for example number).
      if (typeof field.select === "function" && !["number", "date", "time", "range", "color"].includes(field.type)) {
        field.select();
      }
    }
  };

  const savedValueForLockableField = (field) => {
    if (field === siteTitleField) return savedPreferences.siteTitle;
    if (field === siteBrandingField) return savedPreferences.siteBranding;
    if (field === siteDescriptionField) return savedPreferences.siteDescription;
    if (field === contactEmailField) return savedPreferences.contactEmail ?? DEFAULT_CONTACT_EMAIL;
    if (field === contactPhoneField) return savedPreferences.contactPhone ?? DEFAULT_CONTACT_PHONE;
    if (field === scriptsField) return savedPreferences.scripts;
    return "";
  };

  const hasSavedValueForLockableField = (field) => Boolean(String(savedValueForLockableField(field) || "").trim());

  const syncPreferenceFieldLocks = () => {
    brandingLockButtons.forEach((button) => {
      const field = document.getElementById(button.dataset.lockTarget || "");
      if (field) setBrandingFieldLock(field, button, hasSavedValueForLockableField(field));
    });
  };

  brandingLockButtons.forEach((button) => {
    const field = document.getElementById(button.dataset.lockTarget || "");
    if (!field) return;

    setBrandingFieldLock(field, button, hasSavedValueForLockableField(field));

    button.addEventListener("click", () => {
      const currentlyLocked = "readOnly" in field ? field.readOnly : field.disabled;
      const shouldUnlock = Boolean(currentlyLocked);
      if (!shouldUnlock && !hasSavedValueForLockableField(field)) {
        setBrandingFieldLock(field, button, false);
        return;
      }
      setBrandingFieldLock(field, button, !shouldUnlock, shouldUnlock);
    });
  });

  const mergeFreshPreferences = (preferences = {}) => {
    const fresh = preferences && typeof preferences === "object" ? preferences : {};
    savedPreferences = { ...savedPreferences, ...fresh };
    if (typeof fresh.logo === "string" && fresh.logo) savedPreferences.logo = fresh.logo;
    else delete savedPreferences.logo;
    return savedPreferences;
  };

  const applyPreferences = (preferences = {}) => {
    mergeFreshPreferences(preferences);
    hasSavedLogo = typeof preferences.logo === "string" && Boolean(preferences.logo);
    if (siteTitleField) siteTitleField.value = String(preferences.siteTitle || "");
    if (siteBrandingField) siteBrandingField.value = String(preferences.siteBranding || "");
    if (siteDescriptionField) siteDescriptionField.value = String(preferences.siteDescription || "");
    if (contactEmailField) contactEmailField.value = String(preferences.contactEmail ?? DEFAULT_CONTACT_EMAIL);
    if (contactPhoneField) contactPhoneField.value = String(preferences.contactPhone ?? DEFAULT_CONTACT_PHONE);
    if (scriptsField) {
      const scripts = String(preferences.scripts || "");
      scriptsField.dataset.scripts = scripts;
      scriptsField.value = scripts;
    }
    updateLogoField();
    syncPreferenceFieldLocks();

    // Apply the freshly saved brand across the dashboard immediately rather
    // than waiting for a full page reload or a later public-page navigation.
    const currentSiteConfig = window.DeliveryApp.siteConfig || {};
    const appliedSiteTitle = String(preferences.siteTitle ?? currentSiteConfig.siteTitle ?? "").trim();
    const appliedSiteBranding = String(preferences.siteBranding ?? currentSiteConfig.siteBranding ?? "").trim();
    window.DeliveryApp.applySiteConfig?.({
      ...currentSiteConfig,
      siteTitle: appliedSiteTitle,
      siteBranding: appliedSiteBranding,
      siteDescription: String(preferences.siteDescription ?? currentSiteConfig.siteDescription ?? "").trim(),
      siteOgImage: String(preferences.siteOgImage ?? currentSiteConfig.siteOgImage ?? "").trim(),
      setupComplete: true
    });
    if (appliedSiteTitle) document.title = `Dashboard | ${appliedSiteTitle}`;
  };

  const applyPrivateSettings = (settings = {}) => {
    const values = {
      prefix: String(settings.prefix || "LS"),
      length: String(settings.length || "5")
    };
    savedPrivateSettings = { ...savedPrivateSettings, ...values };
    if (prefixField) prefixField.value = values.prefix;
    if (lengthField) lengthField.value = values.length;
  };

  const loadPreferencesOnDemand = () => {
    if (preferencesLoaded) return Promise.resolve();
    if (preferencesLoadPromise) return preferencesLoadPromise;
    preferencesLoading = true;
    preferencesPanel?.setAttribute("aria-busy", "true");
    preferencesForm?.classList.add("is-loading");
    const pending = (async () => {
      try {
        // Wait for the restored dashboard session before requesting protected settings.
        await dashboardAuthReady;
        if (!dashboardAuthenticated) {
          setAppearanceModeSelection("dark");
          return;
        }
        await dashboardSetupReady;

        // Load site preferences and private shipment settings independently.
        const [preferencesResult, privateSettingsResult] = await Promise.allSettled([
          window.DeliveryApp.data.loadPreferences(),
          window.DeliveryApp.data.loadPrivateSettings()
        ]);
        if (preferencesResult.status === "fulfilled") {
          applyPreferences(preferencesResult.value || {});
        } else {
          console.error("Site preferences could not be loaded:", preferencesResult.reason);
        }
        if (privateSettingsResult.status === "fulfilled") {
          applyPrivateSettings(privateSettingsResult.value || {});
        } else {
          console.error("Private settings could not be loaded:", privateSettingsResult.reason);
        }
        preferencesLoaded = preferencesResult.status === "fulfilled" && privateSettingsResult.status === "fulfilled";
        if (!preferencesLoaded) {
          showDashboardNotice("Some Preferences could not be loaded.", 4200);
        }
      } catch (error) {
        console.error("Preferences could not be loaded:", error);
        showDashboardNotice(error?.message || "Could not load Preferences. Try again.", 4200);
      } finally {
        preferencesLoading = false;
        preferencesPanel?.removeAttribute("aria-busy");
        preferencesForm?.classList.remove("is-loading");
        preferencesLoadPromise = null;
      }
    })();
    preferencesLoadPromise = pending;
    return pending;
  };

  const readAppearanceMode = () => {
    const selected = document.querySelector('input[name="appearanceMode"]:checked')?.value;
    return selected === "light" ? "light" : "dark";
  };

  const setAppearanceModeSelection = (mode) => {
    const normalized = mode === "light" ? "light" : "dark";
    appearanceModeInputs.forEach((input) => { input.checked = input.value === normalized; });
  };

  const normalizeAppearanceColors = (colors = {}) => Object.fromEntries(
    Object.entries(DEFAULT_APPEARANCE_COLORS).map(([key, fallback]) => {
      const value = String(colors?.[key] || "").trim();
      return [key, /^#[0-9a-fA-F]{6}$/.test(value) ? value.toUpperCase() : fallback];
    })
  );

  const syncAppearanceModePreviews = () => {
    const colors = Object.fromEntries(appearanceColorControls.map((control) => {
      const value = String(control.hexElement?.value || "").trim().toUpperCase();
      return [control.key, /^#[0-9A-F]{6}$/.test(value) ? value : DEFAULT_APPEARANCE_COLORS[control.key]];
    }));
    const darkPreview = document.querySelector(".appearance-mode-preview-dark");
    const lightPreview = document.querySelector(".appearance-mode-preview-light");
    darkPreview?.style.setProperty("--appearance-preview-forest", colors.forest);
    darkPreview?.style.setProperty("--appearance-preview-lemon", colors.lemon);
    lightPreview?.style.setProperty("--appearance-preview-olive", colors.olive);
    lightPreview?.style.setProperty("--appearance-preview-black", colors.black);
  };

  const updateAppearanceColorControl = (control, value) => {
    const normalized = String(value || "").trim().toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(normalized)) return false;
    if (control.pickerElement) control.pickerElement.value = normalized;
    if (control.hexElement) {
      control.hexElement.value = normalized;
      control.hexElement.setCustomValidity("");
      control.hexElement.removeAttribute("aria-invalid");
    }
    if (control.swatchElement) control.swatchElement.style.setProperty("--swatch-color", normalized);
    syncAppearanceModePreviews();
    return true;
  };

  const setAppearanceColorSelection = (colors = {}) => {
    const normalized = normalizeAppearanceColors(colors);
    appearanceColorControls.forEach((control) => updateAppearanceColorControl(control, normalized[control.key]));
  };

  const readAppearanceColors = () => {
    const colors = {};
    for (const control of appearanceColorControls) {
      const value = String(control.hexElement?.value || "").trim().toUpperCase();
      if (!/^#[0-9A-F]{6}$/.test(value)) {
        control.hexElement?.setCustomValidity("Enter a HEX color in the format #RRGGBB.");
        control.hexElement?.setAttribute("aria-invalid", "true");
        control.hexElement?.reportValidity?.();
        control.hexElement?.focus();
        throw new Error(`Enter a valid HEX value for ${control.key}.`);
      }
      colors[control.key] = value;
    }
    return colors;
  };

  appearanceColorControls.forEach((control) => {
    control.triggerElement?.addEventListener("click", () => {
      const picker = control.pickerElement;
      if (!picker || picker.disabled) return;
      try {
        if (typeof picker.showPicker === "function") picker.showPicker();
        else picker.click();
      } catch (error) {
        // Some mobile browsers do not expose showPicker for clipped inputs.
        picker.click();
      }
    });
    control.pickerElement?.addEventListener("input", () => updateAppearanceColorControl(control, control.pickerElement.value));
    control.hexElement?.addEventListener("input", () => {
      const value = String(control.hexElement.value || "").trim().toUpperCase();
      const valid = /^#[0-9A-F]{6}$/.test(value);
      control.hexElement.setCustomValidity(valid || !value ? "" : "Enter a HEX color in the format #RRGGBB.");
      if (valid) {
        if (control.pickerElement) control.pickerElement.value = value;
        if (control.swatchElement) control.swatchElement.style.setProperty("--swatch-color", value);
        control.hexElement.removeAttribute("aria-invalid");
        syncAppearanceModePreviews();
      } else {
        control.hexElement.setAttribute("aria-invalid", "true");
      }
    });
  });

  appearanceResetColorsButton?.addEventListener("click", () => {
    setAppearanceColorSelection(DEFAULT_APPEARANCE_COLORS);
    if (appearanceSettingsMessage) appearanceSettingsMessage.textContent = "";
  });

  const loadAppearanceSettings = () => {
    if (appearanceSettingsLoaded) return Promise.resolve();
    if (appearanceSettingsPromise) return appearanceSettingsPromise;
    if (appearancePanel) {
      appearancePanel.classList.add("is-loading");
      appearancePanel.setAttribute("aria-busy", "true");
    }
    // Do not expose a selected theme until the saved preference has loaded.
    // The cards remain neutral skeletons while the request is in progress.
    appearanceModeInputs.forEach((input) => { input.checked = false; });
    // Keep the dashboard workspace title in its loading state while the
    // Appearance preferences and fields are being retrieved.
    dashboardTitle?.classList.add("is-loading");
    if (appearanceSettingsMessage) appearanceSettingsMessage.textContent = "";
    const pending = (async () => {
      try {
        await dashboardAuthReady;
        if (!dashboardAuthenticated) return;
        await dashboardSetupReady;
        const preferences = await window.DeliveryApp.data.loadPreferences();
        mergeFreshPreferences(preferences || {});
        setAppearanceModeSelection(preferences?.appearanceMode || "dark");
        setAppearanceColorSelection(preferences?.appearanceColors || DEFAULT_APPEARANCE_COLORS);
        appearanceSettingsLoaded = true;
        if (appearanceSettingsMessage) appearanceSettingsMessage.textContent = "";
      } catch (error) {
        console.error("Appearance settings could not be loaded:", error);
        // Dark is the safe default when saved preferences cannot be read.
        setAppearanceModeSelection("dark");
        if (appearanceSettingsMessage) appearanceSettingsMessage.textContent = "Could not load settings.";
      } finally {
        appearancePanel?.classList.remove("is-loading");
        appearancePanel?.removeAttribute("aria-busy");
        dashboardTitle?.classList.remove("is-loading");
        appearanceSettingsPromise = null;
      }
    })();
    appearanceSettingsPromise = pending;
    return pending;
  };

  const notifyPublicAppearanceChanged = (mode, colors) => {
    const detail = { mode: mode === "light" ? "light" : "dark", colors: normalizeAppearanceColors(colors) };
    try {
      if (typeof BroadcastChannel === "function") {
        const channel = new BroadcastChannel("deliveryapp-public-appearance");
        channel.postMessage(detail);
        window.setTimeout(() => channel.close(), 500);
      }
    } catch (_) {}
    try {
      window.localStorage.setItem("deliveryapp-public-appearance-mode", JSON.stringify({ ...detail, updatedAt: Date.now() }));
    } catch (_) {}
  };

  const saveAppearanceSettings = async () => {
    if (!appearanceSaveButton) return;
    let colors;
    try {
      colors = readAppearanceColors();
    } catch (error) {
      if (appearanceSettingsMessage) appearanceSettingsMessage.textContent = error.message;
      return;
    }
    const mode = readAppearanceMode();
    const originalLabel = appearanceSaveButton.textContent;
    appearanceSaveButton.disabled = true;
    appearanceModeInputs.forEach((input) => { input.disabled = true; });
    appearanceColorControls.forEach((control) => {
      if (control.pickerElement) control.pickerElement.disabled = true;
      if (control.triggerElement) control.triggerElement.disabled = true;
      if (control.hexElement) control.hexElement.disabled = true;
    });
    if (appearanceResetColorsButton) appearanceResetColorsButton.disabled = true;
    appearanceSaveButton.classList.add("is-loading");
    appearanceSaveButton.setAttribute("aria-busy", "true");
    appearanceSaveButton.textContent = "Saving…";
    if (appearanceSettingsMessage) appearanceSettingsMessage.textContent = "";
    try {
      const saved = await window.DeliveryApp.data.savePreferences({ appearanceMode: mode, appearanceColors: colors });
      mergeFreshPreferences(saved || { appearanceMode: mode, appearanceColors: colors });
      notifyPublicAppearanceChanged(mode, colors);
      if (appearanceSettingsMessage) appearanceSettingsMessage.textContent = "Saved.";
      appearanceSaveButton.textContent = "Saved";
      window.setTimeout(() => {
        appearanceSaveButton.textContent = originalLabel;
        appearanceSaveButton.disabled = false;
        appearanceModeInputs.forEach((input) => { input.disabled = false; });
        appearanceColorControls.forEach((control) => {
          if (control.pickerElement) control.pickerElement.disabled = false;
          if (control.triggerElement) control.triggerElement.disabled = false;
          if (control.hexElement) control.hexElement.disabled = false;
        });
        if (appearanceResetColorsButton) appearanceResetColorsButton.disabled = false;
        appearanceSaveButton.classList.remove("is-loading");
        appearanceSaveButton.removeAttribute("aria-busy");
      }, 1100);
    } catch (error) {
      console.error("Appearance settings could not be saved:", error);
      appearanceSaveButton.textContent = "Try again";
      appearanceSaveButton.disabled = false;
      appearanceModeInputs.forEach((input) => { input.disabled = false; });
      appearanceColorControls.forEach((control) => {
        if (control.pickerElement) control.pickerElement.disabled = false;
        if (control.triggerElement) control.triggerElement.disabled = false;
        if (control.hexElement) control.hexElement.disabled = false;
      });
      if (appearanceResetColorsButton) appearanceResetColorsButton.disabled = false;
      appearanceSaveButton.classList.remove("is-loading");
      appearanceSaveButton.removeAttribute("aria-busy");
      if (appearanceSettingsMessage) appearanceSettingsMessage.textContent = "Could not save. Try again.";
      showDashboardNotice(error?.message || "Could not save appearance. Try again.", 3600);
    }
  };

  appearanceSaveButton?.addEventListener("click", () => void saveAppearanceSettings());

  const updateSmtpDefaultEmailOptions = () => {
    const defaultEmail = String(savedPreferences.contactEmail ?? contactEmailField?.value ?? "").trim();
    const label = defaultEmail ? `Default email (${defaultEmail})` : "Default email (not set)";
    const option = smtpFromEmailModeField?.querySelector('option[value="default"]');
    if (option) option.textContent = label;
  };

  const setSmtpFromEmailMode = (mode) => {
    const select = smtpFromEmailModeField;
    const entry = smtpFromEmailCustomEntry;
    const input = smtpFromEmailCustomField;
    if (!select || !entry || !input) return;
    const useCustom = mode === "custom";
    select.hidden = useCustom;
    select.required = !useCustom;
    entry.hidden = !useCustom;
    input.required = useCustom;
    const fieldLabel = select.closest(".smtp-email-field-group")?.querySelector("label");
    if (fieldLabel) fieldLabel.htmlFor = useCustom ? input.id : select.id;
    if (useCustom) input.setAttribute("aria-label", "Custom SMTP from email");
    else input.removeAttribute("aria-label");
  };

  const setSmtpFormLoading = (loading) => {
    if (!smtpSettingsForm) return;
    smtpSettingsForm.classList.toggle("is-loading", loading);
    smtpSettingsForm.setAttribute("aria-busy", String(loading));
    if (smtpSaveButton) smtpSaveButton.disabled = loading || smtpTesting;
    if (smtpTestButton) smtpTestButton.disabled = loading || smtpTesting || !smtpPasswordConfigured;
    smtpSettingsForm.querySelectorAll("input, select, button").forEach((field) => {
      if (field === smtpSaveButton || field === smtpTestButton) return;
      field.disabled = loading;
    });
  };

  const applySmtpSettings = (settings = {}) => {
    if (smtpHostField) smtpHostField.value = String(settings.host || "");
    if (smtpPortField) smtpPortField.value = settings.port ? String(settings.port) : "";
    if (smtpUsernameField) smtpUsernameField.value = String(settings.username || "");
    if (smtpFromEmailModeField) smtpFromEmailModeField.value = settings.fromEmailMode === "custom" ? "custom" : "default";
    if (smtpFromEmailCustomField) smtpFromEmailCustomField.value = String(settings.fromEmailCustom || "");
    smtpPasswordConfigured = settings.passwordConfigured === true;
    if (smtpPasswordField) {
      smtpPasswordField.value = "";
      smtpPasswordField.required = !smtpPasswordConfigured;
      smtpPasswordField.placeholder = smtpPasswordConfigured ? "Leave blank to keep the saved password" : "Enter SMTP password";
      smtpPasswordField.setAttribute("readonly", "readonly");
    }
    resetSmtpPasswordVisibility();
    updateSmtpDefaultEmailOptions();
    setSmtpFromEmailMode(smtpFromEmailModeField?.value || "default");
  };

  const loadSmtpSettingsOnDemand = async () => {
    if (smtpSettingsLoaded || smtpSettingsLoading || !smtpSettingsForm) return;
    smtpSettingsLoading = true;
    setSmtpFormLoading(true);
    if (smtpSettingsMessage) {
      smtpSettingsMessage.classList.remove("is-success");
      smtpSettingsMessage.textContent = "Loading SMTP settings...";
    }
    try {
      await dashboardAuthReady;
      if (!dashboardAuthenticated) return;
      await dashboardSetupReady;
      await loadPreferencesOnDemand();
      const settings = await window.DeliveryApp.data.loadSmtpSettings();
      applySmtpSettings(settings || {});
      smtpSettingsLoaded = true;
      if (smtpSettingsMessage) smtpSettingsMessage.textContent = "";
    } catch (error) {
      console.error("SMTP settings could not be loaded:", error);
      if (smtpSettingsMessage) smtpSettingsMessage.textContent = error?.message || "Could not load SMTP settings.";
    } finally {
      smtpSettingsLoading = false;
      setSmtpFormLoading(false);
    }
  };

  const saveSmtpSettings = async () => {
    if (!smtpSettingsForm || !smtpSaveButton) return;
    const invalidSmtpField = Array.from(smtpSettingsForm.querySelectorAll("input, select"))
      .find((field) => !field.disabled && ((field.required && !String(field.value || "")) || !field.checkValidity()));
    if (invalidSmtpField) {
      invalidSmtpField.removeAttribute("readonly");
      invalidSmtpField.reportValidity();
      invalidSmtpField.focus();
      return;
    }
    const originalLabel = "Save SMTP details";
    const fromMode = smtpFromEmailModeField?.value || "default";
    setSmtpFormLoading(true);
    smtpSaveButton.disabled = true;
    smtpSaveButton.classList.add("is-loading");
    smtpSaveButton.setAttribute("aria-busy", "true");
    smtpSaveButton.textContent = "Saving details...";
    smtpSettingsMessage?.classList.remove("is-success");
    if (smtpSettingsMessage) smtpSettingsMessage.textContent = "Saving SMTP details...";
    try {
      const saved = await window.DeliveryApp.data.saveSmtpSettings({
        host: String(smtpHostField?.value || "").trim(),
        port: Number(smtpPortField?.value),
        username: String(smtpUsernameField?.value || "").trim(),
        password: String(smtpPasswordField?.value || ""),
        fromEmailMode: fromMode,
        fromEmailCustom: fromMode === "custom" ? String(smtpFromEmailCustomField?.value || "").trim() : ""
      });
      smtpPasswordConfigured = saved?.passwordConfigured === true;
      if (smtpPasswordField) {
        smtpPasswordField.value = "";
        smtpPasswordField.required = !smtpPasswordConfigured;
        smtpPasswordField.placeholder = "Leave blank to keep the saved password";
        smtpPasswordField.setAttribute("readonly", "readonly");
      }
      resetSmtpPasswordVisibility();
      smtpSettingsLoaded = true;
      smtpSettingsMessage?.classList.add("is-success");
      if (smtpSettingsMessage) smtpSettingsMessage.textContent = "SMTP settings saved.";
    } catch (error) {
      if (smtpSettingsMessage) smtpSettingsMessage.textContent = error?.message || "Could not save SMTP settings.";
    } finally {
      smtpSaveButton.textContent = originalLabel;
      smtpSaveButton.classList.remove("is-loading");
      smtpSaveButton.removeAttribute("aria-busy");
      setSmtpFormLoading(false);
    }
  };

  const testSmtpSettings = async () => {
    if (!smtpTestButton || smtpTesting) return;
    if (!smtpSettingsLoaded || !smtpPasswordConfigured) {
      if (smtpSettingsMessage) smtpSettingsMessage.textContent = "Save your SMTP details before testing.";
      return;
    }

    const originalLabel = "Send test email";
    smtpTesting = true;
    smtpTestButton.disabled = true;
    smtpTestButton.classList.add("is-loading");
    smtpTestButton.setAttribute("aria-busy", "true");
    smtpTestButton.textContent = "Sending test...";
    if (smtpSaveButton) smtpSaveButton.disabled = true;
    smtpSettingsMessage?.classList.remove("is-success");
    if (smtpSettingsMessage) smtpSettingsMessage.textContent = "Sending a test email using the saved SMTP details...";

    try {
      const result = await window.DeliveryApp.data.sendSmtpTestEmail();
      smtpSettingsMessage?.classList.add("is-success");
      const recipient = String(result?.recipient || "your site contact email");
      if (smtpSettingsMessage) smtpSettingsMessage.textContent = `SMTP accepted the test email for ${recipient}. Check that inbox.`;
    } catch (error) {
      smtpSettingsMessage?.classList.remove("is-success");
      if (smtpSettingsMessage) smtpSettingsMessage.textContent = error?.message || "Could not send the test email. Check your SMTP settings.";
    } finally {
      smtpTesting = false;
      smtpTestButton.textContent = originalLabel;
      smtpTestButton.classList.remove("is-loading");
      smtpTestButton.removeAttribute("aria-busy");
      if (smtpSaveButton) smtpSaveButton.disabled = false;
      setSmtpFormLoading(false);
    }
  };

  smtpTestButton?.addEventListener("click", () => void testSmtpSettings());

  const TRANSLATOR_LANGUAGES = [
    ["en", "English"], ["fr", "Français"], ["de", "Deutsch"], ["es", "Español"],
    ["it", "Italiano"], ["pt", "Português"], ["nl", "Nederlands"], ["ru", "Русский"],
    ["zh-CN", "简体中文"], ["zh-TW", "繁體中文"], ["ja", "日本語"], ["ko", "한국어"],
    ["ar", "العربية"], ["hi", "हिन्दी"], ["tr", "Türkçe"], ["pl", "Polski"],
    ["uk", "Українська"], ["vi", "Tiếng Việt"], ["id", "Bahasa Indonesia"], ["th", "ไทย"],
    ["sv", "Svenska"], ["da", "Dansk"], ["no", "Norsk"], ["fi", "Suomi"], ["cs", "Čeština"],
    ["el", "Ελληνικά"], ["ro", "Română"], ["hu", "Magyar"], ["he", "עברית"], ["ms", "Bahasa Melayu"],
    ["sw", "Kiswahili"], ["bn", "বাংলা"], ["fil", "Filipino"], ["ta", "தமிழ்"], ["te", "తెలుగు"],
    ["mr", "मराठी"], ["ur", "اردو"], ["fa", "فارسی"], ["af", "Afrikaans"], ["ca", "Català"]
  ];
  const DEFAULT_TRANSLATOR_LANGUAGES = TRANSLATOR_LANGUAGES.map(([code]) => code);

  const getSelectedTranslatorLanguages = () => Array.from(
    languageOptions?.querySelectorAll('input[name="translatorLanguages"]:checked') || []
  ).map((input) => input.value);

  const syncDefaultLanguageOptions = (selectedCodes = getSelectedTranslatorLanguages(), preferredCode = defaultLanguageField?.value || "en") => {
    if (!defaultLanguageField) return "en";
    const available = selectedCodes.length ? selectedCodes : DEFAULT_TRANSLATOR_LANGUAGES;
    const selectedDefault = available.includes(preferredCode)
      ? preferredCode
      : (available.includes("en") ? "en" : available[0]);
    const labels = new Map(TRANSLATOR_LANGUAGES);
    defaultLanguageField.replaceChildren(...available.map((code) => {
      const option = document.createElement("option");
      option.value = code;
      option.textContent = labels.get(code) || code;
      return option;
    }));
    defaultLanguageField.value = selectedDefault;
    defaultLanguageField.disabled = selectedCodes.length === 0;
    return selectedDefault;
  };

  const renderLanguageOptions = (selectedCodes = DEFAULT_TRANSLATOR_LANGUAGES, defaultCode = "en") => {
    if (!languageOptions) return;
    const selected = new Set(Array.isArray(selectedCodes) && selectedCodes.length ? selectedCodes : DEFAULT_TRANSLATOR_LANGUAGES);
    languageOptions.replaceChildren(...TRANSLATOR_LANGUAGES.map(([code, label]) => {
      const wrapper = document.createElement("label");
      wrapper.className = "language-option";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = "translatorLanguages";
      input.value = code;
      input.checked = selected.has(code);
      input.setAttribute("aria-label", label);
      const indicator = document.createElement("span");
      indicator.className = "language-option-indicator";
      indicator.setAttribute("aria-hidden", "true");
      const text = document.createElement("span");
      text.className = "language-option-label";
      text.textContent = label;
      wrapper.append(input, indicator, text);
      return wrapper;
    }));
    updateLanguageSelectAllLabel();
    syncDefaultLanguageOptions(getSelectedTranslatorLanguages(), defaultCode);
  };

  const updateLanguageSelectAllLabel = () => {
    if (!languageSelectAllButton) return;
    const allSelected = TRANSLATOR_LANGUAGES.every(([code]) => getSelectedTranslatorLanguages().includes(code));
    languageSelectAllButton.textContent = allSelected ? "Clear all" : "Select all";
  };

  const applyLanguageSettings = (settings = {}) => {
    if (translatorEnabledField) translatorEnabledField.checked = settings.enabled !== false;
    const configured = Array.isArray(settings.languages)
      ? settings.languages.filter((code) => TRANSLATOR_LANGUAGES.some(([allowed]) => allowed === code))
      : DEFAULT_TRANSLATOR_LANGUAGES;
    renderLanguageOptions(configured.length ? configured : DEFAULT_TRANSLATOR_LANGUAGES, settings.defaultLanguage || "en");
    translatorSettingsLoaded = true;
  };

  const loadTranslatorSettingsOnDemand = async () => {
    if (translatorSettingsLoaded || translatorSettingsLoading) return;
    translatorSettingsLoading = true;
    languagesPanel?.setAttribute("aria-busy", "true");
    languageSettingsForm?.classList.add("is-loading");
    try {
      await dashboardAuthReady;
      if (!dashboardAuthenticated) return;
      await dashboardSetupReady;
      if (!dashboardSetupReleased) return;
      const settings = await window.DeliveryApp.data.loadTranslatorPreferences();
      applyLanguageSettings(settings || {});
    } catch (error) {
      console.error("Translator settings could not be loaded:", error);
      showDashboardNotice("Could not load translator settings. Try again.", 3600);
    } finally {
      translatorSettingsLoading = false;
      languagesPanel?.removeAttribute("aria-busy");
      languageSettingsForm?.classList.remove("is-loading");
    }
  };

  const saveTranslatorSettings = async () => {
    if (translatorSettingsSaving || !languageSettingsSaveButton) return;
    const languages = getSelectedTranslatorLanguages();
    if (!languages.length) {
      showDashboardNotice("Select at least one language.", 3000);
      return;
    }
    const defaultLanguage = defaultLanguageField?.value || "en";
    if (!languages.includes(defaultLanguage)) {
      showDashboardNotice("Choose a default from the selected languages.", 3200);
      return;
    }
    translatorSettingsSaving = true;
    const originalLabel = languageSettingsSaveButton.textContent;
    languageSettingsSaveButton.disabled = true;
    languageSettingsSaveButton.classList.add("is-loading");
    languageSettingsSaveButton.setAttribute("aria-busy", "true");
    languageSettingsSaveButton.textContent = "Saving...";
    const saveFeedback = showDashboardSaveSnackbar("Saving…", "Saved");
    try {
      const saved = await window.DeliveryApp.data.saveTranslatorPreferences({
        enabled: Boolean(translatorEnabledField?.checked),
        languages,
        defaultLanguage
      });
      applyLanguageSettings(saved || { enabled: Boolean(translatorEnabledField?.checked), languages, defaultLanguage });
      languageSettingsSaveButton.textContent = "Saved";
    } catch (error) {
      saveFeedback.hide();
      console.error("Translator settings could not be saved:", error);
      languageSettingsSaveButton.textContent = "Try again";
      showDashboardNotice("Could not save translator settings. Try again.", 3600);
    } finally {
      window.setTimeout(() => {
        translatorSettingsSaving = false;
        languageSettingsSaveButton.disabled = false;
        languageSettingsSaveButton.classList.remove("is-loading");
        languageSettingsSaveButton.removeAttribute("aria-busy");
        languageSettingsSaveButton.textContent = originalLabel;
      }, 1100);
    }
  };

  const fillFirstRunSetupFields = (values = {}) => {
    if (firstRunSiteTitle) firstRunSiteTitle.value = String(values.siteTitle || "");
    if (firstRunSiteBranding) firstRunSiteBranding.value = String(values.siteBranding || "");
    if (firstRunContactEmail) firstRunContactEmail.value = String(values.contactEmail || "");
    if (firstRunPreferredLanguage) firstRunPreferredLanguage.value = String(values.preferredLanguage || "en");
    if (firstRunPrefix) firstRunPrefix.value = String(values.prefix || "").toUpperCase();
    if (firstRunLength) firstRunLength.value = values.length === undefined || values.length === null ? "" : String(values.length);
  };

  const showFirstRunSetup = (values = {}, message = "") => {
    fillFirstRunSetupFields(values);
    if (firstRunSetupMessage) firstRunSetupMessage.textContent = message;
    document.body.classList.remove("dashboard-setup-pending", "dashboard-setup-verification-failed");
    document.body.classList.add("dashboard-setup-required");

    // First-run setup is a forced dashboard screen, not a selectable sidebar tab.
    // Clear any remembered active tab and reveal only the setup panel.
    sidebarNav?.querySelectorAll('[role="tab"]').forEach((tab) => {
      tab.classList.remove("is-active");
      tab.setAttribute("aria-selected", "false");
    });
    document.querySelectorAll(".dashboard-workspace > .dashboard-tab-panel").forEach((panel) => {
      panel.hidden = panel !== firstRunSetupPanel;
    });
    if (firstRunSetupPanel) firstRunSetupPanel.hidden = false;
    if (dashboardTitle) dashboardTitle.textContent = "Set up your site";
    if (createdTabPanel) createdTabPanel.hidden = true;
    if (dashboardCreateFab) dashboardCreateFab.hidden = true;
    window.requestAnimationFrame(() => firstRunSiteTitle?.focus());
  };

  const releaseDashboardAfterSetup = (values = {}) => {
    const wasCompletingFirstRun = document.body.classList.contains("dashboard-setup-required");
    dashboardSetupReleased = true;
    if (values.siteTitle) document.title = `Dashboard | ${values.siteTitle}`;
    document.body.classList.remove("dashboard-setup-pending", "dashboard-setup-required", "dashboard-setup-verification-failed");
    if (firstRunSetupPanel) firstRunSetupPanel.hidden = true;
    if (setupVerificationPanel) setupVerificationPanel.hidden = true;
    if (firstRunSetupMessage) firstRunSetupMessage.textContent = "";
    resolveDashboardSetupReady(true);

    if (wasCompletingFirstRun) {
      const dashboardTab = sidebarNav?.querySelector('[role="tab"][data-tab-name="Dashboard"]');
      if (dashboardTab) activateDashboardTab(dashboardTab, true, false);
    }

    const requestedShipmentId = new URLSearchParams(window.location.search).get("openShipment");
    if (requestedShipmentId) {
      const shipmentId = String(requestedShipmentId).trim();
      if (shipmentId) window.setTimeout(() => void openShipmentEditor(shipmentId), 0);
    }
  };

  const checkFirstRunSetup = async () => {
    try {
      const status = await window.DeliveryApp.data.loadDashboardSetup();
      if (status?.complete) {
        releaseDashboardAfterSetup(status.values || {});
        window.PageLoader?.complete?.("dashboard");
        return;
      }
      showFirstRunSetup(status?.values || {});
      window.PageLoader?.complete?.("dashboard");
    } catch (error) {
      console.error("Initial dashboard setup could not be checked:", error);
      // Do not expose the first-run form unless the server explicitly confirms
      // that setup is incomplete. A temporary API/network failure gets a retry view.
      document.body.classList.remove("dashboard-setup-pending", "dashboard-setup-required");
      document.body.classList.add("dashboard-setup-verification-failed");
      sidebarNav?.querySelectorAll('[role="tab"]').forEach((tab) => {
        tab.classList.remove("is-active");
        tab.setAttribute("aria-selected", "false");
      });
      document.querySelectorAll(".dashboard-workspace > .dashboard-tab-panel").forEach((panel) => {
        panel.hidden = panel !== setupVerificationPanel;
      });
      if (setupVerificationPanel) setupVerificationPanel.hidden = false;
      if (dashboardTitle) dashboardTitle.textContent = "Verify site setup";
      if (dashboardCreateFab) dashboardCreateFab.hidden = true;
      window.PageLoader?.complete?.("dashboard");
    }
  };

  retrySetupVerificationButton?.addEventListener("click", () => {
    window.location.reload();
  });

  firstRunPrefix?.addEventListener("input", () => {
    firstRunPrefix.value = firstRunPrefix.value.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase();
  });

  firstRunSetupForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!firstRunSetupForm.reportValidity() || !firstRunSetupSubmit) return;

    const values = {
      siteTitle: String(firstRunSiteTitle?.value || "").trim(),
      siteBranding: String(firstRunSiteBranding?.value || "").trim(),
      contactEmail: String(firstRunContactEmail?.value || "").trim().toLowerCase(),
      preferredLanguage: String(firstRunPreferredLanguage?.value || "en").trim(),
      prefix: String(firstRunPrefix?.value || "").trim().toUpperCase(),
      length: Number(firstRunLength?.value)
    };
    if (!values.siteTitle || !values.siteBranding || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.contactEmail)
      || !firstRunPreferredLanguage || !firstRunPreferredLanguage.value
      || !/^[A-Z]{1,3}$/.test(values.prefix)
      || !Number.isInteger(values.length) || values.length < 5 || values.length > 10) {
      if (firstRunSetupMessage) firstRunSetupMessage.textContent = "Complete all six fields with valid values to continue.";
      return;
    }

    firstRunSetupSubmit.disabled = true;
    firstRunSetupSubmit.setAttribute("aria-busy", "true");
    firstRunSetupSubmit.textContent = "Saving preferences...";
    if (firstRunSetupMessage) firstRunSetupMessage.textContent = "";
    try {
      const saved = await window.DeliveryApp.data.saveDashboardSetup(values);
      if (!saved?.complete) throw new Error("Firebase did not confirm that the initial setup was saved.");
      applyPreferences({ siteTitle: values.siteTitle, siteBranding: values.siteBranding, contactEmail: values.contactEmail, preferredLanguage: values.preferredLanguage });
      applyPrivateSettings({ prefix: values.prefix, length: values.length });
      releaseDashboardAfterSetup(saved.values || values);
    } catch (error) {
      console.error("Initial site setup could not be saved:", error);
      if (firstRunSetupMessage) firstRunSetupMessage.textContent = error?.message || "Could not save setup. Try again.";
    } finally {
      firstRunSetupSubmit.disabled = false;
      firstRunSetupSubmit.removeAttribute("aria-busy");
      firstRunSetupSubmit.textContent = "Save preferences and continue";
    }
  });

  void window.DeliveryApp.data.onAuthStateChanged((user) => {
    dashboardAuthenticated = Boolean(user);
    resolveDashboardAuthReady(dashboardAuthenticated);
    if (!user) {
      resolveDashboardSetupReady(false);
      window.location.replace("../access/");
      return;
    }
    void checkFirstRunSetup();
  }).catch(() => {
    resolveDashboardAuthReady(false);
    resolveDashboardSetupReady(false);
    window.location.replace("../access/");
  });

  const closeSavePreferencesModal = () => {
    savePreferencesModal?.classList.remove("is-open");
    savePreferencesModal?.setAttribute("aria-hidden", "true");
    lastPreferencesModalFocus?.focus?.();
  };

  const requireValidContactEmail = () => {
    const value = String(contactEmailField?.value || "").trim();
    if (/^\S+@\S+\.\S+$/.test(value)) return true;

    const lockButton = document.querySelector('.preferences-lock-toggle[data-lock-target="contactEmailField"]');
    if (contactEmailField?.readOnly) lockButton?.click();
    showDashboardNotice(value ? "Enter a valid contact email address in Preferences." : "Contact email is required. Enter a valid address in Preferences.", 4200);
    contactEmailField?.focus();
    return false;
  };

  const savePreferences = async () => {
    if (!preferencesForm || !preferencesSaveButton) return;
    if (!requireValidContactEmail()) return;
    const originalLabel = preferencesSaveButton.textContent;

    preferencesSaveButton.disabled = true;
    preferencesSaveButton.classList.add("is-loading");
    preferencesSaveButton.setAttribute("aria-busy", "true");
    preferencesSaveButton.textContent = "Saving...";
    try {
      const [saved, savedPrivate] = await Promise.all([
        window.DeliveryApp.data.savePreferences({
          siteTitle: siteTitleField?.value,
          siteBranding: siteBrandingField?.value,
          siteDescription: siteDescriptionField?.value?.trim() || "",
          contactEmail: contactEmailField?.value?.trim() || "",
          contactPhone: contactPhoneField?.value?.trim() || "",
          scripts: scriptsField?.value || ""
        }),
        window.DeliveryApp.data.savePrivateSettings({
          prefix: prefixField?.value,
          length: lengthField?.value
        })
      ]);
      const [refreshedPreferences, refreshedPrivate] = await Promise.all([
        window.DeliveryApp.data.loadPreferences(),
        window.DeliveryApp.data.loadPrivateSettings()
      ]);
      applyPreferences(refreshedPreferences || saved);
      applyPrivateSettings(refreshedPrivate || savedPrivate);
      syncPreferenceFieldLocks();
      preferencesSaveButton.textContent = "Saved";
      window.setTimeout(() => {
        preferencesSaveButton.textContent = originalLabel;
        preferencesSaveButton.disabled = false;
        preferencesSaveButton.classList.remove("is-loading");
        preferencesSaveButton.removeAttribute("aria-busy");
      }, 1200);
    } catch (error) {
      preferencesSaveButton.textContent = "Try again";
      showDashboardNotice(error?.message || "Could not save Preferences. Try again.", 3600);
      preferencesSaveButton.disabled = false;
      preferencesSaveButton.classList.remove("is-loading");
      preferencesSaveButton.removeAttribute("aria-busy");
    }
  };

  const openSaveConfirmation = (type) => {
    pendingSaveType = type;
    if (savePreferencesModalTitle) savePreferencesModalTitle.textContent = type === "assets" ? "Save site assets?" : "Save changes?";
    if (savePreferencesModalMessage) savePreferencesModalMessage.textContent = type === "assets"
      ? "Your updated images, logo, and site icon will be saved."
      : "Your updated preferences will be saved.";
    lastPreferencesModalFocus = document.activeElement;
    savePreferencesModal?.classList.add("is-open");
    savePreferencesModal?.setAttribute("aria-hidden", "false");
    confirmPreferencesSaveButton?.focus();
  };

  preferencesSaveButton?.addEventListener("click", () => {
    if (!preferencesForm?.reportValidity()) return;
    if (!requireValidContactEmail()) return;
    openSaveConfirmation("preferences");
  });

  const loadSiteAssetsOnDemand = async () => {
    if (siteAssetsLoaded || siteAssetsLoading) return;
    siteAssetsLoading = true;
    siteAssetsPanel?.setAttribute("aria-busy", "true");
    siteAssetsForm?.classList.add("is-loading");
    try {
      // A restored sidebar tab can activate before Firebase Auth has finished
      // restoring the signed-in session. Wait before calling protected APIs.
      await dashboardAuthReady;
      if (!dashboardAuthenticated) return;
      await dashboardSetupReady;
      if (!dashboardSetupReleased) return;

      // One-time migration moves legacy logo/OG image values into their own
      // per-image Firestore records and removes the old embedded copies.
      await window.DeliveryApp.data.migrateLegacyPreferenceLogo();
      const [preferences, ogImage, assets] = await Promise.all([
        window.DeliveryApp.data.loadPreferences(),
        window.DeliveryApp.data.loadPreferenceOgImage().catch(() => ""),
        window.DeliveryApp.data.loadSiteAssets()
      ]);
      mergeFreshPreferences(preferences || {});
      hasSavedLogo = Boolean(preferences?.logo);
      savedOgImageDataUrl = String(ogImage || "");
      savedSiteAssets = assets || {};
      Object.keys(selectedSiteAssets).forEach((key) => delete selectedSiteAssets[key]);
      selectedLogo = null;
      logoShouldClear = false;
      selectedOgImage = null;
      ogImageShouldClear = false;
      if (logoField) logoField.value = "";
      if (ogImageField) ogImageField.value = "";
      updateLogoField();
      updateOgImageField();
      updateAllSiteAssetCards();
      siteAssetsLoaded = true;
    } catch (error) {
      const firstStatus = siteAssetsPanel?.querySelector(".site-asset-preview-label");
      if (firstStatus) firstStatus.textContent = "Could not load assets. Try again.";
      console.error("Site assets could not be loaded:", error);
    } finally {
      siteAssetsLoading = false;
      siteAssetsPanel?.removeAttribute("aria-busy");
      siteAssetsForm?.classList.remove("is-loading");
    }
  };

  const saveSiteAssets = async () => {
    if (!siteAssetsForm || !siteAssetsSaveButton) return;
    if (isCompressingLogo || isCompressingOgImage || Array.from(siteAssetInputFields).some((input) => input.disabled)) {
      siteAssetsSaveButton.textContent = "Wait for image processing...";
      window.setTimeout(() => { siteAssetsSaveButton.textContent = "Save site assets"; }, 1500);
      return;
    }

    const originalLabel = siteAssetsSaveButton.textContent;
    siteAssetsSaveButton.disabled = true;
    siteAssetsSaveButton.classList.add("is-loading");
    siteAssetsSaveButton.setAttribute("aria-busy", "true");
    siteAssetsSaveButton.textContent = "Saving...";
    try {
      const tasks = [];
      if (selectedLogo?.dataUrl) { tasks.push(window.DeliveryApp.data.savePreferenceLogo(selectedLogo)); }
      else if (logoShouldClear) { tasks.push(window.DeliveryApp.data.clearPreferenceLogo()); }
      if (selectedOgImage?.dataUrl) { tasks.push(window.DeliveryApp.data.savePreferenceOgImage(selectedOgImage.dataUrl)); }
      else if (ogImageShouldClear) { tasks.push(window.DeliveryApp.data.clearPreferenceOgImage()); }
      siteAssetKeys.forEach((key) => {
        if (!Object.prototype.hasOwnProperty.call(selectedSiteAssets, key)) return;
        const pending = selectedSiteAssets[key];
        tasks.push(pending?.dataUrl
          ? window.DeliveryApp.data.saveSiteAsset(key, pending.dataUrl)
          : window.DeliveryApp.data.clearSiteAsset(key));
      });
      await Promise.all(tasks);

      const [preferences, ogImage, assets] = await Promise.all([
        window.DeliveryApp.data.loadPreferences(),
        window.DeliveryApp.data.loadPreferenceOgImage().catch(() => ""),
        window.DeliveryApp.data.loadSiteAssets()
      ]);
      mergeFreshPreferences(preferences || {});
      hasSavedLogo = Boolean(preferences?.logo);
      savedOgImageDataUrl = String(ogImage || "");
      savedSiteAssets = assets || {};
      selectedLogo = null;
      logoShouldClear = false;
      selectedOgImage = null;
      ogImageShouldClear = false;
      Object.keys(selectedSiteAssets).forEach((key) => delete selectedSiteAssets[key]);
      if (logoField) logoField.value = "";
      if (ogImageField) ogImageField.value = "";
      siteAssetInputFields.forEach((input) => { input.value = ""; });
      updateLogoField();
      updateOgImageField();
      updateAllSiteAssetCards();
      window.DeliveryApp.applySiteAssets?.(savedSiteAssets);
      siteAssetsSaveButton.textContent = "Saved";
      window.setTimeout(() => {
        siteAssetsSaveButton.textContent = originalLabel;
        siteAssetsSaveButton.disabled = false;
        siteAssetsSaveButton.classList.remove("is-loading");
        siteAssetsSaveButton.removeAttribute("aria-busy");
      }, 1200);
    } catch (error) {
      console.error("Site assets could not be saved:", error);
      siteAssetsSaveButton.textContent = "Try again";
      siteAssetsSaveButton.disabled = false;
      siteAssetsSaveButton.classList.remove("is-loading");
      siteAssetsSaveButton.removeAttribute("aria-busy");
    }
  };

  siteAssetsSaveButton?.addEventListener("click", () => {
    if (isCompressingLogo || isCompressingOgImage || Array.from(siteAssetInputFields).some((input) => input.disabled)) {
      siteAssetsSaveButton.textContent = "Wait for image processing...";
      window.setTimeout(() => { siteAssetsSaveButton.textContent = "Save site assets"; }, 1500);
      return;
    }
    openSaveConfirmation("assets");
  });
  savePreferencesModal?.addEventListener("click", (event) => {
    if (event.target.closest("[data-save-preferences-close]")) closeSavePreferencesModal();
  });
  discardPreferencesButton?.addEventListener("click", () => {
    if (pendingSaveType === "assets") {
      if (logoField) logoField.value = "";
      selectedLogo = null;
      logoShouldClear = false;
      hasSavedLogo = Boolean(savedPreferences.logo);
      if (ogImageField) ogImageField.value = "";
      selectedOgImage = null;
      ogImageShouldClear = false;
      Object.keys(selectedSiteAssets).forEach((key) => delete selectedSiteAssets[key]);
      siteAssetInputFields.forEach((input) => { input.value = ""; });
      updateLogoField();
      updateOgImageField();
      updateAllSiteAssetCards();
    } else {
      applyPreferences(savedPreferences);
      applyPrivateSettings(savedPrivateSettings);
    }
    closeSavePreferencesModal();
  });
  confirmPreferencesSaveButton?.addEventListener("click", async () => {
    const type = pendingSaveType;
    closeSavePreferencesModal();
    if (type === "assets") await saveSiteAssets();
    else await savePreferences();
  });

  const closeLogoutModal = () => {
    logoutModal?.classList.remove("is-open");
    logoutModal?.setAttribute("aria-hidden", "true");
    lastFocusedElement?.focus?.();
  };

  const openLogoutModal = () => {
    setSidebarOpen(false);
    lastFocusedElement = document.activeElement;
    logoutModal?.classList.add("is-open");
    logoutModal?.setAttribute("aria-hidden", "false");
    confirmLogoutButton?.focus();
  };

  signOutButton?.addEventListener("click", openLogoutModal);
  logoutModal?.addEventListener("click", (event) => {
    if (event.target.closest("[data-logout-close]")) closeLogoutModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && logoutModal?.classList.contains("is-open")) closeLogoutModal();
    if (event.key === "Escape" && savePreferencesModal?.classList.contains("is-open")) closeSavePreferencesModal();
    if (event.key === "Escape" && discardCreatedTabModal?.classList.contains("is-open")) closeDiscardCreatedTabModal();
    if (event.key === "Escape" && leaveDashboardModal?.classList.contains("is-open")) closeLeaveDashboardModal();
    if (event.key === "Escape" && goHomeModal?.classList.contains("is-open")) closeGoHomeModal();
  });

  confirmLogoutButton?.addEventListener("click", async () => {
    signOutButton.disabled = true;
    confirmLogoutButton.disabled = true;
    try {
      await window.DeliveryApp.data.signOut();
      window.location.replace("../access/");
    } catch {
      signOutButton.disabled = false;
      confirmLogoutButton.disabled = false;
    }
  });

  const resetPasswordFormState = ({ clearMessage = true } = {}) => {
    passwordForm?.reset();
    if (confirmPasswordButton) {
      confirmPasswordButton.disabled = false;
      confirmPasswordButton.classList.remove("is-loading");
      confirmPasswordButton.removeAttribute("aria-busy");
      confirmPasswordButton.textContent = "Update password";
    }
    if (clearMessage && advancedSettingsMessage) {
      advancedSettingsMessage.textContent = "";
      advancedSettingsMessage.classList.remove("is-success");
    }
    passwordToggles.forEach((toggle) => {
      const field = document.getElementById(toggle.dataset.passwordToggle);
      if (!field || !passwordForm?.contains(field)) return;
      field.type = "password";
      toggle.classList.remove("is-visible");
      toggle.setAttribute("aria-label", `Show ${field.getAttribute("aria-label")?.toLowerCase() || "password"}`);
    });
  };


  passwordToggles.forEach((toggle) => {
    toggle.addEventListener("click", () => {
      const field = document.getElementById(toggle.dataset.passwordToggle);
      if (!field) return;
      field.removeAttribute("readonly");
      const isHidden = field.type === "password";
      field.type = isHidden ? "text" : "password";
      toggle.classList.toggle("is-visible", isHidden);
      toggle.setAttribute("aria-label", `${isHidden ? "Hide" : "Show"} ${field.getAttribute("aria-label")?.toLowerCase() || "password"}`);
    });
  });

  const setAdvancedSettingsTab = (tabName = "password") => {
    advancedSettingsTabs.forEach((tab) => {
      const isActive = tab.dataset.advancedTab === tabName;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
      tab.tabIndex = isActive ? 0 : -1;
    });
    advancedSettingsPanels.forEach((panel) => {
      panel.hidden = panel.id !== (tabName === "smtp" ? "smtpSetupPanel" : "advancedPasswordPanel");
    });
    if (tabName === "smtp") {
      updateSmtpDefaultEmailOptions();
      void loadSmtpSettingsOnDemand();
    }
  };

  advancedSettingsTabs.forEach((tab) => {
    tab.addEventListener("click", () => setAdvancedSettingsTab(tab.dataset.advancedTab));
  });

  smtpFromEmailModeField?.addEventListener("change", () => {
    setSmtpFromEmailMode(smtpFromEmailModeField.value);
    if (smtpFromEmailModeField.value === "custom") smtpFromEmailCustomField?.focus();
  });
  document.querySelectorAll("[data-smtp-use-default]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.smtpUseDefault !== "from" || !smtpFromEmailModeField) return;
      smtpFromEmailModeField.value = "default";
      setSmtpFromEmailMode("default");
      smtpFromEmailModeField.focus();
    });
  });
  smtpSaveButton?.addEventListener("click", () => {
    void saveSmtpSettings();
  });

  const displayTranslatorSettingsPage = (shouldLoad = true) => {
    translatorSettingsPageOpen = true;
    advancedSettingsPageOpen = false;
    if (dashboardTitle) dashboardTitle.textContent = "Translator";
    if (systemAccessTabs) systemAccessTabs.hidden = true;
    if (preferencesPanel) preferencesPanel.hidden = true;
    if (siteAssetsPanel) siteAssetsPanel.hidden = true;
    if (advancedPanel) advancedPanel.hidden = true;
    if (languagesPanel) languagesPanel.hidden = false;
    if (shouldLoad) void loadTranslatorSettingsOnDemand();
  };

  openTranslatorSettingsButton?.addEventListener("click", () => {
    const systemAccessNavTab = Array.from(sidebarNav?.querySelectorAll('[role="tab"]') || [])
      .find((item) => item.dataset.tabName === "System Access");
    if (!systemAccessNavTab) return;
    activateDashboardTab(systemAccessNavTab, true, false);
    displayTranslatorSettingsPage(true);
    saveDashboardTab({ type: "translator", tabName: "System Access" });
    if (window.history.state?.dashboardTranslator !== true) {
      window.history.pushState({ dashboardTab: "System Access", dashboardTranslator: true, dashboardSystemAccessTab: "preferences" }, "", window.location.href);
    }
    setSidebarOpen(false);
  });

  openAdvancedSettingsButton?.addEventListener("click", () => {
    const systemAccessNavTab = Array.from(sidebarNav?.querySelectorAll('[role="tab"]') || [])
      .find((item) => item.dataset.tabName === "System Access");
    if (!systemAccessNavTab) return;
    activateDashboardTab(systemAccessNavTab, true, false);
    translatorSettingsPageOpen = false;
    advancedSettingsPageOpen = true;
    if (languagesPanel) languagesPanel.hidden = true;
    if (systemAccessTabs) systemAccessTabs.hidden = true;
    if (preferencesPanel) preferencesPanel.hidden = true;
    if (siteAssetsPanel) siteAssetsPanel.hidden = true;
    if (advancedPanel) advancedPanel.hidden = false;
    setAdvancedSettingsTab("password");
    saveDashboardTab({ type: "advanced", tabName: "System Access" });
    if (window.history.state?.dashboardAdvanced !== true) {
      window.history.pushState({ dashboardTab: "System Access", dashboardAdvanced: true, dashboardSystemAccessTab: activeSystemAccessTab }, "", window.location.href);
    }
    setSidebarOpen(false);
  });
  passwordForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentPasswordField.value) return;
    const newPassword = newPasswordField.value;
    if (newPassword !== confirmPasswordField.value) {
      advancedSettingsMessage.textContent = "Passwords do not match.";
      return;
    }
    confirmPasswordButton.disabled = true;
    confirmPasswordButton.classList.add("is-loading");
    confirmPasswordButton.setAttribute("aria-busy", "true");
    confirmPasswordButton.textContent = "Updating...";
    advancedSettingsMessage.classList.remove("is-success");
    advancedSettingsMessage.textContent = "Updating password...";
    try {
      await window.DeliveryApp.data.updateUserPassword(currentPasswordField.value, newPassword);
      advancedSettingsMessage.classList.add("is-success");
      advancedSettingsMessage.textContent = "Password updated successfully.";
      resetPasswordFormState({ clearMessage: false });
    } catch (error) {
      advancedSettingsMessage.textContent = error.code === "auth/requires-recent-login"
        ? "Please sign in again before changing your password."
        : (error.message || "Unable to update password.");
    } finally {
      confirmPasswordButton.disabled = false;
      confirmPasswordButton.classList.remove("is-loading");
      confirmPasswordButton.removeAttribute("aria-busy");
      confirmPasswordButton.textContent = "Update password";
    }
  });

  const setSidebarOpen = (open) => {
    dashboardPage?.classList.toggle("sidebar-open", open);
    menuToggle?.setAttribute("aria-expanded", String(open));
    menuToggle?.setAttribute("aria-label", open ? "Close dashboard menu" : "Open dashboard menu");
  };

  const sidebarFooterBackButton = document.getElementById("dashboardSidebarFooterBack");
  let lastGoHomeFocus = null;
  const closeGoHomeModal = () => {
    goHomeModal?.classList.remove("is-open");
    goHomeModal?.setAttribute("aria-hidden", "true");
    lastGoHomeFocus?.focus?.();
  };
  const openGoHomeModal = () => {
    lastGoHomeFocus = document.activeElement;
    setSidebarOpen(false);
    goHomeModal?.classList.add("is-open");
    goHomeModal?.setAttribute("aria-hidden", "false");
    confirmGoHomeButton?.focus();
  };
  sidebarFooterBackButton?.addEventListener("click", openGoHomeModal);
  goHomeModal?.addEventListener("click", (event) => {
    if (event.target.closest("[data-go-home-close]")) closeGoHomeModal();
  });
  confirmGoHomeButton?.addEventListener("click", () => {
    window.location.href = "../";
  });

  menuToggle?.addEventListener("click", () => {
    setSidebarOpen(!dashboardPage?.classList.contains("sidebar-open"));
  });
  sidebarBackdrop?.addEventListener("click", () => setSidebarOpen(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setSidebarOpen(false);
    if (event.key === "Escape" && shipmentSelectionActionModal?.classList.contains("is-open")) closeShipmentSelectionActionModal();
  });

  const saveDashboardTab = (state) => {
    try {
      window.localStorage.setItem(dashboardTabStorageKey, JSON.stringify(state));
    } catch {}
  };

  const dataTabs = {
    Dashboard: {
      panel: dashboardPanel,
      list: dashboardCardList,
      skeletonClass: "dashboard-shipment-card",
      emptyMessage: "No shipments found.",
      load: (options) => window.DeliveryApp.data.loadDashboardShipments(options),
      edit: (shipment) => void openShipmentEditor(shipment.id),
      card: (shipment) => {
        const address = shipment.destination?.address || shipment.receiver?.address || "";
        const addressParts = String(address).split(",").map((part) => part.trim()).filter(Boolean);
        const city = addressParts[1] || "";
        const state = addressParts[2]
          ? addressParts[2].replace(/\s+\d{5}(?:-\d{4})?\s*$/, "").trim()
          : "";
        const destination = [city, state].filter(Boolean).join(", ");
        return {
          className: "dashboard-shipment-card",
          shipmentId: shipment.pendingSyncStage === "creating" || String(shipment.id || "").startsWith("pending-") || String(shipment.id || "").startsWith("saving-")
            ? "Shipment" : (shipment.id || "Shipment"),
          title: shipment.status || "No status",
          body: [shipment.receiver?.name, destination].filter(Boolean).join(" · ") || "Shipment record",
          // Keep local-sync details in the dashboard's compact status control,
          // not on each shipment card.
          meta: ""
        };
      }
    },
    Testimonials: {
      panel: testimonialsPanel,
      list: testimonialsCardList,
      skeletonClass: "dashboard-testimonial-card",
      emptyMessage: "No testimonials found.",
      load: (options) => window.DeliveryApp.data.loadTestimonials(options),
      edit: (testimonial) => void openTestimonialEditor(testimonial.id),
      card: (testimonial) => ({
        className: "dashboard-testimonial-card",
        title: [testimonial.name || "Testimonial", testimonial.company].filter(Boolean).join(" · "),
        body: testimonial.quote || "No testimonial content.",
        // Keep local-sync details in the dashboard's compact status control,
        // not on each testimonial card.
        meta: ""
      })
    },
    Archives: {
      panel: archivesPanel,
      list: archivesCardList,
      skeletonClass: "dashboard-archive-card",
      emptyMessage: "No archives in record.",
      load: (options) => window.DeliveryApp.data.loadArchives(options),
      card: (archive) => {
        const dateValue = archive.updatedAt || archive.createdAt;
        const date = dateValue?.toDate instanceof Function
          ? dateValue.toDate()
          : (dateValue?.seconds ? new Date(dateValue.seconds * 1000) : new Date(dateValue));
        const dateLabel = Number.isNaN(date.getTime())
          ? "No date"
          : new Intl.DateTimeFormat(undefined, date.getFullYear() === new Date().getFullYear()
            ? { weekday: "long", month: "short", day: "numeric" }
            : { month: "short", day: "numeric", year: "numeric" }
          ).format(date);
        return {
          className: "dashboard-archive-card",
          title: [archive.name || archive.id || "Archive", archive.type || "Archive"].join(" · "),
          body: `Archived · ${dateLabel}`,
          meta: ""
        };
      }
    }
  };

  const dataTabPages = new Map();
  const inFlightPreviews = new Map();
  const reloadAfterDataLoad = new Set();

  const renderInFlightPreview = (tabName, record) => {
    const page = dataTabPages.get(tabName) || { records: [], cursor: null, hasMore: false };
    const records = [record, ...(page.records || []).filter((item) => String(item.id) !== String(record.id))];
    dataTabPages.set(tabName, { ...page, records });
    const config = dataTabs[tabName];
    if (config) renderDataCards(tabName, records, config.emptyMessage, page.hasMore);
  };

  const removeInFlightPreview = (previewId) => {
    const previewKey = String(previewId);
    const preview = inFlightPreviews.get(previewKey);
    inFlightPreviews.delete(previewKey);
    if (!preview) return;
    const page = dataTabPages.get(preview.tabName);
    if (!page) return;

    // If an edit fails, restore the original card in place rather than
    // accidentally deleting the existing record with the same ID as preview.
    const recordsBeforeRestore = page.records || [];
    let records;
    if (preview.previousRecord) {
      const originalId = String(preview.previousRecord.id);
      const restoreIndex = recordsBeforeRestore.findIndex((record) =>
        String(record.id) === previewKey || String(record.id) === originalId
      );
      records = recordsBeforeRestore.filter((record) =>
        String(record.id) !== previewKey && String(record.id) !== originalId
      );
      records.splice(restoreIndex < 0 ? 0 : Math.min(restoreIndex, records.length), 0, preview.previousRecord);
    } else {
      records = recordsBeforeRestore.filter((record) => String(record.id) !== previewKey);
    }

    dataTabPages.set(preview.tabName, { ...page, records });
    const config = dataTabs[preview.tabName];
    if (config) renderDataCards(preview.tabName, records, config.emptyMessage, page.hasMore);
  };

  const commitInFlightPreview = (previewId, saved, shouldHighlight = false) => {
    const previewKey = String(previewId);
    const preview = inFlightPreviews.get(previewKey);
    inFlightPreviews.delete(previewKey);
    if (!preview) return;

    const page = dataTabPages.get(preview.tabName) || { records: [], cursor: null, hasMore: false };
    const savedId = String(saved?.id || preview.record.id || previewKey);
    const record = {
      ...preview.record,
      id: savedId,
      updatedAt: new Date(),
      ...(preview.previousRecord?.createdAt ? { createdAt: preview.previousRecord.createdAt } : {})
    };
    if (saved?.pendingSync) {
      record.pendingSync = true;
      record.pendingSyncStage = preview.record.pendingSyncStage || (preview.previousRecord ? "updating" : "creating");
    } else {
      delete record.pendingSync;
      delete record.pendingSyncStage;
    }

    // Keep the optimistic card in the list after save. Removing it first caused
    // an empty-state flash while the background server refresh was still running.
    const records = [record, ...(page.records || []).filter((item) =>
      String(item.id) !== previewKey && String(item.id) !== savedId
    )];
    dataTabPages.set(preview.tabName, { ...page, records });
    if (shouldHighlight) {
      const key = dataCardSelectionKey(preview.tabName, { id: savedId });
      const duration = 1800;
      const previousTimer = recentlySavedDataCardTimers.get(key);
      if (previousTimer) window.clearTimeout(previousTimer);
      recentlySavedDataCards.set(key, Date.now() + duration);
      recentlySavedDataCardTimers.set(key, window.setTimeout(() => {
        document.querySelectorAll(".dashboard-data-card[data-selection-key]").forEach((card) => {
          if (card.dataset.selectionKey === key) card.classList.remove("is-recently-saved");
        });
        recentlySavedDataCards.delete(key);
        recentlySavedDataCardTimers.delete(key);
      }, duration));
    }
    const config = dataTabs[preview.tabName];
    if (config) renderDataCards(preview.tabName, records, config.emptyMessage, page.hasMore);
  };

  const refreshOfflineSyncStatus = async () => {
    if (!dashboardOfflineSyncStatus) return;
    const getStatus = window.DeliveryApp?.data?.getOfflineQueueStatus;
    let status = { count: 0, failed: 0, syncing: false, online: navigator.onLine !== false };
    if (typeof getStatus === "function") {
      try { status = { ...status, ...(await getStatus()) }; } catch {}
    }

    // The header indicator communicates connection state. This build writes
    // application records directly to the server and does not queue offline edits.
    const online = status.online !== false && navigator.onLine !== false;
    dashboardOfflineSyncStatus.dataset.state = online ? "online" : "offline";
    dashboardOfflineSyncStatus.setAttribute("aria-label", `Connection status: ${online ? "online" : "offline"}`);
    const pendingCount = Number(status.count) || 0;
    dashboardOfflineSyncStatus.title = online
      ? "Online. Changes are saved directly to the server."
      : "Offline. Reconnect to create, edit, or save records.";
  };

  dashboardOfflineSyncStatus?.addEventListener("click", () => {
    const retry = window.DeliveryApp?.data?.retryOfflineQueue;
    if (typeof retry === "function" && navigator.onLine !== false) void retry();
  });
  const forwardedOfflineEventNames = new Set([
    "movara:offline-queue-change", "movara:offline-sync-start", "movara:offline-sync-item",
    "movara:offline-sync-error", "movara:offline-sync-complete"
  ]);
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin || event.source !== shipmentMapFrame?.contentWindow) return;
    const payload = event.data;
    if (payload?.type === "movara-dashboard-map-back") {
      // Route the map's own Back control through the parent history stack so
      // it behaves exactly like the device/browser Back button.
      if (shipmentMapOpen && window.history.state?.dashboardShipmentMap === true) {
        window.history.back();
      } else {
        closeShipmentMapView({ restoreEditor: true });
      }
      return;
    }
    if (payload?.type !== "movara:offline-event" || !forwardedOfflineEventNames.has(payload.name)) return;
    window.dispatchEvent(new CustomEvent(payload.name, { detail: payload.detail || {} }));
  });
  window.addEventListener("online", () => { void refreshOfflineSyncStatus(); });
  window.addEventListener("offline", () => { void refreshOfflineSyncStatus(); });
  window.addEventListener("movara:offline-queue-change", () => {
    void refreshOfflineSyncStatus();
    // Location/status writes made inside the embedded map share the outbox.
    // Refresh the cached shipment list so the dashboard reflects queued values.
    if (shipmentMapOpen) void loadDataTab("Dashboard", false, null, false);
  });
  window.addEventListener("movara:offline-sync-start", () => { void refreshOfflineSyncStatus(); });
  window.addEventListener("movara:offline-sync-item", (event) => {
    const operation = pendingDashboardUndo;
    if (!operation || operation.queueId !== event.detail?.queueId) return;
    if (Array.isArray(event.detail?.result)) operation.contacts = event.detail.result;
  });
  window.addEventListener("movara:offline-sync-error", (event) => {
    const message = event.detail?.failed
      ? "Some changes could not sync. Check your connection."
      : "Changes are waiting to sync.";
    showDashboardNotice(message, 4200);
  });
  window.addEventListener("movara:offline-sync-complete", () => {
    void refreshOfflineSyncStatus();
    if (navigator.onLine === false || !dashboardAuthenticated) return;
    for (const tabName of dataTabPages.keys()) void loadDataTab(tabName, false, null, false);
  });
  void refreshOfflineSyncStatus();

  const updateLocalDataTab = (tabName, transformRecords) => {
    const page = dataTabPages.get(tabName);
    const config = dataTabs[tabName];
    if (!page || !config) return;
    const records = transformRecords(page.records);
    dataTabPages.set(tabName, { ...page, records });
    renderDataCards(tabName, records, config.emptyMessage, page.hasMore);
  };

  const removeLocalRecords = (tabName, records) => {
    const ids = new Set(records.map(({ record }) => String(record.id)));
    updateLocalDataTab(tabName, (currentRecords) => currentRecords.filter((record) => !ids.has(String(record.id))));
  };

  const addLocalRecords = (tabName, records) => {
    updateLocalDataTab(tabName, (currentRecords) => {
      const existingIds = new Set(records.map((record) => String(record.id)));
      return [...records, ...currentRecords.filter((record) => !existingIds.has(String(record.id)))];
    });
  };

  const updateLocalDataAfterAction = (actionName, records) => {
    const now = new Date();
    if (actionName === "archive") {
      records.forEach(({ tabName }) => removeLocalRecords(tabName, records.filter((entry) => entry.tabName === tabName)));
      addLocalRecords("Archives", records.map(({ tabName, record }) => ({
        ...record,
        id: String(record.id),
        type: String(record.type || (tabName === "Dashboard" ? "shipment" : "testimonial")),
        archivedAt: now,
        updatedAt: now
      })));
      return;
    }

    if (actionName === "unarchive") {
      removeLocalRecords("Archives", records);
      records.forEach(({ record }) => {
        const { archivedAt, ...restoredRecord } = record;
        const tabName = String(record.type || "").toLowerCase() === "shipment" ? "Dashboard" : "Testimonials";
        addLocalRecords(tabName, [{ ...restoredRecord, updatedAt: now }]);
      });
      return;
    }

    if (actionName === "deleteArchive") {
      removeLocalRecords("Archives", records);
      return;
    }

    records.forEach(({ tabName }) => removeLocalRecords(tabName, records.filter((entry) => entry.tabName === tabName)));
  };

  const updateLocalDataAfterUndo = (operation) => {
    const now = new Date();
    if (operation.actionName === "unarchive") {
      operation.records.forEach(({ record }) => {
        const tabName = String(record.type || "").toLowerCase() === "shipment" ? "Dashboard" : "Testimonials";
        removeLocalRecords(tabName, [{ record }]);
      });
      addLocalRecords("Archives", operation.records.map(({ record }) => ({ ...record, updatedAt: now })));
      return;
    }

    if (operation.actionName === "deleteArchive") {
      addLocalRecords("Archives", operation.records.map(({ record }) => ({ ...record, updatedAt: now })));
      return;
    }

    if (operation.actionName === "archive") removeLocalRecords("Archives", operation.records);
    operation.records.forEach(({ tabName, record }) => {
      const { archivedAt, ...restoredRecord } = record;
      addLocalRecords(tabName, [{ ...restoredRecord, updatedAt: now }]);
    });
  };

  const setLocalDataActionOverride = (owner, tabName, record, mode, overrideRecord = record) => {
    const id = String(record?.id || "");
    if (!id) return;
    let bucket = localDataActionOverrides.get(tabName);
    if (!bucket) {
      bucket = new Map();
      localDataActionOverrides.set(tabName, bucket);
    }
    const override = { owner, mode, record: overrideRecord, committedRevision: null };
    bucket.set(id, override);
    owner.localOverrides ||= [];
    owner.localOverrides.push({ tabName, id, override });
  };

  const registerLocalDataActionOverrides = (actionName, records, owner) => {
    const now = new Date();
    records.forEach(({ tabName, record }) => {
      const id = String(record.id);
      if (actionName === "archive") {
        const type = String(record.type || (tabName === "Dashboard" ? "shipment" : "testimonial")).toLowerCase();
        const archiveRecord = { ...record, id, type, archivedAt: now, updatedAt: now };
        setLocalDataActionOverride(owner, tabName, record, "remove");
        setLocalDataActionOverride(owner, "Archives", record, "upsert", archiveRecord);
      } else if (actionName === "unarchive") {
        const type = String(record.type || (record.sourceCollection === "testimonials" ? "testimonial" : "shipment")).toLowerCase();
        const targetTab = type === "testimonial" ? "Testimonials" : "Dashboard";
        const { archivedAt, ...restoredRecord } = record;
        setLocalDataActionOverride(owner, "Archives", record, "remove");
        setLocalDataActionOverride(owner, targetTab, record, "upsert", { ...restoredRecord, updatedAt: now });
      } else if (actionName === "deleteArchive") {
        setLocalDataActionOverride(owner, "Archives", record, "remove");
      } else {
        setLocalDataActionOverride(owner, tabName, record, "remove");
      }
    });
  };

  const markLocalDataActionCommitted = (owner) => {
    const committedRevision = ++localDataActionRevision;
    (owner?.localOverrides || []).forEach(({ tabName, id, override }) => {
      const bucket = localDataActionOverrides.get(tabName);
      if (bucket?.get(id) === override) override.committedRevision = committedRevision;
    });
  };

  const clearLocalDataActionOverrides = (owner) => {
    (owner?.localOverrides || []).forEach(({ tabName, id, override }) => {
      const bucket = localDataActionOverrides.get(tabName);
      if (bucket?.get(id) !== override) return;
      bucket.delete(id);
      if (!bucket.size) localDataActionOverrides.delete(tabName);
    });
  };

  const applyLocalDataActionOverrides = (tabName, sourceRecords, requestRevision, reconcileCommitted = false) => {
    const bucket = localDataActionOverrides.get(tabName);
    if (!bucket?.size) return sourceRecords;
    let records = [...sourceRecords];
    for (const [id, override] of bucket) {
      // Only a request that began after the successful write can replace the
      // optimistic view. Older responses must not bring an archived card back.
      if (reconcileCommitted && override.committedRevision !== null && requestRevision >= override.committedRevision) {
        bucket.delete(id);
        continue;
      }
      if (override.mode === "remove") {
        records = records.filter((record) => String(record.id) !== id);
      } else if (override.mode === "upsert") {
        records = [override.record, ...records.filter((record) => String(record.id) !== id)];
      }
    }
    if (!bucket.size) localDataActionOverrides.delete(tabName);
    return records;
  };

  const registerUndoLocalDataActionOverrides = (operation) => {
    const undoOwner = { localOverrides: [] };
    const now = new Date();
    if (operation.actionName === "archive") {
      operation.records.forEach(({ tabName, record }) => {
        setLocalDataActionOverride(undoOwner, "Archives", record, "remove");
        setLocalDataActionOverride(undoOwner, tabName, record, "upsert", { ...record, updatedAt: now });
      });
    } else if (operation.actionName === "unarchive") {
      operation.records.forEach(({ record }) => {
        const type = String(record.type || (record.sourceCollection === "testimonials" ? "testimonial" : "shipment")).toLowerCase();
        const sourceTab = type === "testimonial" ? "Testimonials" : "Dashboard";
        setLocalDataActionOverride(undoOwner, sourceTab, record, "remove");
        setLocalDataActionOverride(undoOwner, "Archives", record, "upsert", { ...record, updatedAt: now });
      });
    } else if (operation.actionName === "deleteArchive") {
      operation.records.forEach(({ record }) => setLocalDataActionOverride(undoOwner, "Archives", record, "upsert", { ...record, updatedAt: now }));
    } else {
      operation.records.forEach(({ tabName, record }) => setLocalDataActionOverride(undoOwner, tabName, record, "upsert", { ...record, updatedAt: now }));
    }
    markLocalDataActionCommitted(undoOwner);
  };

  const refreshLoadedActionTabs = (tabNames) => {
    tabNames.forEach((tabName) => {
      if (dataTabPages.has(tabName)) void loadDataTab(tabName, false, null, false);
    });
  };

  const describeActionRecords = (records) => {
    const types = new Set(records.map(({ tabName, record }) => {
      if (tabName === "Dashboard") return "shipment";
      if (tabName === "Testimonials") return "testimonial";
      return String(record.type || "record").toLowerCase();
    }));
    if (types.size !== 1) return `${records.length} ${records.length === 1 ? "record" : "records"}`;
    const type = [...types][0];
    const label = type === "shipment" ? "shipment" : type === "testimonial" ? "testimonial" : "record";
    return `${records.length} ${label}${records.length === 1 ? "" : "s"}`;
  };

  clearSelectedCardsButton?.addEventListener("click", clearDataCardSelection);
  selectAllCardsButton?.addEventListener("click", () => {
    const records = getVisibleSelectableRecords();
    const areAllSelected = records.length > 0 && records.every(({ tabName, record }) => selectedDataCards.has(dataCardSelectionKey(tabName, record)));
    records.forEach(({ tabName, record }) => {
      const key = dataCardSelectionKey(tabName, record);
      if (areAllSelected) selectedDataCards.delete(key);
      else selectedDataCards.set(key, { tabName, record });
    });
    updateDataCardSelectionUI();
  });
  const runSelectedDataAction = async (actionName) => {
    const records = [...selectedDataCards.values()];
    if (!records.length) return;
    const actionButton = actionName === "archive" || actionName === "unarchive" ? archiveSelectedCardsButton : deleteSelectedCardsButton;
    const recordDescription = describeActionRecords(records);
    actionButton.disabled = true;
    archiveSelectedCardsButton.disabled = true;
    deleteSelectedCardsButton.disabled = true;
    // Match the action-snackbar behavior: once an action starts, the
    // selection state ends and its snackbar slides away immediately.
    clearDataCardSelection();
    const operation = {
      actionName,
      records,
      contacts: [],
      commit: null,
      message: `${actionName === "archive" ? "Archiving" : actionName === "unarchive" ? "Restoring" : "Deleting"} ${recordDescription}…`
    };
    operation.affectedTabs = new Set(records.flatMap(({ tabName, record }) => {
      if (actionName === "archive") return [tabName, "Archives"];
      if (actionName === "unarchive") {
        const type = String(record.type || (record.sourceCollection === "testimonials" ? "testimonial" : "shipment")).toLowerCase();
        return ["Archives", type === "testimonial" ? "Testimonials" : "Dashboard"];
      }
      return [tabName];
    }));
    try {
      if (actionName === "archive") {
        operation.commit = window.DeliveryApp.data.archiveDashboardRecords(records);
      } else if (actionName === "delete") {
        operation.commit = window.DeliveryApp.data.deleteDashboardRecords(records);
      } else if (actionName === "unarchive") {
        operation.commit = window.DeliveryApp.data.unarchiveDashboardRecords(records);
      } else {
        operation.commit = window.DeliveryApp.data.deleteArchivedDashboardRecords(records);
      }
      // Remove the selected card from its current list immediately. The same
      // undo snackbar/countdown is used for shipments and testimonials, and
      // for restore/delete actions from the Archives page.
      registerLocalDataActionOverrides(actionName, records, operation);
      updateLocalDataAfterAction(actionName, records);
      showDashboardUndo(operation);

      const commitResult = await operation.commit;
      if (Array.isArray(commitResult)) operation.contacts = commitResult;
      else if (commitResult?.queued) {
        operation.queued = true;
        operation.queueId = commitResult.queueId;
        operation.contacts = Array.isArray(commitResult.contacts) ? commitResult.contacts : [];
      }
      operation.commitSettled = true;
      markLocalDataActionCommitted(operation);
      if (operation.countdownFinished) finishDashboardUndoNotice(operation);
      if (actionName === "deleteArchive") showDashboardNotice(`${recordDescription} deleted from Archives.`);
    } catch (error) {
      if (error?.code === "archive_cleanup_pending" && actionName === "archive") {
        // The server has a complete archive snapshot and has hidden the source;
        // keep the optimistic UI state rather than briefly resurrecting it.
        operation.commitSettled = true;
        markLocalDataActionCommitted(operation);
        if (operation.countdownFinished) finishDashboardUndoNotice(operation);
      } else {
        clearLocalDataActionOverrides(operation);
        updateLocalDataAfterUndo(operation);
        refreshLoadedActionTabs(operation.affectedTabs || new Set());
      }
      if (pendingDashboardUndo === operation || visibleDashboardUndoOperation === operation) hideDashboardUndo();
      showDashboardNotice(error?.message || `Could not ${actionName} ${recordDescription}.`, 3200);
    } finally {
      actionButton.disabled = false;
      archiveSelectedCardsButton.disabled = false;
      deleteSelectedCardsButton.disabled = false;
    }
  };
  archiveSelectedCardsButton?.addEventListener("click", () => {
    const action = [...selectedDataCards.values()].every(({ tabName }) => tabName === "Archives") ? "unarchive" : "archive";
    void runSelectedDataAction(action);
  });
  deleteSelectedCardsButton?.addEventListener("click", () => {
    const action = [...selectedDataCards.values()].every(({ tabName }) => tabName === "Archives") ? "deleteArchive" : "delete";
    void runSelectedDataAction(action);
  });

  const hasShipmentMessageBeenSent = (record) => Boolean(record?.messageSent || record?.messageSentAt);
  const getShipmentMessageButtonLabel = (record) => hasShipmentMessageBeenSent(record) ? "Message again" : "Message";

  const openShipmentSelectionActionModal = (record) => {
    if (!record?.id || !shipmentSelectionActionModal) return;
    shipmentSelectionActionRecord = record;
    if (shipmentSelectionMessageButton) shipmentSelectionMessageButton.textContent = getShipmentMessageButtonLabel(record);
    if (shipmentSelectionStatusButton) shipmentSelectionStatusButton.textContent = "Status Update";
    lastShipmentSelectionActionModalFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (shipmentSelectionActionModalId) shipmentSelectionActionModalId.textContent = String(record.id);
    shipmentSelectionActionModal.classList.add("is-open");
    shipmentSelectionActionModal.setAttribute("aria-hidden", "false");
    window.requestAnimationFrame(() => shipmentSelectionMessageButton?.focus());
  };

  const closeShipmentSelectionActionModal = () => {
    if (!shipmentSelectionActionModal) return;
    shipmentSelectionActionModal.classList.remove("is-open");
    shipmentSelectionActionModal.setAttribute("aria-hidden", "true");
    shipmentSelectionActionRecord = null;
    lastShipmentSelectionActionModalFocus?.focus?.();
    lastShipmentSelectionActionModalFocus = null;
  };

  shipmentTrackingNotifyButton?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const shipment = createdTabView === "Shipment" && editingRecord?.type === "Shipment"
      ? editingRecord
      : null;
    if (!shipment?.id || shipmentTrackingNotifyButton.disabled) return;
    openShipmentSelectionActionModal(shipment);
  });
  shipmentSelectionActionModal?.addEventListener("click", (event) => {
    if (event.target.closest("[data-shipment-selection-action-close]")) closeShipmentSelectionActionModal();
  });
  const sendShipmentEmail = async (shipment, { statusUpdate = false } = {}) => {
    if (!shipment?.id) throw new Error("Select a shipment first.");
    const send = window.DeliveryApp?.data?.sendShipmentNotification;
    if (typeof send !== "function") throw new Error("Shipment notifications are not available yet.");
    return send(shipment.id, statusUpdate ? "status" : "message");
  };

  const runShipmentEmailAction = (button, { statusUpdate = false } = {}) => {
    const shipment = shipmentSelectionActionRecord;
    if (!shipment?.id || !button || button.disabled) return;
    const buttons = [shipmentSelectionMessageButton, shipmentSelectionStatusButton].filter(Boolean);

    // Show immediate feedback and provide a five-second Undo window. The actual
    // request starts only after the window closes, so Undo reliably cancels it.
    closeShipmentSelectionActionModal();
    buttons.forEach((item) => { item.disabled = true; });

    const releaseButtons = () => {
      buttons.forEach((item) => { item.disabled = false; });
      button.textContent = statusUpdate ? "Status Update" : getShipmentMessageButtonLabel(shipment);
    };

    showDashboardEmailUndo(
      statusUpdate ? "Sending status update…" : "Sending message…",
      "Sent",
      async () => {
      try {
        const result = await sendShipmentEmail(shipment, { statusUpdate });
        if (!statusUpdate && result?.success === true && !result?.queued) {
          const messageSentAt = String(result.messageSentAt || new Date().toISOString());
          shipment.messageSent = true;
          shipment.messageSentAt = messageSentAt;
          if (editingRecord?.type === "Shipment" && String(editingRecord.id) === String(shipment.id)) {
            editingRecord = { ...editingRecord, messageSent: true, messageSentAt };
          }
          const page = dataTabPages.get("Dashboard");
          if (page?.records) {
            page.records = page.records.map((record) => String(record.id) === String(shipment.id)
              ? { ...record, messageSent: true, messageSentAt }
              : record);
            dataTabPages.set("Dashboard", page);
          }
        }
        if (result?.queued) showDashboardNotice("Email queued. It will send when connected.", 5000);
      } catch (error) {
        const detail = error?.message || "Connection error. Try again.";
        const message = /email|message not sent/i.test(detail) ? detail : `Email not sent. ${detail}`;
        showDashboardNotice(message, 6500);
      } finally {
        releaseButtons();
      }
      },
      releaseButtons
    );
  };

  shipmentSelectionMessageButton?.addEventListener("click", () => {
    void runShipmentEmailAction(shipmentSelectionMessageButton, { statusUpdate: false });
  });

  shipmentSelectionStatusButton?.addEventListener("click", () => {
    void runShipmentEmailAction(shipmentSelectionStatusButton, { statusUpdate: true });
  });

  const createDataCard = (card, onEdit = null, selection = null) => {
    const element = document.createElement("article");
    element.className = `dashboard-data-card${card.className ? ` ${card.className}` : ""}`;
    const pendingSync = Boolean(selection?.record?.pendingSync);
    const pendingActionInProgress = Boolean(selection?.record?.pendingSyncStage === "creating" || selection?.record?.pendingSyncStage === "updating");
    const pendingCreation = Boolean(pendingSync && (pendingActionInProgress || String(selection?.record?.id || "").startsWith("pending-")));
    if (pendingSync) {
      element.classList.add("is-pending-sync");
      element.dataset.pendingSync = "true";
      // Avoid exposing queue/technical status on the record card itself. The
      // compact dashboard header remains the single place for sync feedback.
      if (pendingCreation) {
        element.setAttribute("aria-disabled", "true");
        element.dataset.pendingCreation = "true";
      }
    }
    // A new record stays disabled until it has a real server ID. Existing
    // records with queued edits remain editable; later edits join the same
    // ordered outbox and are replayed after earlier changes.
    if (!pendingCreation && (onEdit || selection)) {
      element.classList.add("is-editable");
      element.tabIndex = 0;
      element.setAttribute("role", "button");
      element.setAttribute("aria-label", onEdit ? `Edit ${card.title}` : `Select ${card.title}`);
      if (selection) element.dataset.selectionKey = dataCardSelectionKey(selection.tabName, selection.record);
      const requiresLongPressToStartSelection = selection?.tabName === "Archives";
      let pressTimer = null;
      let longPressActive = false;
      let touchPressStarted = false;
      let pressStartPoint = null;
      let pointerGestureMoved = false;
      const cancelPendingLongPress = () => {
        if (pressTimer) window.clearTimeout(pressTimer);
        pressTimer = null;
        touchPressStarted = false;
      };
      const cancelLongPress = () => {
        cancelPendingLongPress();
        pressStartPoint = null;
        pointerGestureMoved = false;
      };
      const startLongPress = (event) => {
        // On the Archive page, selection must always begin with a deliberate
        // hold (mouse, pen, or touch). On ordinary Dashboard tabs, touch uses
        // a hold while a desktop mouse selects on right-click.
        if (!requiresLongPressToStartSelection && event.pointerType !== "touch") return;
        if (event.isPrimary === false || (event.pointerType === "mouse" && event.button !== 0)) return;
        cancelLongPress();
        longPressActive = false;
        longPressActivatedDataCards.delete(element);
        pointerGestureMoved = false;
        touchPressStarted = true;
        pressStartPoint = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
        pressTimer = window.setTimeout(() => {
          if (!touchPressStarted || pointerGestureMoved) return;
          longPressActive = true;
          longPressActivatedDataCards.add(element);
          toggleDataCardSelection(selection.tabName, selection.record);
          pressTimer = null;
        }, 500);
      };
      const trackLongPressMovement = (event) => {
        if (!pressStartPoint || event.pointerId !== pressStartPoint.pointerId) return;
        const dx = event.clientX - pressStartPoint.x;
        const dy = event.clientY - pressStartPoint.y;
        // Once a pointer moves like a scroll/drag, it must never be interpreted
        // as a card click or selection toggle when the browser dispatches the
        // synthetic click at the end of the gesture.
        if (!pointerGestureMoved && ((dx * dx) + (dy * dy) > 100)) {
          pointerGestureMoved = true;
          cancelPendingLongPress();
        }
      };
      const finishPointerGesture = (event) => {
        if (!pressStartPoint || event.pointerId !== pressStartPoint.pointerId) return;
        cancelLongPress();
      };
      element.addEventListener("pointerdown", startLongPress);
      element.addEventListener("pointermove", trackLongPressMovement);
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((eventName) => {
        element.addEventListener(eventName, finishPointerGesture);
      });
      element.addEventListener("contextmenu", (event) => {
        // Desktop selection is intentionally a right-click gesture. The
        // global context-menu guard prevents the browser menu, but this card
        // handler still receives the event and performs the selection.
        event.preventDefault();
        if (longPressActive || requiresLongPressToStartSelection) return;
        if (event.button !== 2) return;
        event.stopPropagation();
        toggleDataCardSelection(selection.tabName, selection.record);
      });
      element.addEventListener("click", (event) => {
        if (longPressActive) {
          longPressActive = false;
          longPressActivatedDataCards.delete(element);
          event.preventDefault();
          event.stopPropagation();
          return;
        }

        // Swipe-generated clicks are filtered in the document capture handler,
        // including when a gesture ends over a different card. A deliberate
        // tap still reaches this handler and can toggle a card in selection mode.
        // A normal desktop left-click opens/edits a card. Selection starts
        // with right-click on desktop, or a deliberate hold on touch devices.
        // Once selection mode is active, a normal click toggles other cards.
        if (selectedDataCards.size) {
          toggleDataCardSelection(selection.tabName, selection.record);
          return;
        }
        // Archive cards are not opened by a tap. The first selection starts
        // only after the hold timer fires; once selection mode is active,
        // normal taps can add or remove other archived records.
        if (requiresLongPressToStartSelection) return;
        if (!onEdit) {
          toggleDataCardSelection(selection.tabName, selection.record);
          return;
        }
        onEdit();
      });
      element.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        if (selectedDataCards.size || !onEdit) toggleDataCardSelection(selection.tabName, selection.record);
        else onEdit();
      });
    }
    const title = document.createElement("h3");
    const body = document.createElement("p");
    if (card.shipmentId) {
      const idText = document.createElement("span");
      const status = document.createElement("span");
      idText.className = "dashboard-shipment-id";
      idText.textContent = card.shipmentId;
      status.className = "dashboard-shipment-status";
      status.textContent = ` · ${card.title}`;
      title.append(idText, status);
    } else {
      title.textContent = card.title;
    }
    body.textContent = card.body;
    element.append(title, body);
    if (card.meta) {
      const meta = document.createElement("p");
      meta.className = "dashboard-data-card-meta";
      meta.textContent = card.meta;
      element.append(meta);
    }
    return element;
  };

  const renderDataCards = (tabName, records, emptyMessage, hasMore) => {
    const config = dataTabs[tabName];
    const list = config?.list;
    if (!list) return;
    list.replaceChildren();
    if (!records.length) {
      const emptyCard = document.createElement("article");
      emptyCard.className = "dashboard-data-card dashboard-empty-state";
      const message = document.createElement("p");
      message.textContent = emptyMessage;
      emptyCard.append(message);
      list.append(emptyCard);
      return;
    }
    list.append(...records.map((record) => createDataCard(
      config.card(record),
      config.edit ? () => config.edit(record) : null,
      { tabName, record }
    )));
    applyDataCardHighlight();
    if (hasMore) {
      const loadMore = document.createElement("button");
      loadMore.className = "dashboard-load-more";
      loadMore.type = "button";
      loadMore.textContent = "Load more";
      loadMore.addEventListener("click", () => void loadDataTab(tabName, true, loadMore));
      list.append(loadMore);
    }
  };

  const renderLoadingSkeletons = (config) => {
    const list = config?.list;
    const panel = config?.panel;
    if (!list || !panel) return;

    // Measure the real card geometry first so the loading cards stay exactly
    // the same height as the cards that will replace them.
    const measurementCard = document.createElement("article");
    measurementCard.className = `dashboard-data-card ${config.skeletonClass || ""}`.trim();
    measurementCard.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:100%;";
    const titleLine = document.createElement("h3");
    titleLine.textContent = "Loading record";
    const contentLine = document.createElement("p");
    contentLine.textContent = "Loading record details";
    measurementCard.append(titleLine, contentLine);
    list.append(measurementCard);
    const cardHeight = Math.max(1, Math.ceil(measurementCard.getBoundingClientRect().height));
    measurementCard.remove();

    // Four placeholders are enough to communicate loading without building
    // a large temporary list or forcing extra work on low-powered devices.
    const cardCount = 4;

    list.style.setProperty("--dashboard-loading-card-height", `${cardHeight}px`);
    list.replaceChildren(...Array.from({ length: cardCount }, () => {
      const placeholder = document.createElement("article");
      placeholder.className = `dashboard-data-card dashboard-card-skeleton ${config.skeletonClass || ""}`.trim();
      placeholder.style.height = `${cardHeight}px`;
      const title = document.createElement("h3");
      title.textContent = "Loading record";
      const body = document.createElement("p");
      body.textContent = "Loading record details";
      placeholder.append(title, body);
      return placeholder;
    }));
  };

  const renderDataTabError = (tabName, message = `Could not load ${tabName.toLowerCase()}.`) => {
    const config = dataTabs[tabName];
    const list = config?.list;
    if (!list) return;
    list.replaceChildren();
    const errorState = document.createElement("article");
    errorState.className = "dashboard-data-card dashboard-empty-state dashboard-load-error";
    const errorMessage = document.createElement("p");
    errorMessage.textContent = message;
    const retryButton = document.createElement("button");
    retryButton.type = "button";
    retryButton.className = "dashboard-load-more dashboard-load-retry";
    retryButton.textContent = "Try again";
    retryButton.addEventListener("click", () => void loadDataTab(tabName, false, null, true));
    errorState.append(errorMessage, retryButton);
    list.append(errorState);
  };

  const loadDataTab = async (tabName, append = false, loadMoreButton = null, showLoadingState = true) => {
    const config = dataTabs[tabName];
    if (!config) return;
    if (loadingDataTabs.has(tabName)) {
      if (!append) reloadAfterDataLoad.add(tabName);
      return;
    }
    loadingDataTabs.add(tabName);
    const dataActionRevisionAtLoadStart = localDataActionRevision;
    const existingPage = !append ? dataTabPages.get(tabName) : null;
    const hasExistingPage = Array.isArray(existingPage?.records);
    let hasRenderedCachedPage = hasExistingPage;
    let skeletonTimer = null;

    // Keep cards already on screen during revalidation. For a cold visit, wait
    // briefly for previously rendered records before showing animated placeholders.
    if (!append && showLoadingState && !hasExistingPage) {
      skeletonTimer = window.setTimeout(() => {
        if (hasRenderedCachedPage) return;
        config.list?.classList.add("is-loading");
        renderLoadingSkeletons(config);
      }, 90);
    } else if (append && loadMoreButton) {
      loadMoreButton.disabled = true;
      loadMoreButton.classList.add("is-loading");
      loadMoreButton.textContent = "Loading...";
    }
    try {
      // Sidebar state is restored synchronously at startup. Protected data
      // reads must wait until Firebase Authentication restores the user's session.
      await dashboardAuthReady;
      if (!dashboardAuthenticated) return;
      await dashboardSetupReady;
      if (!dashboardSetupReleased) return;

      if (!append && !hasExistingPage && typeof window.DeliveryApp.data.getCachedDashboardPage === "function") {
        try {
          const cachedPage = await window.DeliveryApp.data.getCachedDashboardPage(tabName);
          if (Array.isArray(cachedPage?.records)) {
            const previews = [...inFlightPreviews.values()]
              .filter((entry) => entry.tabName === tabName)
              .map((entry) => entry.record);
            const previewIds = new Set(previews.map((record) => String(record.id)));
            const baseRecords = [...previews, ...cachedPage.records.filter((record) => !previewIds.has(String(record.id)))];
            const mergedCachePage = typeof window.DeliveryApp.data.getOfflineDashboardPage === "function"
              ? await window.DeliveryApp.data.getOfflineDashboardPage(tabName, { ...cachedPage, records: baseRecords })
              : { ...cachedPage, records: baseRecords };
            const cachedRecords = applyLocalDataActionOverrides(
              tabName,
              Array.isArray(mergedCachePage.records) ? mergedCachePage.records : baseRecords,
              dataActionRevisionAtLoadStart,
              false
            );
            dataTabPages.set(tabName, {
              records: cachedRecords,
              cursor: cachedPage.cursor ?? null,
              hasMore: Boolean(cachedPage.hasMore)
            });
            hasRenderedCachedPage = true;
            if (skeletonTimer !== null) {
              window.clearTimeout(skeletonTimer);
              skeletonTimer = null;
            }
            config.list?.classList.remove("is-loading");
            renderDataCards(tabName, cachedRecords, config.emptyMessage, Boolean(cachedPage.hasMore));
          }
        } catch (cacheError) {
          // A local cache failure should not prevent a normal network refresh.
          console.debug(`Dashboard ${tabName} cache was unavailable:`, cacheError?.message || cacheError);
        }
      }

      const currentPage = append ? dataTabPages.get(tabName) : null;
      const page = await config.load({ cursor: currentPage?.cursor });
      const returnedRecords = Array.isArray(page?.records) ? page.records : [];
      const serverRecords = append ? [...(currentPage?.records || []), ...returnedRecords] : returnedRecords;
      const previews = [...inFlightPreviews.values()].filter((entry) => entry.tabName === tabName).map((entry) => entry.record);
      const previewIds = new Set(previews.map((record) => String(record.id)));
      const baseRecords = [...previews, ...serverRecords.filter((record) => !previewIds.has(String(record.id)))];
      const mergedPage = typeof window.DeliveryApp.data.getOfflineDashboardPage === "function"
        ? await window.DeliveryApp.data.getOfflineDashboardPage(tabName, { ...page, records: baseRecords })
        : { ...page, records: baseRecords };
      const records = applyLocalDataActionOverrides(
        tabName,
        Array.isArray(mergedPage.records) ? mergedPage.records : baseRecords,
        dataActionRevisionAtLoadStart,
        true
      );
      dataTabPages.set(tabName, { records, cursor: page?.cursor ?? null, hasMore: Boolean(page?.hasMore) });
      hasRenderedCachedPage = true;
      renderDataCards(tabName, records, config.emptyMessage, Boolean(page?.hasMore));
    } catch (error) {
      console.error(`Dashboard tab ${tabName} could not be loaded:`, error);
      if (!append) {
        const previouslyLoadedPage = dataTabPages.get(tabName);
        if (previouslyLoadedPage) {
          // Preserve any in-memory or cached content when a refresh fails.
          const merged = typeof window.DeliveryApp.data.getOfflineDashboardPage === "function"
            ? await window.DeliveryApp.data.getOfflineDashboardPage(tabName, previouslyLoadedPage)
            : previouslyLoadedPage;
          dataTabPages.set(tabName, { ...previouslyLoadedPage, records: merged.records || previouslyLoadedPage.records });
          renderDataCards(tabName, merged.records || previouslyLoadedPage.records, config.emptyMessage, previouslyLoadedPage.hasMore);
        } else {
          const pendingPage = typeof window.DeliveryApp.data.getOfflineDashboardPage === "function"
            ? await window.DeliveryApp.data.getOfflineDashboardPage(tabName, { records: [], cursor: null, hasMore: false })
            : { records: [] };
          if (pendingPage.records?.length) {
            dataTabPages.set(tabName, { records: pendingPage.records, cursor: null, hasMore: false });
            renderDataCards(tabName, pendingPage.records, config.emptyMessage, false);
          } else {
            renderDataTabError(tabName);
          }
        }
      } else if (loadMoreButton) {
        loadMoreButton.disabled = false;
        loadMoreButton.classList.remove("is-loading");
        loadMoreButton.textContent = "Try again";
      }
    } finally {
      if (skeletonTimer !== null) window.clearTimeout(skeletonTimer);
      loadingDataTabs.delete(tabName);
      if (showLoadingState) config.list?.classList.remove("is-loading");
      if (reloadAfterDataLoad.has(tabName)) {
        reloadAfterDataLoad.delete(tabName);
        window.setTimeout(() => void loadDataTab(tabName, false, null, false), 0);
      }
    }
  };

  window.addEventListener("resize", () => {
    if (loadingDataTabs.size === 0) return;
    loadingDataTabs.forEach((tabName) => {
      const config = dataTabs[tabName];
      if (config?.list?.classList.contains("is-loading")) renderLoadingSkeletons(config);
    });
  });

  const updateDashboardCreateFab = () => {
    if (!dashboardCreateFab) return;
    const activeTabName = sidebarNav?.querySelector('[role="tab"][aria-selected="true"]')?.dataset.tabName || "";
    const isCreatedFormOpen = Boolean(createdTabPanel && !createdTabPanel.hidden);
    const activeListIsVisible = activeTabName === "Dashboard"
      ? !dashboardPanel?.hidden
      : activeTabName === "Testimonials"
        ? !testimonialsPanel?.hidden
        : false;
    const isListVisible = !isCreatedFormOpen && activeListIsVisible;
    dashboardCreateFab.hidden = !isListVisible;
    const viewName = activeTabName === "Testimonials" ? "Testimonial" : "Shipment";
    const label = viewName === "Testimonial" ? "Create testimonial" : "Create shipment";
    dashboardCreateFab.setAttribute("aria-label", label);
    dashboardCreateFab.setAttribute("title", label);
    dashboardCreateFab.dataset.createView = viewName;
  };

  dashboardCreateFab?.addEventListener("click", () => {
    const activeTabName = sidebarNav?.querySelector('[role="tab"][aria-selected="true"]')?.dataset.tabName;
    if (activeTabName === "Dashboard" && !dashboardPanel?.hidden) {
      openCreatedDashboardTab("Shipment", "Dashboard");
    } else if (activeTabName === "Testimonials" && !testimonialsPanel?.hidden) {
      openCreatedDashboardTab("Testimonial", "Testimonials");
    }
  });

  const setSystemAccessTab = (tabName = "preferences", shouldLoad = true, shouldRemember = true) => {
    activeSystemAccessTab = tabName === "assets" ? "assets" : "preferences";
    const showPreferences = activeSystemAccessTab === "preferences";
    systemAccessTabButtons.forEach((button) => {
      const isActive = button.dataset.systemAccessTab === activeSystemAccessTab;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-selected", String(isActive));
      button.tabIndex = isActive ? 0 : -1;
    });
    if (preferencesPanel) preferencesPanel.hidden = !showPreferences;
    if (siteAssetsPanel) siteAssetsPanel.hidden = showPreferences;
    if (shouldLoad && showPreferences) void loadPreferencesOnDemand();
    if (shouldLoad && !showPreferences) void loadSiteAssetsOnDemand();
    if (shouldRemember && sidebarNav?.querySelector('[role="tab"][aria-selected="true"]')?.dataset.tabName === "System Access") {
      saveDashboardTab({ type: "sidebar", tabName: "System Access", systemAccessTab: activeSystemAccessTab });
      const currentState = window.history.state || {};
      if (currentState.dashboardTab === "System Access") {
        window.history.replaceState({ ...currentState, dashboardSystemAccessTab: activeSystemAccessTab }, "", window.location.href);
      }
    }
  };

  systemAccessTabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      if (advancedSettingsPageOpen || translatorSettingsPageOpen) return;
      setSystemAccessTab(button.dataset.systemAccessTab);
    });
  });

  const activateDashboardTab = (tab, shouldRemember = true, shouldUpdateHistory = false, showLoadingState = true, shouldLoadData = true) => {
    if (!tab) return;
    if (document.body.classList.contains("dashboard-setup-required")) return;
    advancedSettingsPageOpen = false;
    translatorSettingsPageOpen = false;
    if (shipmentMapOpen) {
      // Switching sidebar tabs exits the map intentionally; replace its history
      // state so browser Forward does not unexpectedly reopen the map.
      if (window.history.state?.dashboardShipmentMap === true) {
        window.history.replaceState({ dashboardTab: tab.dataset.tabName }, "", window.location.href);
      }
      closeShipmentMapView({ restoreEditor: false });
    }
    clearDataCardSelection();
    sidebarNav.querySelectorAll('[role="tab"]').forEach((item) => {
      const isActive = item === tab;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-selected", String(isActive));
    });
    const tabName = tab.dataset.tabName || tab.textContent.trim();
    const isSystemAccess = tabName === "System Access";
    const isAppearance = tabName === "Appearance";
    if (dashboardTitle) dashboardTitle.textContent = tabName;
    if (appearancePanel) appearancePanel.hidden = !isAppearance;
    if (systemAccessTabs) systemAccessTabs.hidden = !isSystemAccess;
    if (advancedPanel) advancedPanel.hidden = true;
    if (languagesPanel) languagesPanel.hidden = true;
    if (isSystemAccess) {
      setSystemAccessTab(activeSystemAccessTab, false, false);
    } else {
      if (preferencesPanel) preferencesPanel.hidden = true;
      if (siteAssetsPanel) siteAssetsPanel.hidden = true;
    }
    Object.entries(dataTabs).forEach(([dataTabName, config]) => {
      if (config.panel) config.panel.hidden = dataTabName !== tabName;
    });
    if (shouldLoadData && dataTabs[tabName]) void loadDataTab(tabName, false, null, showLoadingState);
    if (shouldLoadData && isSystemAccess) {
      if (activeSystemAccessTab === "assets") void loadSiteAssetsOnDemand();
      else void loadPreferencesOnDemand();
    }
    if (shouldLoadData && isAppearance) void loadAppearanceSettings();
    if (createdTabPanel) createdTabPanel.hidden = true;
    shipmentEditLoadSequence += 1;
    testimonialEditLoadSequence += 1;
    shipmentForm?.classList.remove("is-loading");
    shipmentForm?.removeAttribute("aria-busy");
    testimonialForm?.classList.remove("is-loading");
    testimonialForm?.removeAttribute("aria-busy");
    createdTabView = "";
    editingRecord = null;
    updateDashboardCreateFab();
    if (shouldRemember) {
      saveDashboardTab({
        type: "sidebar",
        tabName,
        ...(isSystemAccess ? { systemAccessTab: activeSystemAccessTab } : {})
      });
    }
    const leavingSystemAccessChild = isSystemAccess && Boolean(window.history.state?.dashboardAdvanced || window.history.state?.dashboardTranslator);
    if (shouldUpdateHistory && (window.history.state?.dashboardTab !== tabName || leavingSystemAccessChild)) {
      window.history.pushState(
        { dashboardTab: tabName, ...(isSystemAccess ? { dashboardSystemAccessTab: activeSystemAccessTab } : {}) },
        "",
        window.location.href
      );
    }
  };

  const setShipmentTrackingCard = (trackingId, visible = false, loading = false) => {
    if (!shipmentTrackingCard || !shipmentTrackingNumber) return;
    const normalizedId = String(trackingId || "").trim();
    if (shipmentTrackingCopyResetTimer) {
      window.clearTimeout(shipmentTrackingCopyResetTimer);
      shipmentTrackingCopyResetTimer = null;
    }
    shipmentTrackingCopy?.classList.remove("is-copied");
    const isLoading = Boolean(loading && visible && normalizedId);
    shipmentTrackingCard.classList.toggle("is-loading", isLoading);
    shipmentTrackingCard.setAttribute("aria-busy", String(isLoading));
    shipmentTrackingActions?.classList.toggle("is-loading", isLoading);
    shipmentTrackingActions?.setAttribute("aria-busy", String(isLoading));
    if (shipmentTrackingCopy) {
      shipmentTrackingCopy.setAttribute("aria-label", loading ? "Loading tracking number" : "Copy tracking number");
      shipmentTrackingCopy.setAttribute("title", loading ? "Loading tracking number" : "Copy tracking number");
    }
    if (shipmentTrackingNotifyButton) {
      shipmentTrackingNotifyButton.setAttribute("aria-label", loading ? "Loading shipment" : "Shipment notifications");
      shipmentTrackingNotifyButton.setAttribute("title", loading ? "Loading shipment" : "Send shipment notification");
      shipmentTrackingNotifyButton.toggleAttribute("disabled", loading || !normalizedId);
    }
    if (shipmentTrackingLocationButton) {
      const permanentId = Boolean(normalizedId) && !/^(?:pending-|saving-)/i.test(normalizedId);
      const canOpenMap = !loading && permanentId;
      shipmentTrackingLocationButton.setAttribute("aria-label", loading ? "Loading shipment" : "Open shipment map");
      shipmentTrackingLocationButton.setAttribute("title", loading ? "Loading shipment" : (canOpenMap ? "Open shipment map" : "Map is available after shipment sync"));
      shipmentTrackingLocationButton.toggleAttribute("disabled", !canOpenMap);
    }
    shipmentTrackingNumber.textContent = normalizedId || "—";
    shipmentTrackingCard.hidden = !visible || !normalizedId;
    shipmentTrackingCopy?.toggleAttribute("disabled", loading || !normalizedId);
  };

  const closeShipmentMapView = ({ restoreEditor = true } = {}) => {
    const wasMapOpen = shipmentMapOpen;
    if (shipmentMapWorkspace) shipmentMapWorkspace.hidden = true;
    createdTabPanel?.classList.remove("is-shipment-map-mode");
    dashboardPage?.classList.remove("is-shipment-map-open");
    shipmentMapOpen = false;
    if (createdTabStickyActions) createdTabStickyActions.hidden = false;
    if (createdTabMessage) createdTabMessage.hidden = false;
    if (restoreEditor && createdTabPanel && !createdTabPanel.hidden) {
      if (shipmentForm) shipmentForm.hidden = createdTabView !== "Shipment";
      if (testimonialForm) testimonialForm.hidden = createdTabView !== "Testimonial";
      if (createdTabView === "Shipment") {
        setShipmentTrackingCard(editingRecord?.type === "Shipment" ? editingRecord.id : "", Boolean(editingRecord?.type === "Shipment"));
      }
      if (dashboardTitle) dashboardTitle.textContent = editingRecord ? `Edit ${createdTabView}` : createdTabView;
      updateDashboardCreateFab();
    }
    // Keep the map document loaded but hidden. Navigating the iframe to
    // about:blank can create an extra history entry and interfere with Back.
    shipmentMapShipmentId = "";
    // Location/status/automation may have been saved directly by the embedded
    // map. Refresh the server-backed list when returning to the shipment editor.
    if (wasMapOpen && restoreEditor && navigator.onLine !== false && typeof loadDataTab === "function") {
      void loadDataTab("Dashboard", false, null, false);
    }
  };

  const ensureShipmentMapHistoryEntry = () => {
    if (!shipmentMapOpen || !shipmentMapShipmentId || !shipmentMapShouldPushHistory) return;
    const currentState = window.history.state || {};
    if (currentState.dashboardShipmentMap === true
      && String(currentState.dashboardShipmentMapId || "") === shipmentMapShipmentId) return;
    window.history.pushState(
      {
        ...currentState,
        dashboardTab: createdTabPanel?.dataset.returnTab || "Dashboard",
        dashboardCreatedTab: true,
        dashboardCreatedView: "Shipment",
        dashboardCreatedRecordId: shipmentMapShipmentId,
        dashboardShipmentMap: true,
        dashboardShipmentMapId: shipmentMapShipmentId
      },
      "",
      window.location.href
    );
  };

  const openShipmentMapView = (shipmentId = editingRecord?.id, { pushHistory = true } = {}) => {
    const id = String(shipmentId || "").trim();
    if (!id || !editingRecord || editingRecord.type !== "Shipment" || /^(?:pending-|saving-)/i.test(id)) {
      showDashboardNotice("The shipment map is available after the shipment has synced.", 3200);
      return;
    }
    shipmentMapOpen = true;
    dashboardPage?.classList.add("is-shipment-map-open");
    shipmentMapShipmentId = id;
    shipmentMapShouldPushHistory = Boolean(pushHistory);
    if (shipmentTrackingCard) shipmentTrackingCard.hidden = true;
    if (shipmentForm) shipmentForm.hidden = true;
    if (testimonialForm) testimonialForm.hidden = true;
    if (createdTabStickyActions) createdTabStickyActions.hidden = true;
    if (createdTabMessage) createdTabMessage.hidden = true;
    if (shipmentMapWorkspace) shipmentMapWorkspace.hidden = false;
    createdTabPanel?.classList.add("is-shipment-map-mode");
    if (dashboardTitle) dashboardTitle.textContent = "Shipment Map";
    dashboardCreateFab && (dashboardCreateFab.hidden = true);

    if (shipmentMapFrame && shipmentMapFrameShipmentId !== id) {
      const mapUrl = new URL("../track-trace/", window.location.href);
      mapUrl.searchParams.set("id", id);
      mapUrl.searchParams.set("dashboardMap", "1");
      shipmentMapFrameShipmentId = id;
      shipmentMapFrameLoaded = false;
      // Replace the nested document's current entry. Otherwise browsers may
      // consume Back on an iframe navigation instead of returning to the form.
      try {
        shipmentMapFrame.contentWindow.location.replace(mapUrl.toString());
      } catch {
        shipmentMapFrame.src = mapUrl.toString();
      }
    } else if (shipmentMapFrameLoaded) {
      ensureShipmentMapHistoryEntry();
    }
    window.requestAnimationFrame(() => {
      try { shipmentMapFrame?.contentWindow?.postMessage({ type: "movara-dashboard-map-resize" }, window.location.origin); } catch {}
    });
  };

  shipmentTrackingLocationButton?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (shipmentTrackingLocationButton.disabled) return;
    openShipmentMapView();
  });
  shipmentMapFrame?.addEventListener("load", () => {
    if (!shipmentMapFrame?.contentWindow) return;
    shipmentMapFrameLoaded = true;
    if (!shipmentMapOpen) return;
    // Add the parent history entry only after the embedded page has finished
    // navigating, so the browser's Back action closes the map workspace first.
    ensureShipmentMapHistoryEntry();
    // The map measures itself after its first render. Send the resize message
    // after navigation completes so Leaflet invalidates the iframe's final size.
    window.requestAnimationFrame(() => {
      try {
        shipmentMapFrame.contentWindow.postMessage({ type: "movara-dashboard-map-resize" }, window.location.origin);
      } catch {}
    });
  });


  const openCreatedDashboardTab = (viewName, activeMenuName, shouldRemember = true, recordToEdit = null) => {
    advancedSettingsPageOpen = false;
    translatorSettingsPageOpen = false;
    if (shipmentMapOpen) closeShipmentMapView({ restoreEditor: false });
    clearDataCardSelection();
    createdTabView = viewName;
    editingRecord = recordToEdit;
    setShipmentTrackingCard(recordToEdit?.type === "Shipment" && viewName === "Shipment" ? recordToEdit.id : "", Boolean(recordToEdit && viewName === "Shipment"));
    sidebarNav?.querySelectorAll('[role="tab"]').forEach((item) => {
      const isActive = item.dataset.tabName === activeMenuName;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-selected", String(isActive));
    });
    if (dashboardTitle) dashboardTitle.textContent = recordToEdit ? `Edit ${viewName}` : viewName;
    if (systemAccessTabs) systemAccessTabs.hidden = true;
    if (preferencesPanel) preferencesPanel.hidden = true;
    if (advancedPanel) advancedPanel.hidden = true;
    if (languagesPanel) languagesPanel.hidden = true;
    if (siteAssetsPanel) siteAssetsPanel.hidden = true;
    Object.values(dataTabs).forEach((config) => {
      if (config.panel) config.panel.hidden = true;
    });
    if (createdTabPanel) {
      createdTabPanel.dataset.returnTab = activeMenuName;
      createdTabPanel.hidden = false;
      window.requestAnimationFrame(() => createdTabPanel.scrollTo({ top: 0 }));
    }
    if (shipmentMapWorkspace) shipmentMapWorkspace.hidden = true;
    createdTabPanel?.classList.remove("is-shipment-map-mode");
    if (createdTabStickyActions) createdTabStickyActions.hidden = false;
    if (createdTabMessage) createdTabMessage.hidden = false;
    updateDashboardCreateFab();
    if (window.history.state?.dashboardCreatedTab !== true) {
      window.history.pushState(
        {
          dashboardTab: activeMenuName,
          dashboardCreatedTab: true,
          dashboardCreatedView: viewName,
          dashboardCreatedRecordId: recordToEdit?.id || null
        },
        "",
        window.location.href
      );
    }
    if (shipmentForm) shipmentForm.hidden = viewName !== "Shipment";
    if (testimonialForm) testimonialForm.hidden = viewName !== "Testimonial";
    shipmentForm?.classList.remove("is-loading");
    shipmentForm?.removeAttribute("aria-busy");
    testimonialForm?.classList.remove("is-loading");
    testimonialForm?.removeAttribute("aria-busy");
    if (!recordToEdit) {
      if (viewName === "Shipment") {
        shipmentForm?.reset();
      shipmentDateTimeFields.forEach(updateDateTimeMaskPreview);
        selectedShipmentImages = [];
        updateShipmentImagesField();
      } else {
        testimonialForm?.reset();
      }
    }
    if (createdTabCreate) {
      createdTabCreate.disabled = false;
      createdTabCreate.textContent = recordToEdit ? "Update" : "Create";
    }
    if (createdTabMessage) {
      createdTabMessage.textContent = "";
      createdTabMessage.classList.remove("is-success");
    }
    dashboardPage?.classList.remove("create-action-hidden");
    if (shouldRemember) {
      saveDashboardTab({ type: "sidebar", tabName: activeMenuName });
    }
    captureCreatedTabState();
  };

  const setFormField = (form, name, value) => {
    const field = form?.elements.namedItem(name);
    if (field) field.value = value == null ? "" : String(value);
  };

  const applyShipmentEditorData = (shipmentId, data = {}, contact = {}) => {
    shipmentForm?.reset();
    shipmentDateTimeFields.forEach(updateDateTimeMaskPreview);
    setFormField(shipmentForm, "sender", data.sender?.name);
    setFormField(shipmentForm, "origin", data.origin?.address);
    setFormField(shipmentForm, "receiver", data.receiver?.name);
    setFormField(shipmentForm, "destination", data.destination?.address);
    setFormField(shipmentForm, "email", contact?.email);
    setFormField(shipmentForm, "phone", contact?.phone);
    setFormField(shipmentForm, "departure", toShipmentDateTimeDisplay(data.departure));
    setFormField(shipmentForm, "delivery", toShipmentDateTimeDisplay(data.delivery));
    updateDateTimeMeridiemToggle(document.getElementById("shipmentDeparture"), getShipmentDateTimeMeridiem(data.departure));
    updateDateTimeMeridiemToggle(document.getElementById("shipmentDelivery"), getShipmentDateTimeMeridiem(data.delivery));
    shipmentDateTimeFields.forEach(updateDateTimeMaskPreview);
    setFormField(shipmentForm, "routeMode", Number(data.routeMode) === 1 ? 1 : 0);
    setFormField(shipmentForm, "deliveryType", data.deliveryType);
    setFormField(shipmentForm, "note", data.note);
    shipmentAddressFields.forEach((field) => {
      normalizeShipmentAddressSpacing(field);
      validateShipmentAddress(field);
    });
    shipmentDateTimeFields.forEach((field) => {
      validateShipmentDateTime(field);
      syncDateTimeMeridiem(field);
      updateDateTimeMaskPreview(field);
    });
    selectedShipmentImages = Array.isArray(data.images)
      ? data.images.map((dataUrl, index) => ({ name: `Image ${index + 1}`, dataUrl: String(dataUrl), size: String(dataUrl).length }))
      : [];
    updateShipmentImagesField();
    const messageSentAt = String(contact?.messageSentAt || data.messageSentAt || editingRecord?.messageSentAt || "");
    const messageSent = Boolean(contact?.messageSent || data.messageSent || messageSentAt || editingRecord?.messageSent);
    editingRecord = { ...(editingRecord || {}), ...data, messageSent, messageSentAt, id: String(shipmentId), type: "Shipment" };
    if (createdTabMessage) createdTabMessage.textContent = "";
    captureCreatedTabState();
  };

  const openShipmentEditor = async (shipmentId) => {
    const id = String(shipmentId || "").trim();
    if (!id) return;
    const loadSequence = ++shipmentEditLoadSequence;
    const currentUrl = new URL(window.location.href);
    currentUrl.searchParams.delete("openShipment");
    window.history.replaceState(window.history.state, "", currentUrl.toString());

    // Show the edit form immediately with the same field-by-field shimmer used
    // by Preferences. Keep it loading until the shipment and private contact
    // details arrive together from the authenticated edit endpoint.
    openCreatedDashboardTab("Shipment", "Dashboard", false, { type: "Shipment", id });
    shipmentForm?.reset();
    shipmentDateTimeFields.forEach(updateDateTimeMaskPreview);
    selectedShipmentImages = [];
    updateShipmentImagesField();
    shipmentForm?.classList.add("is-loading");
    shipmentForm?.setAttribute("aria-busy", "true");
    setShipmentTrackingCard(id, true, true);
    if (createdTabCreate) createdTabCreate.disabled = true;
    captureCreatedTabState();

    let loaded = false;
    try {
      // This authenticated endpoint returns the editable shipment document and
      // its private contact fields in one response, so the form never reveals
      // partially populated data while the second request is still pending.
      const result = await window.DeliveryApp.data.getShipmentForEdit(id);
      if (loadSequence !== shipmentEditLoadSequence || createdTabView !== "Shipment" || String(editingRecord?.id || "") !== id) return;
      const data = result?.data;
      if (!data || typeof data !== "object") throw new Error("Could not load shipment. Try again.");
      const contact = result?.contact || { email: "", phone: "" };
      applyShipmentEditorData(id, data, contact);
      loaded = true;

      // Keep the in-memory dashboard row fresh for the next edit/map action.
      const page = dataTabPages.get("Dashboard");
      if (page?.records) {
        page.records = page.records.map((record) => String(record.id) === id ? { ...record, ...data, id } : record);
        dataTabPages.set("Dashboard", page);
      }
    } catch (error) {
      if (loadSequence === shipmentEditLoadSequence && createdTabView === "Shipment" && String(editingRecord?.id || "") === id) {
        showCreatedTabError(error?.message || "Could not load shipment. Try again.");
      }
    } finally {
      if (loadSequence === shipmentEditLoadSequence && createdTabView === "Shipment" && String(editingRecord?.id || "") === id) {
        shipmentForm?.classList.remove("is-loading");
        shipmentForm?.removeAttribute("aria-busy");
        setShipmentTrackingCard(id, true, false);
        // Never allow a blank/partially loaded edit form to overwrite a record.
        if (createdTabCreate) createdTabCreate.disabled = !loaded;
      }
    }
  };

  const openTestimonialEditor = async (testimonialId) => {
    const id = String(testimonialId || "").trim();
    if (!id) return;
    const loadSequence = ++testimonialEditLoadSequence;
    openCreatedDashboardTab("Testimonial", "Testimonials", false, { type: "Testimonial", id });
    testimonialForm?.reset();
    testimonialForm?.classList.add("is-loading");
    testimonialForm?.setAttribute("aria-busy", "true");
    if (createdTabCreate) createdTabCreate.disabled = true;
    captureCreatedTabState();

    let loaded = false;
    try {
      const result = await window.DeliveryApp.data.getTestimonial(id);
      if (loadSequence !== testimonialEditLoadSequence || createdTabView !== "Testimonial" || String(editingRecord?.id || "") !== id) return;
      const data = result?.data;
      if (!data || typeof data !== "object") throw new Error("Could not load testimonial. Try again.");
      testimonialForm?.reset();
      setFormField(testimonialForm, "name", data.name);
      setFormField(testimonialForm, "company", data.company);
      setFormField(testimonialForm, "quote", data.quote);
      if (createdTabMessage) createdTabMessage.textContent = "";
      captureCreatedTabState();
      loaded = true;
    } catch (error) {
      if (loadSequence === testimonialEditLoadSequence && createdTabView === "Testimonial" && String(editingRecord?.id || "") === id) {
        showCreatedTabError(error?.message || "Could not load testimonial. Try again.");
      }
    } finally {
      if (loadSequence === testimonialEditLoadSequence && createdTabView === "Testimonial" && String(editingRecord?.id || "") === id) {
        testimonialForm?.classList.remove("is-loading");
        testimonialForm?.removeAttribute("aria-busy");
        // Prevent an empty form from overwriting the selected testimonial if
        // the record could not be loaded.
        if (createdTabCreate) createdTabCreate.disabled = !loaded;
      }
    }
  };

  const copyTextToClipboard = async (text) => {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall back to the older selection-based copy method below.
      }
    }

    const fallbackField = document.createElement("textarea");
    fallbackField.value = text;
    fallbackField.setAttribute("readonly", "");
    fallbackField.setAttribute("aria-hidden", "true");
    fallbackField.style.position = "fixed";
    fallbackField.style.top = "0";
    fallbackField.style.left = "-9999px";
    fallbackField.style.opacity = "0";
    document.body.appendChild(fallbackField);
    fallbackField.focus({ preventScroll: true });
    fallbackField.select();
    fallbackField.setSelectionRange(0, fallbackField.value.length);

    let copied = false;
    try {
      copied = Boolean(document.execCommand("copy"));
    } catch {
      copied = false;
    } finally {
      fallbackField.remove();
      shipmentTrackingCopy?.focus({ preventScroll: true });
    }
    return copied;
  };

  const copyTrackingId = async () => {
    const trackingId = String(shipmentTrackingNumber?.textContent || "").trim();
    if (!trackingId || trackingId === "—" || shipmentTrackingCopy?.disabled) return;

    shipmentTrackingCopy?.setAttribute("aria-busy", "true");
    try {
      const copied = await copyTextToClipboard(trackingId);
      if (!copied) throw new Error("Clipboard copy failed");

      shipmentTrackingCopy?.classList.add("is-copied");
      shipmentTrackingCopy?.setAttribute("aria-label", "Tracking number copied");
      shipmentTrackingCopy?.setAttribute("title", "Copied");
      if (shipmentTrackingCopyResetTimer) window.clearTimeout(shipmentTrackingCopyResetTimer);
      shipmentTrackingCopyResetTimer = window.setTimeout(() => {
        shipmentTrackingCopy?.classList.remove("is-copied");
        shipmentTrackingCopy?.setAttribute("aria-label", "Copy tracking number");
        shipmentTrackingCopy?.setAttribute("title", "Copy tracking number");
        shipmentTrackingCopyResetTimer = null;
      }, 1400);
    } catch {
      showDashboardNotice("Could not copy tracking ID.", 3200);
    } finally {
      shipmentTrackingCopy?.removeAttribute("aria-busy");
    }
  };

  shipmentTrackingCopy?.addEventListener("click", (event) => {
    event.stopPropagation();
    void copyTrackingId();
  });

  languageOptions?.addEventListener("change", (event) => {
    if (event.target.matches('input[name="translatorLanguages"]')) {
      updateLanguageSelectAllLabel();
      syncDefaultLanguageOptions(getSelectedTranslatorLanguages(), defaultLanguageField?.value || "en");
    }
  });

  languageSelectAllButton?.addEventListener("click", () => {
    const allSelected = TRANSLATOR_LANGUAGES.every(([code]) => getSelectedTranslatorLanguages().includes(code));
    languageOptions?.querySelectorAll('input[name="translatorLanguages"]').forEach((input) => {
      input.checked = !allSelected;
    });
    updateLanguageSelectAllLabel();
    syncDefaultLanguageOptions(getSelectedTranslatorLanguages(), defaultLanguageField?.value || "en");
  });

  languageSettingsSaveButton?.addEventListener("click", () => void saveTranslatorSettings());

  sidebarNav?.addEventListener("click", (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab) return;
    if (document.body.classList.contains("dashboard-setup-required")) return;
    activateDashboardTab(tab, true, true);
    setSidebarOpen(false);
  });

  const returnFromCreatedTab = (showLoadingState = true, shouldLoadData = true) => {
    const returnTabName = createdTabPanel?.dataset.returnTab;
    const returnTab = Array.from(sidebarNav?.querySelectorAll('[role="tab"]') || [])
      .find((item) => item.dataset.tabName === returnTabName);
    activateDashboardTab(returnTab, true, false, showLoadingState, shouldLoadData);
  };

  const closeDiscardCreatedTabModal = () => {
    discardCreatedTabModal?.classList.remove("is-open");
    discardCreatedTabModal?.setAttribute("aria-hidden", "true");
    lastCreatedTabModalFocus?.focus?.();
  };
  const discardCreatedTabChanges = () => {
    if (createdTabView === "Shipment") {
      shipmentForm?.reset();
      shipmentDateTimeFields.forEach(updateDateTimeMaskPreview);
      selectedShipmentImages = [];
      updateShipmentImagesField();
    }
    if (createdTabView === "Testimonial") testimonialForm?.reset();
    captureCreatedTabState();
    closeDiscardCreatedTabModal();
    returnFromCreatedTab(false, false);
  };
  const requestDiscardCreatedTabChanges = () => {
    if (!hasCreatedTabChanges()) {
      discardCreatedTabChanges();
      return;
    }
    lastCreatedTabModalFocus = document.activeElement;
    discardCreatedTabModal?.classList.add("is-open");
    discardCreatedTabModal?.setAttribute("aria-hidden", "false");
    discardCreatedTabButton?.focus();
  };

  createdTabCancel?.addEventListener("click", requestDiscardCreatedTabChanges);
  discardCreatedTabModal?.addEventListener("click", (event) => {
    if (event.target.closest("[data-discard-created-continue]")) closeDiscardCreatedTabModal();
  });
  continueCreatedTabButton?.addEventListener("click", closeDiscardCreatedTabModal);
  discardCreatedTabButton?.addEventListener("click", discardCreatedTabChanges);
  window.addEventListener("beforeunload", (event) => {
    if (createdTabPanel?.hidden || !hasCreatedTabChanges()) return;
    event.preventDefault();
    event.returnValue = "";
  });

  createdTabCreate?.addEventListener("click", async () => {
    const form = createdTabView === "Shipment" ? shipmentForm : testimonialForm;
    if (createdTabView === "Shipment") {
      if (!validateShipmentFormBeforeSave()) return;
    } else if (!form?.reportValidity()) {
      return;
    }
    if (createdTabView === "Shipment" && isCompressingShipmentImages) {
      showCreatedTabError("Images are still compressing.");
      return;
    }

    const isEditing = Boolean(editingRecord);
    const editingId = editingRecord?.id;
    const savingView = createdTabView;
    const refreshTabName = savingView === "Shipment" ? "Dashboard" : "Testimonials";
    const savingImages = selectedShipmentImages.map((image) => image.dataUrl);
    const departureMeridiem = shipmentForm?.elements.departure?.dataset.meridiem;
    const deliveryMeridiem = shipmentForm?.elements.delivery?.dataset.meridiem;
    const originalLabel = createdTabCreate.textContent;
    const values = new FormData(form);
    const previewId = isEditing ? String(editingId) : `saving-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const previewRecord = savingView === "Shipment"
      ? {
        id: previewId, type: "shipment", status: isEditing ? (editingRecord?.status || "Processing") : "Processing",
        origin: { address: String(values.get("origin") || "").trim() }, destination: { address: String(values.get("destination") || "").trim() },
        departure: toShipmentDateTimeValue(values.get("departure"), departureMeridiem), delivery: toShipmentDateTimeValue(values.get("delivery"), deliveryMeridiem),
        routeMode: Number(values.get("routeMode")) === 1 ? 1 : 0, deliveryType: String(values.get("deliveryType") || "Standard"),
        receiver: { name: String(values.get("receiver") || "").trim() }, sender: { name: String(values.get("sender") || "").trim() },
        note: String(values.get("note") || ""), images: savingImages, email: String(values.get("email") || ""), phone: String(values.get("phone") || ""),
        pendingSync: true, pendingSyncStage: isEditing ? "updating" : "creating", createdAt: new Date(), updatedAt: new Date()
      }
      : {
        id: previewId, type: "testimonial", name: String(values.get("name") || "").trim(), company: String(values.get("company") || "").trim(),
        quote: String(values.get("quote") || "").trim(), pendingSync: true, pendingSyncStage: isEditing ? "updating" : "creating", createdAt: new Date(), updatedAt: new Date()
      };
    const previousPage = dataTabPages.get(refreshTabName);
    const previousRecord = isEditing
      ? (previousPage?.records || []).find((record) => String(record.id) === String(editingId)) || null
      : null;
    inFlightPreviews.set(previewId, { tabName: refreshTabName, record: previewRecord, previousRecord });
    renderInFlightPreview(refreshTabName, previewRecord);
    createdTabCreate.disabled = true;
    createdTabCreate.classList.add("is-loading");
    createdTabCreate.setAttribute("aria-busy", "true");
    createdTabCreate.textContent = isEditing ? "Updating..." : "Creating...";
    if (createdTabMessage) {
      createdTabMessage.textContent = "";
      createdTabMessage.classList.remove("is-success");
    }
    form.reset();
    if (savingView === "Shipment") {
      selectedShipmentImages = [];
      updateShipmentImagesField();
    }
    captureCreatedTabState();
    const saveFeedback = showDashboardSaveSnackbar(isEditing ? "Updating…" : "Saving…", isEditing ? "Updated" : "Saved");
    returnFromCreatedTab(false, false);

    try {
      const saved = savingView === "Shipment"
        ? await (isEditing
          ? window.DeliveryApp.data.updateShipment(editingId, {
            origin: values.get("origin"),
            destination: values.get("destination"),
            departure: toShipmentDateTimeValue(values.get("departure"), departureMeridiem),
            delivery: toShipmentDateTimeValue(values.get("delivery"), deliveryMeridiem),
            routeMode: values.get("routeMode"),
            deliveryType: values.get("deliveryType"),
            receiver: values.get("receiver"),
            sender: values.get("sender"),
            note: values.get("note"),
            images: savingImages,
            email: values.get("email"),
            phone: values.get("phone")
          })
          : window.DeliveryApp.data.createShipment({
          origin: values.get("origin"),
          destination: values.get("destination"),
          departure: toShipmentDateTimeValue(values.get("departure"), departureMeridiem),
          delivery: toShipmentDateTimeValue(values.get("delivery"), deliveryMeridiem),
          routeMode: values.get("routeMode"),
          deliveryType: values.get("deliveryType"),
          receiver: values.get("receiver"),
          sender: values.get("sender"),
          note: values.get("note"),
          images: savingImages,
          email: values.get("email"),
          phone: values.get("phone")
          }))
        : await (isEditing
          ? window.DeliveryApp.data.updateTestimonial(editingId, {
            company: values.get("company"),
            name: values.get("name"),
            quote: values.get("quote")
          })
          : window.DeliveryApp.data.createTestimonial({
          company: values.get("company"),
          name: values.get("name"),
          quote: values.get("quote")
          }));

      commitInFlightPreview(previewId, saved, isEditing);
      void loadDataTab(refreshTabName, false, null, false);
    } catch (error) {
      saveFeedback.hide();
      removeInFlightPreview(previewId);
      void loadDataTab(refreshTabName, false, null, false);
      showDashboardNotice(error?.message || "Could not save item. Try again.", 3200);
    } finally {
      createdTabCreate.disabled = false;
      createdTabCreate.classList.remove("is-loading");
      createdTabCreate.removeAttribute("aria-busy");
      createdTabCreate.textContent = originalLabel;
    }
  });

  const getCleanDashboardUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("resetTab");
    return url.href;
  };

  const resetDashboardTabHistory = ({ replaceUrl = true } = {}) => {
    try {
      window.localStorage.removeItem(dashboardTabStorageKey);
    } catch {}

    const tab = sidebarNav?.querySelector('[role="tab"][data-tab-name="Dashboard"]')
      || sidebarNav?.querySelector('[role="tab"]');
    if (!tab) return;

    activateDashboardTab(tab, false, false);

    const cleanUrl = getCleanDashboardUrl();
    if (replaceUrl) {
      window.history.replaceState(
        { dashboardTab: tab.dataset.tabName, dashboardExitGuard: true },
        "",
        cleanUrl
      );
      window.history.pushState({ dashboardTab: tab.dataset.tabName }, "", cleanUrl);
    }
  };

  const restoreDashboardTab = () => {
    const resetRequested = new URLSearchParams(window.location.search).get("resetTab") === "1";
    if (resetRequested) {
      resetDashboardTabHistory();
      return;
    }

    let savedTab = null;
    try {
      savedTab = JSON.parse(window.localStorage.getItem(dashboardTabStorageKey) || "null");
    } catch {}
    const restoredTabName = savedTab?.type === "created" ? savedTab.activeMenuName : savedTab?.tabName;
    const shouldRestoreAdvanced = savedTab?.type === "advanced" || restoredTabName === "Advanced";
    const shouldRestoreTranslator = savedTab?.type === "translator" || restoredTabName === "Translator";
    const shouldRestoreAssets = savedTab?.systemAccessTab === "assets" || restoredTabName === "Site Assets";
    const effectiveTabName = ["Advanced", "Translator", "Set up your site", "Preferences", "Site Assets"].includes(restoredTabName)
      ? "System Access"
      : restoredTabName;
    activeSystemAccessTab = shouldRestoreAssets ? "assets" : (savedTab?.systemAccessTab === "assets" ? "assets" : "preferences");
    const tab = Array.from(sidebarNav?.querySelectorAll('[role="tab"]') || [])
      .find((item) => item.dataset.tabName === effectiveTabName)
      || sidebarNav?.querySelector('[role="tab"]');
    activateDashboardTab(tab, false);
    if (tab && shouldRestoreTranslator && tab.dataset.tabName === "System Access") {
      displayTranslatorSettingsPage(true);
    } else if (tab && shouldRestoreAdvanced && tab.dataset.tabName === "System Access") {
      advancedSettingsPageOpen = true;
      if (systemAccessTabs) systemAccessTabs.hidden = true;
      if (preferencesPanel) preferencesPanel.hidden = true;
      if (siteAssetsPanel) siteAssetsPanel.hidden = true;
      if (advancedPanel) advancedPanel.hidden = false;
      setAdvancedSettingsTab("password");
    }
    if (tab) {
      const systemAccessHistoryState = tab.dataset.tabName === "System Access"
        ? { dashboardSystemAccessTab: activeSystemAccessTab }
        : {};
      const historyState = {
        dashboardTab: tab.dataset.tabName,
        dashboardExitGuard: true,
        ...systemAccessHistoryState,
        ...(shouldRestoreAdvanced ? { dashboardAdvanced: true } : {}),
        ...(shouldRestoreTranslator ? { dashboardTranslator: true } : {})
      };
      window.history.replaceState(historyState, "", window.location.href);
      window.history.pushState(
        {
          dashboardTab: tab.dataset.tabName,
          ...systemAccessHistoryState,
          ...(shouldRestoreAdvanced ? { dashboardAdvanced: true } : {}),
          ...(shouldRestoreTranslator ? { dashboardTranslator: true } : {})
        },
        "",
        window.location.href
      );
    }
  };

  restoreDashboardTab();

  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    resetDashboardTabHistory();
  });

  window.addEventListener("popstate", (event) => {
    // If Back leaves the map history entry, close only the map workspace and
    // restore the shipment editor instead of leaving or changing dashboard tabs.
    if (shipmentMapOpen && event.state?.dashboardShipmentMap !== true) {
      closeShipmentMapView({ restoreEditor: true });
      return;
    }
    // Browser Forward can re-enter the map history entry after a Back action.
    if (!shipmentMapOpen && event.state?.dashboardShipmentMap === true) {
      const mapId = String(event.state.dashboardShipmentMapId || event.state.dashboardCreatedRecordId || "").trim();
      if (mapId && createdTabPanel && !createdTabPanel.hidden
        && editingRecord?.type === "Shipment" && String(editingRecord.id) === mapId) {
        openShipmentMapView(mapId, { pushHistory: false });
        return;
      }
      // Do not leave a stale map entry that could steal the next Back action.
      window.history.replaceState({ dashboardTab: event.state.dashboardTab || "Dashboard" }, "", window.location.href);
    }
    if (event.state?.dashboardExitGuard) {
      lastLeaveDashboardFocus = document.activeElement;
      leaveDashboardModal?.classList.add("is-open");
      leaveDashboardModal?.setAttribute("aria-hidden", "false");
      leaveDashboardButton?.focus();
      window.history.forward();
      return;
    }
    const requestedHistoryTab = event.state?.dashboardTab;
    const isLegacyAssetsHistory = requestedHistoryTab === "Site Assets";
    const tabName = ["Advanced", "Translator", "Preferences", "Site Assets"].includes(requestedHistoryTab)
      ? "System Access"
      : requestedHistoryTab;
    if (tabName === "System Access") {
      activeSystemAccessTab = event.state?.dashboardSystemAccessTab === "assets" || isLegacyAssetsHistory ? "assets" : "preferences";
    }
    const tab = Array.from(sidebarNav?.querySelectorAll('[role="tab"]') || [])
      .find((item) => item.dataset.tabName === tabName);
    if (tab) {
      activateDashboardTab(tab, true, false);
      if (event.state?.dashboardTranslator && tab.dataset.tabName === "System Access") {
        displayTranslatorSettingsPage(true);
        saveDashboardTab({ type: "translator", tabName: "System Access" });
      } else if (event.state?.dashboardAdvanced && tab.dataset.tabName === "System Access") {
        advancedSettingsPageOpen = true;
        if (systemAccessTabs) systemAccessTabs.hidden = true;
        if (preferencesPanel) preferencesPanel.hidden = true;
        if (siteAssetsPanel) siteAssetsPanel.hidden = true;
        if (languagesPanel) languagesPanel.hidden = true;
        if (advancedPanel) advancedPanel.hidden = false;
        setAdvancedSettingsTab("password");
        saveDashboardTab({ type: "advanced", tabName: "System Access" });
      }
    }
  });

  const closeLeaveDashboardModal = () => {
    leaveDashboardModal?.classList.remove("is-open");
    leaveDashboardModal?.setAttribute("aria-hidden", "true");
    lastLeaveDashboardFocus?.focus?.();
  };
  leaveDashboardModal?.addEventListener("click", (event) => {
    if (event.target.closest("[data-leave-dashboard-continue]")) closeLeaveDashboardModal();
  });
  stayDashboardButton?.addEventListener("click", closeLeaveDashboardModal);
  leaveDashboardButton?.addEventListener("click", () => {
    closeLeaveDashboardModal();
    window.history.go(-2);
  });

  if (dashboardPage && sidebar && resizeHandle) {
    let resizing = false;
    let startPoint = 0;
    let startSize = 0;

    const getSavedSidebarWidth = () => {
      try {
        const saved = Number(window.localStorage.getItem(sidebarWidthStorageKey));
        return Number.isFinite(saved) && saved >= 280 ? saved : null;
      } catch {
        return null;
      }
    };

    const saveSidebarWidth = (size) => {
      try {
        window.localStorage.setItem(sidebarWidthStorageKey, String(Math.round(size)));
      } catch {}
    };

    // Snackbars are fixed siblings of .dashboard-page, not its descendants.
    // Publish the actual rendered sidebar width on :root so their centering
    // uses the same width as the visible workspace, including custom resizing.
    const syncSnackbarSidebarWidth = () => {
      const width = window.innerWidth > 700 ? sidebar.getBoundingClientRect().width : 0;
      document.documentElement.style.setProperty("--dashboard-snackbar-sidebar-width", `${width}px`);
    };

    const setSidebarSize = (size, shouldPersist = false) => {
      const isMobile = window.innerWidth <= 700;
      const min = 280;
      const max = isMobile ? window.innerHeight * .7 : Math.min(560, window.innerWidth * .5);
      const nextSize = Math.min(max, Math.max(min, size));
      if (isMobile) return nextSize;

      dashboardPage.style.setProperty("--dashboard-sidebar-width", `${nextSize}px`);
      document.documentElement.style.setProperty("--dashboard-snackbar-sidebar-width", `${nextSize}px`);
      if (shouldPersist) saveSidebarWidth(nextSize);
      return nextSize;
    };

    const applySavedSidebarWidth = () => {
      if (window.innerWidth <= 700) {
        syncSnackbarSidebarWidth();
        return;
      }
      const savedSidebarWidth = getSavedSidebarWidth();
      if (savedSidebarWidth !== null) setSidebarSize(savedSidebarWidth);
      else syncSnackbarSidebarWidth();
    };

    // Restore the user's last sidebar width on every dashboard load.
    applySavedSidebarWidth();

    resizeHandle.addEventListener("pointerdown", (event) => {
      if (window.innerWidth <= 700) return;
      event.preventDefault();
      resizing = true;
      startPoint = event.clientX;
      startSize = sidebar.getBoundingClientRect().width;
      resizeHandle.classList.add("dragging");
      document.body.classList.add("dashboard-resizing");
      resizeHandle.setPointerCapture?.(event.pointerId);
    });

    resizeHandle.addEventListener("pointermove", (event) => {
      if (!resizing || window.innerWidth <= 700) return;
      event.preventDefault();
      setSidebarSize(startSize + (event.clientX - startPoint));
    });

    const stopResize = (event) => {
      if (!resizing) return;
      resizing = false;
      resizeHandle.classList.remove("dragging");
      document.body.classList.remove("dashboard-resizing");
      resizeHandle.releasePointerCapture?.(event?.pointerId);
      if (window.innerWidth > 700) {
        const width = sidebar.getBoundingClientRect().width;
        setSidebarSize(width);
        saveSidebarWidth(width);
      }
    };

    resizeHandle.addEventListener("pointerup", stopResize);
    resizeHandle.addEventListener("pointercancel", stopResize);
    resizeHandle.addEventListener("lostpointercapture", stopResize);
    window.addEventListener("resize", applySavedSidebarWidth);

    // Keep the last explicitly chosen width available even when the page is
    // leaving before another resize event occurs.
    window.addEventListener("pagehide", () => {
      if (window.innerWidth > 700) saveSidebarWidth(sidebar.getBoundingClientRect().width);
    });
  }
})();
