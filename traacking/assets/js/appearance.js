(() => {
  const root = document.documentElement;
  const DEFAULT_COLORS = Object.freeze({ lemon: "#D9F43D", olive: "#3F4800", black: "#111111", forest: "#101511" });
  const COLOR_VARIABLES = Object.freeze({
    lemon: "--site-color-lemon",
    olive: "--site-color-olive",
    black: "--site-color-black",
    forest: "--site-color-forest"
  });
  const normalizeMode = (mode) => mode === "light" ? "light" : "dark";
  const normalizeColors = (colors = {}) => Object.fromEntries(
    Object.entries(DEFAULT_COLORS).map(([key, fallback]) => {
      const candidate = String(colors?.[key] || "").trim();
      return [key, /^#[0-9a-fA-F]{6}$/.test(candidate) ? candidate.toUpperCase() : fallback];
    })
  );
  const applyColors = (colors) => {
    const normalized = normalizeColors(colors);
    Object.entries(COLOR_VARIABLES).forEach(([key, variable]) => root.style.setProperty(variable, normalized[key]));
  };
  const applyMode = (mode, colors) => {
    const normalized = normalizeMode(mode);
    if (colors) applyColors(colors);
    if (root.dataset.siteAppearanceMode !== normalized) {
      root.dataset.siteAppearanceMode = normalized;
      document.dispatchEvent(new CustomEvent("siteAppearanceChanged", { detail: { mode: normalized, colors: normalizeColors(colors || {}) } }));
    }
    const themeColor = document.querySelector('meta[name="theme-color"]');
    const currentForest = String(root.style.getPropertyValue("--site-color-forest") || "").trim();
    const activeForest = colors?.forest || currentForest || DEFAULT_COLORS.forest;
    if (themeColor) themeColor.setAttribute("content", normalized === "light" ? "#f4f6f0" : activeForest);
  };

  const hasServerSettings = root.dataset.siteSettingsRendered === "true";
  let initialMode = root.dataset.siteAppearanceMode || "dark";
  let initialColors = null;
  if (!hasServerSettings) {
    try {
      const cached = JSON.parse(window.localStorage.getItem("deliveryapp-public-appearance-mode") || "null");
      if (cached && ["dark", "light"].includes(cached.mode)) initialMode = cached.mode;
      if (cached?.colors) initialColors = normalizeColors(cached.colors);
    } catch (_) {}
  }
  applyMode(initialMode, initialColors);

  const applyMessage = (message) => {
    if (!message || !["dark", "light"].includes(message.mode)) return;
    applyMode(message.mode, message.colors);
  };

  try {
    if (typeof BroadcastChannel === "function") {
      const channel = new BroadcastChannel("deliveryapp-public-appearance");
      channel.addEventListener("message", (event) => applyMessage(event.data));
    }
  } catch (error) {
    console.warn("Live appearance updates are unavailable:", error);
  }

  window.addEventListener("storage", (event) => {
    if (event.key !== "deliveryapp-public-appearance-mode" || !event.newValue) return;
    try { applyMessage(JSON.parse(event.newValue)); } catch (_) {}
  });
})();
