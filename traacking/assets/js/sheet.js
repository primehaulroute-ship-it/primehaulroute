(() => {
  function initSheet() {
  const panel = document.getElementById("deliveryPanel");
  const handle = panel?.querySelector(".sheet-handle");
  const bottomMapButton = document.getElementById("bottomMap");
  const bottomDeliveryButton = document.getElementById("bottomDelivery");
  const locateButton = document.getElementById("locateButton");
  const resizeHandle = document.getElementById("sidebarResizeHandle");
  let refitFrame = 0;

  function initSidebarResize() {
    if (!panel || !resizeHandle) return;

    const sidebarWidthStorageKey = "logistics-details-sidebar-width";
    let resizing = false;
    let startX = 0;
    let startWidth = 0;

    const getBounds = () => {
      const min = 280;
      const max = Math.min(520, Math.floor(window.innerWidth * 0.5));
      return { min, max: Math.max(min, max) };
    };

    const getSavedSidebarWidth = () => {
      try {
        const saved = Number(window.localStorage.getItem(sidebarWidthStorageKey));
        return Number.isFinite(saved) && saved >= 280 ? saved : null;
      } catch {
        return null;
      }
    };

    const saveSidebarWidth = (width) => {
      try {
        window.localStorage.setItem(sidebarWidthStorageKey, String(Math.round(width)));
      } catch {}
    };

    const setSidebarWidth = (width, shouldPersist = false) => {
      const { min, max } = getBounds();
      const nextWidth = Math.min(max, Math.max(min, width));
      document.documentElement.style.setProperty("--delivery-panel-width", `${nextWidth}px`);
      if (shouldPersist) saveSidebarWidth(nextWidth);
      window.DeliveryApp.map?.positionRouteLoader?.();
      scheduleRouteRefit();
      return nextWidth;
    };

    const applySavedSidebarWidth = () => {
      if (window.innerWidth < 701) return;
      const savedSidebarWidth = getSavedSidebarWidth();
      if (savedSidebarWidth !== null) setSidebarWidth(savedSidebarWidth);
    };

    applySavedSidebarWidth();

    const onPointerDown = (event) => {
      if (window.innerWidth < 701) return;
      event.preventDefault();
      resizing = true;
      startX = event.clientX;
      startWidth = panel.getBoundingClientRect().width;
      resizeHandle.classList.add("dragging");
      document.body.classList.add("sidebar-resizing");
      resizeHandle.setPointerCapture?.(event.pointerId);
    };

    const onPointerMove = (event) => {
      if (!resizing || window.innerWidth < 701) return;
      event.preventDefault();
      setSidebarWidth(startWidth + event.clientX - startX);
    };

    const stopResize = (event) => {
      if (!resizing) return;
      resizing = false;
      resizeHandle.classList.remove("dragging");
      document.body.classList.remove("sidebar-resizing");
      try {
        resizeHandle.releasePointerCapture?.(event?.pointerId);
      } catch {
      }
      if (window.innerWidth >= 701) {
        const width = panel.getBoundingClientRect().width;
        setSidebarWidth(width, true);
      }
      window.DeliveryApp.map?.positionRouteLoader?.();
      refitRouteToVisibleMap({ animate: false });
    };

    resizeHandle.addEventListener("pointerdown", onPointerDown);
    resizeHandle.addEventListener("pointermove", onPointerMove);
    resizeHandle.addEventListener("pointerup", stopResize);
    resizeHandle.addEventListener("pointercancel", stopResize);
    resizeHandle.addEventListener("lostpointercapture", stopResize);
    window.addEventListener("resize", applySavedSidebarWidth);
    window.addEventListener("pagehide", () => {
      if (window.innerWidth >= 701) saveSidebarWidth(panel.getBoundingClientRect().width);
    });
  }

  function setLocateDisabled(disabled) {
    if (locateButton) locateButton.disabled = disabled;
  }

  function setBottomActive(button) {
    [bottomMapButton, bottomDeliveryButton].forEach((btn) => btn?.classList.remove("active"));
    button?.classList.add("active");
  }

  function getDefaultSheetHeight() {
    return Math.min(window.innerHeight * 0.5, window.innerHeight - 20);
  }

  function setSheetHeight(targetHeight) {
    if (!panel || window.innerWidth >= 701) return;
    panel.style.height = `${targetHeight}px`;
    panel.style.maxHeight = `${targetHeight}px`;
    panel.style.minHeight = `${targetHeight}px`;
    window.DeliveryApp.map?.positionRouteLoader?.();
    refitRouteToVisibleMap();
  }

  function setRouteErrorState(isError) {
    if (!panel) return;
    panel.classList.toggle("route-error-sheet", Boolean(isError));

    if (window.innerWidth < 701 && isError) {
      setSheetHeight(getDefaultSheetHeight());
      panel.style.transform = "";
    }
  }

  function refitRouteToVisibleMap(options) {
    const routeBounds = window.DeliveryApp.map?.state?.routePolyline?.getBounds();
    if (routeBounds) window.DeliveryApp.map.fitRouteToMap(routeBounds, options);
  }

  function scheduleRouteRefit() {
    if (refitFrame) return;
    refitFrame = requestAnimationFrame(() => {
      refitFrame = 0;
      window.DeliveryApp.map?.positionRouteLoader?.();
      refitRouteToVisibleMap({ animate: false });
    });
  }

  function trackRouteDuringSheetTransition(duration) {
    const startTime = performance.now();

    const update = (currentTime) => {
      window.DeliveryApp.map?.positionRouteLoader?.();
      refitRouteToVisibleMap({ animate: false });
      if (currentTime - startTime < duration) requestAnimationFrame(update);
    };

    requestAnimationFrame(update);
  }

  function closeDeliverySheet() {
    if (!panel) return;
    panel.style.display = "none";
    setLocateDisabled(false);
    window.DeliveryApp.map?.setMapInteractionsEnabled(true);
    panel.style.transform = "";
    panel.style.transition = "";
    window.DeliveryApp.map?.positionRouteLoader?.();
    refitRouteToVisibleMap();
    setBottomActive(bottomMapButton);

    const mapBtn = bottomMapButton;
    mapBtn.style.transform = "scale(.92)";
    requestAnimationFrame(() => {
      mapBtn.style.transform = "scale(1)";
    });
  }

  bottomDeliveryButton?.addEventListener("click", () => {
    setBottomActive(bottomDeliveryButton);
    panel.style.display = "block";
    setLocateDisabled(true);
    if (window.innerWidth < 701) {
      setSheetHeight(window.innerHeight * 0.5);
    }
  });

  bottomMapButton?.addEventListener("click", () => {
    closeDeliverySheet();
  });

  const sheetImage = document.getElementById("sheetImage");
  const imageDots = document.getElementById("imageDots");
  const imageFrame = document.querySelector(".image-frame");
  const imagePrev = document.getElementById("imagePrev");
  const imageNext = document.getElementById("imageNext");
  let imageImages = window.DeliveryApp?.config?.imageImages || [];

  const renderImageDots = () => {
    if (!imageDots) return;
    imageDots.innerHTML = "";
    imageImages.forEach((_, index) => {
      const dot = document.createElement("span");
      if (!index) dot.classList.add("active");
      imageDots.appendChild(dot);
    });
  };

  const updateGalleryControls = () => {
    const hasMultipleImages = imageImages.length > 1;
    if (imagePrev) imagePrev.hidden = !hasMultipleImages;
    if (imageNext) imageNext.hidden = !hasMultipleImages;
    if (imageDots) imageDots.style.display = hasMultipleImages ? "flex" : "none";
  };

  window.addEventListener("deliveryDataReady", () => {
    imageImages = window.DeliveryApp?.config?.imageImages || [];
    renderImageDots();
    updateGalleryControls();
    if (imageImages.length && sheetImage) showImage(0);
  }, { once: true });

  if (sheetImage && imageDots) {
    let currentImage = 0;
    let imageRequest = 0;

    const finishImageLoad = (request) => {
      if (request !== imageRequest) return;
      imageFrame?.classList.remove("loading");
      sheetImage.removeAttribute("aria-busy");
    };

    sheetImage.addEventListener("load", () => finishImageLoad(Number(sheetImage.dataset.request)));
    sheetImage.addEventListener("error", () => finishImageLoad(Number(sheetImage.dataset.request)));

    function showImage(index) {
      currentImage = (index + imageImages.length) % imageImages.length;
      imageRequest += 1;
      sheetImage.dataset.request = String(imageRequest);
      imageFrame?.classList.add("loading");
      sheetImage.setAttribute("aria-busy", "true");
      const imageUrl = imageImages[currentImage];
      const cache = window.DeliveryApp?.imageCache;
      Promise.resolve(typeof cache?.resolve === "function" ? cache.resolve(imageUrl) : imageUrl)
        .then((resolvedUrl) => {
          if (request !== imageRequest || !resolvedUrl) return;
          sheetImage.src = resolvedUrl;
        })
        .catch(() => {
          if (request === imageRequest) sheetImage.src = imageUrl;
        });
      [...imageDots.children].forEach((dot, dotIndex) => dot.classList.toggle("active", dotIndex === currentImage));
    }

    document.getElementById("imagePrev")?.addEventListener("click", () => showImage(currentImage - 1));
    document.getElementById("imageNext")?.addEventListener("click", () => showImage(currentImage + 1));

    if (imageFrame) {
      let startX = 0;
      let startY = 0;
      let swipeDirection = null;
      let swiping = false;

      imageFrame.addEventListener("pointerdown", (event) => {
        if (window.innerWidth >= 701) return;
        startX = event.clientX;
        startY = event.clientY;
        swipeDirection = null;
        swiping = true;
      });

      imageFrame.addEventListener("pointermove", (event) => {
        if (!swiping || window.innerWidth >= 701) return;

        const deltaX = event.clientX - startX;
        const deltaY = event.clientY - startY;
        if (!swipeDirection && (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8)) {
          swipeDirection = Math.abs(deltaX) > Math.abs(deltaY) ? "horizontal" : "vertical";
        }
        if (swipeDirection === "horizontal") event.preventDefault();
      });

      imageFrame.addEventListener("pointerup", (event) => {
        if (!swiping || window.innerWidth >= 701) return;

        const deltaX = event.clientX - startX;
        if (swipeDirection === "horizontal" && Math.abs(deltaX) > 40) {
          showImage(currentImage + (deltaX < 0 ? 1 : -1));
        }
        swiping = false;
        swipeDirection = null;
      });

      imageFrame.addEventListener("pointercancel", () => {
        swiping = false;
        swipeDirection = null;
      });
    }

    renderImageDots();
    if (imageImages.length) showImage(0);
  }

  if (panel && handle) {
    let startY = 0;
    let startHeight = 0;
    let currentY = 0;
    let dragging = false;
    let moved = false;
    let isExpanded = false;

    const getSheetMaxHeight = () => Math.min(window.innerHeight * 0.85, window.innerHeight - 20);
    const getSheetMinHeight = () => Math.min(window.innerHeight * 0.5, window.innerHeight - 20);

    const resetPosition = () => {
      panel.style.transition = "";
      panel.style.transform = "";
      panel.style.height = "";
      panel.style.maxHeight = "";
      panel.style.minHeight = "";
    };

    const beginDrag = (event) => {
      if (window.innerWidth >= 701) return;
      if (document.body.classList.contains("route-error-active")) return;
      startY = event.clientY ?? event.touches?.[0]?.clientY ?? 0;
      startHeight = panel.offsetHeight;
      currentY = startY;
      dragging = true;
      moved = false;
      handle.classList.add("dragging");
      panel.style.transition = "none";
      panel.style.height = `${startHeight}px`;
      panel.style.maxHeight = `${startHeight}px`;
      panel.style.minHeight = `${startHeight}px`;
      try {
        handle.setPointerCapture?.(event.pointerId);
      } catch {
      }
    };

    const moveDrag = (event) => {
      if (!dragging || window.innerWidth >= 701) return;
      const nextY = event.clientY ?? event.touches?.[0]?.clientY ?? currentY;
      const delta = nextY - startY;

      if (delta !== 0) {
        event.preventDefault();
        moved = true;
        currentY = nextY;

        const minHeight = getSheetMinHeight();
        const maxHeight = getSheetMaxHeight();
        const nextHeight = Math.min(maxHeight, Math.max(minHeight, startHeight - delta));
        const downwardOffset = Math.max(0, delta - (startHeight - minHeight));
        panel.style.height = `${nextHeight}px`;
        panel.style.maxHeight = `${nextHeight}px`;
        panel.style.minHeight = `${nextHeight}px`;
        panel.style.transform = `translateY(${downwardOffset}px)`;
        scheduleRouteRefit();
      }
    };

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      handle.classList.remove("dragging");
      try {
        handle.releasePointerCapture?.(event?.pointerId);
      } catch {
      }

      const delta = currentY - startY;
      const minHeight = getSheetMinHeight();
      const maxHeight = getSheetMaxHeight();

      panel.style.transition = "height .32s cubic-bezier(.22, 1, .36, 1), transform .32s cubic-bezier(.22, 1, .36, 1)";

      if (moved && delta > 70) {
        panel.style.transform = "translateY(100%)";
        trackRouteDuringSheetTransition(320);
        setTimeout(() => {
          closeDeliverySheet();
          panel.style.transform = "";
          panel.style.transition = "";
          isExpanded = false;
        }, 320);
        return;
      }

      if (moved && delta < -40) {
        const targetHeight = maxHeight;
        panel.style.height = `${targetHeight}px`;
        panel.style.maxHeight = `${targetHeight}px`;
        panel.style.minHeight = `${targetHeight}px`;
        isExpanded = true;
      } else {
        const targetHeight = isExpanded ? maxHeight : minHeight;
        panel.style.height = `${targetHeight}px`;
        panel.style.maxHeight = `${targetHeight}px`;
        panel.style.minHeight = `${targetHeight}px`;
        isExpanded = targetHeight > minHeight + 10;
      }

      panel.style.transform = "";

      trackRouteDuringSheetTransition(320);

      setTimeout(() => {
        panel.style.transition = "";
        window.DeliveryApp.map?.positionRouteLoader?.();
        refitRouteToVisibleMap();
      }, 250);
    };

    handle.addEventListener("pointerdown", beginDrag);
    handle.addEventListener("pointermove", moveDrag);
    handle.addEventListener("pointerup", endDrag);
    handle.addEventListener("pointercancel", endDrag);
  }

  const syncDeliveryLayout = () => {
    if (window.innerWidth >= 701) {
      panel.style.display = "block";
      setLocateDisabled(true);
      window.DeliveryApp.map?.setMapInteractionsEnabled(true);
      panel.style.transform = "";
      panel.style.transition = "";
    }
  };

  window.addEventListener("routeErrorStateChanged", (event) => {
    setRouteErrorState(Boolean(event.detail?.active));
  });

  initSidebarResize();

  window.addEventListener("resize", () => {
    syncDeliveryLayout();
    if (window.innerWidth < 701) {
      panel.style.display = "block";
      const defaultHeight = getDefaultSheetHeight();
      const routeErrorActive = document.body.classList.contains("route-error-active");
      panel.style.height = `${defaultHeight}px`;
      panel.style.maxHeight = `${routeErrorActive ? defaultHeight : Math.min(window.innerHeight * 0.85, window.innerHeight - 20)}px`;
      panel.style.minHeight = `${defaultHeight}px`;
      if (routeErrorActive) panel.style.transform = "";
      setBottomActive(bottomDeliveryButton);
    }
  });

  if (window.innerWidth < 701) {
    panel.style.display = "block";
    setLocateDisabled(true);
    window.DeliveryApp.map?.setMapInteractionsEnabled(false);
    const defaultHeight = getDefaultSheetHeight();
    const routeErrorActive = document.body.classList.contains("route-error-active");
    panel.style.height = `${defaultHeight}px`;
    panel.style.maxHeight = `${routeErrorActive ? defaultHeight : Math.min(window.innerHeight * 0.85, window.innerHeight - 20)}px`;
    panel.style.minHeight = `${defaultHeight}px`;
    window.DeliveryApp.map?.positionRouteLoader?.();
    setBottomActive(bottomDeliveryButton);
  }

  window.DeliveryApp.sheet = {
    closeDeliverySheet,
    setBottomActive,
    setRouteErrorState
  };

  // Catch route errors that may have been raised before this sheet module
  // finished initializing.
  setRouteErrorState(document.body.classList.contains("route-error-active"));
  }

  initSheet();
})();
