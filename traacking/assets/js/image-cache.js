(() => {
  "use strict";

  window.DeliveryApp = window.DeliveryApp || {};

  const DB_NAME = "traacking-image-cache";
  const DB_VERSION = 1;
  const STORE_NAME = "images";
  const INDEX_KEY = "traacking-image-cache:v1:index";
  const ITEM_PREFIX = "traacking-image-cache:v1:item:";
  const SMALL_IMAGE_LIMIT = 128 * 1024;
  const LOCAL_STORAGE_LIMIT = 1536 * 1024;
  const LOCAL_STORAGE_ITEM_LIMIT = 20;
  const INDEX_ENTRY_LIMIT = 400;
  const INDEXED_DB_LIMIT = 64 * 1024 * 1024;
  const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
  const VERSIONED_TTL = 30 * 24 * 60 * 60 * 1000;
  const STATIC_TTL = 24 * 60 * 60 * 1000;
  const objectUrls = new Map();
  const pendingResolutions = new Map();
  let dbPromise = null;
  let indexCache = null;

  const now = () => Date.now();
  const normalizeUrl = (value) => {
    try { return new URL(String(value || ""), document.baseURI).href; }
    catch { return ""; }
  };

  const isCacheableUrl = (value) => {
    const normalized = normalizeUrl(value);
    if (!normalized) return false;
    try {
      const url = new URL(normalized);
      if (url.origin !== window.location.origin || !/^https?:$/.test(url.protocol)) return false;
      return url.pathname.startsWith("/api/public/assets/")
        || url.pathname.startsWith("/api/public/shipment-images/")
        || url.pathname.startsWith("/assets/images/")
        || url.pathname === "/assets/favicon.svg";
    } catch (_) {
      return false;
    }
  };

  const cacheKey = (value) => {
    // Stable, synchronous key for LocalStorage keys and IndexedDB metadata.
    let hash = 2166136261;
    const input = String(value);
    for (let index = 0; index < input.length; index += 1) {
      hash ^= input.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  };

  const ttlFor = (url) => {
    try {
      const parsed = new URL(url);
      if (parsed.pathname.startsWith("/api/public/") && parsed.searchParams.has("v")) return VERSIONED_TTL;
    } catch (_) {}
    return STATIC_TTL;
  };

  const readIndex = () => {
    if (indexCache) return indexCache;
    try {
      const parsed = JSON.parse(window.localStorage.getItem(INDEX_KEY) || "{}");
      indexCache = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (_) {
      indexCache = {};
    }
    return indexCache;
  };

  const writeIndex = () => {
    const index = readIndex();
    const entries = Object.entries(index)
      .sort((a, b) => Number(b[1]?.lastUsed || b[1]?.savedAt || 0) - Number(a[1]?.lastUsed || a[1]?.savedAt || 0))
      .slice(0, INDEX_ENTRY_LIMIT);
    indexCache = Object.fromEntries(entries);
    try { window.localStorage.setItem(INDEX_KEY, JSON.stringify(indexCache)); }
    catch (_) { /* The image cache remains usable from IndexedDB if LocalStorage is full. */ }
  };

  const setIndexEntry = (key, entry) => {
    readIndex()[key] = entry;
    writeIndex();
  };

  const removeIndexEntry = (key) => {
    delete readIndex()[key];
    writeIndex();
  };

  const openDatabase = () => {
    if (dbPromise) return dbPromise;
    if (!window.indexedDB) return Promise.resolve(null);
    dbPromise = new Promise((resolve) => {
      try {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: "url" });
            store.createIndex("lastUsed", "lastUsed", { unique: false });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
        request.onblocked = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return dbPromise;
  };

  const idbRequest = async (mode, operation) => {
    const db = await openDatabase();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const transaction = db.transaction(STORE_NAME, mode);
        const store = transaction.objectStore(STORE_NAME);
        const request = operation(store);
        request.onsuccess = () => resolve(request.result ?? null);
        request.onerror = () => resolve(null);
        transaction.onabort = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  };

  const readLocalImage = (key) => {
    try { return window.localStorage.getItem(ITEM_PREFIX + key) || ""; }
    catch (_) { return ""; }
  };

  const evictLocalStorage = (incomingSize = 0, protectedKey = "") => {
    const index = readIndex();
    const entries = Object.entries(index)
      .filter(([, item]) => item?.storage === "localStorage")
      .sort((a, b) => Number(a[1]?.lastUsed || a[1]?.savedAt || 0) - Number(b[1]?.lastUsed || b[1]?.savedAt || 0));
    let total = entries.reduce((sum, [, item]) => sum + Number(item?.storedSize || item?.size || 0), 0);
    let count = entries.length;
    for (const [key, item] of entries) {
      if (key === protectedKey) continue;
      if (total + incomingSize <= LOCAL_STORAGE_LIMIT && count < LOCAL_STORAGE_ITEM_LIMIT) break;
      try { window.localStorage.removeItem(ITEM_PREFIX + key); } catch (_) {}
      delete index[key];
      total -= Number(item?.storedSize || item?.size || 0);
      count -= 1;
    }
    writeIndex();
  };

  const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error || new Error("Image conversion failed."));
      reader.readAsDataURL(blob);
    } catch (error) {
      reject(error);
    }
  });

  const removeOtherStorageCopy = async (url, key, keepStorage) => {
    const existing = readIndex()[key];
    if (keepStorage !== "localStorage") {
      try { window.localStorage.removeItem(ITEM_PREFIX + key); } catch (_) {}
    }
    if (keepStorage !== "indexedDB" && existing?.storage === "indexedDB") {
      await idbRequest("readwrite", (store) => store.delete(url));
    }
  };

  const storeSmallImage = async (url, blob, key) => {
    try {
      const dataUrl = await blobToDataUrl(blob);
      const storedSize = dataUrl.length * 2;
      if (!dataUrl.startsWith("data:image/") || storedSize > LOCAL_STORAGE_LIMIT) return false;
      await removeOtherStorageCopy(url, key, "localStorage");
      evictLocalStorage(storedSize, key);
      window.localStorage.setItem(ITEM_PREFIX + key, dataUrl);
      setIndexEntry(key, {
        url,
        storage: "localStorage",
        type: blob.type || "image/*",
        size: blob.size,
        storedSize,
        savedAt: now(),
        lastUsed: now()
      });
      return true;
    } catch (_) {
      return false;
    }
  };

  const trimIndexedDb = async () => {
    const records = await idbRequest("readonly", (store) => store.getAll());
    if (!Array.isArray(records) || !records.length) return;
    let total = records.reduce((sum, item) => sum + Number(item?.size || item?.blob?.size || 0), 0);
    if (total <= INDEXED_DB_LIMIT) return;
    const oldest = [...records].sort((a, b) => Number(a.lastUsed || a.savedAt || 0) - Number(b.lastUsed || b.savedAt || 0));
    for (const item of oldest) {
      if (total <= INDEXED_DB_LIMIT) break;
      await idbRequest("readwrite", (store) => store.delete(item.url));
      const key = cacheKey(item.url);
      if (readIndex()[key]?.storage === "indexedDB") removeIndexEntry(key);
      total -= Number(item?.size || item?.blob?.size || 0);
    }
  };

  const storeLargeImage = async (url, blob, key) => {
    await removeOtherStorageCopy(url, key, "indexedDB");
    const result = await idbRequest("readwrite", (store) => store.put({
      url,
      blob,
      type: blob.type || "image/*",
      size: blob.size,
      savedAt: now(),
      lastUsed: now()
    }));
    if (!result) return false;
    setIndexEntry(key, {
      url,
      storage: "indexedDB",
      type: blob.type || "image/*",
      size: blob.size,
      savedAt: now(),
      lastUsed: now()
    });
    await trimIndexedDb();
    return true;
  };

  const getObjectUrl = (url, blob) => {
    const current = objectUrls.get(url);
    if (current) {
      current.lastUsed = now();
      return current.value;
    }
    let objectUrl = "";
    try { objectUrl = URL.createObjectURL(blob); }
    catch (_) { return url; }
    objectUrls.set(url, { value: objectUrl, lastUsed: now() });
    if (objectUrls.size > 80) {
      const oldest = [...objectUrls.entries()].sort((a, b) => a[1].lastUsed - b[1].lastUsed).slice(0, 20);
      oldest.forEach(([key, value]) => {
        if (key === url) return;
        URL.revokeObjectURL(value.value);
        objectUrls.delete(key);
      });
    }
    return objectUrl;
  };

  const touchIndex = (key) => {
    const entry = readIndex()[key];
    if (!entry) return;
    entry.lastUsed = now();
    setIndexEntry(key, entry);
  };

  const readCached = async (url, key) => {
    const entry = readIndex()[key];
    if (!entry || entry.url !== url) return null;
    const maxAge = ttlFor(url);
    const age = now() - Number(entry.savedAt || 0);
    if (age > maxAge) return { stale: true, entry };

    if (entry.storage === "localStorage") {
      const dataUrl = readLocalImage(key);
      if (dataUrl) {
        touchIndex(key);
        return { value: dataUrl, stale: false, entry };
      }
    } else if (entry.storage === "indexedDB") {
      const record = await idbRequest("readonly", (store) => store.get(url));
      if (record?.blob instanceof Blob) {
        touchIndex(key);
        const updated = { ...record, lastUsed: now() };
        void idbRequest("readwrite", (store) => store.put(updated));
        return { value: getObjectUrl(url, record.blob), stale: false, entry };
      }
    }
    removeIndexEntry(key);
    return null;
  };

  const fetchAndStore = async (url) => {
    const response = await fetch(url, { method: "GET", credentials: "same-origin", cache: "default" });
    if (!response.ok) throw new Error(`Image request failed (${response.status}).`);
    const contentType = String(response.headers.get("content-type") || "").toLowerCase();
    if (!contentType.startsWith("image/")) throw new Error("The requested resource is not an image.");
    const blob = await response.blob();
    if (!blob.size || blob.size > MAX_IMAGE_BYTES) return url;

    // A stale versioned image URL may be redirected to the current version.
    // Store the response under its final URL rather than poisoning the old key.
    const finalUrl = normalizeUrl(response.url || url);
    if (!isCacheableUrl(finalUrl)) return url;
    const finalKey = cacheKey(finalUrl);
    let stored = false;
    if (blob.size <= SMALL_IMAGE_LIMIT) stored = await storeSmallImage(finalUrl, blob, finalKey);
    if (!stored) stored = await storeLargeImage(finalUrl, blob, finalKey);
    return blob.size <= SMALL_IMAGE_LIMIT && stored && readIndex()[finalKey]?.storage === "localStorage"
      ? readLocalImage(finalKey) || finalUrl
      : (stored ? getObjectUrl(finalUrl, blob) : finalUrl);
  };

  const resolve = (source) => {
    const url = normalizeUrl(source);
    if (!url || !isCacheableUrl(url)) return Promise.resolve(String(source || ""));
    if (pendingResolutions.has(url)) return pendingResolutions.get(url);

    const task = (async () => {
      const key = cacheKey(url);
      let cached = null;
      try { cached = await readCached(url, key); } catch (_) {}
      if (cached?.value) return cached.value;

      try {
        return await fetchAndStore(url);
      } catch (error) {
        // Keep a stale copy available when offline or when the server is temporarily unavailable.
        if (cached?.stale) {
          if (cached.entry.storage === "localStorage") return readLocalImage(key) || url;
          if (cached.entry.storage === "indexedDB") {
            const record = await idbRequest("readonly", (store) => store.get(url));
            if (record?.blob instanceof Blob) return getObjectUrl(url, record.blob);
          }
        }
        console.warn("Image cache could not load an image:", error?.message || error);
        return String(source || "");
      }
    })();
    pendingResolutions.set(url, task);
    return task.finally(() => pendingResolutions.delete(url));
  };

  const processImage = (image) => {
    if (!(image instanceof HTMLImageElement)) return;
    if (image.hasAttribute("data-site-asset") || image.hasAttribute("data-site-icon")) return;
    if (image.closest("#shipmentImagePreviewModal, #siteAssetsPanel, #ogImagePreview, #ogImageNewPreview")) return;
    const source = image.getAttribute("data-image-cache-src") || image.getAttribute("src");
    if (!source || /^(data:|blob:)/i.test(source)) return;
    const normalized = normalizeUrl(source);
    if (!isCacheableUrl(normalized)) return;
    if (image.dataset.imageCacheOriginal === normalized && image.dataset.imageCacheResolved) return;
    if (image.dataset.imageCachePending === normalized) return;
    image.dataset.imageCacheOriginal = normalized;
    image.dataset.imageCachePending = normalized;
    void resolve(normalized).then((resolved) => {
      if (image.dataset.imageCacheOriginal !== normalized || image.dataset.imageCachePending !== normalized) return;
      delete image.dataset.imageCachePending;
      image.dataset.imageCacheResolved = resolved || normalized;
      if (resolved && resolved !== normalized) {
        image.setAttribute("src", resolved);
      } else if (!image.getAttribute("src")) {
        image.setAttribute("src", normalized);
      }
    }).catch(() => {
      if (image.dataset.imageCachePending === normalized) delete image.dataset.imageCachePending;
    });
  };

  const scan = (scope = document) => {
    if (scope instanceof HTMLImageElement) processImage(scope);
    scope.querySelectorAll?.("img[data-image-cache-src], img[src]").forEach(processImage);
  };

  const clear = async () => {
    try {
      const keys = Object.keys(readIndex());
      keys.forEach((key) => {
        try { window.localStorage.removeItem(ITEM_PREFIX + key); } catch (_) {}
      });
      indexCache = {};
      try { window.localStorage.removeItem(INDEX_KEY); } catch (_) {}
      const db = await openDatabase();
      if (db) await idbRequest("readwrite", (store) => store.clear());
      objectUrls.forEach((item) => URL.revokeObjectURL(item.value));
      objectUrls.clear();
    } catch (error) {
      console.warn("Image cache could not be cleared:", error?.message || error);
    }
  };

  const cleanupExpiredEntries = async () => {
    const index = readIndex();
    let changed = false;
    for (const [key, entry] of Object.entries(index)) {
      if (!entry?.url || now() - Number(entry.savedAt || 0) <= ttlFor(entry.url)) continue;
      if (entry.storage === "localStorage") {
        try { window.localStorage.removeItem(ITEM_PREFIX + key); } catch (_) {}
      } else if (entry.storage === "indexedDB") {
        await idbRequest("readwrite", (store) => store.delete(entry.url));
      }
      delete index[key];
      changed = true;
    }
    if (changed) writeIndex();
  };

  window.DeliveryApp.imageCache = { resolve, scan, clear, isCacheableUrl };
  void cleanupExpiredEntries();

  // Capture initial public images and dynamically added gallery images. The
  // dashboard's temporary upload/preview data URLs are deliberately excluded.
  scan(document);
  if (typeof MutationObserver === "function") {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === "attributes") {
          if (mutation.target instanceof HTMLImageElement) processImage(mutation.target);
          return;
        }
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === 1) scan(node);
        });
      });
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src", "data-image-cache-src"]
    });
  }
})();
