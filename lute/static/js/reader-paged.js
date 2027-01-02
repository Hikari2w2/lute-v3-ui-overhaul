"use strict";

/**
 * Lute v3 — Horizontal Paged Reader Engine (PC Phase 2)
 *
 * Active ONLY on desktop (> 980px), non-media books (body:not(.has-media-book)),
 * and outside fullscreen. Uses CSS Multi-Column + GPU translate3d without
 * mutating #thetext DOM or inline styles on <p> / span.textitem.
 *
 * Performance architecture:
 * - Single relayout() per panel toggle (transitionend + backup timer).
 * - Debounced ResizeObserver / window resize with anchor captured once.
 * - O(log N) binary search over cached span.textitem[data-order] elements.
 * - Cached rendered line pitch & text revision tagging (zero redundant reflows).
 */
(function () {
  const MODE_KEY = "lute_pc_read_mode";
  const MODE_VIDEO_KEY = "lute_pc_read_mode_video";
  function getReadModeKey() {
    return document.documentElement.getAttribute("data-pc-book-kind") === "video"
      ? MODE_VIDEO_KEY
      : MODE_KEY;
  }
  const END_ACTION_KEY = "lute_pc_paged_end_action";
  const END_BTN_KEY = "lute_pc_paged_end_btn";
  const END_GUARD_KEY = "lute_pc_paged_end_guard";
  const POS_KEY = "lute_pc_paged_pos";
  const AUDIO_AUTOHIDE_KEY = "lute_pc_audio_autohide";
  const END_GUARD_MS = 950;
  const MAX_POS_ENTRIES = 40;

  const state = {
    mode: "scroll",
    endAction: "bounce",
    endBtnMode: "split",
    endGuard: true,
    endGuardActive: false,
    endGuardTimer: 0,
    sheetIndex: 0,
    totalSheets: 1,
    cols: 1,
    colW: 0,
    gap: 24,
    clipW: 0,
    stride: 0,
    stageH: 0,
    linePx: 30,
    isRtl: false,
    pendingLanding: null, // 'first' | 'last' | null
    navAnchor: null,
    lastAnchor: null,
    isRelayouting: false,
    relayoutRaf: 0,
    imgRelayoutRaf: 0,
    sheetFadeTimer: 0,
    bounceTimer: 0,
    nudgeTimer: 0,
    initialized: false,
    progressRenderKey: "",
    // Revision & DOM measurement caches
    textRev: 0,
    taggedTextRev: -1,
    cachedItemsRev: -1,
    cachedItems: null,
    cachedOrderMap: null,
    cachedLinePxKey: "",
    cachedLinePx: 0,
    lastLayoutSig: "",
    lastGeomSig: "",
    // Restoration state (Paged + Scroll)
    restoringAnchor: null,
    restoringAnchorTimer: 0,
    scrollRestorePending: false,
    scrollRestoreTimer: 0,
    scrollSaveDebounceTimer: 0,
    // Transition & resize coalescing
    transitionPending: false,
    transitionAnchor: null,
    transitionTimer: 0,
    resizeDebounceTimer: 0,
    resizeAnchor: null,
    wasColResizing: false,
    lastObservedLeftW: 0,
    lastObservedVh: 0,
    // Fullscreen suspension state
    fsSuspended: false,
    fsSavedAnchor: null
  };

  let _els = null;
  let _paneResizeObs = null;
  let _htmlAttrObs = null;

  function readStorage(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }

  function normalizeMode(v) {
    return v === "paged" ? "paged" : "scroll";
  }

  function normalizeEndAction(v) {
    if (v === "next" || v === "mark_next") return v;
    return "bounce";
  }

  function normalizeEndBtnMode(v) {
    return v === "single" ? "single" : "split";
  }

  function prefersReducedMotion() {
    try {
      return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      return false;
    }
  }

  function getEls() {
    if (_els && _els.scrollEl && _els.scrollEl.isConnected) return _els;
    _els = {
      scrollEl: document.getElementById("media-text-scroll"),
      viewportEl: document.getElementById("lute-paged-viewport"),
      trackEl: document.getElementById("lute-paged-track"),
      theText: document.getElementById("thetext"),
      titleEl: document.getElementById("thetexttitle"),
      prevBtn: document.getElementById("lute-paged-prev"),
      nextBtn: document.getElementById("lute-paged-next"),
      endGroupEl: document.getElementById("lute-paged-end-group"),
      endKnownBtn: document.getElementById("lute-paged-end-known"),
      endNextBtn: document.getElementById("lute-paged-end-next"),
      barEl: document.getElementById("lute-paged-bar"),
      progressEl: document.getElementById("lute-paged-progress"),
      counterEl: document.getElementById("lute-paged-counter"),
      footerEl: document.getElementById("reading-footer"),
      finalControlsEl: document.getElementById("final_page_controls"),
      leftPane: document.getElementById("read_pane_left"),
      rightPane: document.getElementById("read_pane_right"),
      container: document.getElementById("read_pane_container"),
      headerEl: document.getElementById("reading-header"),
      audioEl: document.getElementById("audio-player-container"),
      pcMiniPlayer: document.getElementById("pc-mini-player"),
      mediaPodcastBar: document.getElementById("media-podcast-bar"),
      modeGroup: document.getElementById("rm-pc-read-mode-group"),
      endGroup: document.getElementById("rm-pc-paged-end-group"),
      endBtnGroup: document.getElementById("rm-pc-paged-end-btn-group"),
      endGuardSwitch: document.getElementById("rm-pc-paged-end-guard-switch")
    };
    return _els;
  }

  function getBookId() {
    const bEl = document.getElementById("book_id");
    return bEl && bEl.value != null ? String(bEl.value).trim() : "";
  }

  function readPosMap() {
    const raw = readStorage(POS_KEY, "");
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function writePosMap(map) {
    try {
      const keys = Object.keys(map);
      if (keys.length > MAX_POS_ENTRIES) {
        keys.sort(function (a, b) {
          const ta = (map[a] && map[a].ts) || 0;
          const tb = (map[b] && map[b].ts) || 0;
          return ta - tb;
        });
        const dropCount = keys.length - MAX_POS_ENTRIES;
        for (let i = 0; i < dropCount; i++) {
          delete map[keys[i]];
        }
      }
      writeStorage(POS_KEY, JSON.stringify(map));
    } catch (e) {}
  }

  function getSavedPositionForPage(pageNum) {
    const bookId = getBookId();
    if (!bookId) return null;
    const map = readPosMap();
    const entry = map[bookId];
    if (!entry || typeof entry !== "object") return null;
    if (Number(entry.pageNum) !== Number(pageNum)) return null;
    return {
      pageNum: Number(entry.pageNum),
      anchorOrder: entry.anchorOrder != null ? String(entry.anchorOrder) : null,
      isTitle: Boolean(entry.isTitle),
      sheetIndex: Math.max(0, parseInt(entry.sheetIndex, 10) || 0),
      geomSig: typeof entry.geomSig === "string" ? entry.geomSig : "",
      atTop: Boolean(entry.atTop),
      atBottom: Boolean(entry.atBottom),
      scrollOffsetPx: typeof entry.scrollOffsetPx === "number" && isFinite(entry.scrollOffsetPx) ? entry.scrollOffsetPx : 0
    };
  }

  function clearRestoringAnchor() {
    if (state.restoringAnchorTimer) {
      clearTimeout(state.restoringAnchorTimer);
      state.restoringAnchorTimer = 0;
    }
    state.restoringAnchor = null;
  }

  function armRestoringAnchor(anchor) {
    clearRestoringAnchor();
    if (!anchor) return;
    state.restoringAnchor = anchor;
    state.restoringAnchorTimer = setTimeout(function () {
      state.restoringAnchorTimer = 0;
      const settled = state.restoringAnchor;
      state.restoringAnchor = null;
      if (isActive() && settled) {
        savePagedPosition(captureAnchor(), { allowWhileLoading: true });
      }
    }, 2000);
  }

  function clearScrollRestorePending() {
    if (state.scrollRestoreTimer) {
      clearTimeout(state.scrollRestoreTimer);
      state.scrollRestoreTimer = 0;
    }
    state.scrollRestorePending = false;
  }

  function hasPendingImages() {
    const els = getEls();
    if (!els.theText) return false;
    const imgs = els.theText.querySelectorAll("img");
    for (let i = 0; i < imgs.length; i++) {
      if (!imgs[i].complete) return true;
    }
    return false;
  }

  function savePagedPosition(anchorOverride, opts) {
    if (!isDesktopTextBook()) return;
    const bookId = getBookId();
    if (!bookId) return;
    const els = getEls();
    const allowWhileLoading = Boolean(opts && opts.allowWhileLoading);
    if (!allowWhileLoading) {
      if (els.scrollEl && els.scrollEl.classList.contains("lute-page-loading")) return;
      if (window.__luteChangingPage) return;
      if (isActive() && state.restoringAnchor) return;
      if (!isActive() && state.scrollRestorePending) return;
    }
    const { items } = getOrderedTextItems();
    const hasTitle = Boolean(els.titleEl && !els.titleEl.classList.contains("hide"));
    if (!items.length && !hasTitle) return;

    const meta = getPageMeta();
    const map = readPosMap();

    if (isActive()) {
      const anchor = anchorOverride || captureAnchor();
      map[bookId] = {
        pageNum: meta.pageNum,
        anchorOrder: anchor && anchor.order != null ? String(anchor.order) : null,
        isTitle: Boolean(anchor && anchor.isTitle),
        sheetIndex: Math.max(0, state.sheetIndex),
        geomSig: state.lastGeomSig || "",
        atTop: state.sheetIndex === 0,
        atBottom: false,
        scrollOffsetPx: 0,
        ts: Date.now()
      };
    } else {
      const scrollY = window.scrollY || 0;
      const maxScroll = Math.max(0, (document.documentElement.scrollHeight || 0) - (window.innerHeight || 0));
      const forceTop = Boolean(anchorOverride && anchorOverride.atTop);
      const atTop = forceTop || (!anchorOverride && scrollY <= 4);
      const atBottom = !atTop && !anchorOverride && maxScroll > 8 && (maxScroll - scrollY) <= 44;
      const anchor = atTop ? null : (anchorOverride || captureAnchor());
      let scrollOffsetPx = 0;
      if (!atTop && anchor && !anchorOverride) {
        const el = resolveAnchorElement(anchor);
        if (el) {
          const rawOff = el.getBoundingClientRect().top - (getHeaderBottom() + 18);
          scrollOffsetPx = Math.round(Math.max(-400, Math.min(400, rawOff)));
        }
      }
      map[bookId] = {
        pageNum: meta.pageNum,
        anchorOrder: !atTop && anchor && anchor.order != null ? String(anchor.order) : null,
        isTitle: atTop ? (meta.pageNum === 1) : Boolean(anchor && anchor.isTitle),
        sheetIndex: 0,
        geomSig: "",
        atTop: atTop,
        atBottom: atBottom,
        scrollOffsetPx: scrollOffsetPx,
        ts: Date.now()
      };
    }

    writePosMap(map);
  }

  function clearEndGuard() {
    if (state.endGuardTimer) {
      clearTimeout(state.endGuardTimer);
      state.endGuardTimer = 0;
    }
    state.endGuardActive = false;
    const els = getEls();
    if (els.endKnownBtn) {
      els.endKnownBtn.classList.remove("is-end-guarding");
      els.endKnownBtn.removeAttribute("aria-disabled");
    }
  }

  function armEndGuard() {
    if (!state.endGuard || !isActive() || state.totalSheets <= 1) {
      clearEndGuard();
      return;
    }
    if (state.endGuardTimer) {
      clearTimeout(state.endGuardTimer);
      state.endGuardTimer = 0;
    }
    state.endGuardActive = true;
    const els = getEls();
    if (els.endKnownBtn) {
      els.endKnownBtn.classList.remove("is-end-guarding");
      void els.endKnownBtn.offsetWidth;
      els.endKnownBtn.classList.add("is-end-guarding");
      els.endKnownBtn.setAttribute("aria-disabled", "true");
    }
    state.endGuardTimer = setTimeout(function () {
      state.endGuardTimer = 0;
      clearEndGuard();
    }, END_GUARD_MS);
  }

  function scheduleIllustrationRelayout() {
    state.lastLayoutSig = "";
    if (!isActive() || state.transitionPending) return;
    if (state.imgRelayoutRaf) return;
    state.imgRelayoutRaf = requestAnimationFrame(function () {
      state.imgRelayoutRaf = 0;
      if (!isActive() || state.transitionPending) return;
      const anchor = state.restoringAnchor || state.lastAnchor || captureAnchor();
      const keep = Boolean(state.restoringAnchor || (state.lastAnchor && state.lastAnchor.order != null));
      relayout({ immediate: true, anchor: anchor, keepAnchor: keep, force: true });
      if (state.restoringAnchor && !hasPendingImages()) {
        clearRestoringAnchor();
        savePagedPosition(captureAnchor(), { allowWhileLoading: true });
      }
    });
  }

  function eagerLoadIllustrations() {
    const els = getEls();
    if (!els.theText) return;
    const imgs = els.theText.querySelectorAll("img.book-illustration, img");
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      try {
        img.loading = "eager";
        img.setAttribute("loading", "eager");
        img.decoding = "async";
      } catch (e) {}
      if (!img.complete && !img.__pagedEagerBound) {
        img.__pagedEagerBound = true;
        const onImgReady = function () {
          if (isActive()) {
            scheduleIllustrationRelayout();
          }
        };
        img.addEventListener("load", onImgReady, { once: true });
        img.addEventListener("error", onImgReady, { once: true });
        if (typeof img.decode === "function") {
          try {
            img.decode().then(onImgReady, function () {});
          } catch (e) {}
        }
      }
    }
  }

  function isDesktopViewport() {
    return window.innerWidth > 980;
  }

  function isMediaBook() {
    return Boolean(document.body && document.body.classList.contains("has-media-book"));
  }

  function isFullscreenActive() {
    return Boolean(document.body && document.body.classList.contains("media-fullscreen-active"));
  }

  function isClassicAudio() {
    return Boolean(document.body && document.body.classList.contains("has-classic-audio"));
  }

  function isPanelsHidden() {
    if (document.documentElement.getAttribute("data-pc-panels-hidden") === "1") return true;
    const els = getEls();
    return Boolean(els.container && els.container.classList.contains("focus-mode-active"));
  }

  function isLeftAudioAutoHidden() {
    if (document.documentElement.getAttribute("data-pc-audio-autohide") === "1") return true;
    return readStorage(AUDIO_AUTOHIDE_KEY, "0") === "1";
  }

  function getLeftAudioMetrics() {
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    const empty = { active: false, overlapPx: 0, topPx: vh, bottomPx: 18, heightPx: 0 };
    const media = isMediaBook();
    const classic = isClassicAudio();
    if (!media && !classic) return empty;
    if (isLeftAudioAutoHidden()) return empty;

    const els = getEls();
    const leftPane = els.leftPane;
    const panelsHidden = isPanelsHidden();
    const miniLeft = document.documentElement.getAttribute("data-pc-mini-pos") === "left";

    if (media) {
      let barEl = null;
      if (panelsHidden) {
        barEl = els.pcMiniPlayer || document.getElementById("pc-mini-player");
      } else if (
        document.body.classList.contains("media-podcast-active") &&
        miniLeft
      ) {
        barEl = els.mediaPodcastBar || document.getElementById("media-podcast-bar");
      }
      if (!barEl || !leftPane) return empty;

      const cs = window.getComputedStyle(barEl);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return empty;

      const aRect = barEl.getBoundingClientRect();
      const leftRect = leftPane.getBoundingClientRect();
      if (aRect.width < 10 || aRect.height < 10 || leftRect.width < 10) return empty;

      const horizOverlap = aRect.right > leftRect.left + 4 && aRect.left < leftRect.right - 4;
      if (!horizOverlap) return empty;

      const overlapFromBottom = Math.max(0, vh - aRect.top);
      if (overlapFromBottom <= 0) return empty;

      const bottomPx = Math.max(10, Math.round(vh - aRect.bottom));
      return {
        active: true,
        overlapPx: Math.ceil(overlapFromBottom),
        topPx: Math.floor(aRect.top),
        bottomPx: bottomPx,
        heightPx: Math.ceil(aRect.height)
      };
    }

    const audioEl = els.audioEl;

    if (!audioEl || !leftPane) {
      if (panelsHidden || miniLeft) {
        return { active: true, overlapPx: 96, topPx: vh - 96, bottomPx: 18, heightPx: 76 };
      }
      return empty;
    }

    const cs = window.getComputedStyle(audioEl);
    if (cs.display === "none" || cs.visibility === "hidden") return empty;

    const aRect = audioEl.getBoundingClientRect();
    const leftRect = leftPane.getBoundingClientRect();
    if (aRect.width < 10 || aRect.height < 10 || leftRect.width < 10) {
      if (panelsHidden || miniLeft) {
        return { active: true, overlapPx: 96, topPx: vh - 96, bottomPx: 18, heightPx: 76 };
      }
      return empty;
    }

    // Only discount audio when it actually overlaps #read_pane_left horizontally
    const horizOverlap = aRect.right > leftRect.left + 4 && aRect.left < leftRect.right - 4;
    if (!horizOverlap) return empty;

    const overlapFromBottom = Math.max(0, vh - aRect.top);
    if (overlapFromBottom <= 0) return empty;

    const bottomPx = Math.max(10, Math.round(vh - aRect.bottom));
    return {
      active: true,
      overlapPx: Math.ceil(overlapFromBottom),
      topPx: Math.floor(aRect.top),
      bottomPx: bottomPx,
      heightPx: Math.ceil(aRect.height)
    };
  }

  function getLeftAudioOverlapPx() {
    return getLeftAudioMetrics().overlapPx;
  }

  function isDesktopTextBook() {
    return isDesktopViewport() && !isFullscreenActive();
  }

  function isActive() {
    return isDesktopTextBook() && state.mode === "paged";
  }

  function getPageMeta() {
    const pEl = document.getElementById("page_num");
    const cEl = document.getElementById("page_count");
    const pageNum = Math.max(1, parseInt(pEl ? pEl.value : "1", 10) || 1);
    const pageCount = Math.max(1, parseInt(cEl ? cEl.value : "1", 10) || 1);
    return { pageNum, pageCount };
  }

  function isRtlText() {
    const rtlInput = document.getElementById("lang_is_rtl");
    if (rtlInput && String(rtlInput.value).toLowerCase() === "true") return true;
    const els = getEls();
    if (els.theText) {
      return window.getComputedStyle(els.theText).direction === "rtl";
    }
    return false;
  }

  function setCssVarIfChanged(el, name, value) {
    if (!el) return;
    if (el.style.getPropertyValue(name) !== value) {
      el.style.setProperty(name, value);
    }
  }

  function invalidateTextCaches() {
    state.textRev++;
    state.cachedItemsRev = -1;
    state.cachedItems = null;
    state.cachedOrderMap = null;
    state.taggedTextRev = -1;
    state.cachedLinePxKey = "";
    state.cachedLinePx = 0;
    state.lastLayoutSig = "";
  }

  /**
   * Cache non-empty span.textitem[data-order] elements + O(1) order lookup map
   * per text revision. Pure attribute/string scan (ZERO layout reads).
   */
  function getOrderedTextItems() {
    const els = getEls();
    if (!els.theText) {
      return { items: [], orderMap: new Map() };
    }
    if (
      state.cachedItemsRev === state.textRev &&
      state.cachedItems &&
      (!state.cachedItems.length || state.cachedItems[0].isConnected)
    ) {
      return { items: state.cachedItems, orderMap: state.cachedOrderMap };
    }

    const raw = els.theText.querySelectorAll("span.textitem[data-order]");
    const items = [];
    const orderMap = new Map();
    for (let i = 0; i < raw.length; i++) {
      const it = raw[i];
      const txt = it.textContent;
      if (!txt || txt === "\u200B" || txt.trim() === "") continue;
      items.push(it);
      const ord = it.getAttribute("data-order");
      if (ord != null && !orderMap.has(ord)) {
        orderMap.set(ord, it);
      }
    }

    state.cachedItems = items;
    state.cachedOrderMap = orderMap;
    state.cachedItemsRev = state.textRev;
    return { items, orderMap };
  }

  function clearParagraphGapClasses() {
    const els = getEls();
    if (!els.theText) return;
    const paras = els.theText.querySelectorAll(
      "p.lute-paged-spacer-p, p.lute-paged-gap-1, p.lute-paged-gap-2, p.lute-paged-gap-3, " +
      "p.lute-paged-gap-after-1, p.lute-paged-gap-after-2, p.lute-paged-gap-after-3"
    );
    for (let i = 0; i < paras.length; i++) {
      paras[i].classList.remove(
        "lute-paged-spacer-p",
        "lute-paged-gap-1",
        "lute-paged-gap-2",
        "lute-paged-gap-3",
        "lute-paged-gap-after-1",
        "lute-paged-gap-after-2",
        "lute-paged-gap-after-3"
      );
    }
    state.taggedTextRev = -1;
  }

  /**
   * Collapse empty spacer <p>s and transfer their vertical rhythm into
   * margin-bottom on the PRECEDING content paragraph (so column tops never
   * inherit a leaked 1-line margin-top offset).
   */
  function tagEmptyParagraphs(force) {
    if (!force && state.taggedTextRev === state.textRev) return;
    const els = getEls();
    if (!els.theText) return;
    const paras = els.theText.querySelectorAll("p");
    let prevContentPara = null;
    let pendingGaps = 0;

    for (let i = 0; i < paras.length; i++) {
      const p = paras[i];
      p.classList.remove(
        "lute-paged-spacer-p",
        "lute-paged-gap-1",
        "lute-paged-gap-2",
        "lute-paged-gap-3",
        "lute-paged-gap-after-1",
        "lute-paged-gap-after-2",
        "lute-paged-gap-after-3"
      );

      const hasMedia = Boolean(p.querySelector("img, .book-illustration"));
      const stripped = (p.textContent || "").replace(/[\s\u200B\u00A0]+/g, "");
      const isEmptySpacer = !hasMedia && stripped.length === 0;

      if (isEmptySpacer) {
        p.classList.add("lute-paged-spacer-p");
        if (prevContentPara) {
          pendingGaps = Math.min(3, pendingGaps + 1);
        }
      } else {
        if (prevContentPara && pendingGaps > 0) {
          prevContentPara.classList.add(`lute-paged-gap-after-${pendingGaps}`);
        }
        prevContentPara = p;
        pendingGaps = 0;
      }
    }

    state.taggedTextRev = state.textRev;
  }

  function clearPagedVars() {
    const els = getEls();
    const vars = [
      "--paged-col-w",
      "--paged-col-gap",
      "--paged-clip-w",
      "--paged-stage-h",
      "--paged-line-px",
      "--paged-para-gap",
      "--paged-audio-reserve",
      "--paged-pad-top",
      "--paged-pad-bottom",
      "--paged-nav-top",
      "--paged-bottom-pad",
      "--paged-footer-bottom",
      "--paged-footer-reserve",
      "--paged-cols"
    ];
    [els.scrollEl, els.viewportEl].forEach((node) => {
      if (!node) return;
      for (let i = 0; i < vars.length; i++) {
        node.style.removeProperty(vars[i]);
      }
    });
    if (els.trackEl) {
      clearSheetFade();
      els.trackEl.style.removeProperty("transform");
      els.trackEl.style.removeProperty("transition");
    }
    if (els.scrollEl) {
      els.scrollEl.classList.remove(
        "is-last-sheet",
        "is-first-sheet",
        "has-paged-audio-left",
        "is-paged-footer-beside-audio",
        "is-paged-footer-compact-stack",
        "is-paged-footer-above-audio"
      );
    }
    if (els.barEl) {
      els.barEl.classList.add("is-single-sheet");
      els.barEl.setAttribute("aria-hidden", "true");
    }
    if (els.endGroupEl) {
      els.endGroupEl.setAttribute("aria-hidden", "true");
      els.endGroupEl.classList.remove("is-paged-nudge");
    }
    clearEndGuard();
    state.lastLayoutSig = "";
    clearParagraphGapClasses();
  }

  function syncMenuUI() {
    const els = getEls();
    if (els.modeGroup) {
      const btns = els.modeGroup.querySelectorAll("[data-pc-read-mode]");
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        const active = b.getAttribute("data-pc-read-mode") === state.mode;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      }
    }
    if (els.endGroup) {
      const btns = els.endGroup.querySelectorAll("[data-pc-paged-end]");
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        const active = b.getAttribute("data-pc-paged-end") === state.endAction;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      }
    }
    if (els.endBtnGroup) {
      const btns = els.endBtnGroup.querySelectorAll("[data-pc-paged-end-btn]");
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        const active = b.getAttribute("data-pc-paged-end-btn") === state.endBtnMode;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      }
    }
    if (els.endGuardSwitch) {
      els.endGuardSwitch.checked = Boolean(state.endGuard);
    }
  }

  function syncHtmlAttr() {
    if (isDesktopViewport()) {
      document.documentElement.setAttribute("data-pc-read-mode", state.mode);
      document.documentElement.setAttribute("data-pc-paged-end-btn", state.endBtnMode);
    } else {
      document.documentElement.removeAttribute("data-pc-read-mode");
      document.documentElement.removeAttribute("data-pc-paged-end-btn");
    }
  }

  function hideTooltipSafe() {
    if (window.LutePcTermCard && typeof window.LutePcTermCard.hideTooltip === "function") {
      window.LutePcTermCard.hideTooltip({ resume: false });
    }
  }

  function getHeaderBottom() {
    const els = getEls();
    if (els.headerEl) {
      const r = els.headerEl.getBoundingClientRect();
      if (r.height >= 32 && r.height <= 160) return Math.ceil(r.bottom);
    }
    const raw = parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue("--pc-hdr-h"));
    return isNaN(raw) || raw < 32 ? 60 : Math.ceil(raw);
  }

  function getFontMetrics() {
    const els = getEls();
    const { items } = getOrderedTextItems();
    const sampleItem = items.length ? items[0] : (els.theText ? els.theText.querySelector("span.textitem") : null);

    let fontSizePx = parseFloat(readStorage("fontSize", ""));
    if (isNaN(fontSizePx) || fontSizePx < 10 || fontSizePx > 60) {
      const target = sampleItem || els.theText || document.documentElement;
      fontSizePx = parseFloat(window.getComputedStyle(target).fontSize);
    }
    if (isNaN(fontSizePx) || fontSizePx < 10 || fontSizePx > 60) {
      fontSizePx = 18;
    }

    let lineRatio = parseFloat(readStorage("paraLineHeight", ""));
    if (isNaN(lineRatio) || lineRatio < 1.1 || lineRatio > 5) {
      const pEl = (sampleItem && sampleItem.closest && sampleItem.closest("p")) ||
        (els.theText && els.theText.querySelector("p"));
      if (pEl && pEl.style && pEl.style.lineHeight) {
        const rawInline = String(pEl.style.lineHeight).trim();
        if (rawInline && !rawInline.endsWith("px") && !rawInline.endsWith("rem") && !rawInline.endsWith("em")) {
          lineRatio = parseFloat(rawInline);
        }
      }
    }
    if (isNaN(lineRatio) || lineRatio < 1.1 || lineRatio > 5) {
      const cssRatio = parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue("--pc-line-height"));
      if (!isNaN(cssRatio) && cssRatio >= 1.1 && cssRatio <= 5) {
        lineRatio = cssRatio;
      }
    }
    if (isNaN(lineRatio) || lineRatio < 1.1 || lineRatio > 5) {
      const theTextCs = els.theText ? window.getComputedStyle(els.theText) : null;
      const theTextLh = theTextCs ? parseFloat(theTextCs.lineHeight) : NaN;
      const theTextFs = theTextCs ? parseFloat(theTextCs.fontSize) : NaN;
      if (!isNaN(theTextLh) && !isNaN(theTextFs) && theTextFs > 0) {
        lineRatio = theTextLh / theTextFs;
      }
    }
    if (isNaN(lineRatio) || lineRatio < 1.1 || lineRatio > 5) {
      lineRatio = 1.8;
    }

    return { fontSizePx, lineRatio };
  }

  /**
   * Measure actual rendered vertical line pitch (px) directly from the DOM,
   * cached by font metrics + font family + textRev so panel toggles & resizes
   * skip Range.getClientRects() and forced reflows completely.
   */
  function measureRenderedLineHeightPx(colW, gap, fontKey, fontMetrics) {
    if (fontKey && state.cachedLinePxKey === fontKey && state.cachedLinePx > 0) {
      return state.cachedLinePx;
    }

    const els = getEls();
    const colStep = Math.max(1, (colW || 400) + (gap || 24));
    const diffs = [];

    if (els.theText && els.trackEl) {
      const trackRect = els.trackEl.getBoundingClientRect();
      const paras = els.theText.querySelectorAll("p:not(.lute-paged-spacer-p)");
      let inspected = 0;

      for (let i = 0; i < paras.length && inspected < 6 && diffs.length < 6; i++) {
        const p = paras[i];
        if (p.querySelector("img, .book-illustration")) continue;
        const sentences = p.querySelectorAll("span.textsentence");
        if (!sentences.length) continue;
        inspected++;

        const range = document.createRange();
        try {
          range.setStartBefore(sentences[0]);
          range.setEndAfter(sentences[sentences.length - 1]);
          const rects = range.getClientRects();
          const colTops = Object.create(null);

          for (let j = 0; j < rects.length; j++) {
            const r = rects[j];
            if (r.width < 1 || r.height < 4) continue;
            const relX = state.isRtl ? (trackRect.right - r.right) : (r.left - trackRect.left);
            const colIdx = Math.floor((relX + 4) / colStep);
            if (!colTops[colIdx]) colTops[colIdx] = [];
            colTops[colIdx].push(r.top);
          }

          const colKeys = Object.keys(colTops);
          for (let c = 0; c < colKeys.length; c++) {
            const ys = colTops[colKeys[c]].sort((a, b) => a - b);
            const lines = [];
            for (let k = 0; k < ys.length; k++) {
              if (!lines.length || ys[k] - lines[lines.length - 1] > 6) {
                lines.push(ys[k]);
              }
            }
            for (let k = 1; k < lines.length; k++) {
              const dy = lines[k] - lines[k - 1];
              if (dy >= 14 && dy <= 140) {
                diffs.push(dy);
              }
            }
          }
        } catch (e) {}
      }
    }

    let measured = 0;
    if (diffs.length > 0) {
      diffs.sort((a, b) => a - b);
      measured = diffs[Math.floor(diffs.length / 2)];
    } else {
      const { items } = getOrderedTextItems();
      if (items.length) {
        const lhPx = parseFloat(window.getComputedStyle(items[0]).lineHeight);
        if (!isNaN(lhPx) && lhPx >= 14 && lhPx <= 140) {
          measured = lhPx;
        }
      }
    }

    if (!measured) {
      const fm = fontMetrics || getFontMetrics();
      measured = Math.max(16, fm.fontSizePx * fm.lineRatio);
    }

    if (fontKey) {
      state.cachedLinePxKey = fontKey;
      state.cachedLinePx = measured;
    }
    return measured;
  }

  function getRelHorizontalRange(el, trackRect) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;
    if (state.isRtl) {
      return {
        start: trackRect.right - r.right,
        end: trackRect.right - r.left
      };
    }
    return {
      start: r.left - trackRect.left,
      end: r.right - trackRect.left
    };
  }

  /**
   * Probe an item near `idx` to stay resilient if a rare span is hidden/zero-rect.
   */
  function getValidItemRelRange(items, idx, trackRect) {
    const offsets = [0, 1, -1, 2, -2];
    for (let k = 0; k < offsets.length; k++) {
      const j = idx + offsets[k];
      if (j < 0 || j >= items.length) continue;
      const rr = getRelHorizontalRange(items[j], trackRect);
      if (rr) return { idx: j, rr };
    }
    return null;
  }

  function getValidItemRect(items, idx) {
    const offsets = [0, 1, -1, 2, -2];
    for (let k = 0; k < offsets.length; k++) {
      const j = idx + offsets[k];
      if (j < 0 || j >= items.length) continue;
      const r = items[j].getBoundingClientRect();
      if (r.width > 0 || r.height > 0) return { idx: j, r };
    }
    return null;
  }

  /**
   * Measure total sheets using O(1) tail inspection (~3-6 getBoundingClientRect calls).
   */
  function measureTotalSheets() {
    const els = getEls();
    if (!els.trackEl || !els.theText || state.stride <= 0) return 1;

    const trackRect = els.trackEl.getBoundingClientRect();
    let maxEnd = 0;

    if (els.titleEl && !els.titleEl.classList.contains("hide")) {
      const tr = getRelHorizontalRange(els.titleEl, trackRect);
      if (tr && tr.end > maxEnd) maxEnd = tr.end;
    }

    const { items } = getOrderedTextItems();
    const startTail = Math.max(0, items.length - 4);
    for (let i = items.length - 1; i >= startTail; i--) {
      const rr = getRelHorizontalRange(items[i], trackRect);
      if (rr && rr.end > maxEnd) maxEnd = rr.end;
    }

    const paras = els.theText.querySelectorAll("p:not(.lute-paged-spacer-p)");
    for (let i = Math.max(0, paras.length - 2); i < paras.length; i++) {
      const pr = getRelHorizontalRange(paras[i], trackRect);
      if (pr && pr.end > maxEnd) maxEnd = pr.end;
    }

    const imgs = els.theText.querySelectorAll("img");
    for (let i = 0; i < imgs.length; i++) {
      const ir = getRelHorizontalRange(imgs[i], trackRect);
      if (ir && ir.end > maxEnd) maxEnd = ir.end;
    }

    if (maxEnd <= 0 && els.trackEl.scrollWidth > 0) {
      maxEnd = els.trackEl.scrollWidth;
    }

    if (maxEnd <= 0) return 1;
    return Math.max(1, Math.floor((maxEnd - 1) / state.stride) + 1);
  }

  function findSheetForElement(el) {
    const els = getEls();
    if (!el || !el.isConnected || !els.trackEl || state.stride <= 0) return 0;
    const trackRect = els.trackEl.getBoundingClientRect();
    const rr = getRelHorizontalRange(el, trackRect);
    if (!rr) return 0;
    const rawSheet = Math.floor(Math.max(0, rr.start + 1) / state.stride);
    return Math.max(0, Math.min(state.totalSheets - 1, rawSheet));
  }

  function makeNavAnchor(domAnchor) {
    const meta = getPageMeta();
    const base = domAnchor || {};
    return {
      order: base.order != null ? base.order : null,
      isTitle: Boolean(base.isTitle),
      sheetIndex: typeof base.sheetIndex === "number" ? base.sheetIndex : state.sheetIndex,
      pageNum: base.pageNum != null ? base.pageNum : meta.pageNum,
      geomSig: state.lastGeomSig || ""
    };
  }

  /**
   * Capture reading anchor using O(log N) binary search (~12 getBoundingClientRect
   * calls for a 1,500-word / ~3,000-span page instead of a full linear scan).
   */
  function captureAnchor(opts) {
    const fresh = Boolean(opts && opts.fresh);
    const meta = getPageMeta();
    if (!fresh && isActive() && state.navAnchor && state.navAnchor.pageNum === meta.pageNum) {
      return state.navAnchor;
    }

    const els = getEls();
    const anchor = {
      order: null,
      isTitle: false,
      sheetIndex: state.sheetIndex,
      pageNum: meta.pageNum
    };

    if (!els.theText) {
      state.lastAnchor = anchor;
      return anchor;
    }

    const { items } = getOrderedTextItems();

    if (isActive() && els.trackEl && state.stride > 0) {
      const trackRect = els.trackEl.getBoundingClientRect();

      if (state.sheetIndex === 0 && els.titleEl && !els.titleEl.classList.contains("hide")) {
        const tr = getRelHorizontalRange(els.titleEl, trackRect);
        if (tr && tr.end > 0) {
          anchor.isTitle = true;
          state.lastAnchor = anchor;
          return anchor;
        }
      }

      if (items.length > 0) {
        let lo = 0;
        let hi = items.length - 1;
        let ans = -1;

        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          const probe = getValidItemRelRange(items, mid, trackRect);
          if (!probe) break;
          const sheetIdx = Math.floor(Math.max(0, probe.rr.start + 1) / state.stride);
          if (sheetIdx >= state.sheetIndex) {
            ans = probe.idx;
            hi = Math.min(mid - 1, probe.idx - 1);
          } else {
            lo = Math.max(mid + 1, probe.idx + 1);
          }
        }

        const firstIdx = ans !== -1 ? ans : Math.min(items.length - 1, Math.max(0, lo));
        let chosenIdx = firstIdx;
        const maxProbe = Math.min(items.length - 1, firstIdx + 6);
        for (let j = firstIdx + 1; j <= maxProbe; j++) {
          const rr = getRelHorizontalRange(items[j], trackRect);
          if (!rr) continue;
          const sIdx = Math.floor(Math.max(0, rr.start + 1) / state.stride);
          if (sIdx === state.sheetIndex) {
            chosenIdx = j;
          } else {
            break;
          }
        }
        if (items[chosenIdx]) {
          anchor.order = items[chosenIdx].getAttribute("data-order");
        }
      }
    } else {
      const probeTop = getHeaderBottom() + 18;
      if (els.titleEl && !els.titleEl.classList.contains("hide")) {
        const tr = els.titleEl.getBoundingClientRect();
        if (tr.height > 0 && tr.bottom > probeTop + 4) {
          anchor.isTitle = true;
          state.lastAnchor = anchor;
          return anchor;
        }
      }

      if (items.length > 0) {
        const isTwoCol = document.documentElement.getAttribute("data-pc-effective-cols") === "2";
        const rtl = isRtlText();
        let searchHi = items.length - 1;

        if (isTwoCol) {
          const textRect = els.theText.getBoundingClientRect();
          const midX = (textRect.left + textRect.right) / 2;
          let loC = 0;
          let hiC = items.length - 1;
          let col1End = -1;
          while (loC <= hiC) {
            const mid = (loC + hiC) >> 1;
            const probe = getValidItemRect(items, mid);
            if (!probe) break;
            const cx = (probe.r.left + probe.r.right) / 2;
            const inCol1 = rtl ? (cx > midX) : (cx < midX);
            if (inCol1) {
              col1End = probe.idx;
              loC = Math.max(mid + 1, probe.idx + 1);
            } else {
              hiC = Math.min(mid - 1, probe.idx - 1);
            }
          }
          if (col1End >= 0) searchHi = col1End;
        }

        let lo = 0;
        let hi = searchHi;
        let ans = -1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          const probe = getValidItemRect(items, mid);
          if (!probe) break;
          if (probe.r.bottom > probeTop + 4) {
            ans = probe.idx;
            hi = Math.min(mid - 1, probe.idx - 1);
          } else {
            lo = Math.max(mid + 1, probe.idx + 1);
          }
        }

        const chosenIdx = ans !== -1 ? ans : Math.min(searchHi, Math.max(0, lo));
        if (items[chosenIdx]) {
          anchor.order = items[chosenIdx].getAttribute("data-order");
        }
      }
    }

    state.lastAnchor = anchor;
    return anchor;
  }

  function resolveAnchorElement(anchor) {
    if (!anchor) return null;
    const els = getEls();
    if (!els.theText) return null;
    if (anchor.isTitle && els.titleEl && !els.titleEl.classList.contains("hide")) {
      return els.titleEl;
    }
    if (anchor.order != null) {
      const key = String(anchor.order);
      const { items, orderMap } = getOrderedTextItems();
      const cached = orderMap.get(key);
      if (cached && cached.isConnected) return cached;
      const safeOrder = key.replace(/"/g, "");
      const exact = els.theText.querySelector(`span.textitem[data-order="${safeOrder}"]`);
      if (exact) return exact;
      const targetOrder = Number(anchor.order);
      if (isFinite(targetOrder) && items.length > 0) {
        let lo = 0;
        let hi = items.length - 1;
        let ans = -1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          const ord = Number(items[mid].getAttribute("data-order"));
          if (isFinite(ord) && ord >= targetOrder) {
            ans = mid;
            hi = mid - 1;
          } else {
            lo = mid + 1;
          }
        }
        return ans !== -1 ? items[ans] : items[items.length - 1];
      }
    }
    return null;
  }

  function scrollToAnchorInScrollMode(anchor) {
    const el = resolveAnchorElement(anchor);
    if (!el) return;
    requestAnimationFrame(function () {
      const hdrH = getHeaderBottom();
      const r = el.getBoundingClientRect();
      const targetY = Math.max(0, (window.scrollY || 0) + r.top - hdrH - 24);
      window.scrollTo({ top: targetY, behavior: "auto" });
    });
  }

  function clearSheetFade() {
    if (state.sheetFadeTimer) {
      clearTimeout(state.sheetFadeTimer);
      state.sheetFadeTimer = 0;
    }
    const els = getEls();
    if (els.trackEl) {
      els.trackEl.classList.remove("is-sheet-fading");
    }
  }

  function triggerSheetFade() {
    const els = getEls();
    if (!els.trackEl || prefersReducedMotion()) {
      clearSheetFade();
      return;
    }
    if (state.sheetFadeTimer) {
      clearTimeout(state.sheetFadeTimer);
      state.sheetFadeTimer = 0;
    }
    els.trackEl.classList.remove("is-sheet-fading");
    void els.trackEl.offsetWidth;
    els.trackEl.classList.add("is-sheet-fading");
    state.sheetFadeTimer = setTimeout(function () {
      state.sheetFadeTimer = 0;
      if (els.trackEl) els.trackEl.classList.remove("is-sheet-fading");
    }, 280);
  }

  function applyTrackTransform(animateFade) {
    const els = getEls();
    if (!els.trackEl) return;

    if (els.viewportEl && els.viewportEl.scrollLeft !== 0) {
      els.viewportEl.scrollLeft = 0;
    }

    const offset = state.sheetIndex * state.stride;
    const tx = state.isRtl ? offset : -offset;
    els.trackEl.style.transform = `translate3d(${tx}px, 0, 0)`;

    if (animateFade) {
      triggerSheetFade();
    } else {
      clearSheetFade();
    }
  }

  function renderProgressBar() {
    const els = getEls();
    const total = Math.max(1, state.totalSheets);
    const singleSheet = total <= 1;

    if (els.barEl) {
      els.barEl.classList.toggle("is-single-sheet", singleSheet);
      els.barEl.setAttribute("aria-hidden", singleSheet ? "true" : "false");
    }
    if (els.counterEl) {
      els.counterEl.textContent = `${state.sheetIndex + 1}/${total}`;
    }
    if (!els.progressEl || singleSheet) return;

    const maxDots = 8;
    const key = total <= maxDots ? `dots:${total}` : `rail`;
    if (state.progressRenderKey !== key) {
      state.progressRenderKey = key;
      els.progressEl.innerHTML = "";
      if (total <= maxDots) {
        for (let i = 0; i < total; i++) {
          const dot = document.createElement("button");
          dot.type = "button";
          dot.className = "lute-paged-dot";
          dot.setAttribute("data-sheet", String(i));
          dot.setAttribute("aria-label", `Go to sheet ${i + 1} of ${total}`);
          dot.title = `Sheet ${i + 1} / ${total}`;
          els.progressEl.appendChild(dot);
        }
      } else {
        const rail = document.createElement("div");
        rail.className = "lute-paged-rail";
        rail.setAttribute("role", "slider");
        rail.setAttribute("aria-label", "Sheet progress");
        rail.setAttribute("aria-valuemin", "1");
        rail.setAttribute("aria-valuemax", String(total));
        const fill = document.createElement("div");
        fill.className = "lute-paged-rail-fill";
        rail.appendChild(fill);
        els.progressEl.appendChild(rail);
      }
    }

    if (total <= maxDots) {
      const dots = els.progressEl.querySelectorAll(".lute-paged-dot");
      for (let i = 0; i < dots.length; i++) {
        const active = i === state.sheetIndex;
        dots[i].classList.toggle("is-active", active);
        dots[i].setAttribute("aria-current", active ? "true" : "false");
      }
    } else {
      const rail = els.progressEl.querySelector(".lute-paged-rail");
      const fill = els.progressEl.querySelector(".lute-paged-rail-fill");
      if (rail) rail.setAttribute("aria-valuenow", String(state.sheetIndex + 1));
      if (fill) {
        const pct = total <= 1 ? 100 : (state.sheetIndex / (total - 1)) * 100;
        const clamped = Math.max(0, Math.min(100, pct));
        fill.style.width = `${clamped.toFixed(2)}%`;
      }
    }
  }

  function syncNavAndFooterState() {
    const els = getEls();
    const { pageNum, pageCount } = getPageMeta();
    const isFirstSheet = state.sheetIndex <= 0;
    const isLastSheet = state.sheetIndex >= state.totalSheets - 1;
    const isLastBookPage = pageNum >= pageCount;

    if (els.scrollEl) {
      els.scrollEl.classList.toggle("is-first-sheet", isFirstSheet);
      els.scrollEl.classList.toggle("is-last-sheet", isLastSheet);
    }

    if (els.prevBtn) {
      const disablePrev = isFirstSheet && pageNum <= 1;
      els.prevBtn.disabled = disablePrev;
      els.prevBtn.setAttribute("aria-disabled", disablePrev ? "true" : "false");
      els.prevBtn.title = isFirstSheet && pageNum > 1
        ? `Previous book page (${pageNum - 1}/${pageCount})`
        : "Previous sheet (PageUp / Alt+Left)";
    }

    if (els.nextBtn) {
      els.nextBtn.setAttribute("aria-hidden", isLastSheet ? "true" : "false");
      els.nextBtn.classList.toggle("is-at-book-end", isLastSheet && isLastBookPage);
      els.nextBtn.classList.toggle("is-at-page-end", isLastSheet && !isLastBookPage);
      els.nextBtn.title = isLastBookPage && isLastSheet
        ? "End of book"
        : isLastSheet
          ? "Next page action"
          : "Next sheet (PageDown / Alt+Right)";
    }

    const isSingleEndBtn = state.endBtnMode === "single";

    if (els.endGroupEl) {
      els.endGroupEl.setAttribute("aria-hidden", isLastSheet ? "false" : "true");
      els.endGroupEl.classList.toggle("is-single-mode", isSingleEndBtn || isLastBookPage);
    }

    if (els.endKnownBtn) {
      if (isLastBookPage) {
        els.endKnownBtn.title = "Mark rest as known & mark page as read (End of book)";
        els.endKnownBtn.setAttribute("aria-label", "Mark rest as known and mark final page as read");
      } else {
        els.endKnownBtn.title = `All known & next (Page ${pageNum + 1}/${pageCount})`;
        els.endKnownBtn.setAttribute("aria-label", "Mark rest as known, mark page as read, then go to next page");
      }
    }

    if (els.endNextBtn) {
      const hideEndNext = isLastBookPage || isSingleEndBtn;
      if (hideEndNext) {
        els.endNextBtn.classList.add("is-hidden");
        els.endNextBtn.disabled = true;
        els.endNextBtn.setAttribute("aria-hidden", "true");
      } else {
        els.endNextBtn.classList.remove("is-hidden");
        els.endNextBtn.disabled = false;
        els.endNextBtn.setAttribute("aria-hidden", "false");
        els.endNextBtn.title = `Next page (${pageNum + 1}/${pageCount}) — mark page as read`;
        els.endNextBtn.setAttribute("aria-label", "Mark page as read and go to next page");
      }
    }

    renderProgressBar();
  }

  function goToSheet(idx, opts) {
    if (!isActive()) return;
    const options = opts || {};
    const source = options.source || "auto";
    if (!options.keepRestoring) {
      clearRestoringAnchor();
    }
    const prevIdx = state.sheetIndex;
    const clamped = Math.max(0, Math.min(state.totalSheets - 1, Math.floor(idx)));
    const changed = clamped !== prevIdx;

    if (changed && !options.silent) {
      hideTooltipSafe();
    }

    const els = getEls();
    if (els.viewportEl && els.viewportEl.scrollLeft !== 0) {
      els.viewportEl.scrollLeft = 0;
    }

    state.sheetIndex = clamped;
    const shouldFade = changed && !options.immediate;
    applyTrackTransform(shouldFade);
    syncNavAndFooterState();

    if (changed && source === "user" && window.LuteMediaSync && typeof window.LuteMediaSync.notifyManualNavigation === "function") {
      window.LuteMediaSync.notifyManualNavigation();
    }

    const landedOnLastFromNav = changed && prevIdx < state.totalSheets - 1 && clamped >= state.totalSheets - 1;
    if (landedOnLastFromNav && state.totalSheets > 1 && !options.skipGuard) {
      armEndGuard();
    } else if (clamped < state.totalSheets - 1) {
      clearEndGuard();
    }

    state.navAnchor = makeNavAnchor(captureAnchor({ fresh: true }));
    state.lastAnchor = state.navAnchor;
    if (!options.skipSave) {
      savePagedPosition(state.navAnchor);
    }
  }

  function triggerBounce(direction) {
    const els = getEls();
    if (!els.viewportEl) return;

    const cls = direction === "left" ? "is-paged-bounce-left" : "is-paged-bounce-right";
    if (state.bounceTimer) {
      clearTimeout(state.bounceTimer);
      state.bounceTimer = 0;
    }
    els.viewportEl.classList.remove("is-paged-bounce-left", "is-paged-bounce-right");
    void els.viewportEl.offsetWidth;
    els.viewportEl.classList.add(cls);
    state.bounceTimer = setTimeout(function () {
      state.bounceTimer = 0;
      if (els.viewportEl) els.viewportEl.classList.remove(cls);
    }, 320);

    // Highlight the right-edge stacked N/N action group on right-boundary bounce
    if (direction === "right" && els.endGroupEl) {
      if (state.nudgeTimer) {
        clearTimeout(state.nudgeTimer);
        state.nudgeTimer = 0;
      }
      els.endGroupEl.classList.remove("is-paged-nudge");
      void els.endGroupEl.offsetWidth;
      els.endGroupEl.classList.add("is-paged-nudge");
      state.nudgeTimer = setTimeout(function () {
        state.nudgeTimer = 0;
        if (els.endGroupEl) els.endGroupEl.classList.remove("is-paged-nudge");
      }, 420);
    }
  }

  function hasUnknownWordsOnPage() {
    const els = getEls();
    if (!els.theText) return false;
    return Boolean(els.theText.querySelector("span.word.status0"));
  }

  function prevSheet() {
    if (!isActive()) return;
    if (state.sheetIndex > 0) {
      goToSheet(state.sheetIndex - 1, { source: "user" });
      return;
    }
    const { pageNum } = getPageMeta();
    if (pageNum > 1 && typeof window.goto_relative_page === "function") {
      hideTooltipSafe();
      state.pendingLanding = "last";
      window.goto_relative_page(-1);
      return;
    }
    triggerBounce("left");
  }

  function nextSheet() {
    if (!isActive()) return;
    if (state.sheetIndex < state.totalSheets - 1) {
      goToSheet(state.sheetIndex + 1, { source: "user" });
      return;
    }

    const { pageNum, pageCount } = getPageMeta();
    const isLastBookPage = pageNum >= pageCount;
    const action = state.endAction;

    if (isLastBookPage) {
      if (action === "mark_next" && hasUnknownWordsOnPage() && typeof window.handle_page_done === "function") {
        hideTooltipSafe();
        window.handle_page_done(true, 0);
        return;
      }
      triggerBounce("right");
      return;
    }

    if (action === "next" && typeof window.goto_relative_page === "function") {
      hideTooltipSafe();
      state.pendingLanding = "first";
      window.goto_relative_page(1);
      return;
    }

    if (action === "mark_next" && typeof window.handle_page_done === "function") {
      hideTooltipSafe();
      state.pendingLanding = "first";
      window.handle_page_done(true, 1);
      return;
    }

    triggerBounce("right");
  }

  function relayout(opts) {
    const options = opts || {};
    if (state.isRelayouting || state.fsSuspended) return;

    syncHtmlAttr();
    const els = getEls();
    if (!isActive()) {
      clearPagedVars();
      return;
    }
    if (!els.scrollEl || !els.viewportEl || !els.trackEl || !els.theText) return;
    if (els.viewportEl.scrollLeft !== 0) {
      els.viewportEl.scrollLeft = 0;
    }

    state.isRelayouting = true;
    try {
      // Capture anchor BEFORE mutating any CSS vars (only if caller didn't pass one)
      const anchor = options.anchor !== undefined
        ? options.anchor
        : (options.preserveAnchor ? captureAnchor() : null);

      // ----- READ PHASE (batched DOM reads) -----
      const isRtl = isRtlText();
      const panelsHidden = isPanelsHidden();
      const cols = document.documentElement.getAttribute("data-pc-effective-cols") === "2" ? 2 : 1;
      const gap = cols === 2 ? 44 : 24;
      const textAlign = document.documentElement.getAttribute("data-pc-text-align") || "left";
      const fontFamilyAttr = document.documentElement.getAttribute("data-reader-font") || "";

      const hostRect = els.scrollEl.getBoundingClientRect();
      const hostW = hostRect.width > 100
        ? hostRect.width
        : (els.leftPane ? els.leftPane.clientWidth : window.innerWidth);
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      const scrollTopPx = els.scrollEl ? Math.ceil(els.scrollEl.getBoundingClientRect().top) : 0;
      const bandTop = Math.max(getHeaderBottom(), scrollTopPx);
      const audioMetrics = getLeftAudioMetrics();
      const bandBottom = audioMetrics.active
        ? Math.min(vh, Math.max(bandTop + 120, audioMetrics.topPx))
        : vh;
      const bandH = Math.max(120, bandBottom - bandTop);
      const audioReserve = Math.max(0, vh - bandBottom);
      const audioOnLeft = audioMetrics.active;

      state.lastObservedLeftW = Math.round(hostW);
      state.lastObservedVh = Math.round(vh);

      const fontMetrics = getFontMetrics();
      const fontKey = `${state.textRev}|${fontMetrics.fontSizePx.toFixed(2)}|${fontMetrics.lineRatio.toFixed(3)}|${fontFamilyAttr}`;
      const { pageNum } = getPageMeta();

      const layoutSig = [
        Math.round(hostW),
        bandTop,
        bandBottom,
        cols,
        isRtl ? 1 : 0,
        panelsHidden ? 1 : 0,
        audioOnLeft ? 1 : 0,
        fontKey,
        textAlign,
        pageNum,
        options.landing || ""
      ].join("|");

      if (!options.force && !options.anchor && layoutSig === state.lastLayoutSig) {
        return;
      }

      state.isRtl = isRtl;

      // Reserve side gutter so tall lateral rails (#lute-paged-prev / #lute-paged-next /
      // #lute-paged-end-group) stay clear of text and >= 16px away from #pc-col-resize-handle
      const sideReserve = panelsHidden ? 74 : 68;
      const isFloatingDict = document.documentElement.getAttribute("data-pc-dict-mode") === "floating" &&
        !document.body.classList.contains("media-dock-right");
      const maxW = cols === 2
        ? (panelsHidden ? 1320 : 1240)
        : (panelsHidden ? 780 : (isFloatingDict ? 820 : 920));

      const rawW = Math.floor(Math.max(220, Math.min(maxW, hostW - sideReserve * 2)));
      let colW;
      let clipW;
      let stride;
      if (cols === 1) {
        colW = rawW;
        clipW = colW;
        stride = colW + gap;
      } else {
        colW = Math.max(120, Math.floor((rawW - gap) / 2));
        clipW = 2 * colW + gap;
        stride = clipW + gap;
      }

      const minPadY = 14;
      const safeBleed = 2;
      const maxStageH = Math.max(96, bandH - minPadY * 2);

      // Use cached line height if available so we avoid an extra forced reflow
      const hasCachedLinePx = state.cachedLinePxKey === fontKey && state.cachedLinePx > 0;
      let linePx = hasCachedLinePx
        ? state.cachedLinePx
        : Math.max(16, fontMetrics.fontSizePx * fontMetrics.lineRatio);

      let rows = Math.max(3, Math.floor((maxStageH - safeBleed) / linePx));
      let stageH = Math.min(maxStageH, Math.ceil(rows * linePx) + safeBleed);
      let slack = Math.max(0, bandH - stageH);
      let padTop = Math.floor(slack / 2);
      let padBottom = slack - padTop;
      let navCenterY = Math.round(padTop + stageH / 2);

      // ----- WRITE PHASE (batched DOM writes) -----
      tagEmptyParagraphs(false);

      els.scrollEl.classList.toggle("has-paged-audio-left", audioOnLeft);
      els.scrollEl.classList.remove(
        "is-paged-footer-beside-audio",
        "is-paged-footer-compact-stack",
        "is-paged-footer-above-audio"
      );

      const varTargets = [els.scrollEl, els.viewportEl];
      for (let i = 0; i < varTargets.length; i++) {
        const node = varTargets[i];
        setCssVarIfChanged(node, "--paged-col-w", `${colW}px`);
        setCssVarIfChanged(node, "--paged-col-gap", `${gap}px`);
        setCssVarIfChanged(node, "--paged-clip-w", `${clipW}px`);
        setCssVarIfChanged(node, "--paged-stage-h", `${stageH}px`);
        setCssVarIfChanged(node, "--paged-line-px", `${linePx.toFixed(2)}px`);
        setCssVarIfChanged(node, "--paged-pad-top", `${padTop}px`);
        setCssVarIfChanged(node, "--paged-pad-bottom", `${padBottom}px`);
        setCssVarIfChanged(node, "--paged-audio-reserve", `${audioReserve}px`);
        setCssVarIfChanged(node, "--paged-nav-top", `${navCenterY}px`);
        setCssVarIfChanged(node, "--paged-cols", String(cols));
      }

      // ----- SINGLE LAYOUT READ PHASE -----
      if (!hasCachedLinePx) {
        const measuredLinePx = measureRenderedLineHeightPx(colW, gap, fontKey, fontMetrics);
        if (Math.abs(measuredLinePx - linePx) > 0.25) {
          linePx = measuredLinePx;
          rows = Math.max(3, Math.floor((maxStageH - safeBleed) / linePx));
          const nextStageH = Math.min(maxStageH, Math.ceil(rows * linePx) + safeBleed);
          slack = Math.max(0, bandH - nextStageH);
          padTop = Math.floor(slack / 2);
          padBottom = slack - padTop;
          navCenterY = Math.round(padTop + nextStageH / 2);
          stageH = nextStageH;

          for (let i = 0; i < varTargets.length; i++) {
            const node = varTargets[i];
            setCssVarIfChanged(node, "--paged-stage-h", `${stageH}px`);
            setCssVarIfChanged(node, "--paged-line-px", `${linePx.toFixed(2)}px`);
            setCssVarIfChanged(node, "--paged-pad-top", `${padTop}px`);
            setCssVarIfChanged(node, "--paged-pad-bottom", `${padBottom}px`);
            setCssVarIfChanged(node, "--paged-nav-top", `${navCenterY}px`);
          }
        }
      }

      state.cols = cols;
      state.colW = colW;
      state.gap = gap;
      state.clipW = clipW;
      state.stride = stride;
      state.stageH = stageH;
      state.linePx = linePx;
      state.lastLayoutSig = layoutSig;
      const geomParts = [
        cols,
        colW,
        gap,
        stageH,
        linePx.toFixed(2),
        fontKey,
        textAlign,
        isRtl ? 1 : 0
      ];
      if (isMediaBook() && els.theText) {
        geomParts.push(
          els.theText.className || "",
          window.getComputedStyle(els.theText).getPropertyValue("--media-cue-gap").trim(),
          (document.body && document.body.getAttribute("data-media-width")) || ""
        );
      }
      state.lastGeomSig = geomParts.join("|");

      state.totalSheets = measureTotalSheets();

      let nextSheetIdx = state.sheetIndex;
      if (options.landing === "last") {
        nextSheetIdx = state.totalSheets - 1;
      } else if (options.landing === "first") {
        nextSheetIdx = 0;
      } else if (
        anchor &&
        anchor.geomSig &&
        anchor.geomSig === state.lastGeomSig &&
        anchor.pageNum === pageNum &&
        !hasPendingImages() &&
        typeof anchor.sheetIndex === "number"
      ) {
        nextSheetIdx = anchor.sheetIndex;
      } else if (
        options.allowFastSheetMatch &&
        options.savedGeomSig &&
        options.savedGeomSig === state.lastGeomSig &&
        anchor &&
        typeof anchor.sheetIndex === "number"
      ) {
        nextSheetIdx = anchor.sheetIndex;
      } else if (anchor) {
        const el = resolveAnchorElement(anchor);
        if (el) {
          nextSheetIdx = findSheetForElement(el);
        } else if (typeof anchor.sheetIndex === "number") {
          nextSheetIdx = anchor.sheetIndex;
        }
      }

      state.sheetIndex = Math.max(0, Math.min(state.totalSheets - 1, nextSheetIdx));

      // ----- FINAL WRITE PHASE -----
      applyTrackTransform(false);
      syncNavAndFooterState();
      if (state.sheetIndex < state.totalSheets - 1) {
        clearEndGuard();
      }
      if (
        options.landing === "first" ||
        options.landing === "last" ||
        !state.navAnchor ||
        state.navAnchor.pageNum !== pageNum
      ) {
        state.navAnchor = makeNavAnchor(captureAnchor({ fresh: true }));
      }
      if (options.keepAnchor && anchor) {
        state.lastAnchor = anchor;
      } else {
        state.lastAnchor = state.navAnchor;
      }
    } finally {
      state.isRelayouting = false;
    }
  }

  function scheduleRelayout(opts) {
    if (!isActive() || state.transitionPending || state.fsSuspended) return;
    if (state.relayoutRaf) return;
    state.relayoutRaf = requestAnimationFrame(function () {
      state.relayoutRaf = 0;
      if (state.transitionPending || state.fsSuspended) return;
      const base = state.restoringAnchor
        ? { immediate: true, anchor: state.restoringAnchor, keepAnchor: true }
        : { immediate: true, preserveAnchor: true };
      relayout(Object.assign(base, opts || {}));
    });
  }

  function cancelPendingTransition() {
    state.transitionPending = false;
    state.transitionAnchor = null;
    if (state.transitionTimer) {
      clearTimeout(state.transitionTimer);
      state.transitionTimer = 0;
    }
  }

  function flushTransitionRelayout() {
    if (!state.transitionPending) return;
    const anchor = state.transitionAnchor;
    cancelPendingTransition();
    if (isActive()) {
      relayout({ immediate: true, anchor: anchor, force: true });
    }
  }

  /**
   * Absorb all intermediate ResizeObserver / MutationObserver events while
   * #read_pane_left / #read_pane_right animates its width (220ms), then execute
   * ONE single relayout() when transitionend fires (or backup timer expires).
   */
  function beginPanelTransition(anchor) {
    if (!isActive()) return;
    if (!state.transitionPending) {
      state.transitionAnchor = anchor !== undefined ? anchor : captureAnchor();
    }
    state.transitionPending = true;

    if (state.relayoutRaf) {
      cancelAnimationFrame(state.relayoutRaf);
      state.relayoutRaf = 0;
    }
    if (state.resizeDebounceTimer) {
      clearTimeout(state.resizeDebounceTimer);
      state.resizeDebounceTimer = 0;
      state.resizeAnchor = null;
    }
    if (state.transitionTimer) {
      clearTimeout(state.transitionTimer);
    }
    state.transitionTimer = setTimeout(flushTransitionRelayout, prefersReducedMotion() ? 40 : 280);
  }

  function scheduleDebouncedResizeRelayout() {
    if (!isActive() || state.transitionPending || state.fsSuspended) return;
    if (state.restoringAnchor) {
      state.resizeAnchor = state.restoringAnchor;
    } else if (!state.resizeAnchor) {
      state.resizeAnchor = captureAnchor();
    }
    if (document.body && document.body.classList.contains("pc-col-resizing")) {
      state.wasColResizing = true;
    }
    if (state.resizeDebounceTimer) {
      clearTimeout(state.resizeDebounceTimer);
    }
    state.resizeDebounceTimer = setTimeout(function () {
      state.resizeDebounceTimer = 0;
      const savedAnchor = state.restoringAnchor || state.resizeAnchor;
      const keep = Boolean(state.restoringAnchor);
      state.resizeAnchor = null;
      if (isActive() && !state.transitionPending && !state.fsSuspended) {
        relayout({ immediate: true, anchor: savedAnchor, keepAnchor: keep });
      }
    }, 140);
  }

  function preserveAnchorAround(fn) {
    if (!isActive()) {
      if (typeof fn === "function") fn();
      return;
    }
    const snap = captureAnchor();
    const wasPanelsHidden = isPanelsHidden();
    beginPanelTransition(snap);
    if (typeof fn === "function") fn();
    if (isPanelsHidden() === wasPanelsHidden) {
      // Width isn't transitioning (e.g., 1 Col <-> 2 Cols): do ONE rAF relayout
      cancelPendingTransition();
      if (state.relayoutRaf) {
        cancelAnimationFrame(state.relayoutRaf);
        state.relayoutRaf = 0;
      }
      state.relayoutRaf = requestAnimationFrame(function () {
        state.relayoutRaf = 0;
        if (isActive()) {
          relayout({ immediate: true, anchor: snap, force: true });
        }
      });
    }
  }

  function revealElement(el, opts) {
    if (!isActive() || !el) return;
    const targetSheet = findSheetForElement(el);
    if (targetSheet !== state.sheetIndex) {
      goToSheet(targetSheet, Object.assign({ source: "auto" }, opts || {}));
    }
  }

  function anchorToElement(el) {
    if (!isActive() || !el || !el.isConnected) return null;
    const els = getEls();
    if (!els.theText || !els.theText.contains(el)) return null;

    let itemEl = null;
    if (el.matches && el.matches("span.textitem[data-order]")) {
      itemEl = el;
    } else if (el.closest) {
      itemEl = el.closest("span.textitem[data-order]");
    }
    if (!itemEl && el.querySelector) {
      itemEl = el.querySelector("span.textitem[data-order]");
    }
    if (!itemEl || !els.theText.contains(itemEl)) return null;

    const order = itemEl.getAttribute("data-order");
    if (order == null || order === "") return null;

    if (findSheetForElement(itemEl) !== state.sheetIndex) return null;

    const meta = getPageMeta();
    const nextAnchor = {
      order: String(order),
      isTitle: false,
      sheetIndex: state.sheetIndex,
      pageNum: meta.pageNum,
      geomSig: state.lastGeomSig || ""
    };
    state.navAnchor = nextAnchor;
    state.lastAnchor = nextAnchor;
    return nextAnchor;
  }

  function onFullscreenChanged(entering) {
    if (entering) {
      state.fsSavedAnchor = isActive() ? captureAnchor() : state.lastAnchor;
      state.fsSuspended = true;
      cancelPendingTransition();
      clearRestoringAnchor();
      if (state.relayoutRaf) {
        cancelAnimationFrame(state.relayoutRaf);
        state.relayoutRaf = 0;
      }
      if (state.resizeDebounceTimer) {
        clearTimeout(state.resizeDebounceTimer);
        state.resizeDebounceTimer = 0;
        state.resizeAnchor = null;
      }
      clearPagedVars();
      const els = getEls();
      if (els.viewportEl) els.viewportEl.scrollLeft = 0;
      return;
    }

    state.fsSuspended = false;
    syncHtmlAttr();
    if (!isActive()) {
      state.fsSavedAnchor = null;
      clearPagedVars();
      return;
    }

    const els = getEls();
    if (els.viewportEl) els.viewportEl.scrollLeft = 0;
    if (els.scrollEl) els.scrollEl.scrollTop = 0;
    window.scrollTo(0, 0);
    invalidateTextCaches();

    const mediaState = window.LuteMediaSync && typeof window.LuteMediaSync.getState === "function"
      ? window.LuteMediaSync.getState()
      : null;
    const manualBrowse = Boolean(mediaState && mediaState.manualPageBrowse);
    let activeEl = null;
    if (!manualBrowse && els.theText) {
      activeEl = els.theText.querySelector(".media-word-active") || els.theText.querySelector("p.media-cue-active");
    }

    const restoreAnchor = activeEl ? null : (state.fsSavedAnchor || state.lastAnchor);
    relayout({ immediate: true, anchor: restoreAnchor, force: true });
    if (activeEl) {
      revealElement(activeEl, { immediate: true, source: "auto" });
    }
    state.fsSavedAnchor = null;

    requestAnimationFrame(function () {
      if (!isActive() || state.fsSuspended) return;
      const elsRaf = getEls();
      if (elsRaf.viewportEl) elsRaf.viewportEl.scrollLeft = 0;
      relayout({ immediate: true, anchor: captureAnchor() });
    });
  }

  function onPageLoaded(pageNum, opts) {
    const initialLoad = Boolean(opts && opts.initialLoad);
    const pending = state.pendingLanding;
    state.pendingLanding = null;
    if (state.resizeDebounceTimer) {
      clearTimeout(state.resizeDebounceTimer);
      state.resizeDebounceTimer = 0;
    }
    state.resizeAnchor = null;
    clearRestoringAnchor();
    clearScrollRestorePending();
    clearEndGuard();
    invalidateTextCaches();
    cancelPendingTransition();

    const els = getEls();
    const actualPage = pageNum || getPageMeta().pageNum;

    if (isActive()) {
      state.navAnchor = null;
      if (els.scrollEl) els.scrollEl.scrollTop = 0;
      window.scrollTo(0, 0);
      eagerLoadIllustrations();
      const pendingImgs = hasPendingImages();

      if (pending === "last") {
        state.lastAnchor = {
          order: null,
          isTitle: false,
          sheetIndex: 0,
          pageNum: actualPage
        };
        relayout({ immediate: true, landing: "last", force: true });
        savePagedPosition(state.navAnchor || state.lastAnchor, { allowWhileLoading: true });
        return false;
      }

      if (!initialLoad) {
        state.lastAnchor = {
          order: null,
          isTitle: actualPage === 1,
          sheetIndex: 0,
          pageNum: actualPage
        };
        relayout({ immediate: true, landing: "first", force: true });
        savePagedPosition(state.navAnchor || state.lastAnchor, { allowWhileLoading: true });
        return false;
      }

      const saved = getSavedPositionForPage(actualPage);
      if (saved && !saved.atTop && (saved.anchorOrder != null || saved.sheetIndex > 0 || saved.isTitle)) {
        const restoredAnchor = {
          order: saved.anchorOrder,
          isTitle: saved.isTitle,
          sheetIndex: saved.sheetIndex,
          pageNum: actualPage,
          geomSig: saved.geomSig || ""
        };
        state.navAnchor = Object.assign({}, restoredAnchor);
        state.lastAnchor = restoredAnchor;
        const waitingFonts = Boolean(document.fonts && document.fonts.ready && document.fonts.status !== "loaded");
        armRestoringAnchor(restoredAnchor);
        relayout({
          immediate: true,
          anchor: restoredAnchor,
          keepAnchor: true,
          force: true,
          savedGeomSig: saved.geomSig,
          allowFastSheetMatch: !pendingImgs
        });
        if (waitingFonts) {
          document.fonts.ready.then(function () {
            if (!isActive() || state.restoringAnchor !== restoredAnchor) return;
            relayout({ immediate: true, anchor: restoredAnchor, keepAnchor: true, force: true });
            if (!hasPendingImages()) {
              clearRestoringAnchor();
              savePagedPosition(captureAnchor(), { allowWhileLoading: true });
            }
          });
        }
        if (!pendingImgs && !waitingFonts) {
          clearRestoringAnchor();
          savePagedPosition(restoredAnchor, { allowWhileLoading: true });
        }
        return false;
      }

      state.lastAnchor = {
        order: null,
        isTitle: actualPage === 1,
        sheetIndex: 0,
        pageNum: actualPage
      };
      relayout({ immediate: true, landing: "first", force: true });
      savePagedPosition(state.lastAnchor, { allowWhileLoading: true });
      return false;
    }

    if (!isDesktopTextBook()) return false;

    // Desktop non-media Scroll mode persistence
    if (!initialLoad) {
      if (els.scrollEl) els.scrollEl.scrollTop = 0;
      window.scrollTo(0, 0);
      savePagedPosition({ order: null, isTitle: actualPage === 1, sheetIndex: 0, pageNum: actualPage, atTop: true }, { allowWhileLoading: true });
      return false;
    }

    const saved = getSavedPositionForPage(actualPage);
    if (!saved || saved.atTop) return false;

    const anchorEl = saved.atBottom
      ? null
      : resolveAnchorElement({ order: saved.anchorOrder, isTitle: saved.isTitle });
    if (!saved.atBottom && !anchorEl) return false;

    const applyScrollTarget = function () {
      const maxScroll = Math.max(0, (document.documentElement.scrollHeight || 0) - (window.innerHeight || 0));
      if (saved.atBottom) {
        window.scrollTo({ top: maxScroll, behavior: "auto" });
        return true;
      }
      const targetEl = anchorEl.isConnected
        ? anchorEl
        : resolveAnchorElement({ order: saved.anchorOrder, isTitle: saved.isTitle });
      if (!targetEl) return false;
      const r = targetEl.getBoundingClientRect();
      const hdrH = getHeaderBottom();
      const off = (typeof saved.scrollOffsetPx === "number" && isFinite(saved.scrollOffsetPx))
        ? Math.max(-400, Math.min(400, saved.scrollOffsetPx))
        : 0;
      const targetY = Math.max(0, Math.min(maxScroll, (window.scrollY || 0) + r.top - (hdrH + 18) - off));
      window.scrollTo({ top: targetY, behavior: "auto" });
      return true;
    };

    if (!applyScrollTarget()) return false;

    // Re-apply once if any incomplete illustration sits above the restored anchor
    if (els.theText) {
      const imgs = els.theText.querySelectorAll("img");
      const anchorTop = anchorEl ? anchorEl.getBoundingClientRect().top : Infinity;
      const pendingAbove = [];
      for (let i = 0; i < imgs.length; i++) {
        const img = imgs[i];
        if (img.complete) continue;
        const pos = anchorEl && typeof anchorEl.compareDocumentPosition === "function"
          ? (img.compareDocumentPosition(anchorEl) & Node.DOCUMENT_POSITION_FOLLOWING)
          : (img.getBoundingClientRect().top <= anchorTop + 8);
        if (pos) pendingAbove.push(img);
      }
      if (pendingAbove.length > 0) {
        let remaining = pendingAbove.length;
        state.scrollRestorePending = true;
        state.scrollRestoreTimer = setTimeout(function () {
          state.scrollRestoreTimer = 0;
          state.scrollRestorePending = false;
        }, 2000);
        const onImgDone = function () {
          if (!state.scrollRestorePending || !isDesktopTextBook() || isActive()) return;
          applyScrollTarget();
          remaining -= 1;
          if (remaining <= 0) {
            clearScrollRestorePending();
          }
        };
        for (let i = 0; i < pendingAbove.length; i++) {
          pendingAbove[i].addEventListener("load", onImgDone, { once: true });
          pendingAbove[i].addEventListener("error", onImgDone, { once: true });
        }
      }
    }

    return true;
  }

  function onTextRefreshed() {
    invalidateTextCaches();
    if (!isActive()) return;
    eagerLoadIllustrations();

    const meta = getPageMeta();
    const hasValidNav = Boolean(state.navAnchor && state.navAnchor.pageNum === meta.pageNum);
    if (hasValidNav && state.navAnchor.order != null && !state.navAnchor.isTitle) {
      const { orderMap } = getOrderedTextItems();
      const key = String(state.navAnchor.order);
      if (!orderMap.has(key)) {
        const resolvedEl = resolveAnchorElement(state.navAnchor);
        if (resolvedEl) {
          const nextOrder = resolvedEl.getAttribute("data-order");
          if (nextOrder != null) {
            state.navAnchor.order = nextOrder;
          }
        }
      }
    }

    const snap = hasValidNav ? state.navAnchor : (state.lastAnchor || null);
    const pendingImgs = hasPendingImages();
    if (pendingImgs && snap) {
      armRestoringAnchor(snap);
    }
    relayout({ immediate: true, anchor: snap, keepAnchor: true, force: true });

    if (!state.navAnchor) {
      state.navAnchor = makeNavAnchor(captureAnchor({ fresh: true }));
      state.lastAnchor = state.navAnchor;
    }
  }

  function setMode(nextMode) {
    const mode = normalizeMode(nextMode);
    if (mode === state.mode) {
      syncMenuUI();
      syncHtmlAttr();
      return;
    }

    const canSwitchVisually = isDesktopViewport() && !isFullscreenActive();
    const anchor = canSwitchVisually ? captureAnchor() : null;

    hideTooltipSafe();
    state.mode = mode;
    writeStorage(getReadModeKey(), mode);
    syncHtmlAttr();
    syncMenuUI();

    if (!canSwitchVisually) {
      if (mode === "scroll") clearPagedVars();
      return;
    }

    if (mode === "paged") {
      const els = getEls();
      state.navAnchor = null;
      if (els.scrollEl) els.scrollEl.scrollTop = 0;
      window.scrollTo(0, 0);
      eagerLoadIllustrations();
      relayout({ immediate: true, anchor: anchor, force: true });
      savePagedPosition(state.navAnchor || state.lastAnchor);
    } else {
      state.navAnchor = null;
      clearRestoringAnchor();
      cancelPendingTransition();
      clearPagedVars();
      if (anchor) {
        savePagedPosition({
          order: anchor.order,
          isTitle: anchor.isTitle,
          sheetIndex: 0,
          pageNum: anchor.pageNum,
          atTop: Boolean(anchor.sheetIndex === 0 && !anchor.order && !anchor.isTitle)
        }, { allowWhileLoading: true });
      }
      scrollToAnchorInScrollMode(anchor);
    }
  }

  function setEndAction(nextAction) {
    state.endAction = normalizeEndAction(nextAction);
    writeStorage(END_ACTION_KEY, state.endAction);
    syncMenuUI();
  }

  function setEndBtnMode(nextMode) {
    state.endBtnMode = normalizeEndBtnMode(nextMode);
    writeStorage(END_BTN_KEY, state.endBtnMode);
    syncHtmlAttr();
    syncMenuUI();
    syncNavAndFooterState();
  }

  function setEndGuard(enabled) {
    state.endGuard = Boolean(enabled);
    writeStorage(END_GUARD_KEY, state.endGuard ? "1" : "0");
    if (!state.endGuard) {
      clearEndGuard();
    }
    syncMenuUI();
  }

  function onKeyDown(e) {
    if (!isActive()) return;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;

    const target = e.target;
    if (target && (
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT" ||
      target.isContentEditable
    )) {
      return;
    }

    if (document.body.classList.contains("reading-menu-open")) return;
    const menu = document.getElementById("reading_menu");
    if (menu && menu.classList.contains("open-menu")) return;
    if (document.querySelector(".pc-modal-overlay")) return;
    const scModal = document.getElementById("pc-shortcuts-modal");
    if (scModal && !scModal.classList.contains("hide")) return;

    if (e.key === "PageDown" && !e.altKey) {
      e.preventDefault();
      nextSheet();
      return;
    }
    if (e.key === "PageUp" && !e.altKey) {
      e.preventDefault();
      prevSheet();
      return;
    }
    if (e.altKey && e.key === "ArrowRight") {
      e.preventDefault();
      nextSheet();
      return;
    }
    if (e.altKey && e.key === "ArrowLeft") {
      e.preventDefault();
      prevSheet();
      return;
    }
    if ((e.key === " " || e.code === "Space") && !e.altKey) {
      if (isClassicAudio() || isMediaBook()) return;
      if (typeof window.get_hotkey_name === "function" && window.get_hotkey_name(e)) return;
      e.preventDefault();
      if (e.shiftKey) {
        prevSheet();
      } else {
        nextSheet();
      }
    }
  }

  function bindEvents() {
    const els = getEls();

    if (els.prevBtn && !els.prevBtn.__pagedBound) {
      els.prevBtn.__pagedBound = true;
      els.prevBtn.addEventListener("click", function (e) {
        e.preventDefault();
        prevSheet();
      });
    }

    if (els.nextBtn && !els.nextBtn.__pagedBound) {
      els.nextBtn.__pagedBound = true;
      els.nextBtn.addEventListener("click", function (e) {
        e.preventDefault();
        nextSheet();
      });
    }

    if (els.endKnownBtn && !els.endKnownBtn.__pagedBound) {
      els.endKnownBtn.__pagedBound = true;
      els.endKnownBtn.addEventListener("click", function (e) {
        e.preventDefault();
        if (state.endGuardActive) {
          e.stopPropagation();
          return;
        }
        hideTooltipSafe();
        const { pageNum, pageCount } = getPageMeta();
        if (pageNum >= pageCount) {
          state.pendingLanding = "last";
          const realFinal = document.getElementById("footerMarkRestAsKnown");
          if (realFinal) {
            realFinal.click();
          } else if (typeof window.handle_page_done === "function") {
            window.handle_page_done(true, 0);
          }
        } else {
          state.pendingLanding = "first";
          const realMid = document.getElementById("footerMarkRestAsKnownNextPage");
          if (realMid) {
            realMid.click();
          } else if (typeof window.handle_page_done === "function") {
            window.handle_page_done(true, 1);
          }
        }
      });
    }

    if (els.endNextBtn && !els.endNextBtn.__pagedBound) {
      els.endNextBtn.__pagedBound = true;
      els.endNextBtn.addEventListener("click", function (e) {
        e.preventDefault();
        hideTooltipSafe();
        const { pageNum, pageCount } = getPageMeta();
        if (pageNum >= pageCount) return;
        state.pendingLanding = "first";
        const realNext = document.getElementById("footerNextPage");
        if (realNext) {
          realNext.click();
        } else if (typeof window.handle_page_done === "function") {
          window.handle_page_done(false, 1);
        } else if (typeof window.goto_relative_page === "function") {
          window.goto_relative_page(1);
        }
      });
    }

    if (els.progressEl && !els.progressEl.__pagedBound) {
      els.progressEl.__pagedBound = true;
      els.progressEl.addEventListener("click", function (e) {
        const dot = e.target && e.target.closest ? e.target.closest("[data-sheet]") : null;
        if (dot) {
          e.preventDefault();
          const idx = parseInt(dot.getAttribute("data-sheet"), 10);
          if (!isNaN(idx)) goToSheet(idx, { source: "user" });
          return;
        }
        const rail = e.target && e.target.closest ? e.target.closest(".lute-paged-rail") : null;
        if (rail && state.totalSheets > 1) {
          e.preventDefault();
          const r = rail.getBoundingClientRect();
          if (r.width > 0) {
            const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
            const targetIdx = Math.round(ratio * (state.totalSheets - 1));
            goToSheet(targetIdx, { source: "user" });
          }
        }
      });
    }

    if (els.modeGroup && !els.modeGroup.__pagedBound) {
      els.modeGroup.__pagedBound = true;
      els.modeGroup.addEventListener("click", function (e) {
        const btn = e.target && e.target.closest ? e.target.closest("[data-pc-read-mode]") : null;
        if (!btn) return;
        e.preventDefault();
        setMode(btn.getAttribute("data-pc-read-mode"));
      });
    }

    if (els.endGroup && !els.endGroup.__pagedBound) {
      els.endGroup.__pagedBound = true;
      els.endGroup.addEventListener("click", function (e) {
        const btn = e.target && e.target.closest ? e.target.closest("[data-pc-paged-end]") : null;
        if (!btn) return;
        e.preventDefault();
        setEndAction(btn.getAttribute("data-pc-paged-end"));
      });
    }

    if (els.endBtnGroup && !els.endBtnGroup.__pagedBound) {
      els.endBtnGroup.__pagedBound = true;
      els.endBtnGroup.addEventListener("click", function (e) {
        const btn = e.target && e.target.closest ? e.target.closest("[data-pc-paged-end-btn]") : null;
        if (!btn) return;
        e.preventDefault();
        setEndBtnMode(btn.getAttribute("data-pc-paged-end-btn"));
      });
    }

    if (els.endGuardSwitch && !els.endGuardSwitch.__pagedBound) {
      els.endGuardSwitch.__pagedBound = true;
      els.endGuardSwitch.addEventListener("change", function () {
        setEndGuard(els.endGuardSwitch.checked);
      });
    }

    if (els.theText && !els.theText.__pagedImgBound) {
      els.theText.__pagedImgBound = true;
      els.theText.addEventListener("load", function (e) {
        if (e.target && e.target.tagName === "IMG") {
          scheduleIllustrationRelayout();
        }
      }, true);
    }

    const onPaneWidthTransitionEnd = function (e) {
      if (!state.transitionPending) return;
      if (e.target !== els.leftPane && e.target !== els.rightPane) return;
      if (e.propertyName && e.propertyName !== "width") return;
      flushTransitionRelayout();
    };
    if (els.leftPane && !els.leftPane.__pagedTransBound) {
      els.leftPane.__pagedTransBound = true;
      els.leftPane.addEventListener("transitionend", onPaneWidthTransitionEnd);
      els.leftPane.addEventListener("transitioncancel", onPaneWidthTransitionEnd);
    }
    if (els.rightPane && !els.rightPane.__pagedTransBound) {
      els.rightPane.__pagedTransBound = true;
      els.rightPane.addEventListener("transitionend", onPaneWidthTransitionEnd);
      els.rightPane.addEventListener("transitioncancel", onPaneWidthTransitionEnd);
    }

    if (window.ResizeObserver && els.leftPane && !_paneResizeObs) {
      _paneResizeObs = new ResizeObserver(function (entries) {
        if (!isActive() || state.transitionPending) return;
        let shouldUpdate = false;
        const vh = Math.round(window.innerHeight || document.documentElement.clientHeight || 800);

        for (let i = 0; i < entries.length; i++) {
          const ent = entries[i];
          if (ent.target === els.audioEl) {
            if (isLeftAudioAutoHidden() || els.audioEl.classList.contains("is-pc-flipping")) {
              continue;
            }
            shouldUpdate = true;
          } else if (
            ent.target === els.pcMiniPlayer ||
            ent.target === els.mediaPodcastBar ||
            (ent.target === els.mediaLeftSlot && document.body && document.body.classList.contains("media-podcast-active"))
          ) {
            if (isLeftAudioAutoHidden() || ent.target.classList.contains("is-pc-flipping")) {
              continue;
            }
            shouldUpdate = true;
          } else {
            const w = Math.round(ent.contentRect ? ent.contentRect.width : els.leftPane.clientWidth);
            if (Math.abs(w - state.lastObservedLeftW) >= 1 || Math.abs(vh - state.lastObservedVh) >= 1) {
              shouldUpdate = true;
            }
          }
        }

        if (shouldUpdate) {
          scheduleDebouncedResizeRelayout();
        }
      });
      _paneResizeObs.observe(els.leftPane);
      if (els.audioEl) {
        _paneResizeObs.observe(els.audioEl);
      }
      if (els.pcMiniPlayer) {
        _paneResizeObs.observe(els.pcMiniPlayer);
      }
      if (els.mediaPodcastBar) {
        _paneResizeObs.observe(els.mediaPodcastBar);
      }
    }

    const onColDragEnd = function () {
      if (!state.wasColResizing) return;
      state.wasColResizing = false;
      if (state.resizeDebounceTimer) {
        clearTimeout(state.resizeDebounceTimer);
        state.resizeDebounceTimer = 0;
        const savedAnchor = state.resizeAnchor;
        state.resizeAnchor = null;
        requestAnimationFrame(function () {
          if (isActive() && !state.transitionPending) {
            relayout({ immediate: true, anchor: savedAnchor });
          }
        });
      }
    };
    window.addEventListener("pointerup", onColDragEnd, { passive: true });
    window.addEventListener("pointercancel", onColDragEnd, { passive: true });

    if (window.MutationObserver && !_htmlAttrObs) {
      _htmlAttrObs = new MutationObserver(function () {
        syncHtmlAttr();
        if (!isActive() || state.transitionPending) return;
        state.lastLayoutSig = "";
        scheduleRelayout({ force: true });
      });
      _htmlAttrObs.observe(document.documentElement, {
        attributes: true,
        attributeFilter: [
          "data-pc-effective-cols",
          "data-pc-panels-hidden",
          "data-pc-mini-pos",
          "data-pc-audio-autohide",
          "data-pc-dict-mode",
          "data-reader-font"
        ]
      });
    }

    window.addEventListener("resize", function () {
      syncHtmlAttr();
      if (isActive()) {
        scheduleDebouncedResizeRelayout();
      } else {
        clearPagedVars();
      }
    });

    window.addEventListener("keydown", function (e) {
      const k = e.key;
      if (k === "ArrowUp" || k === "ArrowDown" || k === "PageUp" || k === "PageDown" || k === "Home" || k === "End" || k === " ") {
        clearScrollRestorePending();
      }
      onKeyDown(e);
    });

    const cancelRestoreOnUserInput = function () {
      if (state.restoringAnchor) clearRestoringAnchor();
      if (state.scrollRestorePending) clearScrollRestorePending();
    };
    window.addEventListener("wheel", cancelRestoreOnUserInput, { passive: true });
    window.addEventListener("touchstart", cancelRestoreOnUserInput, { passive: true });

    const scheduleScrollSave = function () {
      if (!isDesktopTextBook() || isActive()) return;
      if (state.scrollSaveDebounceTimer) clearTimeout(state.scrollSaveDebounceTimer);
      state.scrollSaveDebounceTimer = setTimeout(function () {
        state.scrollSaveDebounceTimer = 0;
        if (isDesktopTextBook() && !isActive()) {
          savePagedPosition();
        }
      }, 250);
    };
    window.addEventListener("scroll", scheduleScrollSave, { passive: true });
    window.addEventListener("scrollend", function () {
      if (!isDesktopTextBook() || isActive()) return;
      if (state.scrollSaveDebounceTimer) {
        clearTimeout(state.scrollSaveDebounceTimer);
        state.scrollSaveDebounceTimer = 0;
      }
      savePagedPosition();
    }, { passive: true });

    window.addEventListener("pagehide", function () {
      savePagedPosition();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") {
        savePagedPosition();
      }
    });
  }

  function init() {
    if (state.initialized) return;
    state.initialized = true;

    state.mode = normalizeMode(readStorage(getReadModeKey(), "scroll"));
    state.endAction = normalizeEndAction(readStorage(END_ACTION_KEY, "bounce"));
    state.endBtnMode = normalizeEndBtnMode(readStorage(END_BTN_KEY, "split"));
    state.endGuard = readStorage(END_GUARD_KEY, "1") !== "0";

    syncHtmlAttr();
    syncMenuUI();
    bindEvents();

    if (isActive()) {
      const els = getEls();
      const { items } = getOrderedTextItems();
      if (items.length > 0 && !(els.scrollEl && els.scrollEl.classList.contains("lute-page-loading"))) {
        eagerLoadIllustrations();
        const { pageNum } = getPageMeta();
        const saved = getSavedPositionForPage(pageNum);
        if (saved && (saved.anchorOrder != null || saved.sheetIndex > 0 || saved.isTitle)) {
          const restoredAnchor = {
            order: saved.anchorOrder,
            isTitle: saved.isTitle,
            sheetIndex: saved.sheetIndex,
            pageNum: pageNum
          };
          state.lastAnchor = restoredAnchor;
          relayout({ immediate: true, anchor: restoredAnchor, keepAnchor: true, force: true });
        } else {
          relayout({ immediate: true, landing: "first", force: true });
        }
      } else {
        relayout({ immediate: true, landing: "first", force: true });
      }
    }
  }

  function normalizeTextForAnchor(s) {
    return String(s || "")
      .replace(/\u200B/g, "")
      .replace(/\{/g, "[")
      .replace(/\}/g, "]")
      .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
      .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
      .replace(/[\u2013\u2014\u2212]/g, "-")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function getVisibleParagraphRange() {
    if (!isActive()) return null;
    const els = getEls();
    if (!els.theText || !els.trackEl || state.stride <= 0 || state.clipW <= 0) {
      return null;
    }

    const trackRect = els.trackEl.getBoundingClientRect();
    const sheetStart = state.sheetIndex * state.stride;
    const sheetEnd = sheetStart + state.clipW;
    const paras = Array.from(els.theText.children).filter(function (el) {
      return el.tagName === "P";
    });
    if (paras.length === 0) return null;

    let startParaIdx = Infinity;
    let endParaIdx = -1;

    for (let i = 0; i < paras.length; i++) {
      const p = paras[i];
      if (p.classList.contains("lute-paged-spacer-p")) continue;

      const nodes = p.querySelectorAll("span.textitem, img.book-illustration");
      for (let j = 0; j < nodes.length; j++) {
        const node = nodes[j];
        if (node.closest && node.closest(".media-ts-pill")) continue;
        if (node.tagName === "SPAN") {
          const clean = (node.textContent || "").replace(/\u200B/g, "");
          if (clean === "") continue;
        }
        const rr = getRelHorizontalRange(node, trackRect);
        if (rr && rr.end > sheetStart + 1 && rr.start < sheetEnd - 1) {
          if (i < startParaIdx) startParaIdx = i;
          if (i > endParaIdx) endParaIdx = i;
          break;
        }
      }
    }

    if (endParaIdx < 0 || startParaIdx > endParaIdx) return null;

    const anchorFrom = Math.max(0, startParaIdx - 1);
    const anchorTo = Math.min(paras.length - 1, endParaIdx + 1);
    const anchors = [];

    for (let idx = anchorFrom; idx <= anchorTo; idx++) {
      const p = paras[idx];
      const nodes = p.querySelectorAll("span.textitem, img.book-illustration");
      const parts = [];
      let hasImg = false;
      let firstImgAlt = "";
      let hasNonEmptyText = false;

      for (let j = 0; j < nodes.length; j++) {
        const node = nodes[j];
        if (node.closest && node.closest(".media-ts-pill")) continue;
        if (node.tagName === "IMG") {
          hasImg = true;
          const alt = node.getAttribute("alt") || "";
          if (!firstImgAlt) firstImgAlt = alt;
          parts.push("[[img:" + alt + "]]");
        } else if (node.tagName === "SPAN") {
          const txt = (node.textContent || "").replace(/\u200B/g, "");
          if (txt.trim() !== "") hasNonEmptyText = true;
          parts.push(txt);
        }
      }

      if (hasImg && !hasNonEmptyText && firstImgAlt) {
        anchors.push({ idx: idx, kind: "image", norm: "", imageFilename: firstImgAlt });
      } else if (!hasImg && !hasNonEmptyText) {
        anchors.push({ idx: idx, kind: "empty", norm: "", imageFilename: "" });
      } else {
        anchors.push({
          idx: idx,
          kind: "text",
          norm: normalizeTextForAnchor(parts.join("")),
          imageFilename: ""
        });
      }
    }

    return {
      sheetIndex: state.sheetIndex,
      totalSheets: state.totalSheets,
      paraCount: paras.length,
      startParaIdx: startParaIdx,
      endParaIdx: endParaIdx,
      anchors: anchors
    };
  }

  window.LutePagedReader = {
    isActive: isActive,
    getMode: function () { return state.mode; },
    setMode: setMode,
    getEndAction: function () { return state.endAction; },
    setEndAction: setEndAction,
    getEndBtnMode: function () { return state.endBtnMode; },
    setEndBtnMode: setEndBtnMode,
    getEndGuard: function () { return state.endGuard; },
    setEndGuard: setEndGuard,
    goToSheet: goToSheet,
    nextSheet: nextSheet,
    prevSheet: prevSheet,
    relayout: relayout,
    scheduleRelayout: scheduleRelayout,
    beginPanelTransition: beginPanelTransition,
    getLeftAudioOverlapPx: getLeftAudioOverlapPx,
    captureAnchor: captureAnchor,
    anchorToElement: anchorToElement,
    preserveAnchorAround: preserveAnchorAround,
    revealElement: revealElement,
    getSheetIndex: function () { return state.sheetIndex; },
    getVisibleParagraphRange: getVisibleParagraphRange,
    findSheetForElement: findSheetForElement,
    cancelPendingRestore: function () { clearRestoringAnchor(); clearScrollRestorePending(); },
    onPageLoaded: onPageLoaded,
    onTextRefreshed: onTextRefreshed,
    onFullscreenChanged: onFullscreenChanged
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
