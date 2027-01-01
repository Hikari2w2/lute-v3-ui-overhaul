"use strict";

/**
 * Lute v3 Desktop Reader Overhaul — Unified Term Inspector, Dual-Mode Mini-Tooltip,
 * Shared In-Flight Coordinator, AI & Audio Settings Modal, and Keyboard Shortcuts Modal.
 *
 * Strictly scoped to PC Desktop (> 980px && !_isUserUsingMobile()).
 * Zero impact on mobile (<= 980px) or non-reader views.
 */
(function () {
  if (window.LutePcTermCard) return;

  // =========================================================================
  // 1. CONSTANTS, KEYS & SVG ICONS (Monochrome stroke-width: 2)
  // =========================================================================
  const DICT_LAYOUT_KEY = "lute_pc_dict_layout";      // legacy
  const DICT_LAYOUT_COMPACT_KEY = "lute_pc_dict_layout_compact"; // "2col" | "1col" (Video visible / Fullscreen)
  const DICT_LAYOUT_TALL_KEY = "lute_pc_dict_layout_tall";       // "1col" | "2col" (Podcast / Audio / Text-only)
  const TERMS_LAYOUT_KEY = "lute_pc_terms_layout";    // "2col" | "1col" (Standalone Terms pages)
  const PANEL_STYLE_KEY = "lute_pc_panel_style";      // "cards" | "docked"
  const PANELS_HIDDEN_KEY = "lute_pc_panels_hidden";  // "1" | "0"
  const PANELS_HIDDEN_VIDEO_KEY = "lute_pc_panels_hidden_video"; // "1" | "0"
  function getPanelsHiddenKey() {
    return document.documentElement.getAttribute("data-pc-book-kind") === "video"
      ? PANELS_HIDDEN_VIDEO_KEY
      : PANELS_HIDDEN_KEY;
  }
  const TOOLTIP_MODE_KEY = "lute_pc_tooltip_mode";    // "rich" | "compact" | "off"
  const TIP_STATUS_FILTER_KEY = "lute_pc_tooltip_statuses"; // JSON { learning, known, ignored }
  const DUAL_SYNC_KEY = "lute_pc_dual_sync";          // "1" | "0"
  const TIP_SCALE_KEY = "lute_quick_tooltip_scale";   // 100..160
  const HOVER_ENTER_DELAY_MS = 220;
  const FS_RECT_KEY = "lute_media_fs_lookup_rect";
  const BING_SEARCH_PARAMS = "q=[LUTE]&form=HDRSC2&first=1&tsc=ImageHoverTitle";
  const SENSE_OP_SETTLED_TTL_MS = 20000;
  const TWO_COL_MIN_WIDTH = 560;
  const TAB_ORDER = { meaning: 0, images: 1, sentences: 2, dicts: 3 };
  const ANIM_CLASSES = [
    "pcd-anim-from-right",
    "pcd-anim-from-left",
    "pcd-sense-enter-next",
    "pcd-sense-enter-prev",
    "pcd-overlay-fade-in"
  ];

  const STATUS_DEFS = [
    {
      val: 98,
      label: "⊘",
      title: "Ignore (I)",
      cls: "s98",
      icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="5.64" y1="5.64" x2="18.36" y2="18.36"/></svg>'
    },
    { val: 1,  label: "1", title: "Unknown / Learning 1 (1)", cls: "s1" },
    { val: 2,  label: "2", title: "Learning 2 (2)", cls: "s2" },
    { val: 3,  label: "3", title: "Learning 3 (3)", cls: "s3" },
    { val: 4,  label: "4", title: "Familiar 4 (4)", cls: "s4" },
    { val: 5,  label: "5", title: "Almost Known 5 (5)", cls: "s5" },
    {
      val: 99,
      label: "✓",
      title: "Well Known (W)",
      cls: "s99",
      icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="4.5 12.75 10.5 18.75 19.5 5.25"/></svg>'
    }
  ];

  const ICONS = {
    speaker: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    speakerSm: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
    sparkles: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>',
    refresh: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
    settings: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>',
    plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    close: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    save: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
    trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    dock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/></svg>',
    floatWin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><rect x="11" y="9" width="7" height="9" rx="1"/></svg>',
    image: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
    sentences: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="16" y2="12"/><line x1="4" y1="18" x2="12" y2="18"/></svg>',
    globe: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    book: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    chevronLeft: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    chevronRight: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    upload: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    search: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    moveUp: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><polyline points="5 12 12 5 19 12"/></svg>',
    external: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    eye: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
    keyboard: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.001"/><path d="M10 8h.001"/><path d="M14 8h.001"/><path d="M18 8h.001"/><path d="M8 12h.001"/><path d="M12 12h.001"/><path d="M16 12h.001"/><path d="M7 16h10"/></svg>',
    edit: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    reset: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    expand: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    grip: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>',
    columns2: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
    columns1: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="12" x2="21" y2="12"/></svg>',
    layoutGrid: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="9" y1="12" x2="21" y2="12"/></svg>',
    more: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    sentencesBubble: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    bookCard: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    tagPlus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none"/><line x1="12" y1="12" x2="16" y2="12"/><line x1="14" y1="10" x2="14" y2="14"/></svg>',
    branchSm: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/></svg>',
    waveSm: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h2"/><path d="M6 8v8"/><path d="M10 4v16"/><path d="M14 7v10"/><path d="M18 9v6"/><path d="M22 12h0"/></svg>',
    arrowBack: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    moveToParent: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>',
    panelRightClose: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/><path d="M9 9l3 3-3 3"/></svg>',
    panelRightOpen: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/><path d="M12 9l-3 3 3 3"/></svg>'
  };

  // =========================================================================
  // 2. ENVIRONMENT & HELPERS
  // =========================================================================
  const pcMQ = window.matchMedia("(min-width: 981px)");
  const pcHoverMQ = window.matchMedia("(min-width: 981px) and (hover: hover)");

  function isReaderPage() {
    return Boolean(document.getElementById("read_pane_container"));
  }

  function isStandaloneTermsPage() {
    if (isReaderPage() || !document.body) return false;
    return Boolean(
      document.body.classList.contains("lute-term-form-page") ||
      document.getElementById("termtable") ||
      document.getElementById("pc-terms-inline-host")
    );
  }

  function isStandaloneModalMode() {
    return isStandaloneTermsPage() && !document.getElementById("pc-terms-inline-host");
  }

  function isPcActive() {
    if (!pcMQ.matches) return false;
    if (typeof window._isUserUsingMobile === "function" && window._isUserUsingMobile()) return false;
    return isReaderPage() || isStandaloneTermsPage();
  }

  function isPcHoverEnabled() {
    return isPcActive() && pcHoverMQ.matches;
  }

  function readPref(key, fallback) {
    try {
      const v = window.localStorage.getItem(key);
      return v !== null && v !== "" ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writePref(key, val) {
    try {
      window.localStorage.setItem(key, String(val));
    } catch (e) {}
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cleanZws(s) {
    return String(s || "").replace(/\u200b/g, "").replace(/\s+/g, " ").trim();
  }

  function normKey(s) {
    return cleanZws(s).toLowerCase();
  }

  function normCompareText(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  }

  function isShortForIpa(text) {
    const clean = cleanZws(text);
    if (!clean || clean.length > 40) return false;
    const words = clean.split(/\s+/).filter(Boolean);
    return words.length >= 1 && words.length <= 5;
  }

  function getBookLangId() {
    if (window.LUTE_BOOK_LANG_ID) return Number(window.LUTE_BOOK_LANG_ID);
    if (window.LookupButton && window.LookupButton.LANG_ID) return Number(window.LookupButton.LANG_ID);
    const w = document.querySelector("#thetext span.word[data-lang-id]");
    return w ? Number(w.getAttribute("data-lang-id")) : 0;
  }

  function getBookLangName() {
    return String(window.LUTE_BOOK_LANG_NAME || "").trim() || "Language";
  }

  function getSentenceForWordEl(el) {
    if (!el || !el.closest) return "";
    try {
      const sent = el.closest(".textsentence");
      if (sent) {
        let t = "";
        if (!sent.querySelector(".media-ts-pill")) {
          t = cleanZws(sent.textContent || "");
        } else {
          const clone = sent.cloneNode(true);
          clone.querySelectorAll(".media-ts-pill").forEach(function (b) { b.remove(); });
          t = cleanZws(clone.textContent || "");
        }
        if (t) return t;
      }
      const sid = el.getAttribute && el.getAttribute("data-sentence-id");
      if (sid !== null && sid !== "") {
        const spans = document.querySelectorAll('#thetext span.textitem[data-sentence-id="' + sid + '"]');
        if (spans && spans.length > 0) {
          let s = "";
          for (let i = 0; i < spans.length; i++) s += (spans[i].textContent || "");
          const clean = cleanZws(s);
          if (clean) return clean;
        }
      }
      const p = el.closest("p");
      if (p) {
        let t = "";
        if (!p.querySelector(".media-ts-pill")) {
          t = cleanZws(p.textContent || "");
        } else {
          const clone = p.cloneNode(true);
          clone.querySelectorAll(".media-ts-pill").forEach(function (b) { b.remove(); });
          t = cleanZws(clone.textContent || "");
        }
        if (t) return t;
      }
      const fsBox = el.closest("#media-fs-subtitle-box");
      if (fsBox) return cleanZws(fsBox.textContent || "");
    } catch (e) {}
    return cleanZws(window.LUTE_ACTIVE_SENTENCE || "");
  }

  function isSpoilerBlockedEl(el) {
    if (!el || !el.closest) return false;
    if (!document.body.classList.contains("lute-sub-spoiler-active")) return false;
    const fsBox = el.closest("#media-fs-subtitle-box");
    if (fsBox) {
      if (isPcActive() && fsBox.matches && fsBox.matches(":hover")) return false;
      return !fsBox.classList.contains("is-spoiler-revealed");
    }
    const p = el.closest("#thetext p[data-media-decorated='1']");
    if (p) {
      if (isPcActive() && p.matches && p.matches(":hover")) return false;
      return !p.classList.contains("is-spoiler-revealed");
    }
    return false;
  }

  function fetchWithTimeout(url, options, timeoutMs) {
    const ms = timeoutMs || 15000;
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms) : null;
    const opts = Object.assign({}, options || {});
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(url, opts).finally(function () {
      if (timer) clearTimeout(timer);
    });
  }

  function formatAiError(code, msg) {
    const m = String(msg || "");
    if (code === "NO_API_KEY" || /api.?key/i.test(m)) {
      return "Gemini API key not configured. Open AI & Audio Settings (⚙) to add it.";
    }
    if (code === "TIMEOUT" || /abort|timeout/i.test(m)) {
      return "AI request timed out. Try regenerating.";
    }
    if (/429|rate|quota/i.test(m)) {
      return "Gemini rate limit reached. Wait a moment and retry.";
    }
    return m || "Could not load AI definition.";
  }

  // =========================================================================
  // 3. CLEAN EXAMPLE PARSER & ORIGINAL-ONLY TTS ENGINE
  // =========================================================================
  function splitLegacyExampleString(raw) {
    const s = cleanZws(raw);
    if (!s) return { sentence: "", translation: "" };

    // 1) Backward-scan balanced trailing (...) ignoring trailing punctuation/quotes
    const trimmedRight = s.replace(/[\s.。!！?？»”’"']+$/u, "");
    if (trimmedRight.endsWith(")")) {
      let depth = 0;
      let openIdx = -1;
      for (let i = trimmedRight.length - 1; i >= 0; i--) {
        const ch = trimmedRight[i];
        if (ch === ")") depth++;
        else if (ch === "(") {
          depth--;
          if (depth === 0) {
            openIdx = i;
            break;
          }
        }
      }
      if (openIdx > 2) {
        const left = trimmedRight.slice(0, openIdx).trim();
        const inside = trimmedRight.slice(openIdx + 1, trimmedRight.length - 1).trim();
        if (left && inside) {
          return { sentence: left, translation: inside };
        }
      }
    }

    // 2) Newline split
    if (s.indexOf("\n") !== -1) {
      const parts = s.split(/\n+/).map(cleanZws).filter(Boolean);
      if (parts.length >= 2) {
        return { sentence: parts[0], translation: parts.slice(1).join(" ") };
      }
    }

    // 3) Common dash / arrow / pipe separators
    const seps = [" — ", " – ", " → ", " | "];
    for (let i = 0; i < seps.length; i++) {
      const idx = s.indexOf(seps[i]);
      if (idx > 2 && idx < s.length - seps[i].length - 1) {
        return {
          sentence: s.slice(0, idx).trim(),
          translation: s.slice(idx + seps[i].length).trim()
        };
      }
    }

    return { sentence: s, translation: "" };
  }

  function extractPureExampleSentence(raw) {
    return splitLegacyExampleString(raw).sentence || cleanZws(raw);
  }

  function parseAiExampleItems(ai, studyLang, transLang) {
    if (!ai) return [];
    const out = [];
    const rawItems = Array.isArray(ai.example_items) && ai.example_items.length > 0
      ? ai.example_items
      : (Array.isArray(ai.examples) ? ai.examples : []);

    const sameLang = studyLang && transLang && normCompareText(studyLang) === normCompareText(transLang);

    for (let i = 0; i < rawItems.length; i++) {
      const it = rawItems[i];
      let sentence = "";
      let translation = "";
      if (it && typeof it === "object") {
        sentence = extractPureExampleSentence(it.sentence || it.original || it.text || "");
        translation = cleanZws(it.translation || it.meaning || "");
      } else {
        const parsed = splitLegacyExampleString(it);
        sentence = parsed.sentence;
        translation = parsed.translation;
      }
      if (!sentence) continue;
      if (sameLang || (translation && normCompareText(translation) === normCompareText(sentence))) {
        translation = "";
      }
      out.push({ sentence, translation });
    }
    return out;
  }

  // Shared TTS player (fresh Audio instance per play to prevent Chromium load() error races)
  let sharedAudio = null;
  let activeAudioBtn = null;
  let audioReqSeq = 0;
  let currentTranslationLang = "";

  function clearAudioPlayingUi() {
    if (activeAudioBtn) {
      activeAudioBtn.classList.remove("is-playing", "is-loading");
      activeAudioBtn = null;
    }
    document.querySelectorAll(".pcd-audio-btn.is-playing, .pcd-audio-btn.is-loading, .pcd-sent-tts-btn.is-playing, .pcd-sent-tts-btn.is-loading, .pc-tip-ico-btn.is-playing, .pct-audio-btn.is-playing, .pct-audio-btn.is-loading").forEach(function (b) {
      b.classList.remove("is-playing", "is-loading");
    });
  }

  function stopTtsAudio() {
    audioReqSeq++;
    if (sharedAudio) {
      try {
        sharedAudio.onplaying = null;
        sharedAudio.onended = null;
        sharedAudio.onerror = null;
        sharedAudio.pause();
        sharedAudio.currentTime = 0;
      } catch (e) {}
      sharedAudio = null;
    }
    clearAudioPlayingUi();
  }

  function playTtsAudio(text, langName, btnEl) {
    const clean = cleanZws(text);
    if (!clean) return;
    const lang = cleanZws(langName) || getBookLangName();

    if (btnEl && activeAudioBtn === btnEl && sharedAudio && !sharedAudio.paused && !sharedAudio.ended) {
      stopTtsAudio();
      return;
    }
    stopTtsAudio();
    const mySeq = ++audioReqSeq;

    const url = "/ai/api/audio?term=" + encodeURIComponent(clean) + "&lang=" + encodeURIComponent(lang);
    const a = new Audio(url);
    a.preload = "auto";
    sharedAudio = a;
    activeAudioBtn = btnEl || null;
    if (activeAudioBtn) activeAudioBtn.classList.add("is-loading");

    a.onplaying = function () {
      if (mySeq !== audioReqSeq || sharedAudio !== a) return;
      if (activeAudioBtn) {
        activeAudioBtn.classList.remove("is-loading");
        activeAudioBtn.classList.add("is-playing");
      }
    };
    const finish = function () {
      if (mySeq !== audioReqSeq || sharedAudio !== a) return;
      sharedAudio = null;
      clearAudioPlayingUi();
    };
    a.onended = finish;
    a.onerror = finish;
    const p = a.play();
    if (p && typeof p.catch === "function") {
      p.catch(finish);
    }
  }

  function getAutoplayPref(langName) {
    const key = "lute_ai_autoplay_" + cleanZws(langName || getBookLangName()).toLowerCase();
    const saved = readPref(key, null);
    if (saved !== null) return saved === "true" || saved === "1";
    return cleanZws(langName || getBookLangName()).toLowerCase() === "french";
  }

  function preloadLangAiSettings(langOverride) {
    const lang = cleanZws(langOverride || "") || getBookLangName();
    if (!lang || (isStandaloneTermsPage() && lang === "Language")) return;
    fetch("/ai/api/settings?lang=" + encodeURIComponent(lang), { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return;
        if (typeof data.audio_autoplay_current === "boolean") {
          writePref("lute_ai_autoplay_" + lang.toLowerCase(), data.audio_autoplay_current ? "true" : "false");
        }
        if (data.translation_language_current) {
          currentTranslationLang = data.translation_language_current;
        } else if (data.native_language) {
          currentTranslationLang = data.native_language;
        }
      })
      .catch(function () {});
  }

  // =========================================================================
  // 4. SHARED IN-FLIGHT COORDINATOR & CACHES (Mini-Tooltip <-> Full Inspector)
  // =========================================================================
  const Coord = (function () {
    const termLookupCache = Object.create(null);
    const inFlightTermLookup = Object.create(null);
    const sentencesCache = Object.create(null);
    const inFlightSentences = Object.create(null);
    let cachedAllTags = null;

    const inFlightFetchSensesByKey = Object.create(null);
    const hoverSensesCache = Object.create(null);
    const sensesCacheByTerm = Object.create(null);
    const inFlightSenseOps = Object.create(null);
    const inFlightOpsBySenseId = Object.create(null);
    const inFlightOpsByFlowKey = Object.create(null);
    const settledOpsBySenseId = Object.create(null);
    let nextOpSeq = 1;

    const listeners = new Set();

    function subscribe(fn) {
      listeners.add(fn);
      return function () { listeners.delete(fn); };
    }

    function emit(evt) {
      listeners.forEach(function (fn) {
        try { fn(evt); } catch (e) {}
      });
    }

    function termKeyById(id) { return "id:" + String(id); }
    function termKeyByText(lid, text) { return "tx:" + String(lid || 0) + "|" + normKey(text); }
    function termSenseKey(lid, text) { return String(lid || 0) + "|" + normKey(text); }
    function senseFlightKey(lid, term, sentence) {
      return String(lid || 0) + "|" + normKey(term) + "|" + cleanZws(sentence || "");
    }

    function clearSensesCaches(langId, text) {
      if (!text) {
        Object.keys(hoverSensesCache).forEach(function (k) { delete hoverSensesCache[k]; });
        Object.keys(sensesCacheByTerm).forEach(function (k) { delete sensesCacheByTerm[k]; });
        return;
      }
      const lid = Number(langId || getBookLangId());
      const prefix = termSenseKey(lid, text) + "|";
      delete sensesCacheByTerm[termSenseKey(lid, text)];
      Object.keys(hoverSensesCache).forEach(function (k) {
        if (k.indexOf(prefix) === 0) delete hoverSensesCache[k];
      });
    }

    function invalidateCaches(termId, langId, text, opts) {
      const keepSenses = Boolean(opts && opts.keepSenses);
      if (!keepSenses) {
        clearSensesCaches(langId, text);
      }
      if (!termId && !text) {
        Object.keys(termLookupCache).forEach(function (k) { delete termLookupCache[k]; });
        Object.keys(sentencesCache).forEach(function (k) { delete sentencesCache[k]; });
        cachedAllTags = null;
        return;
      }
      if (termId) delete termLookupCache[termKeyById(termId)];
      if (text) {
        const lid = langId || getBookLangId();
        delete termLookupCache[termKeyByText(lid, text)];
        delete sentencesCache[termKeyByText(lid, text)];
      }
    }

    function updateCachedTermStatus(termId, langId, text, status) {
      const st = Number(status);
      if (isNaN(st)) return;
      if (termId && Number(termId) > 0) {
        const byId = termLookupCache[termKeyById(termId)];
        if (byId) byId.status = st;
      }
      if (text) {
        const lid = langId || getBookLangId();
        const byTx = termLookupCache[termKeyByText(lid, text)];
        if (byTx) {
          byTx.status = st;
          if (termId && Number(termId) > 0 && !byTx.id) byTx.id = Number(termId);
        }
      }
    }

    function putSensesCache(term, sentence, langId, parentTerm, result) {
      if (!result || !term) return;
      const lid = Number(langId || getBookLangId());
      const cleanTerm = cleanZws(term);
      const cleanSent = cleanZws(sentence || "");
      const cleanParent = cleanZws(parentTerm || "");
      const fKey = senseFlightKey(lid, cleanTerm, cleanSent) + "|" + normKey(cleanParent);
      const stored = Object.assign({}, result, { _parentKey: normKey(cleanParent) });
      hoverSensesCache[fKey] = stored;
      if (Array.isArray(result.senses) && result.senses.length > 0) {
        sensesCacheByTerm[termSenseKey(lid, cleanTerm)] = stored;
      }
    }

    function getCachedSenses(term, sentence, langId, parentTerm) {
      if (!term) return null;
      const lid = Number(langId || getBookLangId());
      const cleanTerm = cleanZws(term);
      const cleanSent = cleanZws(sentence || "");
      const cleanParent = cleanZws(parentTerm || "");
      const fKey = senseFlightKey(lid, cleanTerm, cleanSent) + "|" + normKey(cleanParent);
      if (Object.prototype.hasOwnProperty.call(hoverSensesCache, fKey)) {
        return hoverSensesCache[fKey];
      }
      const tKey = termSenseKey(lid, cleanTerm);
      if (Object.prototype.hasOwnProperty.call(sensesCacheByTerm, tKey)) {
        const hit = sensesCacheByTerm[tKey];
        if (!cleanParent || !hit._parentKey || hit._parentKey === normKey(cleanParent)) {
          return hit;
        }
      }
      return null;
    }

    function putTermCache(data) {
      if (!data) return;
      if (data.id && Number(data.id) > 0) {
        termLookupCache[termKeyById(data.id)] = data;
      }
      if (data.text) {
        termLookupCache[termKeyByText(data.lang_id || getBookLangId(), data.text)] = data;
      }
    }

    function getCachedTerm(opts) {
      if (opts && opts.termId && Number(opts.termId) > 0) {
        const hit = termLookupCache[termKeyById(opts.termId)];
        if (hit) return hit;
      }
      if (opts && opts.text) {
        return termLookupCache[termKeyByText(opts.langId || getBookLangId(), opts.text)] || null;
      }
      return null;
    }

    function getCachedAllTags() {
      return cachedAllTags ? cachedAllTags.slice() : null;
    }

    function mergeCachedAllTags(tags) {
      if (!Array.isArray(tags) || tags.length === 0) return;
      if (!cachedAllTags) cachedAllTags = [];
      for (let i = 0; i < tags.length; i++) {
        const t = cleanZws(tags[i]);
        if (!t) continue;
        const tk = normKey(t);
        if (!cachedAllTags.some(function (x) { return normKey(x) === tk; })) {
          cachedAllTags.push(t);
        }
      }
    }

    function fetchTermLookup(opts) {
      const termId = opts && opts.termId ? Number(opts.termId) : 0;
      const langId = (opts && opts.langId) || getBookLangId();
      const text = cleanZws(opts && opts.text ? opts.text : "");
      const force = Boolean(opts && opts.force);

      const key = termId > 0 ? termKeyById(termId) : termKeyByText(langId, text);
      if (!force && termLookupCache[key]) {
        return Promise.resolve(termLookupCache[key]);
      }
      if (!force && inFlightTermLookup[key]) {
        return inFlightTermLookup[key];
      }

      let qs = termId > 0
        ? "term_id=" + encodeURIComponent(String(termId))
        : "lang_id=" + encodeURIComponent(String(langId)) + "&text=" + encodeURIComponent(text.replace(/\//g, "LUTESLASH"));
      if (cachedAllTags !== null) {
        qs += "&include_tags=0";
      }

      const p = fetchWithTimeout("/read/term_lookup_json?" + qs, { credentials: "same-origin" }, 10000)
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        })
        .then(function (data) {
          if (data && Array.isArray(data.all_tags)) {
            cachedAllTags = data.all_tags.slice();
          } else if (data && cachedAllTags !== null) {
            data.all_tags = cachedAllTags.slice();
          }
          putTermCache(data);
          return data;
        })
        .finally(function () {
          delete inFlightTermLookup[key];
        });

      inFlightTermLookup[key] = p;
      return p;
    }

    function fetchSentences(langId, text, force) {
      const lid = langId || getBookLangId();
      const clean = cleanZws(text);
      if (!lid || !clean) return Promise.resolve({ sentences: [], count: 0 });
      const key = termKeyByText(lid, clean);
      if (!force && sentencesCache[key]) return Promise.resolve(sentencesCache[key]);
      if (!force && inFlightSentences[key]) return inFlightSentences[key];

      const url = "/read/term_sentences_json?lang_id=" + encodeURIComponent(String(lid)) + "&text=" + encodeURIComponent(clean);
      const p = fetchWithTimeout(url, { credentials: "same-origin" }, 10000)
        .then(function (r) { return r.ok ? r.json() : { sentences: [], count: 0 }; })
        .then(function (data) {
          const normalized = {
            sentences: Array.isArray(data && data.sentences) ? data.sentences : [],
            count: (data && typeof data.count === "number") ? data.count : 0
          };
          sentencesCache[key] = normalized;
          return normalized;
        })
        .catch(function () { return { sentences: [], count: 0 }; })
        .finally(function () { delete inFlightSentences[key]; });

      inFlightSentences[key] = p;
      return p;
    }

    function normalizeSense(raw, fallbackOwner, fallbackTerm) {
      if (!raw) return null;
      return {
        id: raw.id != null ? Number(raw.id) : null,
        term: cleanZws(raw.term || fallbackTerm || ""),
        context_hash: raw.context_hash || "",
        lang_id: Number(raw.lang_id || getBookLangId()),
        ai: raw.ai || null,
        translation: raw.user_translation != null ? String(raw.user_translation) : (raw.translation != null ? String(raw.translation) : ""),
        context_sentence: raw.context_sentence || "",
        image: raw.image || "",
        image_url: raw.image_url || "",
        owner: raw.owner === "parent" ? "parent" : (fallbackOwner || "child"),
        owner_term: cleanZws(raw.owner_term || raw.term || fallbackTerm || ""),
        loading: Boolean(raw.loading),
        error: raw.error || "",
        isVirtual: Boolean(raw.isVirtual),
        _flightOpId: raw._flightOpId || null
      };
    }

    function sortPagesHybrid(pages) {
      return pages.slice().sort(function (a, b) {
        const ao = a.owner === "parent" ? 0 : 1;
        const bo = b.owner === "parent" ? 0 : 1;
        if (ao !== bo) return ao - bo;
        const aid = a.id != null ? Number(a.id) : Number.MAX_SAFE_INTEGER;
        const bid = b.id != null ? Number(b.id) : Number.MAX_SAFE_INTEGER;
        return aid - bid;
      });
    }

    function pruneSettledOps() {
      const now = Date.now();
      Object.keys(settledOpsBySenseId).forEach(function (sid) {
        if (now - settledOpsBySenseId[sid].ts > SENSE_OP_SETTLED_TTL_MS) {
          delete settledOpsBySenseId[sid];
        }
      });
    }

    function getSenseOp(opId, senseId, flowKey) {
      if (opId && inFlightSenseOps[opId]) return inFlightSenseOps[opId];
      if (senseId != null && inFlightOpsBySenseId[String(senseId)]) return inFlightOpsBySenseId[String(senseId)];
      if (flowKey && inFlightOpsByFlowKey[flowKey]) return inFlightOpsByFlowKey[flowKey];
      return null;
    }

    function fetchSensesCoordinated(term, sentence, langId, opts) {
      const lid = Number(langId || getBookLangId());
      const cleanTerm = cleanZws(term);
      const cleanSent = cleanZws(sentence || "");
      const parentTerm = cleanZws(opts && opts.parentTerm ? opts.parentTerm : "");
      const fKey = senseFlightKey(lid, cleanTerm, cleanSent) + "|" + normKey(parentTerm);

      if (!(opts && opts.force) && Object.prototype.hasOwnProperty.call(hoverSensesCache, fKey)) {
        return Promise.resolve(hoverSensesCache[fKey]);
      }

      if (inFlightFetchSensesByKey[fKey]) {
        return inFlightFetchSensesByKey[fKey];
      }

      const body = {
        term: cleanTerm,
        sentence: cleanSent,
        lang_id: lid
      };
      if (parentTerm) body.parent_term = parentTerm;
      if (opts && opts.childLegacyImage) body.child_legacy_image = opts.childLegacyImage;
      if (opts && opts.parentLegacyImage) body.parent_legacy_image = opts.parentLegacyImage;

      const p = fetchWithTimeout("/ai/api/senses", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      }, 12000)
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        })
        .then(function (data) {
          pruneSettledOps();
          const rawList = Array.isArray(data && data.senses) ? data.senses : [];
          const pages = sortPagesHybrid(rawList.map(function (s) {
            const norm = normalizeSense(s, s.owner, cleanTerm);
            if (norm && norm.id != null) {
              const sid = String(norm.id);
              if (inFlightOpsBySenseId[sid]) {
                norm.loading = true;
                norm._flightOpId = inFlightOpsBySenseId[sid].id;
              } else if (settledOpsBySenseId[sid] && settledOpsBySenseId[sid].sense) {
                const st = settledOpsBySenseId[sid].sense;
                if (st.ai) norm.ai = st.ai;
              }
            }
            return norm;
          }).filter(Boolean));

          const baseFlowKey = senseFlightKey(lid, cleanTerm, cleanSent);
          const pendingInitialOp = pages.length === 0 ? (inFlightOpsByFlowKey[baseFlowKey] || null) : null;
          const result = {
            senses: pages,
            match_index: typeof data.match_index === "number" ? data.match_index : 0,
            pendingInitialOp: pendingInitialOp,
            flowKey: baseFlowKey
          };
          if (!pendingInitialOp && !pages.some(function (pg) { return pg && pg.loading; })) {
            putSensesCache(cleanTerm, cleanSent, lid, parentTerm, result);
          }
          return result;
        })
        .finally(function () {
          delete inFlightFetchSensesByKey[fKey];
        });

      inFlightFetchSensesByKey[fKey] = p;
      return p;
    }

    function fetchSensesReadOnly(term, sentence, langId, opts) {
      const lid = Number(langId || getBookLangId());
      const cleanTerm = cleanZws(term);
      const cleanSent = cleanZws(sentence || "");
      const parentTerm = cleanZws(opts && opts.parentTerm ? opts.parentTerm : "");
      const hit = getCachedSenses(cleanTerm, cleanSent, lid, parentTerm);
      if (hit) {
        return Promise.resolve(hit);
      }
      return fetchSensesCoordinated(term, sentence, langId, opts);
    }

    function runSharedSenseCreateAndRegen(opts) {
      const lid = Number(opts.langId || getBookLangId());
      const cleanTerm = cleanZws(opts.term);
      const cleanSent = cleanZws(opts.sentence || "");
      const langName = cleanZws(opts.languageName) || getBookLangName();
      const flowKey = opts.allowDuplicate ? null : senseFlightKey(lid, cleanTerm, cleanSent);

      if (flowKey && inFlightOpsByFlowKey[flowKey]) {
        return inFlightOpsByFlowKey[flowKey];
      }

      const opId = "pcop_" + (nextOpSeq++);
      const subs = new Set();
      const op = {
        id: opId,
        flowKey: flowKey,
        senseId: null,
        status: "running",
        sense: null,
        error: "",
        cancelled: false,
        subscribe: function (fn) {
          subs.add(fn);
          if (op.sense && op.status === "running") {
            try { fn({ phase: "created", op: op, sense: op.sense }); } catch (e) {}
          } else if (op.status !== "running") {
            try { fn({ phase: "settled", op: op, status: op.status, sense: op.sense, error: op.error }); } catch (e) {}
          }
          return function () { subs.delete(fn); };
        },
        cancel: function () {
          op.cancelled = true;
        }
      };

      function notify(payload) {
        if (payload && payload.phase === "settled") {
          clearSensesCaches();
        }
        subs.forEach(function (fn) {
          try { fn(payload); } catch (e) {}
        });
        emit(Object.assign({ type: "sense-op" }, payload));
      }

      inFlightSenseOps[opId] = op;
      if (flowKey) inFlightOpsByFlowKey[flowKey] = op;

      const createPayload = {
        term: cleanTerm,
        sentence: cleanSent,
        lang_id: lid,
        language_name: langName,
        skip_ai: true
      };
      if (opts.userTranslation != null) createPayload.user_translation = opts.userTranslation;
      if (opts.image != null) createPayload.image = opts.image;

      op.promise = fetchWithTimeout("/ai/api/senses/create", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createPayload)
      }, 10000)
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        })
        .then(function (res) {
          const created = normalizeSense(res && res.sense, opts.owner || "child", cleanTerm);
          if (!created || created.id == null) {
            throw new Error("Could not create sense");
          }
          if (op.cancelled) {
            fetch("/ai/api/senses/" + created.id, { method: "DELETE", credentials: "same-origin" }).catch(function () {});
            op.status = "cancelled";
            notify({ phase: "settled", op: op, status: "cancelled", sense: created, error: "" });
            return op;
          }
          created.loading = true;
          created._flightOpId = opId;
          op.senseId = created.id;
          op.sense = created;
          inFlightOpsBySenseId[String(created.id)] = op;
          notify({ phase: "created", op: op, sense: created });

          return fetchWithTimeout("/ai/api/senses/" + created.id + "/regen", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              term: cleanTerm,
              sentence: cleanSent,
              language_name: langName
            })
          }, 22000)
            .then(function (r2) {
              return r2.json().then(function (j) { return { ok: r2.ok, data: j }; });
            })
            .then(function (wrapped) {
              if (op.cancelled) {
                op.status = "cancelled";
                notify({ phase: "settled", op: op, status: "cancelled", sense: op.sense, error: "" });
                return op;
              }
              if (!wrapped.ok || (wrapped.data && wrapped.data.error)) {
                const errMsg = formatAiError(wrapped.data && wrapped.data.error, wrapped.data && wrapped.data.message);
                op.status = "error";
                op.error = errMsg;
                op.sense.loading = false;
                op.sense.error = errMsg;
                notify({ phase: "settled", op: op, status: "error", sense: op.sense, error: errMsg });
                return op;
              }
              const updated = normalizeSense(wrapped.data && wrapped.data.sense, opts.owner || "child", cleanTerm);
              updated.loading = false;
              updated.error = "";
              updated._flightOpId = null;
              op.sense = updated;
              op.status = "resolved";
              settledOpsBySenseId[String(updated.id)] = { ts: Date.now(), sense: updated };
              notify({ phase: "settled", op: op, status: "resolved", sense: updated, error: "" });
              return op;
            });
        })
        .catch(function (err) {
          const errMsg = formatAiError(err && err.name === "AbortError" ? "TIMEOUT" : "", err && err.message);
          op.status = "error";
          op.error = errMsg;
          if (op.sense) {
            op.sense.loading = false;
            op.sense.error = errMsg;
          }
          notify({ phase: "settled", op: op, status: "error", sense: op.sense, error: errMsg });
          return op;
        })
        .finally(function () {
          delete inFlightSenseOps[opId];
          if (flowKey && inFlightOpsByFlowKey[flowKey] === op) delete inFlightOpsByFlowKey[flowKey];
          if (op.senseId != null && inFlightOpsBySenseId[String(op.senseId)] === op) {
            delete inFlightOpsBySenseId[String(op.senseId)];
          }
        });

      return op;
    }

    function runSharedSenseRegen(senseId, opts) {
      const sid = String(senseId);
      if (inFlightOpsBySenseId[sid]) return inFlightOpsBySenseId[sid];

      const opId = "pcregen_" + (nextOpSeq++);
      const subs = new Set();
      const op = {
        id: opId,
        senseId: Number(senseId),
        status: "running",
        sense: null,
        error: "",
        subscribe: function (fn) {
          subs.add(fn);
          if (op.status !== "running") {
            try { fn({ phase: "settled", op: op, status: op.status, sense: op.sense, error: op.error }); } catch (e) {}
          }
          return function () { subs.delete(fn); };
        }
      };

      function notify(payload) {
        if (payload && payload.phase === "settled") {
          clearSensesCaches();
        }
        subs.forEach(function (fn) {
          try { fn(payload); } catch (e) {}
        });
        emit(Object.assign({ type: "sense-op" }, payload));
      }

      inFlightSenseOps[opId] = op;
      inFlightOpsBySenseId[sid] = op;

      const cleanTerm = cleanZws(opts && opts.term ? opts.term : "");
      const cleanSent = cleanZws(opts && opts.sentence ? opts.sentence : "");
      const langName = cleanZws(opts && opts.languageName ? opts.languageName : getBookLangName());

      op.promise = fetchWithTimeout("/ai/api/senses/" + sid + "/regen", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          term: cleanTerm,
          sentence: cleanSent,
          language_name: langName
        })
      }, 22000)
        .then(function (r) {
          return r.json().then(function (j) { return { ok: r.ok, data: j }; });
        })
        .then(function (wrapped) {
          if (!wrapped.ok || (wrapped.data && wrapped.data.error)) {
            const errMsg = formatAiError(wrapped.data && wrapped.data.error, wrapped.data && wrapped.data.message);
            op.status = "error";
            op.error = errMsg;
            notify({ phase: "settled", op: op, status: "error", sense: null, error: errMsg });
            return op;
          }
          const updated = normalizeSense(wrapped.data && wrapped.data.sense, opts && opts.owner, cleanTerm);
          updated.loading = false;
          updated.error = "";
          updated._flightOpId = null;
          op.sense = updated;
          op.status = "resolved";
          settledOpsBySenseId[sid] = { ts: Date.now(), sense: updated };
          notify({ phase: "settled", op: op, status: "resolved", sense: updated, error: "" });
          return op;
        })
        .catch(function (err) {
          const errMsg = formatAiError(err && err.name === "AbortError" ? "TIMEOUT" : "", err && err.message);
          op.status = "error";
          op.error = errMsg;
          notify({ phase: "settled", op: op, status: "error", sense: null, error: errMsg });
          return op;
        })
        .finally(function () {
          delete inFlightSenseOps[opId];
          if (inFlightOpsBySenseId[sid] === op) delete inFlightOpsBySenseId[sid];
        });

      return op;
    }

    function saveSensePref(term, langId, senseId) {
      if (!term || !senseId) return;
      try {
        fetch("/ai/api/senses/pref", {
          method: "POST",
          credentials: "same-origin",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ term: cleanZws(term), lang_id: Number(langId || getBookLangId()), sense_id: Number(senseId) })
        }).catch(function () {});
      } catch (e) {}
    }

    return {
      subscribe,
      emit,
      invalidateCaches,
      updateCachedTermStatus,
      putTermCache,
      getCachedTerm,
      getCachedAllTags,
      mergeCachedAllTags,
      putSensesCache,
      getCachedSenses,
      fetchTermLookup,
      fetchSentences,
      normalizeSense,
      sortPagesHybrid,
      getSenseOp,
      fetchSensesCoordinated,
      fetchSensesReadOnly,
      runSharedSenseCreateAndRegen,
      runSharedSenseRegen,
      saveSensePref,
      senseFlightKey
    };
  })();

  // =========================================================================
  // 5. MIRROR SYNC & READER DOM UPDATE HELPERS
  // =========================================================================
  function buildMirroredOwnerData(pages, owner) {
    const own = (pages || []).filter(function (p) { return p && p.owner === owner; });
    const translations = own
      .map(function (p) { return String(p.translation || "").trim(); })
      .filter(Boolean);
    let firstImage = "";
    let firstImageUrl = "";
    for (let i = 0; i < own.length; i++) {
      if (own[i].image) {
        firstImage = own[i].image;
        firstImageUrl = own[i].image_url || "";
        break;
      }
    }
    return {
      translation: translations.join("\n"),
      image: firstImage,
      image_url: firstImageUrl
    };
  }

  let lastMarkedWordEl = null;

  function clearPcSelectionMarks() {
    document.querySelectorAll("#thetext .newmultiterm, #thetext .pc-mt-start, #thetext .pc-mt-end").forEach(function (n) {
      n.classList.remove("newmultiterm", "pc-mt-start", "pc-mt-end");
    });
  }

  function syncPcActiveWordMark(el) {
    if (!isPcActive()) return;
    clearPcSelectionMarks();
    const markedColl = document.getElementsByClassName("kwordmarked");
    if (lastMarkedWordEl && lastMarkedWordEl.isConnected && markedColl.length <= 1) {
      if (lastMarkedWordEl !== el) lastMarkedWordEl.classList.remove("kwordmarked");
    } else if (markedColl.length > 0) {
      document.querySelectorAll("#thetext span.kwordmarked").forEach(function (n) {
        if (n !== el) n.classList.remove("kwordmarked");
      });
    }
    if (el && el.closest && el.closest("#thetext") && el.classList) {
      el.classList.add("kwordmarked");
      lastMarkedWordEl = el;
    } else {
      lastMarkedWordEl = null;
    }
  }

  function updateDomWordsAfterSave(res, opts) {
    const forceRefresh = Boolean(opts && opts.forceRefresh);
    const affected = Array.isArray(res && res.affected_term_ids) ? res.affected_term_ids : [];
    const status = res && res.status != null ? Number(res.status) : null;
    const termId = res && res.term_id != null ? Number(res.term_id) : null;

    if (forceRefresh || (termId && affected.length === 0)) {
      const bookid = document.getElementById("book_id") && document.getElementById("book_id").value;
      const pagenum = document.getElementById("page_num") && document.getElementById("page_num").value;
      if (bookid && pagenum && window.jQuery) {
        const markedIds = Array.from(document.querySelectorAll("#thetext span.kwordmarked")).map(function (s) { return s.id; }).filter(Boolean);
        if (window.LuteMediaSync && typeof window.LuteMediaSync.setTheTextRefreshing === "function") {
          window.LuteMediaSync.setTheTextRefreshing(true);
        }
        if (
          window.LutePagedReader &&
          typeof window.LutePagedReader.isActive === "function" &&
          window.LutePagedReader.isActive() &&
          typeof window.LutePagedReader.captureAnchor === "function"
        ) {
          window.LutePagedReader.captureAnchor();
        }
        window.jQuery("#thetext").load("/read/refresh_page/" + bookid + "/" + pagenum, function (_responseText, textStatus) {
          if (textStatus === "error") {
            if (window.LuteMediaSync && typeof window.LuteMediaSync.setTheTextRefreshing === "function") {
              window.LuteMediaSync.setTheTextRefreshing(false);
            }
            return;
          }
          if (typeof window.add_status_classes === "function") window.add_status_classes();
          clearPcSelectionMarks();
          markedIds.forEach(function (id) {
            const el = document.getElementById(id);
            if (el) el.classList.add("kwordmarked");
          });
          if (window.LuteMediaSync && typeof window.LuteMediaSync.onTheTextRefreshed === "function") {
            window.LuteMediaSync.onTheTextRefreshed();
          } else {
            if (window.LuteMediaSync && typeof window.LuteMediaSync.setTheTextRefreshing === "function") {
              window.LuteMediaSync.setTheTextRefreshing(false);
            }
            if (window.LuteMediaSync && typeof window.LuteMediaSync.renderFsSubtitle === "function") {
              window.LuteMediaSync.renderFsSubtitle();
            }
          }
          if (typeof window.LutePcApplyTextOptionsSync === "function") {
            window.LutePcApplyTextOptionsSync();
          }
          if (window.LutePagedReader && typeof window.LutePagedReader.onTextRefreshed === "function") {
            window.LutePagedReader.onTextRefreshed();
          }
        });
      }
      return;
    }

    if (status == null) return;
    const idsToUpdate = affected.length > 0 ? affected : (termId ? [termId] : []);
    const newCls = "status" + status;
    const showHlEl = document.getElementById("show_highlights");
    const showHl = !showHlEl || showHlEl.textContent.trim().toLowerCase() === "true";

    idsToUpdate.forEach(function (id) {
      const spans = document.querySelectorAll('#thetext span.word[data-wid="' + id + '"]');
      spans.forEach(function (sp) {
        const oldCls = sp.getAttribute("data-status-class");
        if (oldCls) sp.classList.remove(oldCls);
        ["status0", "status1", "status2", "status3", "status4", "status5", "status98", "status99"].forEach(function (c) {
          sp.classList.remove(c);
        });
        sp.setAttribute("data-status-class", newCls);
        if (showHl) sp.classList.add(newCls);
      });
    });
    clearPcSelectionMarks();

    if (window.LuteMediaSync && typeof window.LuteMediaSync.renderFsSubtitle === "function") {
      window.LuteMediaSync.renderFsSubtitle();
    }
  }

  function applySingleWordNewTermId(anchorEl, termId, status) {
    if (!anchorEl || !termId) return;
    const text = normKey(anchorEl.textContent || "");
    const newCls = "status" + status;
    const showHlEl = document.getElementById("show_highlights");
    const showHl = !showHlEl || showHlEl.textContent.trim().toLowerCase() === "true";
    const spans = document.querySelectorAll("#thetext span.word");
    spans.forEach(function (sp) {
      if (normKey(sp.textContent || "") === text && (!sp.getAttribute("data-wid") || sp.getAttribute("data-wid") === String(termId))) {
        sp.setAttribute("data-wid", String(termId));
        ["status0", "status1", "status2", "status3", "status4", "status5", "status98", "status99"].forEach(function (c) {
          sp.classList.remove(c);
        });
        sp.setAttribute("data-status-class", newCls);
        if (showHl) sp.classList.add(newCls);
      }
    });
    if (window.LuteMediaSync && typeof window.LuteMediaSync.renderFsSubtitle === "function") {
      window.LuteMediaSync.renderFsSubtitle();
    }
  }

  // =========================================================================
  // 6. MAIN STATE & PREFERENCES
  // =========================================================================
  let preferredLayoutCompact = readPref(DICT_LAYOUT_COMPACT_KEY, "2col") === "1col" ? "1col" : "2col";
  let preferredLayoutTall = readPref(DICT_LAYOUT_TALL_KEY, "1col") === "2col" ? "2col" : "1col";
  let preferredLayoutTerms = readPref(TERMS_LAYOUT_KEY, "2col") === "1col" ? "1col" : "2col";
  let preferredPanelStyle = readPref(PANEL_STYLE_KEY, "cards") === "docked" ? "docked" : "cards";
  let standaloneModalBackdrop = null;
  let standaloneCallbacks = { onSave: null, onDelete: null, onClose: null };
  let panelsHidden = readPref(getPanelsHiddenKey(), "0") === "1";
  let effectiveTwoCol = false;
  let morePopoverAnchor = null;
  let tooltipMode = "rich";
  let dualSyncEnabled = false;
  let tooltipStatusFilter = { learning: true, known: true, ignored: true };
  (function initTooltipPrefs() {
    const rawMode = readPref(TOOLTIP_MODE_KEY, "");
    const rawDual = readPref(DUAL_SYNC_KEY, "");
    if (rawDual === "1" || rawDual === "0") {
      dualSyncEnabled = (rawDual === "1");
    } else if (rawMode === "dual_sync") {
      dualSyncEnabled = true;
      writePref(DUAL_SYNC_KEY, "1");
    }
    if (rawMode === "rich" || rawMode === "compact" || rawMode === "off") {
      tooltipMode = rawMode;
    } else {
      tooltipMode = "rich";
      if (rawMode === "hover_panel" || rawMode === "dual_sync") {
        writePref(TOOLTIP_MODE_KEY, "rich");
      }
    }
    const rawStatuses = readPref(TIP_STATUS_FILTER_KEY, "");
    if (rawStatuses) {
      try {
        const parsed = JSON.parse(rawStatuses);
        if (parsed && typeof parsed === "object") {
          tooltipStatusFilter = {
            learning: parsed.learning !== false,
            known: parsed.known !== false,
            ignored: parsed.ignored !== false
          };
        }
      } catch (e) {}
    }
  })();
  let autoSaveTimer = null;
  let hostResizeObserver = null;
  let dictSlotResizeObserver = null;
  let observedDictSlot = null;
  let parentBackStack = [];

  const state = {
    open: false,
    floatingVisible: false,
    bulkEditActive: false,
    seq: 0,
    activeTab: "meaning", // "meaning" | "images" | "sentences" | "dicts"
    activeDictKey: null,
    id: 0,
    text: "",
    lang_id: 0,
    language_name: "",
    status: 0,
    translation: "",
    legacyTranslation: "",
    romanization: "",
    show_romanization: false,
    tags: [],
    all_tags: [],
    parents: [],
    parent_data: null,
    sync_status: false,
    image: "",
    image_url: "",
    sentence: "",
    anchorEl: null,
    isMultiword: false,
    pages: [],
    activePageIdx: 0,
    sentencesList: [],
    sentencesCount: 0,
    sentencesLoaded: false,
    sentencesLoading: false,
    inspectorDirty: false,
    bingQuery: "",
    bingResults: [],
    bingLoading: false,
    bingError: "",
    loadingTerm: false,
    loadingSenses: false,
    editingTitle: false,
    showingParentHeader: false,
    showingParentIdx: 0,
    showingIpaInline: false,
    openMetaDrawer: null, // "tags" | null
    editingInlineField: null, // "parent" | "pron" | null
    inlineParentDraft: [],
    _inlineParentInitial: "",
    _inlinePronInitial: "",
    _inlinePronPrevRom: "",
    _inlinePronPrevDismissed: false,
    _inlinePronWasDirty: false,
    _committingInline: false,
    parentSearchResults: [],
    morePopoverOpen: false,
    morePopoverView: "main", // "main" | "layout"
    deletePopoverOpen: false,
    deleteConfirmMode: "default", // "default" | "sense" | "term" | "parent-tag"
    pendingParentTagRemove: "",
    aiSettingsOpen: false,
    promptEditorOpen: false,
    dirtyFields: new Set(),
    pendingPosTag: "",
    pendingParent: "",
    parentDismissed: false,
    pendingIpa: "",
    ipaDismissed: false,
    statusUserChanged: false,
    preLinkSnapshot: null,
    wasMediaPlayingOnOpen: false,
    opUnsubs: []
  };

  function clearOpUnsubs() {
    while (state.opUnsubs.length) {
      const fn = state.opUnsubs.pop();
      try { fn(); } catch (e) {}
    }
  }

  function isFullscreenActive() {
    return document.body.classList.contains("media-fullscreen-active");
  }

  function isEffectiveFloating() {
    return isFullscreenActive();
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function animateElementOnce(target, cls, cleanupMs) {
    if (!target || prefersReducedMotion()) return;
    ANIM_CLASSES.forEach(function (c) { target.classList.remove(c); });
    void target.offsetWidth;
    target.classList.add(cls);
    const done = function () {
      target.classList.remove(cls);
    };
    if (target._pcAnimTimer) {
      clearTimeout(target._pcAnimTimer);
      target._pcAnimTimer = null;
    }
    target.addEventListener("animationend", function onEnd() {
      target.removeEventListener("animationend", onEnd);
      if (target._pcAnimTimer) {
        clearTimeout(target._pcAnimTimer);
        target._pcAnimTimer = null;
      }
      done();
    }, { once: true });
    target._pcAnimTimer = setTimeout(function () {
      target._pcAnimTimer = null;
      done();
    }, cleanupMs || 260);
  }

  function animateSenseChange(dirOrCls) {
    if (!shellEl || prefersReducedMotion()) return;
    let dir = 1;
    if (typeof dirOrCls === "number") {
      dir = dirOrCls >= 0 ? 1 : -1;
    } else if (dirOrCls === "pcd-sense-enter-prev") {
      dir = -1;
    }
    const dx = dir >= 0 ? 16 : -16;
    const fallbackCls = dir >= 0 ? "pcd-sense-enter-next" : "pcd-sense-enter-prev";

    const targets = [];
    if (effectiveTwoCol || state.activeTab === "meaning") {
      const editorCardSlot = shellEl.querySelector(".pcd-editor-card-slot");
      if (editorCardSlot) targets.push(editorCardSlot);
    }
    if (state.activeTab === "meaning") {
      const dictSlot = shellEl.querySelector(".pcd-dict-slot");
      if (dictSlot) targets.push(dictSlot);
    } else if (state.activeTab === "images") {
      const imgBody = shellEl.querySelector(".pcd-images-sense-body") || shellEl.querySelector(".pcd-images-view");
      if (imgBody) targets.push(imgBody);
    } else if (state.activeTab === "sentences") {
      const sentBody = shellEl.querySelector(".pcd-sentences-sense-body") || shellEl.querySelector(".pcd-sentences-view");
      if (sentBody) targets.push(sentBody);
    }

    targets.forEach(function (t) {
      if (!t) return;
      if (t._pcSenseAnim) {
        try { t._pcSenseAnim.cancel(); } catch (e) {}
        t._pcSenseAnim = null;
      }
      if (typeof t.animate === "function") {
        try {
          const anim = t.animate(
            [
              { opacity: 0, transform: "translate3d(" + dx + "px, 0, 0) scale(0.988)" },
              { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" }
            ],
            {
              duration: 220,
              easing: "cubic-bezier(0.32, 1.30, 0.56, 1)",
              fill: "both"
            }
          );
          t._pcSenseAnim = anim;
          anim.onfinish = function () {
            if (t._pcSenseAnim === anim) t._pcSenseAnim = null;
          };
          anim.oncancel = function () {
            if (t._pcSenseAnim === anim) t._pcSenseAnim = null;
          };
          return;
        } catch (e) {}
      }
      animateElementOnce(t, fallbackCls, 260);
    });
  }

  function getActiveTermBarRoot() {
    if (!shellEl) return null;
    return shellEl.querySelector(effectiveTwoCol ? ".pcd-top-chrome .pcd-term-bar" : ".pcd-single-term-row");
  }

  function syncHorizontalChipFade(strip) {
    if (!strip || !strip.isConnected) return;
    const maxScroll = strip.scrollWidth - strip.clientWidth;
    const hasOverflow = maxScroll > 2;
    strip.classList.toggle("pcd-fade-left", hasOverflow && strip.scrollLeft > 2);
    strip.classList.toggle("pcd-fade-right", hasOverflow && (strip.scrollLeft < maxScroll - 2));
  }

  function syncVerticalScrollFade(el) {
    if (!el || !el.isConnected) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    const hasMoreBelow = maxScroll > 2 && (el.scrollTop < maxScroll - 2);
    el.classList.toggle("pcd-scroll-fade-bottom", hasMoreBelow);
  }

  function refreshAllScrollFades() {
    if (!shellEl || !shellEl.isConnected) return;
    shellEl.querySelectorAll(".pcd-meanings-grid, .pcd-synonyms-line, .pcd-meta-row, .pcd-inline-chips-track").forEach(syncHorizontalChipFade);
    shellEl.querySelectorAll(".pcd-dict-slot, .pcd-images-view, .pcd-sentences-view, .pcd-body").forEach(function (pane) {
      if (pane.dataset.pcScrollFadeBound !== "1") {
        pane.dataset.pcScrollFadeBound = "1";
        pane.addEventListener("scroll", function () {
          syncVerticalScrollFade(pane);
        }, { passive: true });
      }
      syncVerticalScrollFade(pane);
    });
  }

  function bindHorizontalChipWheel(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll(".pcd-meanings-grid, .pcd-synonyms-line, .pcd-meta-row, .pcd-inline-chips-track").forEach(function (strip) {
      if (strip.dataset.pcWheelBound !== "1") {
        strip.dataset.pcWheelBound = "1";
        strip.addEventListener("wheel", function (e) {
          if (strip.scrollWidth <= strip.clientWidth + 1) return;
          if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
          let delta = e.deltaY;
          if (e.deltaMode === 1) delta *= 16;
          else if (e.deltaMode === 2) delta *= strip.clientWidth;
          strip.scrollLeft += delta;
          syncHorizontalChipFade(strip);
          e.preventDefault();
        }, { passive: false });
        strip.addEventListener("scroll", function () {
          syncHorizontalChipFade(strip);
        }, { passive: true });
      }
      requestAnimationFrame(function () {
        syncHorizontalChipFade(strip);
      });
    });
  }

  function getActivePage() {
    if (!state.pages.length) return null;
    const idx = Math.max(0, Math.min(state.pages.length - 1, state.activePageIdx));
    return state.pages[idx] || null;
  }

  function getEffectiveIpa() {
    const manual = cleanZws(state.romanization);
    if (manual) return manual;
    if (state.ipaDismissed) return "";
    const page = getActivePage();
    const ai = page && page.ai ? page.ai : null;
    return cleanZws(state.pendingIpa || (ai && isShortForIpa(state.text) ? ai.ipa || "" : ""));
  }

  function getEffectiveParents() {
    if (state.parents.length > 0) return state.parents.slice();
    if (!state.parentDismissed && state.pendingParent) return [state.pendingParent];
    return [];
  }

  function cancelAutoSave() {
    if (autoSaveTimer) {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
    }
  }

  function markDirty(field) {
    state.dirtyFields.add(field);
    updateSaveButtonUI();
  }

  function clearDirty() {
    cancelAutoSave();
    state.dirtyFields.clear();
    updateSaveButtonUI();
  }

  function isTallPaneContext() {
    if (isStandaloneTermsPage()) return true;
    if (isFullscreenActive()) return false;
    if (!document.body) return true;
    if (document.body.classList.contains("media-podcast-active")) return true;
    if (document.body.classList.contains("has-media-audio-only")) return true;
    if (document.body.classList.contains("has-media-book")) {
      if (document.body.classList.contains("media-dock-right")) return false;
      const podPref = readPref("lute_media_podcast_mode", "0") === "1";
      return podPref;
    }
    return true;
  }

  function getPreferredLayoutForContext() {
    if (isStandaloneTermsPage()) return preferredLayoutTerms;
    return isTallPaneContext() ? preferredLayoutTall : preferredLayoutCompact;
  }

  function recomputeEffectiveTwoCol() {
    const host = ensureHostEl();
    let w = 0;
    if (host && host.isConnected) {
      if (isEffectiveFloating()) {
        w = parseFloat(host.style.width) || host.getBoundingClientRect().width || 0;
      } else {
        w = host.getBoundingClientRect().width || 0;
      }
    }
    const next = (getPreferredLayoutForContext() === "2col" && w >= TWO_COL_MIN_WIDTH);
    const changed = (next !== effectiveTwoCol);
    effectiveTwoCol = next;
    return changed;
  }

  function setLayoutMode(mode) {
    const next = mode === "1col" ? "1col" : "2col";
    const inStandalone = isStandaloneTermsPage();
    const isTall = isTallPaneContext();
    if (inStandalone) {
      preferredLayoutTerms = next;
      writePref(TERMS_LAYOUT_KEY, next);
    } else if (isTall) {
      preferredLayoutTall = next;
      writePref(DICT_LAYOUT_TALL_KEY, next);
    } else {
      preferredLayoutCompact = next;
      writePref(DICT_LAYOUT_COMPACT_KEY, next);
    }
    if (!inStandalone) writePref(DICT_LAYOUT_KEY, next);
    recomputeEffectiveTwoCol();
    syncBodyModeClasses();
    if (state.open && !state.bulkEditActive) {
      renderInspector();
    } else {
      syncShellClasses();
      renderTopChrome();
      renderStatusCapsule();
    }
    if (state.activeTab === "dicts") {
      requestAnimationFrame(syncExternalDictOverlayRect);
    }
    const ctxLabel = inStandalone ? "Terms view" : (isTall ? "Tall view" : "Compact view");
    if (next === "2col" && !effectiveTwoCol) {
      showToast("Panel too narrow for Split (showing Single)");
    } else {
      showToast(ctxLabel + ": " + (next === "2col" ? "Split (2 col)" : "Single (1 col)"));
    }
  }

  function setPanelStyle(style, opts) {
    const next = style === "docked" ? "docked" : "cards";
    preferredPanelStyle = next;
    writePref(PANEL_STYLE_KEY, next);
    setAttrIfChanged(document.documentElement, "data-pc-panel-style", next);
    const changed = recomputeEffectiveTwoCol();
    if (changed) {
      if (state.open && !state.bulkEditActive) {
        renderInspector();
      } else {
        syncShellClasses();
        renderTopChrome();
        renderStatusCapsule();
      }
    } else {
      syncShellClasses();
    }
    if (state.activeTab === "dicts") {
      requestAnimationFrame(syncExternalDictOverlayRect);
    }
    if (opts && opts.toast) {
      showToast(next === "cards" ? "Panel style: Cards" : "Panel style: Docked");
    }
    if (state.morePopoverOpen && state.morePopoverView === "layout") {
      renderMorePopover();
    }
  }

  let lastLayoutSig = "";

  function setClassIfChanged(el, cls, shouldHave) {
    if (!el || !el.classList) return false;
    const next = Boolean(shouldHave);
    if (el.classList.contains(cls) === next) return false;
    if (next) el.classList.add(cls);
    else el.classList.remove(cls);
    return true;
  }

  function setAttrIfChanged(el, attr, val) {
    if (!el) return false;
    if (val === null || val === undefined) {
      if (!el.hasAttribute(attr)) return false;
      el.removeAttribute(attr);
      return true;
    }
    const str = String(val);
    if (el.getAttribute(attr) === str) return false;
    el.setAttribute(attr, str);
    return true;
  }

  function isPanelsHiddenActive() {
    return Boolean(isPcActive() && !isFullscreenActive() && panelsHidden);
  }

  function syncPanelsHiddenUI() {
    const active = isPcActive();
    const hiddenNow = Boolean(active && panelsHidden);
    setAttrIfChanged(document.documentElement, "data-pc-panels-hidden", hiddenNow ? "1" : null);
    setClassIfChanged(document.body, "pc-panels-hidden", hiddenNow);

    const hdrBtn = document.getElementById("pc-hdr-panels-toggle-btn");
    if (hdrBtn) {
      hdrBtn.classList.toggle("is-active", hiddenNow);
      hdrBtn.setAttribute("aria-pressed", hiddenNow ? "true" : "false");
      const label = hiddenNow ? "Show side panels (\\)" : "Hide side panels (\\)";
      hdrBtn.title = label;
      hdrBtn.setAttribute("aria-label", label);
      hdrBtn.innerHTML = hiddenNow ? ICONS.panelRightOpen : ICONS.panelRightClose;
    }

    const mp = document.getElementById("pc-mini-player");
    if (mp) {
      const showMp = Boolean(isPanelsHiddenActive() && document.body.classList.contains("has-media-book"));
      mp.setAttribute("aria-hidden", showMp ? "false" : "true");
    }
  }

  let savedScrollBeforeHide = null;
  let scrollAfterHideY = null;
  let panelScrollAnchorRaf = 0;
  let panelScrollAnchorCleanup = null;

  function cancelPanelScrollAnchor() {
    if (panelScrollAnchorRaf) {
      cancelAnimationFrame(panelScrollAnchorRaf);
      panelScrollAnchorRaf = 0;
    }
    if (panelScrollAnchorCleanup) {
      const fn = panelScrollAnchorCleanup;
      panelScrollAnchorCleanup = null;
      fn();
    }
  }

  function getCurrentPageNumStr() {
    const el = document.getElementById("page_num");
    return el ? String(el.value || "") : "";
  }

  function capturePcReadingAnchor() {
    if (!isPcActive() || isFullscreenActive()) return null;
    const se = document.scrollingElement || document.documentElement;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    const curY = window.scrollY || (se ? se.scrollTop : 0) || 0;
    const maxScroll = Math.max(0, (se ? se.scrollHeight : 0) - vh);
    const atBottom = maxScroll > 8 && (maxScroll - curY) <= 44;
    const hdr = document.getElementById("reading-header");
    const probeTop = (hdr ? Math.ceil(hdr.getBoundingClientRect().bottom) : 60) + 18;
    let anchorEl = null;
    let anchorOffset = probeTop;
    const textRoot = document.getElementById("thetext");
    if (textRoot && !atBottom && curY > 4) {
      const blocks = textRoot.querySelectorAll("p, span.textitem");
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        const r = b.getBoundingClientRect();
        if (r.height > 0 && r.bottom > probeTop + 4) {
          anchorEl = b;
          anchorOffset = r.top;
          break;
        }
      }
    }
    return {
      atBottom: atBottom,
      anchorEl: anchorEl,
      anchorOffset: anchorOffset,
      scrollY: curY,
      pageNum: getCurrentPageNumStr()
    };
  }

  function applyPcReadingAnchor(anchor) {
    if (!anchor || !isPcActive() || isFullscreenActive()) return;
    const se = document.scrollingElement || document.documentElement;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    const maxScroll = Math.max(0, (se ? se.scrollHeight : 0) - vh);
    if (anchor.atBottom) {
      if (maxScroll > 0) {
        window.scrollTo({ top: maxScroll, behavior: "auto" });
      }
      return;
    }
    if (anchor.anchorEl && anchor.anchorEl.isConnected) {
      const curTop = anchor.anchorEl.getBoundingClientRect().top;
      const dy = curTop - anchor.anchorOffset;
      if (Math.abs(dy) > 1) {
        const nextY = Math.max(0, Math.min(maxScroll, (window.scrollY || 0) + dy));
        window.scrollTo({ top: nextY, behavior: "auto" });
      }
    } else if (anchor.scrollY > 4 && maxScroll > 0) {
      window.scrollTo({ top: Math.min(maxScroll, anchor.scrollY), behavior: "auto" });
    }
  }

  function trackPcReadingAnchorAcrossReflow(anchor, onDone) {
    cancelPanelScrollAnchor();
    if (!anchor || !isPcActive() || isFullscreenActive()) {
      if (typeof onDone === "function") onDone();
      return;
    }
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const durationMs = reduced ? 32 : 270;
    const startTs = performance.now();
    const stopOnUserInput = function () {
      cancelPanelScrollAnchor();
    };
    panelScrollAnchorCleanup = function () {
      window.removeEventListener("wheel", stopOnUserInput, { passive: true });
      window.removeEventListener("touchstart", stopOnUserInput, { passive: true });
    };
    window.addEventListener("wheel", stopOnUserInput, { passive: true });
    window.addEventListener("touchstart", stopOnUserInput, { passive: true });

    const step = function (now) {
      applyPcReadingAnchor(anchor);
      if (now - startTs < durationMs) {
        panelScrollAnchorRaf = requestAnimationFrame(step);
      } else {
        panelScrollAnchorRaf = 0;
        if (panelScrollAnchorCleanup) {
          const fn = panelScrollAnchorCleanup;
          panelScrollAnchorCleanup = null;
          fn();
        }
        if (typeof onDone === "function") onDone();
      }
    };
    panelScrollAnchorRaf = requestAnimationFrame(step);
  }

  function anchorPagedReaderToActiveWord(preferredEl) {
    if (
      !window.LutePagedReader ||
      typeof window.LutePagedReader.isActive !== "function" ||
      !window.LutePagedReader.isActive() ||
      typeof window.LutePagedReader.anchorToElement !== "function"
    ) {
      return null;
    }
    if (preferredEl !== undefined) {
      return preferredEl ? window.LutePagedReader.anchorToElement(preferredEl) : null;
    }
    const candidates = [];
    if (dualTipState.open) {
      if (dualTipState.anchorEl) candidates.push(dualTipState.anchorEl);
      if (Array.isArray(dualTipState.anchorEls) && dualTipState.anchorEls.length) {
        candidates.push(dualTipState.anchorEls[0]);
      }
    }
    const mtEl = document.querySelector("#thetext .pc-mt-start, #thetext .newmultiterm");
    if (mtEl) candidates.push(mtEl);
    const markedEl = document.querySelector("#thetext span.kwordmarked");
    if (markedEl) candidates.push(markedEl);
    if (state.open && !state.bulkEditActive && state.anchorEl) {
      candidates.push(state.anchorEl);
    }
    for (let i = 0; i < candidates.length; i++) {
      const anchored = window.LutePagedReader.anchorToElement(candidates[i]);
      if (anchored) return anchored;
    }
    return null;
  }

  function setPanelsHidden(hidden, opts) {
    const next = Boolean(hidden);
    if (panelsHidden === next && !(opts && opts.force)) {
      syncPanelsHiddenUI();
      return;
    }
    cancelPanelScrollAnchor();
    let activeAnchor = null;
    let pagedAnchor = null;
    const pagedActive = Boolean(
      window.LutePagedReader &&
      typeof window.LutePagedReader.isActive === "function" &&
      window.LutePagedReader.isActive()
    );
    if (isPcActive() && !isFullscreenActive()) {
      if (pagedActive) {
        if (!next) {
          if (opts && Object.prototype.hasOwnProperty.call(opts, "anchorEl")) {
            anchorPagedReaderToActiveWord(opts.anchorEl);
          } else {
            anchorPagedReaderToActiveWord();
          }
        }
        pagedAnchor = window.LutePagedReader.captureAnchor();
        if (typeof window.LutePagedReader.beginPanelTransition === "function") {
          window.LutePagedReader.beginPanelTransition(pagedAnchor);
        }
      } else {
        const curPage = getCurrentPageNumStr();
        if (next) {
          const snap = capturePcReadingAnchor();
          savedScrollBeforeHide = snap;
          scrollAfterHideY = null;
          if (snap && (snap.atBottom || snap.scrollY > 4)) {
            activeAnchor = snap;
          }
        } else {
          const curY = window.scrollY || 0;
          const userStayedPut = Boolean(
            savedScrollBeforeHide &&
            savedScrollBeforeHide.pageNum === curPage &&
            (scrollAfterHideY === null || Math.abs(curY - scrollAfterHideY) <= 14)
          );
          if (userStayedPut && (savedScrollBeforeHide.atBottom || savedScrollBeforeHide.scrollY > 4)) {
            activeAnchor = savedScrollBeforeHide;
          } else {
            const snap = capturePcReadingAnchor();
            if (snap && (snap.atBottom || snap.scrollY > 4)) {
              activeAnchor = snap;
            }
          }
          savedScrollBeforeHide = null;
          scrollAfterHideY = null;
        }
      }
    }
    panelsHidden = next;
    writePref(getPanelsHiddenKey(), next ? "1" : "0");
    closePopovers();
    if (next) {
      clearExternalDictOverlayRect();
    }
    if (isPcActive() && !isFullscreenActive()) {
      if (window.LuteMediaSync && typeof window.LuteMediaSync.beforePcPanelsHiddenChange === "function") {
        window.LuteMediaSync.beforePcPanelsHiddenChange(next);
      }
      if (typeof window.LuteClassicAudioBeforePanelsChange === "function") {
        window.LuteClassicAudioBeforePanelsChange(next);
      }
    }
    const prevLayoutSig = lastLayoutSig;
    syncBodyModeClasses();
    syncPanelsHiddenUI();
    if (!next && isPcActive() && !isFullscreenActive()) {
      if (lastLayoutSig === prevLayoutSig && typeof window.LutePcSyncPaneLayout === "function") {
        window.LutePcSyncPaneLayout();
      }
      const twoColChanged = recomputeEffectiveTwoCol();
      const wasDirty = Boolean(state.inspectorDirty);
      if ((twoColChanged || wasDirty) && state.open && !state.bulkEditActive) {
        state.inspectorDirty = false;
        renderInspector();
        if (wasDirty && state.activeTab === "dicts") {
          loadExternalDictInSlot(state.activeDictKey, false);
        } else if (wasDirty && state.activeTab === "sentences") {
          ensureSentencesLoaded(state.seq);
        }
      }
      if (state.activeTab === "dicts" && state.open && !state.bulkEditActive) {
        requestAnimationFrame(syncExternalDictOverlayRect);
      }
    }
    if (window.LuteMediaSync && typeof window.LuteMediaSync.onPcPanelsHiddenChanged === "function") {
      window.LuteMediaSync.onPcPanelsHiddenChanged(next);
    }
    if (typeof window.LuteClassicAudioAfterPanelsChange === "function") {
      window.LuteClassicAudioAfterPanelsChange(next);
    }
    if (isPcActive() && !isFullscreenActive()) {
      if (pagedActive) {
        // beginPanelTransition() owns the single post-transitionend relayout()
      } else if (activeAnchor) {
        trackPcReadingAnchorAcrossReflow(activeAnchor, function () {
          if (next) scrollAfterHideY = window.scrollY || 0;
        });
      } else if (next) {
        scrollAfterHideY = window.scrollY || 0;
      }
    }
    if (dualTipState.open) {
      requestAnimationFrame(positionTooltip);
    }
    if (opts && opts.toast) {
      showToast(next ? "Text-only mode" : "Side panels shown");
    }
  }

  function syncBodyModeClasses() {
    const active = isPcActive();
    if (!active) {
      setAttrIfChanged(document.documentElement, "data-pc-dict-mode", null);
      setAttrIfChanged(document.documentElement, "data-pc-panels-hidden", null);
      setClassIfChanged(document.body, "pc-panels-hidden", false);
      setClassIfChanged(document.body, "pc-tall-header-full", false);
      setClassIfChanged(document.body, "pc-reader-overhaul-active", false);
      setClassIfChanged(document.body, "pc-dict-floating", false);
      setClassIfChanged(document.body, "pc-floating-open", false);
      setClassIfChanged(document.body, "pc-ext-dict-active", false);
      setClassIfChanged(document.body, "pc-bulk-edit-active", false);
      setClassIfChanged(document.body, "pc-terms-inspector-active", false);
      lastLayoutSig = "off";
      return;
    }
    if (isStandaloneTermsPage()) {
      setClassIfChanged(document.body, "pc-terms-inspector-active", true);
      return;
    }
    const inFs = isFullscreenActive();
    const dockRight = document.body.classList.contains("media-dock-right");
    const panelsHid = isPanelsHiddenActive();
    const tallHeader = Boolean(!inFs && isTallPaneContext());
    const isVisibleCard = state.open && (!isEffectiveFloating() || state.floatingVisible);
    const showExtDict = Boolean(!panelsHid && isVisibleCard && state.activeTab === "dicts" && !state.bulkEditActive && !state.aiSettingsOpen && !state.promptEditorOpen);
    setClassIfChanged(document.body, "pc-reader-overhaul-active", true);
    setClassIfChanged(document.body, "pc-tall-header-full", tallHeader);
    setAttrIfChanged(document.documentElement, "data-pc-dict-mode", null);
    setAttrIfChanged(document.documentElement, "data-pc-panel-style", preferredPanelStyle);
    setClassIfChanged(document.body, "pc-dict-floating", false);
    setClassIfChanged(document.body, "pc-floating-open", isFullscreenActive() && state.floatingVisible);
    setClassIfChanged(document.body, "pc-ext-dict-active", showExtDict);
    setClassIfChanged(document.body, "pc-bulk-edit-active", state.bulkEditActive);
    syncPanelsHiddenUI();
    syncMenuControls();
    if (!showExtDict) {
      clearExternalDictOverlayRect();
    }

    const nextSig = "on|docked|" + (dockRight ? "1" : "0") + "|" + (inFs ? "1" : "0") + "|" + (panelsHid ? "1" : "0") + "|" + (tallHeader ? "1" : "0");
    if (nextSig !== lastLayoutSig) {
      lastLayoutSig = nextSig;
      if (typeof window.LutePcSyncColumns === "function") {
        window.LutePcSyncColumns();
      }
      if (!panelsHid && typeof window.LutePcSyncPaneLayout === "function") {
        window.LutePcSyncPaneLayout();
      }
    }
  }

  function setTooltipMode(mode, opts) {
    const next = (mode === "compact" || mode === "off") ? mode : "rich";
    tooltipMode = next;
    writePref(TOOLTIP_MODE_KEY, next);
    if (next === "off") {
      if (dualTipState.open && dualTipState.mode === "hover") {
        hideTooltip({ resume: false });
      }
    } else if (dualTipState.open && dualTipState.mode === "hover") {
      renderTooltip();
    }
    syncMenuControls();
    if (state.morePopoverOpen && state.morePopoverView === "layout") {
      renderMorePopover();
    }
    if (!opts || opts.toast !== false) {
      const lbl = next === "compact" ? "Compact" : (next === "off" ? "Off" : "Rich");
      showToast("Mini-Tooltip: " + lbl);
    }
  }

  function setDualSync(enabled, opts) {
    const next = Boolean(enabled);
    dualSyncEnabled = next;
    writePref(DUAL_SYNC_KEY, next ? "1" : "0");
    if (!next && dualTipState.open && dualTipState.mode === "dual") {
      hideTooltip({ resume: false });
    }
    syncMenuControls();
    if (!opts || opts.toast !== false) {
      showToast(next ? "Dual Sync: On" : "Dual Sync: Off");
    }
  }

  function applyTooltipScale(rawVal) {
    let pct = parseInt(rawVal, 10);
    if (isNaN(pct)) pct = 100;
    pct = Math.max(100, Math.min(160, pct));
    writePref(TIP_SCALE_KEY, String(pct));
    document.documentElement.style.setProperty("--lute-tip-scale", (pct / 100).toFixed(2));
    syncMenuControls();
    if (dualTipState.open) positionTooltip();
  }

  function isStatusAllowedForHover(status) {
    const st = Number(status);
    if (isNaN(st) || st === 0) return false;
    if (st >= 1 && st <= 5) return Boolean(tooltipStatusFilter.learning);
    if (st === 99) return Boolean(tooltipStatusFilter.known);
    if (st === 98) return Boolean(tooltipStatusFilter.ignored);
    return false;
  }

  function toggleTooltipStatusFilter(bucket) {
    if (bucket !== "learning" && bucket !== "known" && bucket !== "ignored") return;
    tooltipStatusFilter[bucket] = !tooltipStatusFilter[bucket];
    writePref(TIP_STATUS_FILTER_KEY, JSON.stringify(tooltipStatusFilter));
    syncMenuControls();
    if (dualTipState.open && dualTipState.mode === "hover" && !isStatusAllowedForHover(dualTipState.status)) {
      hideTooltip({ resume: false });
    }
  }

  function syncMenuControls() {
    document.querySelectorAll("[data-pc-tooltip-mode]").forEach(function (btn) {
      const active = btn.getAttribute("data-pc-tooltip-mode") === tooltipMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    document.querySelectorAll("[data-pc-tip-status]").forEach(function (btn) {
      const key = btn.getAttribute("data-pc-tip-status");
      const active = Boolean(tooltipStatusFilter[key]);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    const dualSwitch = document.getElementById("rm-pc-dual-sync-switch");
    if (dualSwitch) {
      dualSwitch.checked = Boolean(dualSyncEnabled);
    }
    const tipRange = document.getElementById("rm-pc-tip-scale");
    const tipVal = document.getElementById("rm-pc-tip-scale-val");
    const curScale = parseInt(readPref(TIP_SCALE_KEY, "100"), 10) || 100;
    if (tipRange) tipRange.value = String(curScale);
    if (tipVal) tipVal.textContent = curScale + "%";
  }

  // =========================================================================
  // 7. TOAST & UNDO ENGINE
  // =========================================================================
  let toastEl = null;
  let toastTimer = null;

  function ensureToastEl() {
    if (toastEl && toastEl.isConnected) return toastEl;
    toastEl = document.createElement("div");
    toastEl.id = "pc-reader-toast";
    toastEl.className = "pc-reader-toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    document.body.appendChild(toastEl);
    return toastEl;
  }

  function showToast(message, opts) {
    if (!isPcActive()) return;
    const el = ensureToastEl();
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    const duration = (opts && opts.duration) || (opts && opts.undoLabel ? 4200 : 2200);
    el.innerHTML = '<span class="pc-toast-msg">' + escHtml(message) + "</span>" +
      (opts && opts.undoLabel
        ? '<button type="button" class="pc-toast-undo">' + escHtml(opts.undoLabel) + '</button><div class="pc-toast-bar" style="animation-duration:' + duration + 'ms"></div>'
        : "");
    if (opts && opts.undoLabel && typeof opts.onUndo === "function") {
      const btn = el.querySelector(".pc-toast-undo");
      if (btn) {
        btn.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          hideToast();
          opts.onUndo();
        });
      }
    }
    el.classList.add("is-visible");
    toastTimer = setTimeout(hideToast, duration);
  }

  function hideToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (toastEl) toastEl.classList.remove("is-visible");
  }

  // =========================================================================
  // 8. FLOATING GEOMETRY, DRAG & RESIZE (WITH EXTERNAL SHIELD — ZERO IFRAME MUTATION)
  // =========================================================================
  let hostEl = null;
  let dragShieldEl = null;

  function ensureHostEl() {
    if (hostEl && hostEl.isConnected) return hostEl;
    hostEl = document.getElementById("pc-term-inspector-host");
    if (hostEl) return hostEl;
    if (isStandaloneTermsPage()) {
      const inlineMount = document.getElementById("pc-terms-inline-host");
      if (inlineMount) {
        hostEl = document.createElement("div");
        hostEl.id = "pc-term-inspector-host";
        hostEl.className = "pc-term-inspector-host pc-terms-inline-inspector";
        inlineMount.appendChild(hostEl);
        return hostEl;
      }
      if (!standaloneModalBackdrop || !standaloneModalBackdrop.isConnected) {
        standaloneModalBackdrop = document.getElementById("pc-terms-modal-backdrop");
        if (!standaloneModalBackdrop) {
          standaloneModalBackdrop = document.createElement("div");
          standaloneModalBackdrop.id = "pc-terms-modal-backdrop";
          standaloneModalBackdrop.className = "pc-terms-modal-backdrop";
          standaloneModalBackdrop.hidden = true;
          standaloneModalBackdrop.innerHTML =
            '<div id="pc-terms-modal-dialog" class="pc-terms-modal-dialog" role="dialog" aria-modal="true" aria-label="Term Inspector">' +
              '<div id="pc-term-inspector-host" class="pc-term-inspector-host pc-terms-modal-inspector"></div>' +
            '</div>';
          standaloneModalBackdrop.addEventListener("click", function (e) {
            if (e.target === standaloneModalBackdrop) {
              hideInspector();
            }
          });
          document.body.appendChild(standaloneModalBackdrop);
        }
      }
      hostEl = standaloneModalBackdrop.querySelector("#pc-term-inspector-host");
      return hostEl;
    }
    const rightPane = document.getElementById("read_pane_right");
    if (!rightPane) return null;
    hostEl = document.createElement("div");
    hostEl.id = "pc-term-inspector-host";
    hostEl.className = "pc-term-inspector-host";
    rightPane.appendChild(hostEl);
    return hostEl;
  }

  function mountDragShield(cursor) {
    removeDragShield();
    dragShieldEl = document.createElement("div");
    dragShieldEl.id = "pc-drag-shield";
    dragShieldEl.className = "pc-drag-shield";
    dragShieldEl.style.cursor = cursor || "grabbing";
    document.body.appendChild(dragShieldEl);
  }

  function removeDragShield() {
    if (dragShieldEl && dragShieldEl.parentNode) {
      dragShieldEl.parentNode.removeChild(dragShieldEl);
    }
    dragShieldEl = null;
  }

  function getFloatingStorageKey() {
    return FS_RECT_KEY;
  }

  function clampFloatingRect(rect) {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const maxW = Math.min(920, vw - 32);
    const w = Math.max(360, Math.min(maxW, rect.width || 680));
    const h = Math.max(360, Math.min(vh - 36, rect.height || Math.min(620, Math.round(vh * 0.78))));
    let left = typeof rect.left === "number" ? rect.left : Math.round((vw - w) / 2);
    let top = typeof rect.top === "number" ? rect.top : Math.max(24, Math.round((vh - h) / 2));
    left = Math.max(12, Math.min(vw - w - 12, left));
    top = Math.max(12, Math.min(vh - h - 12, top));
    return { left: Math.round(left), top: Math.round(top), width: Math.round(w), height: Math.round(h) };
  }

  function loadFloatingRect() {
    try {
      const raw = readPref(getFloatingStorageKey(), "");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.width === "number") {
          return clampFloatingRect(parsed);
        }
      }
    } catch (e) {}
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const defW = Math.min(720, Math.max(460, vw - 64));
    const defH = Math.min(580, Math.round(vh * 0.78));
    return clampFloatingRect({
      width: defW,
      height: defH,
      left: Math.round((vw - defW) / 2),
      top: Math.max(48, Math.round((vh - defH) / 2))
    });
  }

  function saveFloatingRect(rect) {
    try {
      writePref(getFloatingStorageKey(), JSON.stringify(clampFloatingRect(rect)));
    } catch (e) {}
  }

  function applyFloatingGeometry() {
    const el = ensureHostEl();
    if (!el || !isEffectiveFloating()) return;
    const r = loadFloatingRect();
    el.style.left = r.left + "px";
    el.style.top = r.top + "px";
    el.style.width = r.width + "px";
    el.style.height = r.height + "px";
  }

  function clearFloatingInlineGeometry() {
    const el = ensureHostEl();
    if (!el) return;
    el.style.removeProperty("left");
    el.style.removeProperty("top");
    el.style.removeProperty("width");
    el.style.removeProperty("height");
  }

  function wireFloatingDragAndResize(el) {
    if (!el || el.dataset.pcDragBound === "1") return;
    el.dataset.pcDragBound = "1";

    el.addEventListener("pointerdown", function (e) {
      if (!isPcActive() || !isEffectiveFloating() || !state.floatingVisible) return;
      if (e.button !== 0) return;

      const resizeHandle = e.target.closest && e.target.closest("[data-pc-resize]");
      const dragHandle = e.target.closest && e.target.closest("[data-pc-drag-handle]");
      if (!resizeHandle && !dragHandle) return;
      if (dragHandle && e.target.closest("button, input, textarea, select, a")) return;

      e.preventDefault();
      e.stopPropagation();
      closePopovers();

      const startX = e.clientX;
      const startY = e.clientY;
      const rect = el.getBoundingClientRect();
      const orig = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
      const mode = resizeHandle ? resizeHandle.getAttribute("data-pc-resize") : "move";
      let latest = Object.assign({}, orig);

      const cursorMap = {
        move: "grabbing",
        e: "ew-resize",
        w: "ew-resize",
        s: "ns-resize",
        se: "nwse-resize",
        sw: "nesw-resize"
      };
      mountDragShield(cursorMap[mode] || "grabbing");
      el.classList.add("is-dragging");

      function onMove(ev) {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        const next = Object.assign({}, orig);
        if (mode === "move") {
          next.left = orig.left + dx;
          next.top = orig.top + dy;
        } else {
          const maxW = Math.min(920, (window.innerWidth || 1280) - 32);
          if (mode.indexOf("e") !== -1) next.width = orig.width + dx;
          if (mode.indexOf("w") !== -1) {
            const clampedW = Math.max(360, Math.min(maxW, orig.width - dx));
            next.left = orig.left + (orig.width - clampedW);
            next.width = clampedW;
          }
          if (mode.indexOf("s") !== -1) next.height = orig.height + dy;
        }
        latest = clampFloatingRect(next);
        el.style.left = latest.left + "px";
        el.style.top = latest.top + "px";
        el.style.width = latest.width + "px";
        el.style.height = latest.height + "px";
        if (recomputeEffectiveTwoCol()) {
          if (state.open && !state.bulkEditActive) {
            renderInspector();
          } else {
            syncShellClasses();
            renderTopChrome();
            renderStatusCapsule();
          }
        }
        if (state.activeTab === "dicts") syncExternalDictOverlayRect();
      }

      function onUp() {
        window.removeEventListener("pointermove", onMove, true);
        window.removeEventListener("pointerup", onUp, true);
        window.removeEventListener("pointercancel", onUp, true);
        removeDragShield();
        el.classList.remove("is-dragging");
        saveFloatingRect(latest);
        if (state.activeTab === "dicts") syncExternalDictOverlayRect();
      }

      window.addEventListener("pointermove", onMove, true);
      window.addEventListener("pointerup", onUp, true);
      window.addEventListener("pointercancel", onUp, true);
    });
  }

  // =========================================================================
  // 9. TERM OPENING, SENSES LOADING & IN-FLIGHT ATTACHMENT
  // =========================================================================
  function pauseMediaIfNeeded(forFullscreen) {
    if (!forFullscreen) return;
    try {
      if (window.LuteMediaSync && typeof window.LuteMediaSync.isPlaying === "function" && window.LuteMediaSync.isPlaying()) {
        state.wasMediaPlayingOnOpen = true;
        window.LuteMediaSync.pauseMedia();
      }
    } catch (e) {}
  }

  function resumeMediaIfNeeded() {
    if (!state.wasMediaPlayingOnOpen) return;
    state.wasMediaPlayingOnOpen = false;
    try {
      if (window.LuteMediaSync && typeof window.LuteMediaSync.playMedia === "function") {
        window.LuteMediaSync.playMedia();
      }
    } catch (e) {}
  }

  function applyLegacyFallback(pages) {
    if (pages.length > 0) return pages;
    const legTrans = String(state.legacyTranslation || "").trim();
    const legImg = String(state.image || "").trim();
    if (legTrans || legImg) {
      return [{
        id: null,
        term: state.text,
        context_hash: "",
        lang_id: state.lang_id,
        ai: null,
        translation: legTrans,
        context_sentence: state.sentence,
        image: legImg,
        image_url: state.image_url || "",
        owner: "child",
        owner_term: state.text,
        loading: false,
        error: "",
        isVirtual: true
      }];
    }
    return [];
  }

  function applyAiSuggestions(page) {
    if (!page || !page.ai) return;
    const ai = page.ai;
    // Pending POS tag
    const pos = cleanZws(ai.part_of_speech || "");
    if (pos && !state.tags.some(function (t) { return normKey(t) === normKey(pos); })) {
      const parentTags = (state.parent_data && Array.isArray(state.parent_data.tags)) ? state.parent_data.tags : [];
      if (!parentTags.some(function (t) { return normKey(t) === normKey(pos); })) {
        state.pendingPosTag = pos;
      }
    }
    // Pending Lemma/Parent
    const lemma = cleanZws(ai.lemma || "");
    if (lemma && normKey(lemma) !== normKey(state.text) && state.parents.length === 0 && !state.parentDismissed) {
      state.pendingParent = lemma;
    }
    // Pending IPA
    const ipa = cleanZws(ai.ipa || "");
    if (ipa && isShortForIpa(state.text) && !cleanZws(state.romanization) && !state.ipaDismissed) {
      state.pendingIpa = ipa;
    }
  }

  function syncSensesCacheFromInspector() {
    if (!state.loadingTerm && !state.loadingSenses && state.text && state.pages.length > 0 && !state.pages.some(function (pg) { return pg && pg.loading; })) {
      const pTerm = (state.parents.length === 1) ? state.parents[0] : "";
      Coord.putSensesCache(state.text, state.sentence, state.lang_id, pTerm, {
        senses: state.pages,
        match_index: state.activePageIdx,
        pendingInitialOp: null,
        flowKey: Coord.senseFlightKey(state.lang_id, state.text, state.sentence)
      });
    }
  }

  function updateInspectorOrDefer() {
    if (isPanelsHiddenActive() && state.open && !state.bulkEditActive) {
      state.inspectorDirty = true;
      syncSensesCacheFromInspector();
      if (!suppressInspectorTipSync && dualTipState.open && isDualTipSameTerm()) {
        syncTooltipFromInspector();
      }
      return;
    }
    renderInspector();
  }

  function ensureSentencesLoaded(seqOverride) {
    if (!state.open || !state.text || !state.lang_id) return;
    if (state.sentencesLoaded || state.sentencesLoading) return;
    const mySeq = seqOverride != null ? seqOverride : state.seq;
    state.sentencesLoading = true;
    Coord.fetchSentences(state.lang_id, state.text).then(function (sRes) {
      if (mySeq !== state.seq) return;
      state.sentencesLoading = false;
      state.sentencesList = sRes.sentences;
      state.sentencesCount = sRes.count;
      state.sentencesLoaded = true;
      if (state.activeTab === "sentences" && !isPanelsHiddenActive()) {
        renderInspector();
      }
    }).catch(function () {
      if (mySeq !== state.seq) return;
      state.sentencesLoading = false;
    });
  }

  function attachOpToInspector(op, mySeq, pageIdxHint) {
    if (!op) return;
    const unsub = op.subscribe(function (ev) {
      if (mySeq !== state.seq) return;
      if (ev.phase === "created" && ev.sense) {
        const exists = state.pages.findIndex(function (p) { return p.id === ev.sense.id; });
        if (exists >= 0) {
          state.pages[exists] = Object.assign(state.pages[exists], ev.sense);
          state.activePageIdx = exists;
        } else if (typeof pageIdxHint === "number" && state.pages[pageIdxHint] && state.pages[pageIdxHint].id == null) {
          state.pages[pageIdxHint] = ev.sense;
          state.activePageIdx = pageIdxHint;
        } else {
          state.pages = Coord.sortPagesHybrid(state.pages.concat([ev.sense]));
          const idx = state.pages.findIndex(function (p) { return p.id === ev.sense.id; });
          if (idx >= 0) state.activePageIdx = idx;
        }
        state.loadingSenses = false;
        updateInspectorOrDefer();
      } else if (ev.phase === "settled") {
        state.loadingSenses = false;
        if (ev.status === "resolved" && ev.sense) {
          const idx = state.pages.findIndex(function (p) { return p.id === ev.sense.id; });
          if (idx >= 0) {
            const preservedTrans = state.pages[idx].translation;
            const preservedImg = state.pages[idx].image;
            const preservedImgUrl = state.pages[idx].image_url;
            state.pages[idx] = Object.assign({}, ev.sense, {
              translation: preservedTrans || ev.sense.translation || "",
              image: preservedImg || ev.sense.image || "",
              image_url: preservedImgUrl || ev.sense.image_url || ""
            });
            applyAiSuggestions(state.pages[idx]);
          } else {
            state.pages = Coord.sortPagesHybrid(state.pages.concat([ev.sense]));
            const nIdx = state.pages.findIndex(function (p) { return p.id === ev.sense.id; });
            if (nIdx >= 0) state.activePageIdx = nIdx;
            applyAiSuggestions(ev.sense);
          }
        } else if (ev.status === "error") {
          const targetIdx = ev.sense && ev.sense.id != null
            ? state.pages.findIndex(function (p) { return p.id === ev.sense.id; })
            : state.activePageIdx;
          if (targetIdx >= 0 && state.pages[targetIdx]) {
            state.pages[targetIdx].loading = false;
            state.pages[targetIdx].error = ev.error || "Could not load AI definition.";
          }
        }
        updateInspectorOrDefer();
      }
    });
    state.opUnsubs.push(unsub);
  }

  function openTermPayload(payload, opts) {
    if (!isPcActive()) return;
    opts = opts || {};
    cancelAutoSave();
    closePopovers();

    const mySeq = ++state.seq;
    clearOpUnsubs();
    stopTtsAudio();

    const lid = Number(payload.langId || getBookLangId());
    const text = cleanZws(payload.text || "");
    const termId = Number(payload.termId || 0);
    const sentence = cleanZws(payload.sentence || "");
    const fallbackLangName = cleanZws(payload.langName || "") || getBookLangName();

    if (!text && !termId) return;

    if (!opts.preserveParentStack) {
      parentBackStack = [];
    }

    if (isStandaloneTermsPage()) {
      const prevDictSlot = shellEl ? shellEl.querySelector(".pcd-dicts-iframe-slot") : null;
      if (prevDictSlot) {
        const prevFrame = prevDictSlot.querySelector("iframe.pcd-standalone-dict-frame");
        if (prevFrame) prevFrame.remove();
      }
    }

    state.open = true;
    state.bulkEditActive = false;
    state.id = termId;
    state.text = text;
    state.lang_id = lid;
    state.language_name = fallbackLangName;
    state.status = payload.status != null ? Number(payload.status) : 0;
    state.translation = "";
    state.legacyTranslation = "";
    state.romanization = "";
    state.show_romanization = false;
    state.tags = [];
    state.all_tags = [];
    state.parents = [];
    state.parent_data = null;
    state.sync_status = false;
    state.image = "";
    state.image_url = "";
    state.sentence = sentence;
    state.anchorEl = payload.anchorEl || null;
    state.isMultiword = Boolean(payload.isMultiword);
    state.pages = [];
    state.activePageIdx = 0;
    state.sentencesList = [];
    state.sentencesCount = 0;
    state.sentencesLoaded = false;
    state.sentencesLoading = false;
    state.bingQuery = text;
    state.bingResults = [];
    state.bingLoading = false;
    state.bingError = "";
    state.loadingTerm = true;
    state.loadingSenses = true;
    state.editingTitle = false;
    state.showingParentHeader = false;
    state.showingParentIdx = 0;
    state.showingIpaInline = false;
    state.openMetaDrawer = null;
    state.editingInlineField = null;
    state.inlineParentDraft = [];
    state.parentSearchResults = [];
    state.morePopoverOpen = false;
    state.morePopoverView = "main";
    state.deletePopoverOpen = false;
    state.deleteConfirmMode = "default";
    state.pendingParentTagRemove = "";
    state.aiSettingsOpen = false;
    state.promptEditorOpen = false;
    state.pendingPosTag = "";
    state.pendingParent = "";
    state.parentDismissed = false;
    state.pendingIpa = "";
    state.ipaDismissed = false;
    state.statusUserChanged = false;
    state.preLinkSnapshot = null;
    state.dirtyFields.clear();

    if (state.activeTab === "dicts") {
      // Keep user's external dict tab if already selected
    } else if (!opts.preserveTab) {
      state.activeTab = "meaning";
    }

    const wantFloatingOpen = isEffectiveFloating() && !opts.silentSyncOnly;
    if (wantFloatingOpen) {
      state.floatingVisible = true;
      applyFloatingGeometry();
    }

    if (isFullscreenActive() && wantFloatingOpen) {
      if (hoverPausedMedia) {
        state.wasMediaPlayingOnOpen = true;
      }
      pauseMediaIfNeeded(true);
    }

    // Hide hover tooltip unless opened by Dual Sync
    if (!opts.keepTooltip) {
      hideTooltip({ resume: false, keepMultiwordMarks: Boolean(payload.isMultiword) });
    }

    // Fast-path synchronous hydration from shared Coord caches (0ms render, zero skeleton flash)
    const cachedTerm = Coord.getCachedTerm({ termId: termId, langId: lid, text: text });
    const cachedParentTerm = (cachedTerm && Array.isArray(cachedTerm.parents) && cachedTerm.parents.length === 1) ? cachedTerm.parents[0] : "";
    const cachedSenses = cachedTerm ? Coord.getCachedSenses(cachedTerm.text || text, sentence, cachedTerm.lang_id || lid, cachedParentTerm) : null;

    if (cachedTerm) {
      state.id = Number(cachedTerm.id || termId || 0);
      state.text = cleanZws(cachedTerm.text || text);
      state.lang_id = Number(cachedTerm.lang_id || lid);
      state.language_name = cleanZws(cachedTerm.language_name || fallbackLangName);
      state.status = Number(cachedTerm.status != null ? cachedTerm.status : state.status);
      state.legacyTranslation = String(cachedTerm.translation || "");
      state.romanization = String(cachedTerm.romanization || "");
      state.show_romanization = Boolean(cachedTerm.show_romanization);
      state.tags = Array.isArray(cachedTerm.tags) ? cachedTerm.tags.slice() : [];
      state.all_tags = Array.isArray(cachedTerm.all_tags) ? cachedTerm.all_tags.slice() : [];
      state.parents = Array.isArray(cachedTerm.parents) ? cachedTerm.parents.slice() : [];
      state.parent_data = cachedTerm.parent_data || null;
      state.sync_status = Boolean(cachedTerm.sync_status);
      state.image = String(cachedTerm.image || "");
      state.image_url = String(cachedTerm.image_url || "");
      state.bingQuery = (state.parents.length === 1) ? state.parents[0] : state.text;
      state.loadingTerm = false;

      if (cachedSenses && Array.isArray(cachedSenses.senses) && cachedSenses.senses.length > 0) {
        state.pages = cachedSenses.senses;
        state.activePageIdx = Math.max(0, Math.min(state.pages.length - 1, cachedSenses.match_index || 0));
        state.loadingSenses = false;
        applyAiSuggestions(state.pages[state.activePageIdx]);
      }
    }

    const panelHidAtOpen = isPanelsHiddenActive();
    syncBodyModeClasses();
    if (panelHidAtOpen) {
      state.inspectorDirty = true;
      syncSensesCacheFromInspector();
      if (!suppressInspectorTipSync && dualTipState.open && isDualTipSameTerm()) {
        syncTooltipFromInspector();
      }
    } else {
      state.inspectorDirty = false;
      recomputeEffectiveTwoCol();
      renderInspector();
    }

    // Autoplay TTS if enabled for this study language
    if (!opts.skipAutoplay && text && getAutoplayPref(state.language_name)) {
      const barRoot = getActiveTermBarRoot();
      const speakBtn = barRoot ? barRoot.querySelector('[data-pc-action="play-term-tts"]') : null;
      playTtsAudio(text, state.language_name, speakBtn);
    }

    // Parallelize senses fetch for brand-new status0 terms (termId === 0)
    const speculativeSensesPromise = (termId === 0 && Number(payload.status || 0) === 0 && text && !cachedTerm)
      ? Coord.fetchSensesCoordinated(text, sentence, lid, {
          parentTerm: "",
          childLegacyImage: "",
          parentLegacyImage: ""
        }).catch(function () { return null; })
      : null;

    // 1. Fetch term metadata from Lute DB (shared in-flight)
    Coord.fetchTermLookup({ termId: termId, langId: lid, text: text })
      .then(function (data) {
        if (mySeq !== state.seq) return null;
        state.loadingTerm = false;
        state.id = Number(data.id || 0);
        state.text = cleanZws(data.text || text);
        state.lang_id = Number(data.lang_id || lid);
        state.language_name = cleanZws(data.language_name || fallbackLangName);
        if (isStandaloneTermsPage() && state.language_name && state.language_name !== "Language") {
          preloadLangAiSettings(state.language_name);
        }
        if (!state.dirtyFields.has("status")) state.status = Number(data.status || 0);
        state.legacyTranslation = String(data.translation || "");
        if (!state.dirtyFields.has("romanization")) state.romanization = String(data.romanization || "");
        state.show_romanization = Boolean(data.show_romanization);
        if (!state.dirtyFields.has("tags")) state.tags = Array.isArray(data.tags) ? data.tags.slice() : [];
        state.all_tags = Array.isArray(data.all_tags) ? data.all_tags.slice() : [];
        if (!state.dirtyFields.has("parents")) state.parents = Array.isArray(data.parents) ? data.parents.slice() : [];
        state.parent_data = data.parent_data || null;
        if (!state.dirtyFields.has("sync_status")) state.sync_status = Boolean(data.sync_status);
        state.image = String(data.image || "");
        state.image_url = String(data.image_url || "");
        state.bingQuery = (state.parents.length === 1) ? state.parents[0] : state.text;

        const panelHidNow = isPanelsHiddenActive();
        updateInspectorOrDefer();

        // Reload active external dict if Dictionaries tab is active and panel is visible
        if (state.activeTab === "dicts" && !panelHidNow) {
          loadExternalDictInSlot(state.activeDictKey, false);
        }

        // 2. Load saved sentences lazily only when Sentences tab is visible
        if (state.activeTab === "sentences" && !panelHidNow) {
          ensureSentencesLoaded(mySeq);
        }

        // 3. Fetch combined parent/child senses (shared in-flight with Dual Sync tooltip)
        const parentTerm = (state.parents.length === 1) ? state.parents[0] : "";
        if (
          speculativeSensesPromise &&
          !parentTerm &&
          !state.image &&
          !(state.parent_data && state.parent_data.image) &&
          normKey(state.text) === normKey(text) &&
          state.lang_id === lid
        ) {
          return speculativeSensesPromise.then(function (specRes) {
            if (specRes) return specRes;
            return Coord.fetchSensesCoordinated(state.text, state.sentence, state.lang_id, {
              parentTerm: "",
              childLegacyImage: state.image,
              parentLegacyImage: ""
            });
          });
        }
        return Coord.fetchSensesCoordinated(state.text, state.sentence, state.lang_id, {
          parentTerm: parentTerm,
          childLegacyImage: state.image,
          parentLegacyImage: (state.parent_data && state.parent_data.image) || ""
        });
      })
      .then(function (senseRes) {
        if (!senseRes || mySeq !== state.seq) return;
        let pages = senseRes.senses || [];
        let activeIdx = Math.max(0, Math.min(Math.max(0, pages.length - 1), senseRes.match_index || 0));

        if (pages.length > 0) {
          state.pages = pages;
          state.activePageIdx = activeIdx;
          state.loadingSenses = false;
          // Re-attach any still-running per-sense ops
          pages.forEach(function (p, idx) {
            if (p.loading || p._flightOpId) {
              const op = Coord.getSenseOp(p._flightOpId, p.id, null);
              if (op) attachOpToInspector(op, mySeq, idx);
              else p.loading = false;
            }
            if (idx === activeIdx) applyAiSuggestions(p);
          });
          updateInspectorOrDefer();
          return;
        }

        // 0 cached senses: check legacy fallback first
        const fallback = applyLegacyFallback([]);
        if (fallback.length > 0) {
          state.pages = fallback;
          state.activePageIdx = 0;
          state.loadingSenses = false;
          updateInspectorOrDefer();
          return;
        }

        // 0 senses & no legacy data: attach to pending initial op OR start one shared create+regen!
        const op = senseRes.pendingInitialOp || Coord.runSharedSenseCreateAndRegen({
          term: state.text,
          sentence: state.sentence,
          langId: state.lang_id,
          languageName: state.language_name,
          owner: "child"
        });
        state.pages = [{
          id: op.senseId || null,
          term: state.text,
          lang_id: state.lang_id,
          ai: null,
          translation: "",
          context_sentence: state.sentence,
          image: "",
          image_url: "",
          owner: "child",
          owner_term: state.text,
          loading: true,
          error: "",
          _flightOpId: op.id
        }];
        state.activePageIdx = 0;
        state.loadingSenses = false;
        updateInspectorOrDefer();
        attachOpToInspector(op, mySeq, 0);
      })
      .catch(function (err) {
        if (mySeq !== state.seq) return;
        state.loadingTerm = false;
        state.loadingSenses = false;
        if (!state.pages.length) {
          state.pages = [{
            id: null,
            term: state.text,
            lang_id: state.lang_id,
            ai: null,
            translation: "",
            context_sentence: state.sentence,
            image: "",
            image_url: "",
            owner: "child",
            owner_term: state.text,
            loading: false,
            error: formatAiError("", err && err.message)
          }];
        }
        updateInspectorOrDefer();
      });
  }

  function openWord(wordEl, opts) {
    if (!isPcActive() || !wordEl) return;
    const el = wordEl.jquery ? wordEl[0] : wordEl;
    if (!el) return;
    syncPcActiveWordMark(el);

    const termId = Number(el.getAttribute("data-wid") || 0);
    const langId = Number(el.getAttribute("data-lang-id") || getBookLangId());
    const text = cleanZws(el.textContent || "");
    const sentence = getSentenceForWordEl(el);
    const statusCls = el.getAttribute("data-status-class") || "";
    const statusMatch = statusCls.match(/status(\d+)/);
    const status = statusMatch ? Number(statusMatch[1]) : 0;

    window.LUTE_ACTIVE_SENTENCE = sentence;

    const isDual = (dualSyncEnabled || isRightPanelHiddenForTooltip()) && !isFullscreenActive() && !(opts && opts.skipDualTooltip);
    if (isDual) {
      const sameLoadedInInspector = Boolean(
        state.open &&
        !state.bulkEditActive &&
        !state.loadingTerm &&
        !state.loadingSenses &&
        normKey(state.text) === normKey(text) &&
        Number(state.lang_id) === Number(langId) &&
        state.pages.length > 0
      );
      if (sameLoadedInInspector) {
        state.anchorEl = el;
        state.sentence = sentence;
        if (isEffectiveFloating() && !state.floatingVisible) {
          state.floatingVisible = true;
          applyFloatingGeometry();
          syncBodyModeClasses();
          renderInspector();
        }
        openDualSyncTooltip(el, { termId: state.id || termId, langId, text: state.text || text, sentence, status: state.status });
        return;
      }
      // Open unified Rich Dual Sync tooltip right next to the word AND sync full inspector in parallel!
      openDualSyncTooltip(el, { termId, langId, text, sentence, status });
      suppressInspectorTipSync = true;
      try {
        openTermPayload({ termId, langId, text, sentence, status, anchorEl: el, isMultiword: false }, {
          keepTooltip: true,
          skipAutoplay: true,
          silentSyncOnly: false
        });
      } finally {
        suppressInspectorTipSync = false;
      }
      return;
    }

    openTermPayload({ termId, langId, text, sentence, status, anchorEl: el, isMultiword: false }, opts || {});
  }

  function openMultiword(selectedEls, anchorEl, opts) {
    if (!isPcActive() || !selectedEls || !selectedEls.length) return;
    const arr = selectedEls.jquery ? selectedEls.toArray() : Array.from(selectedEls);
    if (!arr.length) return;

    const cjkRe = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/;
    const closingPunctRe = /^[\s.,;:!?)\]\}»”’、。！？）】」』]/;
    let text = "";
    let prevPara = null;
    for (let i = 0; i < arr.length; i++) {
      const el = arr[i];
      const part = el.textContent || "";
      const paraId = el.getAttribute("data-paragraph-id");
      if (
        prevPara !== null && paraId !== prevPara &&
        text.length > 0 && part.length > 0 &&
        !/\s$/.test(text) && !closingPunctRe.test(part) &&
        !cjkRe.test(text[text.length - 1]) && !cjkRe.test(part[0])
      ) {
        text += " ";
      }
      text += part;
      prevPara = paraId;
    }
    text = cleanZws(text);
    if (!text) return;

    const firstEl = anchorEl || arr[0];
    const langId = Number(firstEl.getAttribute("data-lang-id") || getBookLangId());
    const sentence = getSentenceForWordEl(firstEl);
    window.LUTE_ACTIVE_SENTENCE = sentence;
    lastMarkedWordEl = null;

    const isDual = (dualSyncEnabled || isRightPanelHiddenForTooltip()) && !isFullscreenActive() && !(opts && opts.skipDualTooltip);
    if (isDual) {
      const sameLoadedInInspector = Boolean(
        state.open &&
        !state.bulkEditActive &&
        !state.loadingTerm &&
        !state.loadingSenses &&
        normKey(state.text) === normKey(text) &&
        Number(state.lang_id) === Number(langId) &&
        state.pages.length > 0
      );
      if (sameLoadedInInspector) {
        state.anchorEl = firstEl;
        state.sentence = sentence;
        if (isEffectiveFloating() && !state.floatingVisible) {
          state.floatingVisible = true;
          applyFloatingGeometry();
          syncBodyModeClasses();
          renderInspector();
        }
        openDualSyncTooltip(firstEl, { termId: state.id || 0, langId, text: state.text || text, sentence, status: state.status, isMultiword: true, anchorEls: arr });
        return;
      }
      openDualSyncTooltip(firstEl, { termId: 0, langId, text, sentence, status: 0, isMultiword: true, anchorEls: arr });
      suppressInspectorTipSync = true;
      try {
        openTermPayload({ termId: 0, langId, text, sentence, status: 0, anchorEl: firstEl, isMultiword: true }, {
          keepTooltip: true,
          skipAutoplay: true,
          silentSyncOnly: false
        });
      } finally {
        suppressInspectorTipSync = false;
      }
      return;
    }

    openTermPayload({ termId: 0, langId, text, sentence, status: 0, anchorEl: firstEl, isMultiword: true }, opts || {});
  }

  function showBulkEdit(count) {
    if (!isPcActive()) return;
    cancelAutoSave();
    closePopovers();
    state.editingInlineField = null;
    state.inlineParentDraft = [];
    state.morePopoverView = "main";
    state.aiSettingsOpen = false;
    state.promptEditorOpen = false;
    hideTooltip({ resume: false });
    clearExternalDictOverlayRect();
    state.bulkEditActive = true;
    if (isEffectiveFloating()) {
      state.floatingVisible = true;
      applyFloatingGeometry();
    }
    syncBodyModeClasses();
    renderInspector();
    // Load native bulk edit iframe inside #wordframeid (already mounted in DOM)
    const wf = document.getElementById("wordframeid");
    if (wf) {
      const url = "/read/term_bulk_edit_form";
      if (!wf.src || wf.src.indexOf(url) === -1) {
        wf.src = url;
      } else {
        try {
          const span = wf.contentDocument && wf.contentDocument.getElementById("bulkUpdateCount");
          if (span) span.textContent = "Updating " + count + " term(s)";
        } catch (e) {}
      }
    }
  }

  function buildCurrentSnapshot() {
    return {
      termId: Number(state.id || 0),
      langId: Number(state.lang_id || getBookLangId()),
      text: cleanZws(state.text || ""),
      sentence: cleanZws(state.sentence || ""),
      status: state.status,
      anchorEl: state.anchorEl || null,
      isMultiword: Boolean(state.isMultiword)
    };
  }

  function openParentTerm(parentText) {
    const cleanParent = cleanZws(parentText || "");
    if (!cleanParent) return;
    if (normKey(cleanParent) === normKey(state.text)) return;
    const snap = buildCurrentSnapshot();
    const matchedParentId = (state.parent_data && normKey(state.parent_data.text) === normKey(cleanParent) && state.parent_data.id)
      ? Number(state.parent_data.id)
      : 0;
    parentBackStack.push(snap);
    state.editingInlineField = null;
    state.inlineParentDraft = [];
    openTermPayload({
      termId: matchedParentId,
      langId: state.lang_id || getBookLangId(),
      text: cleanParent,
      sentence: state.sentence || "",
      status: 0,
      anchorEl: state.anchorEl || null,
      isMultiword: cleanParent.indexOf(" ") !== -1
    }, {
      preserveParentStack: true,
      preserveTab: true,
      skipAutoplay: false
    });
  }

  function backToChildTerm() {
    if (!parentBackStack.length) return;
    const snap = parentBackStack.pop();
    state.editingInlineField = null;
    state.inlineParentDraft = [];
    openTermPayload(snap, {
      preserveParentStack: true,
      preserveTab: true,
      skipAutoplay: true
    });
  }

  function openTerm(payload, opts) {
    if (!isPcActive() || !payload) return;
    const o = opts || {};
    standaloneCallbacks = {
      onSave: typeof o.onSave === "function" ? o.onSave : null,
      onDelete: typeof o.onDelete === "function" ? o.onDelete : null,
      onClose: typeof o.onClose === "function" ? o.onClose : null
    };
    ensureHostEl();
    if (isStandaloneModalMode() && standaloneModalBackdrop) {
      standaloneModalBackdrop.hidden = false;
      standaloneModalBackdrop.classList.add("is-open");
      document.body.classList.add("pc-terms-modal-open");
    }
    openTermPayload(payload, o);
    requestAnimationFrame(function () {
      if (!state.open || !isStandaloneTermsPage()) return;
      if (recomputeEffectiveTwoCol()) {
        renderInspector();
      }
      if (state.activeTab === "dicts") {
        loadExternalDictInSlot(state.activeDictKey, false);
      }
    });
  }

  function hideInspector(opts) {
    const o = opts || {};
    cancelAutoSave();
    closePopovers();
    state.editingInlineField = null;
    state.inlineParentDraft = [];
    state.morePopoverView = "main";
    state.aiSettingsOpen = false;
    state.promptEditorOpen = false;
    state.bulkEditActive = false;
    if (isStandaloneModalMode()) {
      if (standaloneModalBackdrop) {
        standaloneModalBackdrop.classList.remove("is-open");
        standaloneModalBackdrop.hidden = true;
        const oldFrame = standaloneModalBackdrop.querySelector("iframe.pcd-standalone-dict-frame");
        if (oldFrame) oldFrame.remove();
      }
      document.body.classList.remove("pc-terms-modal-open");
      state.open = false;
      state.id = 0;
      state.text = "";
      state.pages = [];
      parentBackStack = [];
      clearOpUnsubs();
      stopTtsAudio();
      syncBodyModeClasses();
      renderInspector();
      if (!o.skipOnClose && standaloneCallbacks.onClose) {
        const cbClose = standaloneCallbacks.onClose;
        try { cbClose(); } catch (e) {}
      }
      return;
    }
    if (isEffectiveFloating()) {
      state.floatingVisible = false;
      parentBackStack = [];
      if (isPcActive()) {
        document.querySelectorAll("#thetext span.kwordmarked").forEach(function (n) { n.classList.remove("kwordmarked"); });
        clearPcSelectionMarks();
      }
    } else if (o.clearSelection) {
      state.open = false;
      state.id = 0;
      state.text = "";
      state.pages = [];
      parentBackStack = [];
      clearOpUnsubs();
      if (isPcActive()) {
        document.querySelectorAll("#thetext span.kwordmarked").forEach(function (n) { n.classList.remove("kwordmarked"); });
        clearPcSelectionMarks();
      }
    }
    stopTtsAudio();
    if (o.resume !== false && isFullscreenActive()) {
      resumeMediaIfNeeded();
    }
    clearExternalDictOverlayRect();
    syncBodyModeClasses();
    renderInspector();
  }

  // =========================================================================
  // 10. SAVE, STATUS, SENSES CRUD, PARENTS, TAGS & IMAGES ACTIONS
  // =========================================================================
  function ensureActiveSensePersisted(page) {
    if (!page) return Promise.resolve(null);
    if (page.id != null) return Promise.resolve(page);
    return fetchWithTimeout("/ai/api/senses/create", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        term: page.owner === "parent" ? page.owner_term : state.text,
        sentence: page.context_sentence || state.sentence,
        lang_id: state.lang_id,
        language_name: state.language_name,
        skip_ai: true,
        user_translation: page.translation || "",
        image: page.image || ""
      })
    }, 8000)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        if (res && res.sense && res.sense.id != null) {
          page.id = Number(res.sense.id);
          page.isVirtual = false;
        }
        return page;
      })
      .catch(function () { return page; });
  }

  function patchSenseOnServer(page, patchBody) {
    if (!page) return Promise.resolve(null);
    return ensureActiveSensePersisted(page).then(function (p) {
      if (!p || p.id == null) return null;
      return fetchWithTimeout("/ai/api/senses/" + p.id, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchBody)
      }, 8000)
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    });
  }

  function syncParentMirrorToLuteDb() {
    if (state.parents.length !== 1) return Promise.resolve();
    const pTerm = state.parents[0];
    const pData = buildMirroredOwnerData(state.pages, "parent");
    const body = {
      lang_id: state.lang_id,
      text: pTerm,
      translation: pData.translation,
      image: pData.image
    };
    if (state.parent_data && state.parent_data.id) body.term_id = state.parent_data.id;
    return fetch("/read/quick_term_update", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function () { Coord.invalidateCaches(state.parent_data && state.parent_data.id, state.lang_id, pTerm); })
      .catch(function () {});
  }

  function toggleTranslationToken(token) {
    const cleanTok = cleanZws(token);
    if (!cleanTok) return;
    let page = getActivePage();
    if (!page) {
      page = {
        id: null, term: state.text, lang_id: state.lang_id, ai: null,
        translation: "", context_sentence: state.sentence, image: "", image_url: "",
        owner: "child", owner_term: state.text, loading: false, error: ""
      };
      state.pages.push(page);
      state.activePageIdx = state.pages.length - 1;
    }

    const parts = String(page.translation || "")
      .split(/\s*[;\n]+\s*/)
      .map(cleanZws)
      .filter(Boolean);
    const idx = parts.findIndex(function (x) { return normKey(x) === normKey(cleanTok); });
    if (idx >= 0) {
      parts.splice(idx, 1);
    } else {
      parts.push(cleanTok);
    }
    page.translation = parts.join("; ");
    page._dirty = true;
    markDirty("translation");
    if (state.status === 0 && parts.length > 0) {
      state.status = 1;
      markDirty("status");
    }

    renderEditorSlot();
    renderDictSlot();
    renderStatusCapsule();
    if (dualTipState.open && isDualTipSameTerm()) renderTooltip();
  }

  function isTokenInTranslation(translationStr, token) {
    const tok = normKey(token);
    if (!tok || !translationStr) return false;
    return String(translationStr)
      .split(/\s*[;\n]+\s*/)
      .some(function (p) { return normKey(p) === tok; });
  }

  function performSave(opts) {
    if (!state.open || !state.text) return Promise.resolve(null);
    cancelAutoSave();
    const o = opts || {};
    const page = getActivePage();

    // Auto-attach pending suggestions on save
    const tagsToSave = state.tags.slice();
    if (state.pendingPosTag && !tagsToSave.some(function (t) { return normKey(t) === normKey(state.pendingPosTag); })) {
      tagsToSave.push(state.pendingPosTag);
    }
    const parentsToSave = state.parents.slice();
    if (parentsToSave.length === 0 && state.pendingParent && !state.parentDismissed) {
      parentsToSave.push(state.pendingParent);
    }
    const romToSave = cleanZws(state.romanization) || (!state.ipaDismissed ? state.pendingIpa : "");

    const childMirror = buildMirroredOwnerData(state.pages, "child");
    const hasChildPages = state.pages.some(function (p) { return p && (p.owner || "child") === "child"; });
    const childTrans = hasChildPages ? childMirror.translation : (page && page.owner === "parent" ? state.legacyTranslation : (page ? page.translation : state.legacyTranslation));
    const saveStatus = (state.status === 0 && (childTrans || parentsToSave.length > 0)) ? 1 : state.status;

    // Persist all dirty senses (and active sense) cleanly on explicit Save
    const pagesToPersist = state.pages.filter(function (p) {
      return p && (p._dirty || p === page);
    });
    const sensePromises = pagesToPersist.map(function (p) {
      p._dirty = false;
      return patchSenseOnServer(p, { user_translation: p.translation || "", image: p.image || "" });
    });
    const hasParentSenseChange = pagesToPersist.some(function (p) { return p && p.owner === "parent"; });
    const parentMirrorPromise = hasParentSenseChange ? syncParentMirrorToLuteDb() : Promise.resolve();

    const payload = {
      term_id: state.id || 0,
      lang_id: state.lang_id,
      text: state.text,
      status: saveStatus,
      status_user_changed: state.statusUserChanged,
      romanization: romToSave,
      tags: tagsToSave,
      parents: parentsToSave,
      sync_status: parentsToSave.length === 1 ? Boolean(state.sync_status) : false
    };
    if (hasChildPages || state.pages.length === 0 || (page && page.owner !== "parent")) {
      payload.translation = childTrans || "";
      payload.image = childMirror.image || state.image || "";
    }

    const wasNewMultiword = state.isMultiword && !state.id;

    return Promise.all(sensePromises.concat([parentMirrorPromise]))
      .then(function () {
        return fetchWithTimeout("/read/mobile_term_save", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }, 12000);
      })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (res) {
        if (!res || !res.ok) throw new Error("Save failed");
        const prevId = state.id;
        state.id = Number(res.term_id || state.id || 0);
        state.status = Number(res.status != null ? res.status : saveStatus);
        if (payload.translation !== undefined) state.legacyTranslation = String(payload.translation || "");
        state.tags = Array.isArray(res.tags) ? res.tags : tagsToSave;
        state.parents = parentsToSave;
        state.romanization = romToSave;
        state.pendingPosTag = "";
        state.pendingParent = "";
        state.pendingIpa = "";
        state.statusUserChanged = false;
        state.preLinkSnapshot = null;
        if (res.parent_data !== undefined) state.parent_data = res.parent_data;
        clearDirty();

        Coord.mergeCachedAllTags(state.tags);
        Coord.invalidateCaches(prevId, state.lang_id, state.text);
        Coord.invalidateCaches(state.id, state.lang_id, state.text);
        if (window.LuteQuickTooltip && typeof window.LuteQuickTooltip.invalidateCache === "function") {
          window.LuteQuickTooltip.invalidateCache();
        }

        if (isReaderPage()) {
          if (!prevId && !wasNewMultiword && state.anchorEl) {
            applySingleWordNewTermId(state.anchorEl, state.id, state.status);
          } else {
            updateDomWordsAfterSave(res, { forceRefresh: wasNewMultiword });
          }
          if (state.isMultiword) {
            clearPcSelectionMarks();
          }
        }

        renderTopChrome();
        renderInlineMetaSlot();
        renderMetaSlot();
        renderStatusCapsule();
        if (dualTipState.open && isDualTipSameTerm()) renderTooltip();
        if (o.closeIfFloating && isEffectiveFloating()) {
          hideInspector({ resume: true });
        }
        if (isStandaloneTermsPage() && standaloneCallbacks.onSave) {
          try { standaloneCallbacks.onSave(res); } catch (e) {}
        }
        if (!o.silent) showToast("Saved \"" + state.text + "\"");
        return res;
      })
      .catch(function (err) {
        showToast("Save failed: " + (err && err.message ? err.message : "error"));
        return null;
      });
  }

  function quickSetStatus(newStatus) {
    const nextSt = Number(newStatus);
    state.status = nextSt;
    state.statusUserChanged = true;

    const page = getActivePage();
    // Auto-pick first AI translation when marking 1..5 and translation is empty
    if (nextSt >= 1 && nextSt <= 5 && page && !cleanZws(page.translation) && page.ai && Array.isArray(page.ai.translations) && page.ai.translations[0]) {
      page.translation = cleanZws(page.ai.translations[0]);
      patchSenseOnServer(page, { user_translation: page.translation });
    }

    renderStatusCapsule();
    if (shellEl) {
      const clickedCircle = shellEl.querySelector('.pcd-status-circle[data-status="' + nextSt + '"]');
      if (clickedCircle) {
        clickedCircle.classList.remove("is-popping");
        void clickedCircle.offsetWidth;
        clickedCircle.classList.add("is-popping");
      }
    }
    if (dualTipState.open && isDualTipSameTerm()) renderTooltip();

    return performSave({ silent: true, fromStatusClick: true });
  }

  function addNewSensePage() {
    if (!state.open || !state.text) return;
    const mySeq = state.seq;
    const op = Coord.runSharedSenseCreateAndRegen({
      term: state.text,
      sentence: state.sentence,
      langId: state.lang_id,
      languageName: state.language_name,
      owner: "child",
      allowDuplicate: true
    });
    const stub = {
      id: null,
      term: state.text,
      lang_id: state.lang_id,
      ai: null,
      translation: "",
      context_sentence: state.sentence,
      image: "",
      image_url: "",
      owner: "child",
      owner_term: state.text,
      loading: true,
      error: "",
      _flightOpId: op.id
    };
    state.pages.push(stub);
    const newIdx = state.pages.length - 1;
    state.activePageIdx = newIdx;
    renderInspector();
    attachOpToInspector(op, mySeq, newIdx);

    showToast("Generating new AI sense...", {
      undoLabel: "Cancel",
      duration: 4000,
      onUndo: function () {
        op.cancel();
        const curIdx = state.pages.findIndex(function (p) { return p._flightOpId === op.id || (op.senseId && p.id === op.senseId); });
        if (curIdx >= 0) {
          const removed = state.pages.splice(curIdx, 1)[0];
          if (removed && removed.id != null) {
            fetch("/ai/api/senses/" + removed.id, { method: "DELETE", credentials: "same-origin" }).catch(function () {});
          }
          state.activePageIdx = Math.max(0, Math.min(state.pages.length - 1, state.activePageIdx));
          renderInspector();
        }
      }
    });
  }

  function regenerateActiveSense() {
    const page = getActivePage();
    if (!page) return;
    const mySeq = state.seq;
    if (page.id == null) {
      // Virtual legacy page -> create & regen
      const op = Coord.runSharedSenseCreateAndRegen({
        term: page.owner === "parent" ? page.owner_term : state.text,
        sentence: page.context_sentence || state.sentence,
        langId: state.lang_id,
        languageName: state.language_name,
        owner: page.owner || "child",
        userTranslation: page.translation || "",
        image: page.image || "",
        allowDuplicate: true
      });
      page.loading = true;
      page.error = "";
      page._flightOpId = op.id;
      renderInspector();
      attachOpToInspector(op, mySeq, state.activePageIdx);
      return;
    }
    const op = Coord.runSharedSenseRegen(page.id, {
      term: page.owner === "parent" ? page.owner_term : state.text,
      sentence: page.context_sentence || state.sentence,
      languageName: state.language_name,
      owner: page.owner
    });
    page.loading = true;
    page.error = "";
    page._flightOpId = op.id;
    renderInspector();
    attachOpToInspector(op, mySeq, state.activePageIdx);
  }

  function moveActiveSenseToParent() {
    const page = getActivePage();
    if (!page || page.id == null || page.owner !== "child" || state.parents.length !== 1) return;
    const targetParent = state.parents[0];
    fetchWithTimeout("/ai/api/senses/" + page.id + "/move", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target_term: targetParent, lang_id: state.lang_id })
    }, 10000)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        if (!res || !res.ok || !res.sense) return;
        page.owner = "parent";
        page.owner_term = targetParent;
        page.term = targetParent;
        state.pages = Coord.sortPagesHybrid(state.pages);
        const idx = state.pages.findIndex(function (p) { return p.id === page.id; });
        if (idx >= 0) state.activePageIdx = idx;
        syncParentMirrorToLuteDb();
        renderInspector();
        showToast("Moved sense to parent \"" + targetParent + "\"");
      })
      .catch(function () { showToast("Could not move sense"); });
  }

  function deleteActiveSense() {
    const page = getActivePage();
    if (!page || state.pages.length < 2) return;
    const removedIdx = state.activePageIdx;
    const wasParent = page.owner === "parent";
    state.pages.splice(removedIdx, 1);
    state.activePageIdx = Math.max(0, Math.min(state.pages.length - 1, removedIdx));
    closePopovers();
    renderInspector();

    if (page.id == null) return;
    fetchWithTimeout("/ai/api/senses/" + page.id, { method: "DELETE", credentials: "same-origin" }, 10000)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        if (wasParent) syncParentMirrorToLuteDb();
        const snapshot = res && res.deleted;
        showToast("Sense deleted", {
          undoLabel: "Undo",
          duration: 4200,
          onUndo: function () {
            if (!snapshot) return;
            fetch("/ai/api/senses/restore", {
              method: "POST",
              credentials: "same-origin",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ snapshot: snapshot })
            })
              .then(function (r2) { return r2.ok ? r2.json() : null; })
              .then(function (rData) {
                if (!rData || !rData.sense) return;
                const restored = Coord.normalizeSense(rData.sense, wasParent ? "parent" : "child", state.text);
                state.pages = Coord.sortPagesHybrid(state.pages.concat([restored]));
                const idx = state.pages.findIndex(function (p) { return p.id === restored.id; });
                if (idx >= 0) state.activePageIdx = idx;
                if (wasParent) syncParentMirrorToLuteDb();
                renderInspector();
              })
              .catch(function () {});
          }
        });
      })
      .catch(function () {});
  }

  function deleteWholeTerm() {
    closePopovers();
    if (!state.id || state.id <= 0) {
      hideInspector({ clearSelection: true });
      return;
    }
    const tid = state.id;
    const oldText = state.text;
    const lid = state.lang_id;

    if (isReaderPage()) {
      // Synchronously scrub DOM spans
      document.querySelectorAll('#thetext span.word[data-wid="' + tid + '"]').forEach(function (sp) {
        ["status1", "status2", "status3", "status4", "status5", "status98", "status99"].forEach(function (c) {
          sp.classList.remove(c);
        });
        sp.classList.add("status0");
        sp.setAttribute("data-status-class", "status0");
        sp.removeAttribute("data-wid");
      });
    }

    fetchWithTimeout("/term/bulk_delete", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wordids: [tid] })
    }, 10000)
      .then(function () {
        Coord.invalidateCaches(tid, lid, oldText);
        if (window.LuteQuickTooltip && typeof window.LuteQuickTooltip.invalidateCache === "function") {
          window.LuteQuickTooltip.invalidateCache();
        }
        if (isReaderPage()) {
          updateDomWordsAfterSave({ term_id: tid, affected_term_ids: [] }, { forceRefresh: true });
          hideTooltip({ resume: false });
          hideInspector({ clearSelection: true });
        } else {
          const cbDel = standaloneCallbacks.onDelete;
          hideInspector({ clearSelection: true, skipOnClose: true });
          if (cbDel) {
            try { cbDel(tid); } catch (e) {}
          }
        }
        showToast("Deleted \"" + oldText + "\"");
      })
      .catch(function () {
        showToast("Could not delete term");
      });
  }

  // Parent live inheritance + pre-link snapshot
  function addParent(parentText) {
    const pText = cleanZws(parentText);
    if (!pText || normKey(pText) === normKey(state.text)) return;
    if (state.parents.some(function (p) { return normKey(p) === normKey(pText); })) return;

    if (state.parents.length === 0 && !state.preLinkSnapshot && state.id === 0) {
      state.preLinkSnapshot = {
        status: state.status,
        sync_status: state.sync_status,
        pages: state.pages.slice()
      };
    }

    state.parents.push(pText);
    state.pendingParent = "";
    state.parentDismissed = false;
    state.parentSearchResults = [];
    if (state.parents.length === 1) state.sync_status = true;
    markDirty("parents");
    markDirty("sync_status");
    renderInlineMetaSlot();
    renderMetaSlot();
    renderTopChrome();

    // Hydrate single parent inheritance
    if (state.parents.length === 1) {
      const mySeq = state.seq;
      Coord.fetchTermLookup({ langId: state.lang_id, text: pText })
        .then(function (pData) {
          if (mySeq !== state.seq) return null;
          if (pData && pData.id > 0) {
            state.parent_data = {
              id: pData.id,
              text: pData.text,
              status: pData.status,
              translation: pData.translation,
              romanization: pData.romanization,
              tags: pData.tags || [],
              image: pData.image || "",
              image_url: pData.image_url || ""
            };
            if (!state.statusUserChanged && state.status === 0 && pData.status > 0) {
              state.status = Number(pData.status);
            }
          }
          return Coord.fetchSensesCoordinated(state.text, state.sentence, state.lang_id, {
            parentTerm: pText,
            childLegacyImage: state.image,
            parentLegacyImage: (state.parent_data && state.parent_data.image) || ""
          });
        })
        .then(function (sRes) {
          if (!sRes || mySeq !== state.seq) return;
          if (sRes.senses && sRes.senses.length > 0) {
            state.pages = sRes.senses;
            state.activePageIdx = Math.max(0, Math.min(state.pages.length - 1, sRes.match_index || 0));
          }
          renderInspector();
        })
        .catch(function () {});
    }
  }

  function removeParent(parentText) {
    const k = normKey(parentText);
    state.parents = state.parents.filter(function (p) { return normKey(p) !== k; });
    if (state.parents.length === 0) {
      state.parent_data = null;
      state.sync_status = false;
      state.parentDismissed = true;
      state.pages = state.pages.filter(function (p) { return p.owner !== "parent"; });
      if (state.preLinkSnapshot && state.id === 0) {
        state.status = state.preLinkSnapshot.status;
        if (!state.pages.length) state.pages = state.preLinkSnapshot.pages;
        state.preLinkSnapshot = null;
      }
      state.activePageIdx = Math.max(0, Math.min(Math.max(0, state.pages.length - 1), state.activePageIdx));
    }
    markDirty("parents");
    markDirty("sync_status");
    renderInspector();
  }

  function addTag(tagText) {
    const t = cleanZws(tagText).slice(0, 20);
    if (!t) return;
    if (!state.tags.some(function (x) { return normKey(x) === normKey(t); })) {
      state.tags.push(t);
      if (!state.all_tags.some(function (x) { return normKey(x) === normKey(t); })) {
        state.all_tags.push(t);
      }
      Coord.mergeCachedAllTags([t]);
      markDirty("tags");
    }
    if (normKey(state.pendingPosTag) === normKey(t)) state.pendingPosTag = "";
    renderMetaSlot();
  }

  function removeTag(tagText) {
    const k = normKey(tagText);
    state.tags = state.tags.filter(function (x) { return normKey(x) !== k; });
    if (normKey(state.pendingPosTag) === k) state.pendingPosTag = "";
    markDirty("tags");
    renderMetaSlot();
  }

  function removeInheritedParentTag(tagText) {
    if (!state.parent_data || !state.parent_data.id) return;
    closePopovers();
    const pId = state.parent_data.id;
    const pName = state.parent_data.text || "parent";
    fetch("/read/quick_term_update", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ term_id: pId, remove_tags: [tagText] })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        if (!state.parent_data || state.parent_data.id !== pId) return;
        if (res && Array.isArray(res.tags)) {
          state.parent_data.tags = res.tags;
        } else {
          state.parent_data.tags = (state.parent_data.tags || []).filter(function (t) { return normKey(t) !== normKey(tagText); });
        }
        Coord.invalidateCaches(pId, state.lang_id, pName);
        renderMetaSlot();
        showToast('Removed "' + tagText + '" from "' + pName + '"');
      })
      .catch(function () { showToast("Could not remove parent tag"); });
  }

  // Images: Bing Search + Upload + Pick + Remove + Lightbox
  function runBingImageSearch(query) {
    const q = cleanZws(query || state.bingQuery || state.text);
    if (!q || !state.lang_id) return;
    state.bingQuery = q;
    state.bingLoading = true;
    state.bingError = "";
    renderInspector();

    const url = "/bing/search/" + encodeURIComponent(String(state.lang_id)) + "/" + encodeURIComponent(q) + "/" + encodeURIComponent(BING_SEARCH_PARAMS);
    fetchWithTimeout(url, { credentials: "same-origin" }, 12000)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        state.bingLoading = false;
        if (!data) {
          state.bingError = "Image search failed.";
          state.bingResults = [];
        } else if (data.error_message) {
          state.bingError = data.error_message;
          state.bingResults = [];
        } else {
          state.bingResults = (Array.isArray(data.images) ? data.images : []).slice(0, 18);
        }
        renderInspector();
      })
      .catch(function () {
        state.bingLoading = false;
        state.bingError = "Could not load images.";
        renderInspector();
      });
  }

  function applyImageToActiveSense(filename, url) {
    let page = getActivePage();
    if (!page) {
      page = {
        id: null, term: state.text, lang_id: state.lang_id, ai: null,
        translation: "", context_sentence: state.sentence, image: "", image_url: "",
        owner: "child", owner_term: state.text, loading: false, error: ""
      };
      state.pages.push(page);
      state.activePageIdx = state.pages.length - 1;
    }
    page.image = filename || "";
    page.image_url = url || "";
    page._dirty = true;
    state.image = buildMirroredOwnerData(state.pages, "child").image;
    state.image_url = buildMirroredOwnerData(state.pages, "child").image_url;

    markDirty("image");
    renderInspector();
    if (dualTipState.open && isDualTipSameTerm()) renderTooltip();
  }

  function pickBingImage(src, fallbackSrc) {
    const fd = new FormData();
    fd.append("src", src);
    if (fallbackSrc) fd.append("fallback_src", fallbackSrc);
    fd.append("text", state.text);
    fd.append("langid", String(state.lang_id));
    showToast("Fetching image...");
    fetchWithTimeout("/bing/save", { method: "POST", credentials: "same-origin", body: fd }, 15000)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        if (res && res.filename) {
          applyImageToActiveSense(res.filename, res.url || ("/userimages/" + state.lang_id + "/" + res.filename));
          showToast("Image selected · Save to apply");
        } else {
          showToast("Could not save image");
        }
      })
      .catch(function () { showToast("Could not save image"); });
  }

  function uploadLocalImage(file) {
    if (!file) return;
    const fd = new FormData();
    fd.append("manual_image_file", file);
    fd.append("text", state.text);
    fd.append("langid", String(state.lang_id));
    showToast("Uploading image...");
    fetchWithTimeout("/bing/manual_image_post", { method: "POST", credentials: "same-origin", body: fd }, 15000)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        if (res && res.filename) {
          applyImageToActiveSense(res.filename, res.url || ("/userimages/" + state.lang_id + "/" + res.filename));
          showToast("Image uploaded · Save to apply");
        } else {
          showToast("Upload failed");
        }
      })
      .catch(function () { showToast("Upload failed"); });
  }

  let lightboxEl = null;
  function openLightbox(imgUrl) {
    if (!imgUrl) return;
    closeLightbox();
    lightboxEl = document.createElement("div");
    lightboxEl.className = "pc-lightbox";
    lightboxEl.innerHTML =
      '<div class="pc-lightbox-inner">' +
        '<img src="' + escHtml(imgUrl) + '" alt="Term image">' +
        '<button type="button" class="pc-lightbox-close" aria-label="Close">' + ICONS.close + "</button>" +
      "</div>";
    lightboxEl.addEventListener("click", function (e) {
      if (e.target === lightboxEl || e.target.closest(".pc-lightbox-close")) {
        closeLightbox();
      }
    });
    document.body.appendChild(lightboxEl);
  }
  function closeLightbox() {
    if (lightboxEl && lightboxEl.parentNode) lightboxEl.parentNode.removeChild(lightboxEl);
    lightboxEl = null;
  }

  // =========================================================================
  // 11. EXTERNAL DICTIONARIES INTEGRATION (ZERO IFRAME REPARENTING!)
  // =========================================================================
  function getExternalDicts() {
    let list = [];
    if (isStandaloneTermsPage()) {
      const all = window.LUTE_PC_ALL_DICTS;
      const entry = all && all[String(state.lang_id || 0)];
      list = (entry && Array.isArray(entry.term)) ? entry.term : [];
    } else {
      list = (window.LookupButton && Array.isArray(window.LookupButton.TERM_DICTS))
        ? window.LookupButton.TERM_DICTS
        : [];
    }
    return list.map(function (d, idx) {
      let label = (d.url || "").slice(0, 14);
      let fav = "";
      try {
        const u = new URL(d.url);
        label = u.hostname.replace(/^www\./, "");
        fav = "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(u.hostname);
      } catch (e) {}
      return {
        index: idx,
        key: "dict:" + idx,
        url: d.url || "",
        label: label,
        favicon: fav,
        isPopup: d.dicttype === "popuphtml"
      };
    });
  }

  function interpolateDictUrl(template, term) {
    const clean = cleanZws(term);
    const enc = encodeURIComponent(clean).replace(/%E2%80%8B/g, "");
    return String(template || "").replace("[LUTE]", enc).replace("###", enc);
  }

  function clearExternalDictOverlayRect() {
    const shell = document.getElementById("media-fs-lookup-shell");
    if (!shell) return;
    shell.style.removeProperty("left");
    shell.style.removeProperty("top");
    shell.style.removeProperty("width");
    shell.style.removeProperty("height");
  }

  function syncExternalDictOverlayRect() {
    if (isStandaloneTermsPage()) return;
    const shell = document.getElementById("media-fs-lookup-shell");
    if (!shell) return;
    const isVisibleCard = state.open && (!isEffectiveFloating() || state.floatingVisible);
    const shouldShow = Boolean(
      isPcActive() &&
      isVisibleCard &&
      state.activeTab === "dicts" &&
      !state.bulkEditActive &&
      !state.aiSettingsOpen &&
      !state.promptEditorOpen
    );
    if (!shouldShow) {
      clearExternalDictOverlayRect();
      return;
    }
    const slot = shellEl ? shellEl.querySelector(".pcd-dicts-iframe-slot") : null;
    if (!slot) return;
    const r = slot.getBoundingClientRect();
    if (!r || r.width < 40 || r.height < 40) return;
    shell.style.left = Math.round(r.left) + "px";
    shell.style.top = Math.round(r.top) + "px";
    shell.style.width = Math.round(r.width) + "px";
    shell.style.height = Math.round(r.height) + "px";
  }

  function ensureLookupButtonsInitialized() {
    if (window.LookupButton && Array.isArray(window.LookupButton.all) && window.LookupButton.all.length > 0) {
      return;
    }
    if (typeof window.createLookupButtons === "function") {
      try { window.createLookupButtons(); } catch (e) {}
    }
  }

  function loadExternalDictInSlot(dictKey, isUserAction) {
    if (isStandaloneTermsPage()) {
      const dicts = getExternalDicts();
      if (!dicts.length) {
        renderDictsView();
        return;
      }
      const chosen = dicts.find(function (d) { return d.key === dictKey; })
        || dicts.find(function (d) { return !d.isPopup; })
        || dicts[0];
      if (!chosen) return;

      state.activeDictKey = chosen.key;
      const lookupTerm = state.text || "";
      if (chosen.isPopup) {
        if (isUserAction && lookupTerm) {
          const popUrl = interpolateDictUrl(chosen.url, lookupTerm);
          const settings = (window.LUTE_USER_SETTINGS && window.LUTE_USER_SETTINGS.open_popup_in_new_tab)
            ? null
            : "width=840,height=640,scrollbars=yes,menubar=no,resizable=yes,status=no";
          if (window.LutePopups && typeof window.LutePopups.open_popup === "function") {
            window.LutePopups.open_popup(popUrl, settings);
          } else {
            window.open(popUrl, "_blank", "noopener");
          }
        }
        renderDictsView();
        return;
      }
      renderDictsView();
      const slot = shellEl ? shellEl.querySelector(".pcd-dicts-iframe-slot") : null;
      if (slot && lookupTerm) {
        let targetUrl = interpolateDictUrl(chosen.url, lookupTerm);
        if (chosen.url.indexOf("www.bing.com/images") !== -1) {
          const binghash = chosen.url.replace("https://www.bing.com/images/search?", "");
          targetUrl = "/bing/search/" + encodeURIComponent(String(state.lang_id || 0)) + "/" + encodeURIComponent(lookupTerm) + "/" + encodeURIComponent(binghash);
        }
        let frame = slot.querySelector("iframe.pcd-standalone-dict-frame");
        if (!frame) {
          slot.innerHTML = "";
          frame = document.createElement("iframe");
          frame.className = "pcd-standalone-dict-frame";
          frame.setAttribute("frameborder", "0");
          slot.appendChild(frame);
        }
        if (frame.getAttribute("src") !== targetUrl) {
          frame.setAttribute("src", targetUrl);
        }
      }
      return;
    }
    ensureLookupButtonsInitialized();
    const dicts = getExternalDicts();
    if (!dicts.length) {
      renderDictsView();
      return;
    }
    const chosen = dicts.find(function (d) { return d.key === dictKey; })
      || dicts.find(function (d) { return !d.isPopup; })
      || dicts[0];
    if (!chosen) return;

    state.activeDictKey = chosen.key;
    const lookupTerm = state.text || "";

    if (chosen.isPopup) {
      if (isUserAction && lookupTerm) {
        const targetUrl = interpolateDictUrl(chosen.url, lookupTerm);
        const settings = (window.LUTE_USER_SETTINGS && window.LUTE_USER_SETTINGS.open_popup_in_new_tab)
          ? null
          : "width=840,height=640,scrollbars=yes,menubar=no,resizable=yes,status=no";
        if (window.LutePopups && typeof window.LutePopups.open_popup === "function") {
          window.LutePopups.open_popup(targetUrl, settings);
        } else {
          window.open(targetUrl, "_blank", "noopener");
        }
      }
      renderDictsView();
      requestAnimationFrame(syncExternalDictOverlayRect);
      return;
    }

    // Activate matching existing iframe inside #dictframes IN-PLACE (zero reparenting!)
    const buttons = (window.LookupButton && Array.isArray(window.LookupButton.all)) ? window.LookupButton.all : [];
    const btnObj = buttons.find(function (b) { return b.tabKey === chosen.key; });
    if (btnObj && btnObj.frame) {
      buttons.forEach(function (b) { b.deactivate(); });
      btnObj.is_active = true;
      btnObj.btn.classList.add("dict-btn-active");
      btnObj.frame.classList.add("dict-active");
      btnObj.frame.style.removeProperty("display");
      if (lookupTerm) {
        let targetUrl = interpolateDictUrl(chosen.url, lookupTerm);
        if (chosen.url.indexOf("www.bing.com/images") !== -1) {
          const binghash = chosen.url.replace("https://www.bing.com/images/search?", "");
          targetUrl = "/bing/search/" + encodeURIComponent(String(state.lang_id || getBookLangId())) + "/" + encodeURIComponent(lookupTerm) + "/" + encodeURIComponent(binghash);
        }
        if (btnObj.frame.getAttribute("src") !== targetUrl) {
          btnObj.frame.setAttribute("src", targetUrl);
        }
      }
    }
    renderDictsView();
    requestAnimationFrame(syncExternalDictOverlayRect);
  }

  // =========================================================================
  // 12. PERSISTENT SHELL, PORTAL POPOVERS, SURGICAL RENDERERS & SUBVIEWS
  // =========================================================================
  let shellEl = null;
  let popoverPortalEl = null;
  let inCardAiDefaultPrompt = "";
  let inCardAiCache = {
    api_key: "",
    model_name: "gemini-3.5-flash-lite",
    native_language: "Spanish",
    translation_language: "Spanish",
    system_prompt: "",
    audio_provider: "edge-tts",
    audio_rate: "-10%",
    audio_autoplay: false,
    audio_voice: "",
    elevenlabs_api_key: "",
    cache_count: 0,
    cache_size: "0 B",
    audio_cache_count: 0,
    audio_cache_size: "0 B"
  };

  function ensurePopoverPortal() {
    if (popoverPortalEl && popoverPortalEl.isConnected) return popoverPortalEl;
    popoverPortalEl = document.getElementById("pcd-popover-portal");
    if (!popoverPortalEl) {
      popoverPortalEl = document.createElement("div");
      popoverPortalEl.id = "pcd-popover-portal";
      popoverPortalEl.className = "pcd-popover-portal";
      popoverPortalEl.style.display = "none";
      popoverPortalEl.addEventListener("click", handlePopoverPortalClick);
      document.body.appendChild(popoverPortalEl);
    }
    return popoverPortalEl;
  }

  function closePopovers() {
    state.morePopoverOpen = false;
    state.morePopoverView = "main";
    morePopoverAnchor = null;
    state.deletePopoverOpen = false;
    state.deleteConfirmMode = "default";
    state.pendingParentTagRemove = "";
    if (popoverPortalEl) {
      popoverPortalEl.style.display = "none";
      popoverPortalEl.innerHTML = "";
    }
    if (shellEl) {
      const mBtn = shellEl.querySelector(".pcd-more-btn");
      const dBtn = shellEl.querySelector(".pcd-delete-btn");
      if (mBtn) mBtn.classList.remove("is-open");
      if (dBtn) dBtn.classList.remove("is-open");
    }
  }

  function positionPopoverNear(popEl, anchorEl) {
    if (!popEl || !anchorEl) return;
    const ar = anchorEl.getBoundingClientRect();
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const pw = popEl.offsetWidth || 236;
    const ph = popEl.offsetHeight || 160;
    let left = ar.right - pw;
    left = Math.max(12, Math.min(vw - pw - 12, left));
    let top = ar.bottom + 8;
    if (top + ph > vh - 12) {
      top = Math.max(12, ar.top - ph - 8);
    }
    popEl.style.left = Math.round(left) + "px";
    popEl.style.top = Math.round(top) + "px";
  }

  function renderMorePopover() {
    if (!state.morePopoverOpen) return;
    const portal = ensurePopoverPortal();
    const mBtn = shellEl ? shellEl.querySelector(".pcd-more-btn") : null;
    const anchor = morePopoverAnchor || mBtn;

    if (state.morePopoverView === "layout") {
      const inStandalone = isStandaloneTermsPage();
      const activePref = getPreferredLayoutForContext();
      const isSplitPref = activePref === "2col";
      const isCardsPref = preferredPanelStyle === "cards";
      const ctxNote = (isSplitPref && !effectiveTwoCol)
        ? '<span class="pcd-pop-subnote">Auto 1-col</span>'
        : '<span class="pcd-pop-subnote">' + (inStandalone ? "Terms view" : (isTallPaneContext() ? "Tall view" : "Compact view")) + '</span>';
      const readerOnlyLayoutGroups = inStandalone ? "" : (
        '<div class="pcd-pop-layout-group">' +
          '<div class="pcd-pop-layout-label"><span>Panel style</span></div>' +
          '<div class="pcd-pop-seg" role="group" aria-label="Right panel style">' +
            '<button type="button" class="pcd-pop-seg-btn' + (isCardsPref ? " is-active" : "") + '" data-pc-action="set-panel-style" data-val="cards" aria-pressed="' + (isCardsPref ? "true" : "false") + '">Cards</button>' +
            '<button type="button" class="pcd-pop-seg-btn' + (!isCardsPref ? " is-active" : "") + '" data-pc-action="set-panel-style" data-val="docked" aria-pressed="' + (!isCardsPref ? "true" : "false") + '">Docked</button>' +
          '</div>' +
        '</div>' +
        '<div class="pcd-pop-layout-group">' +
          '<div class="pcd-pop-layout-label"><span>Mini-Tooltip</span></div>' +
          '<div class="pcd-pop-seg is-3col" role="group" aria-label="Mini-Tooltip display mode">' +
            '<button type="button" class="pcd-pop-seg-btn' + (tooltipMode === "rich" ? " is-active" : "") + '" data-pc-action="set-tooltip-mode" data-pc-tooltip-mode="rich" data-val="rich" aria-pressed="' + (tooltipMode === "rich" ? "true" : "false") + '">Rich</button>' +
            '<button type="button" class="pcd-pop-seg-btn' + (tooltipMode === "compact" ? " is-active" : "") + '" data-pc-action="set-tooltip-mode" data-pc-tooltip-mode="compact" data-val="compact" aria-pressed="' + (tooltipMode === "compact" ? "true" : "false") + '">Compact</button>' +
            '<button type="button" class="pcd-pop-seg-btn' + (tooltipMode === "off" ? " is-active" : "") + '" data-pc-action="set-tooltip-mode" data-pc-tooltip-mode="off" data-val="off" aria-pressed="' + (tooltipMode === "off" ? "true" : "false") + '">Off</button>' +
          '</div>' +
        '</div>'
      );
      portal.innerHTML =
        '<div class="pcd-more-popover is-open" role="menu" aria-label="Layout settings">' +
          '<button type="button" class="pcd-pop-subhdr" data-pc-action="back-more-main" role="menuitem">' +
            ICONS.arrowBack +
            '<span>Layout settings</span>' +
          '</button>' +
          '<div class="pcd-pop-sep"></div>' +
          '<div class="pcd-pop-layout-group">' +
            '<div class="pcd-pop-layout-label"><span>Columns</span>' + ctxNote + '</div>' +
            '<div class="pcd-pop-seg" role="group" aria-label="Dictionary columns">' +
              '<button type="button" class="pcd-pop-seg-btn' + (isSplitPref ? " is-active" : "") + '" data-pc-action="set-layout-cols" data-val="2col" aria-pressed="' + (isSplitPref ? "true" : "false") + '">Split (2 col)</button>' +
              '<button type="button" class="pcd-pop-seg-btn' + (!isSplitPref ? " is-active" : "") + '" data-pc-action="set-layout-cols" data-val="1col" aria-pressed="' + (!isSplitPref ? "true" : "false") + '">Single (1 col)</button>' +
            '</div>' +
          '</div>' +
          readerOnlyLayoutGroups +
        '</div>';
    } else {
      const activePage = getActivePage();
      const canMoveToParent = Boolean(activePage && activePage.id != null && activePage.owner === "child" && state.parents.length === 1);
      const parentName = canMoveToParent ? state.parents[0] : "";
      portal.innerHTML =
        '<div class="pcd-more-popover is-open" role="menu" aria-label="More options">' +
          '<button type="button" class="pcd-pop-item pcd-pop-layout-item" data-pc-action="open-layout-subview" role="menuitem">' +
            '<span class="pcd-pop-item-left">' + ICONS.layoutGrid + '<span>Layout settings</span></span>' +
            ICONS.chevronRight +
          '</button>' +
          '<div class="pcd-pop-sep"></div>' +
          '<button type="button" class="pcd-pop-item" data-pc-action="regen-sense" role="menuitem">' + ICONS.refresh + '<span>Regenerate AI</span></button>' +
          '<button type="button" class="pcd-pop-item" data-pc-action="start-edit-title" role="menuitem">' + ICONS.edit + '<span>Edit term text</span></button>' +
          (canMoveToParent
            ? '<button type="button" class="pcd-pop-item" data-pc-action="move-sense-parent" role="menuitem">' + ICONS.moveToParent + '<span>Move sense to "' + escHtml(parentName) + '"</span></button>'
            : "") +
          '<div class="pcd-pop-sep"></div>' +
          '<button type="button" class="pcd-pop-item is-accent" data-pc-action="open-ai-settings" role="menuitem">' +
            '<span class="pcd-pop-item-left">' + ICONS.settings + '<span>AI &amp; Audio Settings</span></span>' +
            ICONS.chevronRight +
          '</button>' +
        '</div>';
    }
    portal.style.display = "block";
    const pop = portal.querySelector(".pcd-more-popover");
    positionPopoverNear(pop, anchor);
  }

  function openMorePopover(anchorBtn) {
    const willOpen = !state.morePopoverOpen;
    closePopovers();
    if (!willOpen) return;
    hideTooltip({ resume: false });
    state.morePopoverOpen = true;
    state.morePopoverView = "main";
    const mBtn = shellEl ? shellEl.querySelector(".pcd-more-btn") : null;
    morePopoverAnchor = anchorBtn || mBtn;
    if (mBtn) mBtn.classList.add("is-open");
    renderMorePopover();
  }

  function openDeletePopover(anchorBtn, mode, extraTag) {
    const portal = ensurePopoverPortal();
    const isToggle = state.deletePopoverOpen && state.deleteConfirmMode === (mode || "default") && !extraTag;
    closePopovers();
    if (isToggle) return;
    hideTooltip({ resume: false });

    const effMode = mode || (state.pages.length >= 2 ? "sense" : "term");
    if (effMode === "term" && (!state.id || state.id <= 0)) {
      hideInspector({ clearSelection: true });
      return;
    }

    state.deletePopoverOpen = true;
    state.deleteConfirmMode = effMode;
    state.pendingParentTagRemove = extraTag || "";

    const dBtn = shellEl ? shellEl.querySelector(".pcd-delete-btn") : null;
    if (dBtn && effMode !== "parent-tag") dBtn.classList.add("is-open");

    let msg = "Delete term?";
    let confirmLabel = "Delete";
    let extraHtml = "";
    if (effMode === "sense") {
      const activeP = getActivePage();
      const isParentSense = activeP && activeP.owner === "parent";
      msg = isParentSense
        ? 'Delete parent sense from "' + (activeP.owner_term || "parent") + '"?'
        : "Delete active sense?";
      confirmLabel = "Delete sense";
      if (state.id > 0) {
        extraHtml = '<button type="button" class="pcd-del-secondary" data-pc-action="confirm-delete-whole-term">Delete whole term instead</button>';
      }
    } else if (effMode === "parent-tag") {
      const pName = (state.parent_data && state.parent_data.text) || "parent";
      msg = 'Remove tag "' + (extraTag || "") + '" from "' + pName + '"?';
      confirmLabel = "Remove";
    } else {
      msg = 'Delete "' + state.text + '"?';
      confirmLabel = "Delete";
    }

    portal.innerHTML =
      '<div class="pcd-delete-popover is-open" role="alertdialog" aria-label="Confirm delete">' +
        '<div class="pcd-delete-msg">' + escHtml(msg) + '</div>' +
        '<div class="pcd-delete-actions">' +
          '<button type="button" class="pcd-del-cancel" data-pc-action="cancel-popover">Cancel</button>' +
          '<button type="button" class="pcd-del-confirm" data-pc-action="confirm-delete-action">' + escHtml(confirmLabel) + '</button>' +
        '</div>' +
        extraHtml +
      '</div>';
    portal.style.display = "block";
    const pop = portal.querySelector(".pcd-delete-popover");
    positionPopoverNear(pop, anchorBtn || dBtn);
  }

  function handlePopoverPortalClick(e) {
    const btn = e.target && e.target.closest ? e.target.closest("[data-pc-action]") : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const action = btn.getAttribute("data-pc-action");
    if (action === "cancel-popover") {
      closePopovers();
    } else if (action === "confirm-delete-action") {
      const mode = state.deleteConfirmMode;
      const pTag = state.pendingParentTagRemove;
      closePopovers();
      if (mode === "sense") {
        deleteActiveSense();
      } else if (mode === "parent-tag" && pTag) {
        removeInheritedParentTag(pTag);
      } else {
        deleteWholeTerm();
      }
    } else if (action === "confirm-delete-whole-term") {
      closePopovers();
      deleteWholeTerm();
    } else if (action === "open-layout-subview") {
      state.morePopoverView = "layout";
      renderMorePopover();
    } else if (action === "back-more-main") {
      state.morePopoverView = "main";
      renderMorePopover();
    } else if (action === "set-layout-cols") {
      setLayoutMode(btn.getAttribute("data-val") === "1col" ? "1col" : "2col");
      if (state.morePopoverOpen) {
        state.morePopoverView = "layout";
        renderMorePopover();
      }
    } else if (action === "set-panel-style") {
      setPanelStyle(btn.getAttribute("data-val") === "docked" ? "docked" : "cards", { toast: true });
    } else if (action === "set-tooltip-mode") {
      setTooltipMode(btn.getAttribute("data-val") || "rich");
    } else if (action === "toggle-layout") {
      closePopovers();
      setLayoutMode(getPreferredLayoutForContext() === "2col" ? "1col" : "2col");
    } else if (action === "regen-sense") {
      closePopovers();
      regenerateActiveSense();
    } else if (action === "start-edit-title") {
      closePopovers();
      state.activeTab = "meaning";
      state.editingTitle = true;
      state.showingIpaInline = false;
      state.showingParentHeader = false;
      syncBodyModeClasses();
      syncShellClasses();
      renderTopChrome();
      if (!effectiveTwoCol && shellEl) {
        const body = shellEl.querySelector(".pcd-body");
        if (body) body.scrollTop = 0;
      }
      const root = getActiveTermBarRoot();
      const inp = root ? root.querySelector(".pcd-term-edit-input") : null;
      if (inp) { inp.focus(); inp.select(); }
    } else if (action === "move-sense-parent") {
      closePopovers();
      moveActiveSenseToParent();
    } else if (action === "open-ai-settings") {
      closePopovers();
      openAiSettings();
    }
  }

  function buildInCardSettingsHtml() {
    return (
      '<div class="pcd-settings-subview" aria-hidden="true">' +
        '<div class="pcd-subview-hdr">' +
          '<button type="button" class="pcd-circle-btn is-ghost" data-pcd-ai-act="close-settings" title="Back" aria-label="Back">' + ICONS.arrowBack + '</button>' +
          '<span class="pcd-subview-title">AI &amp; Audio Settings</span>' +
          '<button type="button" class="pcd-circle-btn is-contrast" data-pcd-ai-act="save-settings" title="Save settings" aria-label="Save settings">' + ICONS.check + '</button>' +
        '</div>' +
        '<div class="pcd-settings-body">' +
          '<div class="pcd-rm-group">' +
            '<div class="pcd-rm-label">AI Provider</div>' +
            '<div class="pcd-rm-subcard">' +
              '<div class="pcd-rm-row">' +
                '<div class="pcd-rm-row-top">' +
                  '<span class="pcd-rm-field-title">Gemini API Key</span>' +
                  '<a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" class="pcd-rm-link">Get free key ↗</a>' +
                '</div>' +
                '<div class="pcd-key-wrap">' +
                  '<input type="password" class="pcd-rm-input" data-pcd-ai-f="gemini_api_key" placeholder="AIzaSy..." autocomplete="off" spellcheck="false">' +
                  '<button type="button" class="pcd-eye-btn" data-pcd-ai-act="toggle-key-vis" data-target="gemini_api_key" aria-label="Show key">' + ICONS.eye + '</button>' +
                '</div>' +
              '</div>' +
              '<div class="pcd-rm-row">' +
                '<span class="pcd-rm-field-title">Gemini Model</span>' +
                '<select class="pcd-rm-select" data-pcd-ai-f="model_select">' +
                  '<option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Default)</option>' +
                  '<option value="gemini-2.5-flash">gemini-2.5-flash</option>' +
                  '<option value="gemini-2.0-flash">gemini-2.0-flash</option>' +
                  '<option value="custom">Custom Model...</option>' +
                '</select>' +
                '<input type="text" class="pcd-rm-input" data-pcd-ai-f="custom_model" placeholder="e.g. gemini-2.5-pro" style="display:none;margin-top:4px;">' +
              '</div>' +
              '<div class="pcd-rm-row">' +
                '<span class="pcd-rm-field-title">Translation language (<span data-pcd-ai-role="study-lang">Language</span>)</span>' +
                '<select class="pcd-rm-select" data-pcd-ai-f="translation_language">' +
                  '<option value="Spanish">Spanish</option><option value="English">English</option><option value="French">French</option>' +
                  '<option value="Portuguese">Portuguese</option><option value="German">German</option><option value="Italian">Italian</option>' +
                  '<option value="Japanese">Japanese</option><option value="Chinese">Chinese</option><option value="Korean">Korean</option>' +
                  '<option value="Russian">Russian</option><option value="Arabic">Arabic</option><option value="custom">Custom language...</option>' +
                '</select>' +
                '<input type="text" class="pcd-rm-input" data-pcd-ai-f="custom_translation_language" placeholder="e.g. Dutch, Polish" style="display:none;margin-top:4px;">' +
              '</div>' +
              '<button type="button" class="pcd-rm-nav-btn" data-pcd-ai-act="open-prompt">' +
                '<span class="pcd-rm-field-title">System Prompt</span>' +
                '<span class="pcd-rm-nav-right"><span data-pcd-ai-role="prompt-status">Default</span>' + ICONS.chevronRight + '</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="pcd-rm-group">' +
            '<div class="pcd-rm-label">Audio &amp; TTS · <span data-pcd-ai-role="study-lang-2">Language</span></div>' +
            '<div class="pcd-rm-subcard">' +
              '<label class="pcd-rm-row is-inline">' +
                '<span class="pcd-rm-field-title">Auto-play on word open</span>' +
                '<span class="pcd-rm-switch"><input type="checkbox" data-pcd-ai-f="audio_autoplay"><span class="pcd-rm-slider"></span></span>' +
              '</label>' +
              '<div class="pcd-rm-row">' +
                '<span class="pcd-rm-field-title">TTS Provider</span>' +
                '<select class="pcd-rm-select" data-pcd-ai-f="audio_provider">' +
                  '<option value="edge-tts">Edge Neural TTS (Free)</option>' +
                  '<option value="elevenlabs">ElevenLabs (API Key)</option>' +
                '</select>' +
              '</div>' +
              '<div class="pcd-rm-row" data-pcd-ai-role="elevenlabs-row" style="display:none;">' +
                '<span class="pcd-rm-field-title">ElevenLabs API Key</span>' +
                '<div class="pcd-key-wrap">' +
                  '<input type="password" class="pcd-rm-input" data-pcd-ai-f="elevenlabs_api_key" placeholder="sk_..." autocomplete="off" spellcheck="false">' +
                  '<button type="button" class="pcd-eye-btn" data-pcd-ai-act="toggle-key-vis" data-target="elevenlabs_api_key" aria-label="Show key">' + ICONS.eye + '</button>' +
                '</div>' +
              '</div>' +
              '<div class="pcd-rm-row">' +
                '<span class="pcd-rm-field-title">Playback Speed</span>' +
                '<select class="pcd-rm-select" data-pcd-ai-f="audio_rate">' +
                  '<option value="-15%">Very Slow (-15%)</option>' +
                  '<option value="-10%">Slightly Slow (-10%)</option>' +
                  '<option value="0%">Normal (0%)</option>' +
                  '<option value="+10%">Fast (+10%)</option>' +
                '</select>' +
              '</div>' +
              '<div class="pcd-rm-row">' +
                '<span class="pcd-rm-field-title">TTS Voice (<span data-pcd-ai-role="study-lang-3">Language</span>)</span>' +
                '<input type="text" class="pcd-rm-input" data-pcd-ai-f="audio_voice" placeholder="e.g. en-US-GuyNeural">' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="pcd-rm-group">' +
            '<div class="pcd-rm-label">Storage &amp; Cache</div>' +
            '<div class="pcd-rm-subcard">' +
              '<div class="pcd-rm-row is-inline">' +
                '<div><div class="pcd-rm-field-title">Audio Cache</div><div class="pcd-cache-stats" data-pcd-ai-role="audio-stats">0 audios · 0 B</div></div>' +
                '<div class="pcd-cache-actions" data-pcd-cache-group="audio">' +
                  '<button type="button" class="pc-mini-btn is-danger pcd-cache-trigger" data-pcd-ai-act="ask-clear-cache" data-cache="audio">Clear</button>' +
                  '<span class="pcd-cache-confirm">' +
                    '<button type="button" class="pc-mini-btn" data-pcd-ai-act="cancel-clear-cache" data-cache="audio">Cancel</button>' +
                    '<button type="button" class="pc-mini-btn is-danger" data-pcd-ai-act="confirm-clear-cache" data-cache="audio">Confirm</button>' +
                  '</span>' +
                '</div>' +
              '</div>' +
              '<div class="pcd-rm-row is-inline">' +
                '<div><div class="pcd-rm-field-title">Definitions Cache</div><div class="pcd-cache-stats" data-pcd-ai-role="def-stats">0 definitions · 0 B</div></div>' +
                '<div class="pcd-cache-actions" data-pcd-cache-group="defs">' +
                  '<button type="button" class="pc-mini-btn is-danger pcd-cache-trigger" data-pcd-ai-act="ask-clear-cache" data-cache="defs">Clear</button>' +
                  '<span class="pcd-cache-confirm">' +
                    '<button type="button" class="pc-mini-btn" data-pcd-ai-act="cancel-clear-cache" data-cache="defs">Cancel</button>' +
                    '<button type="button" class="pc-mini-btn is-danger" data-pcd-ai-act="confirm-clear-cache" data-cache="defs">Confirm</button>' +
                  '</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="pcd-prompt-subview" aria-hidden="true">' +
        '<div class="pcd-subview-hdr">' +
          '<button type="button" class="pcd-circle-btn is-ghost" data-pcd-ai-act="close-prompt" title="Back" aria-label="Back">' + ICONS.arrowBack + '</button>' +
          '<span class="pcd-subview-title">System Prompt</span>' +
          '<div class="pcd-subview-hdr-actions">' +
            '<button type="button" class="pc-mini-btn" data-pcd-ai-act="reset-prompt">' + ICONS.reset + ' Reset</button>' +
            '<button type="button" class="pcd-circle-btn is-contrast" data-pcd-ai-act="apply-prompt" title="Apply prompt" aria-label="Apply prompt">' + ICONS.check + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="pcd-prompt-body">' +
          '<textarea class="pcd-prompt-textarea" data-pcd-ai-f="system_prompt" spellcheck="false"></textarea>' +
        '</div>' +
      '</div>'
    );
  }

  function ensureShellBuilt() {
    const host = ensureHostEl();
    if (!host) return null;
    if (shellEl && shellEl.isConnected && shellEl.parentNode === host) return shellEl;

    host.innerHTML =
      '<div class="pcd-shell is-docked is-empty" data-active-tab="meaning">' +
        '<div class="pcd-empty-view" aria-hidden="true"></div>' +

        '<div class="pcd-bulk-view">' +
          '<div class="pcd-bulk-hdr" data-pc-drag-handle="1">' +
            '<div class="pcd-bulk-left"><span class="pc-drag-grip">' + ICONS.grip + '</span><span class="pcd-bulk-title">Bulk Edit Terms</span></div>' +
            '<button type="button" class="pcd-circle-btn is-ghost" data-pc-action="close-bulk-edit" title="Close">' + ICONS.close + '</button>' +
          '</div>' +
        '</div>' +

        '<div class="pcd-top-chrome" data-pc-drag-handle="1">' +
          '<div class="pcd-term-bar">' +
            '<div class="pcd-term-bar-left">' +
              '<button type="button" class="pcd-back-child-btn is-hidden" data-pc-action="back-to-child" aria-label="Return to previous term"></button>' +
              '<button type="button" class="pcd-title-btn" data-pc-action="toggle-title-mode" title="Term"></button>' +
              '<input type="text" class="pcd-term-edit-input" data-pc-role="title-edit" style="display:none;" autocomplete="off" aria-label="Edit term text">' +
              '<button type="button" class="pcd-circle-btn is-sm pcd-audio-btn" data-pc-action="play-term-tts" title="Listen (A)" aria-label="Listen">' + ICONS.speaker + '</button>' +
            '</div>' +
            '<button type="button" class="pcd-sense-pill is-hidden" data-pc-action="next-sense" title="Next sense"></button>' +
          '</div>' +
          '<div class="pcd-header">' +
            '<div class="pcd-nav-circles" role="tablist" aria-label="Dictionary views">' +
              '<button type="button" class="pcd-circle-btn pcd-nav-circle is-active" data-pc-action="switch-tab" data-tab="meaning" role="tab" aria-selected="true" title="Meaning" aria-label="Meaning">' + ICONS.bookCard + '</button>' +
              '<button type="button" class="pcd-circle-btn pcd-nav-circle" data-pc-action="switch-tab" data-tab="images" role="tab" aria-selected="false" title="Images" aria-label="Images">' + ICONS.image + '<span class="pcd-nav-dot"></span></button>' +
              '<button type="button" class="pcd-circle-btn pcd-nav-circle" data-pc-action="switch-tab" data-tab="sentences" role="tab" aria-selected="false" title="Sentences" aria-label="Sentences">' + ICONS.sentencesBubble + '<span class="pcd-nav-badge is-hidden"></span></button>' +
              '<button type="button" class="pcd-circle-btn pcd-nav-circle" data-pc-action="switch-tab" data-tab="dicts" role="tab" aria-selected="false" title="External Dictionaries" aria-label="External Dictionaries">' + ICONS.globe + '</button>' +
            '</div>' +
            '<div class="pcd-header-right">' +
              '<button type="button" class="pcd-circle-btn is-ghost pcd-more-btn" data-pc-action="toggle-more-popover" title="More options" aria-label="More options">' + ICONS.more + '</button>' +
              '<button type="button" class="pcd-circle-btn is-danger is-sm pcd-delete-btn" data-pc-action="toggle-delete-popover" title="Delete" aria-label="Delete">' + ICONS.trash + '</button>' +
              '<button type="button" class="pcd-circle-btn is-ghost pcd-close-btn" data-pc-action="close-floating" title="Close (Esc)" aria-label="Close">' + ICONS.close + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="pcd-content-wrap">' +
          '<div class="pcd-body">' +
            '<div class="pcd-left-pane">' +
              '<div class="pcd-single-term-row">' +
                '<div class="pcd-term-bar-left">' +
                  '<button type="button" class="pcd-back-child-btn is-hidden" data-pc-action="back-to-child" aria-label="Return to previous term"></button>' +
                  '<button type="button" class="pcd-title-btn" data-pc-action="toggle-title-mode" title="Term"></button>' +
                  '<input type="text" class="pcd-term-edit-input" data-pc-role="title-edit" style="display:none;" autocomplete="off" aria-label="Edit term text">' +
                  '<button type="button" class="pcd-circle-btn is-sm pcd-audio-btn" data-pc-action="play-term-tts" title="Listen (A)" aria-label="Listen">' + ICONS.speaker + '</button>' +
                '</div>' +
                '<button type="button" class="pcd-sense-pill is-hidden" data-pc-action="next-sense" title="Next sense"></button>' +
              '</div>' +
              '<div class="pcd-editor-slot">' +
                '<div class="pcd-inline-meta-slot"></div>' +
                '<div class="pcd-editor-card-slot"></div>' +
              '</div>' +
              '<div class="pcd-meta-slot"></div>' +
            '</div>' +
            '<div class="pcd-right-pane">' +
              '<div class="pcd-pane-section pcd-dict-slot" data-pane="meaning"></div>' +
              '<div class="pcd-pane-section pcd-images-view" data-pane="images"></div>' +
              '<div class="pcd-pane-section pcd-sentences-view" data-pane="sentences"></div>' +
              '<div class="pcd-pane-section pcd-dicts-view" data-pane="dicts">' +
                '<div class="pcd-ext-dict-bar"></div>' +
                '<div class="pcd-dicts-iframe-slot"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="pcd-capsule-dock"></div>' +
        '</div>' +

        buildInCardSettingsHtml() +

        '<div class="pc-resize-h is-e" data-pc-resize="e"></div>' +
        '<div class="pc-resize-h is-w" data-pc-resize="w"></div>' +
        '<div class="pc-resize-h is-s" data-pc-resize="s"></div>' +
        '<div class="pc-resize-h is-se" data-pc-resize="se"></div>' +
        '<div class="pc-resize-h is-sw" data-pc-resize="sw"></div>' +
      '</div>';

    shellEl = host.querySelector(".pcd-shell");
    attachHostResizeObservers();
    return shellEl;
  }

  function attachHostResizeObservers() {
    if (typeof ResizeObserver === "undefined") return;
    const host = ensureHostEl();
    if (host && !hostResizeObserver) {
      hostResizeObserver = new ResizeObserver(function () {
        if (!isPcActive()) return;
        const changed = recomputeEffectiveTwoCol();
        if (changed && shellEl) {
          if (state.open && !state.bulkEditActive) {
            renderInspector();
          } else {
            syncShellClasses();
            renderTopChrome();
            renderStatusCapsule();
          }
        }
        if (state.activeTab === "dicts") {
          syncExternalDictOverlayRect();
        }
        requestAnimationFrame(refreshAllScrollFades);
      });
      hostResizeObserver.observe(host);
    }
    const dictSlot = shellEl ? shellEl.querySelector(".pcd-dicts-iframe-slot") : null;
    if (dictSlot && dictSlot !== observedDictSlot) {
      if (dictSlotResizeObserver) dictSlotResizeObserver.disconnect();
      observedDictSlot = dictSlot;
      dictSlotResizeObserver = new ResizeObserver(function () {
        if (state.activeTab === "dicts") syncExternalDictOverlayRect();
      });
      dictSlotResizeObserver.observe(dictSlot);
    }
  }

  function syncShellClasses() {
    const s = ensureShellBuilt();
    if (!s) return;
    const isFloat = isEffectiveFloating();
    const isEmpty = !state.open && !state.bulkEditActive;
    s.classList.toggle("is-floating", isFloat);
    s.classList.toggle("is-docked", !isFloat);
    s.classList.toggle("is-empty", isEmpty);
    s.classList.toggle("is-bulk", Boolean(state.bulkEditActive));
    s.classList.toggle("is-two-col", Boolean(effectiveTwoCol));
    s.classList.toggle("is-dirty", state.dirtyFields.size > 0);
    s.classList.toggle("has-subview-open", Boolean(state.aiSettingsOpen || state.promptEditorOpen));
    s.classList.toggle("has-prompt-subview-open", Boolean(state.promptEditorOpen));
    s.setAttribute("data-active-tab", state.activeTab || "meaning");
  }

  function updateSaveButtonUI() {
    if (!shellEl) return;
    shellEl.classList.toggle("is-dirty", state.dirtyFields.size > 0);
  }

  function syncTermBarContainer(root) {
    if (!root) return;
    const titleBtn = root.querySelector(".pcd-title-btn");
    const titleInput = root.querySelector(".pcd-term-edit-input");
    const backChildBtn = root.querySelector(".pcd-back-child-btn");
    const sensePill = root.querySelector(".pcd-sense-pill");
    const effParents = getEffectiveParents();

    if (backChildBtn) {
      if (parentBackStack.length > 0 && !state.editingTitle) {
        const prev = parentBackStack[parentBackStack.length - 1];
        const prevLabel = cleanZws(prev && prev.text ? prev.text : "");
        const labelText = prevLabel ? ("Return to " + prevLabel) : "Return to previous term";
        backChildBtn.classList.remove("is-hidden");
        backChildBtn.innerHTML = ICONS.arrowBack;
        backChildBtn.title = labelText;
        backChildBtn.setAttribute("aria-label", labelText);
      } else {
        backChildBtn.classList.add("is-hidden");
        backChildBtn.innerHTML = "";
      }
    }

    if (titleBtn && titleInput) {
      if (state.editingTitle) {
        titleBtn.style.display = "none";
        titleInput.style.display = "block";
        if (document.activeElement !== titleInput) {
          titleInput.value = state.text || "";
        }
      } else {
        titleInput.style.display = "none";
        titleBtn.style.display = "";
        if (state.showingParentHeader && effParents.length > 0) {
          const pText = effParents[state.showingParentIdx % effParents.length];
          titleBtn.textContent = pText;
          titleBtn.classList.add("is-showing-parent", "has-parent");
          titleBtn.classList.remove("is-showing-ipa");
          titleBtn.title = "Parent term (click to return)";
        } else {
          titleBtn.textContent = state.text || "";
          titleBtn.classList.remove("is-showing-ipa", "is-showing-parent");
          titleBtn.classList.toggle("has-parent", effParents.length > 0);
          titleBtn.title = effParents.length > 0 ? "Click to toggle parent term" : (state.text || "");
        }
      }
    }

    if (sensePill) {
      const showPill = !effectiveTwoCol && state.pages.length > 1;
      sensePill.classList.toggle("is-hidden", !showPill);
      if (showPill) {
        const cur = Math.max(0, Math.min(state.pages.length - 1, state.activePageIdx));
        sensePill.textContent = (cur + 1) + "/" + state.pages.length;
      }
    }
  }

  function renderTopChrome() {
    const s = ensureShellBuilt();
    if (!s) return;

    syncTermBarContainer(s.querySelector(".pcd-top-chrome .pcd-term-bar"));
    syncTermBarContainer(s.querySelector(".pcd-single-term-row"));

    // 4 circular nav tabs
    const page = getActivePage();
    const hasImg = Boolean((page && page.image_url) || state.image_url);
    s.querySelectorAll(".pcd-nav-circle").forEach(function (btn) {
      const tab = btn.getAttribute("data-tab");
      const active = tab === state.activeTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      if (tab === "images") {
        btn.classList.toggle("has-dot", hasImg);
      } else if (tab === "sentences") {
        const badge = btn.querySelector(".pcd-nav-badge");
        if (badge) {
          badge.classList.toggle("is-hidden", !(state.sentencesCount > 0));
          badge.textContent = state.sentencesCount > 99 ? "99+" : String(state.sentencesCount);
        }
      }
    });

    // Delete button visibility
    const delBtn = s.querySelector(".pcd-delete-btn");
    if (delBtn) {
      const canDel = state.pages.length >= 2 || (state.id && state.id > 0);
      delBtn.classList.toggle("is-hidden", !canDel);
      delBtn.title = state.pages.length >= 2 ? "Delete active sense / term" : "Delete term";
    }

    // Close button (fullscreen popup or standalone Terms modal)
    const closeBtn = s.querySelector(".pcd-close-btn");
    if (closeBtn) {
      closeBtn.classList.toggle("is-hidden", !(isEffectiveFloating() || isStandaloneModalMode()));
    }
  }

  function renderInlineParentDropdownHtml() {
    const resHtml = state.parentSearchResults.map(function (item) {
      return '<button type="button" class="pc-search-item" data-pc-action="pick-inline-parent" data-val="' + escHtml(item.text) + '">' +
        '<span class="pc-search-term">' + escHtml(item.text) + '</span>' +
        (item.translation ? '<span class="pc-search-tr">' + escHtml(item.translation) + '</span>' : '') +
      '</button>';
    }).join("");
    const linkRowHtml = state.inlineParentDraft.length === 1
      ? '<label class="pcd-link-status-row pcd-inline-link-row">' +
          '<input type="checkbox" data-pc-action="toggle-sync-status"' + (state.sync_status ? " checked" : "") + '>' +
          '<span>Link status with parent</span>' +
        '</label>'
      : "";
    const isEmpty = !resHtml && !linkRowHtml;
    return '<div class="pcd-inline-dropdown' + (isEmpty ? " is-empty" : "") + '">' +
      '<div class="pcd-inline-search-results">' + resHtml + '</div>' +
      linkRowHtml +
    '</div>';
  }

  function renderDraftParentChipsHtml() {
    return state.inlineParentDraft.map(function (p) {
      return '<span class="pcd-inline-parent-chip">' +
        '<button type="button" class="pcd-inline-chip-link" data-pc-action="open-parent-term" data-val="' + escHtml(p) + '" title="Open parent term: ' + escHtml(p) + '">' + escHtml(p) + '</button>' +
        '<button type="button" class="pcd-inline-chip-rm" data-pc-action="rm-draft-parent" data-val="' + escHtml(p) + '" title="Remove parent" aria-label="Remove ' + escHtml(p) + '">×</button>' +
      '</span>';
    }).join("");
  }

  function renderInlineMetaSlot() {
    const s = ensureShellBuilt();
    if (!s) return;
    const slot = s.querySelector(".pcd-inline-meta-slot");
    if (!slot) return;

    const activeEl = document.activeElement;
    if (state.editingInlineField && activeEl && slot.contains(activeEl) && activeEl.tagName === "INPUT") {
      return;
    }

    const effParents = getEffectiveParents();
    const parentCount = effParents.length;
    const parentLabel = parentCount === 1
      ? effParents[0]
      : (parentCount > 1 ? effParents.join(", ") : "Parent");

    const effRom = getEffectiveIpa();
    const cleanRom = effRom ? effRom.replace(/^\/|\/$/g, "") : "";
    const pronLabel = cleanRom ? ("/" + cleanRom + "/") : "IPA";

    if (state.editingInlineField === "parent") {
      const placeholder = state.inlineParentDraft.length > 0 ? "Add another..." : "Parent / lemma...";
      slot.innerHTML =
        '<div class="pcd-inline-meta-row is-expanding-parent">' +
          '<div class="pcd-inline-pill-wrap is-parent-wrap is-expanded">' +
            '<div class="pcd-inline-expanded-bar is-parent-bar">' +
              ICONS.branchSm +
              '<div class="pcd-inline-chips-track">' +
                renderDraftParentChipsHtml() +
                '<input type="text" class="pcd-inline-edit-input" data-pc-role="inline-parent-input" value="" placeholder="' + escHtml(placeholder) + '" autocomplete="off" aria-label="Add parent or lemma">' +
              '</div>' +
              '<button type="button" class="pcd-inline-confirm-btn" data-pc-action="confirm-inline-parent" title="Confirm parents (Enter)" aria-label="Confirm parents">' + ICONS.check + '</button>' +
            '</div>' +
            renderInlineParentDropdownHtml() +
          '</div>' +
        '</div>';
      bindHorizontalChipWheel(slot);
      return;
    }

    if (state.editingInlineField === "pron") {
      const rVal = state._inlinePronInitial || "";
      slot.innerHTML =
        '<div class="pcd-inline-meta-row is-expanding-pron">' +
          '<div class="pcd-inline-pill-wrap is-pron-wrap is-expanded">' +
            '<div class="pcd-inline-expanded-bar is-pron-bar">' +
              ICONS.waveSm +
              '<input type="text" class="pcd-inline-edit-input" data-pc-role="inline-pron-input" value="' + escHtml(rVal) + '" placeholder="IPA / Pronunciation" autocomplete="off" aria-label="Pronunciation or IPA">' +
              '<button type="button" class="pcd-inline-clear-btn' + (rVal ? "" : " is-hidden") + '" data-pc-action="clear-inline-pron" title="Clear pronunciation" aria-label="Clear pronunciation">×</button>' +
              '<button type="button" class="pcd-inline-confirm-btn" data-pc-action="confirm-inline-pron" title="Confirm pronunciation (Enter)" aria-label="Confirm pronunciation">' + ICONS.check + '</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      return;
    }

    const parentSlotHtml =
      '<div class="pcd-inline-pill-wrap is-parent-wrap">' +
        '<button type="button" class="pcd-inline-pill is-parent-pill' + (parentCount > 0 ? " is-filled" : "") + '" data-pc-action="start-inline-parent" title="' + escHtml(parentCount > 0 ? ("Parent: " + effParents.join(", ") + " (click to edit)") : "Click to add Parent / Lemma") + '">' +
          ICONS.branchSm +
          '<span class="pcd-inline-pill-text">' + escHtml(parentLabel) + '</span>' +
          (parentCount > 0 ? '<span class="pcd-meta-dot"></span>' : '') +
        '</button>' +
      '</div>';

    const pronSlotHtml =
      '<div class="pcd-inline-pill-wrap is-pron-wrap">' +
        '<button type="button" class="pcd-inline-pill is-pron-pill' + (cleanRom ? " is-filled" : "") + '" data-pc-action="start-inline-pron" title="' + escHtml(cleanRom ? ("Pronunciation: /" + cleanRom + "/ (click to edit)") : "Click to add Pronunciation / IPA") + '">' +
          ICONS.waveSm +
          '<span class="pcd-inline-pill-text">' + escHtml(pronLabel) + '</span>' +
          (cleanRom ? '<span class="pcd-meta-dot"></span>' : '') +
        '</button>' +
      '</div>';

    slot.innerHTML = '<div class="pcd-inline-meta-row">' + parentSlotHtml + pronSlotHtml + '</div>';
  }

  function addDraftParentToken(rawVal) {
    const selfKey = normKey(state.text);
    const seen = new Set(state.inlineParentDraft.map(normKey));
    let added = false;
    String(rawVal || "").split(/[,;]+/).forEach(function (tok) {
      const clean = cleanZws(tok);
      const k = normKey(clean);
      if (!clean || k === selfKey || seen.has(k)) return;
      seen.add(k);
      state.inlineParentDraft.push(clean);
      added = true;
    });
    return added;
  }

  function removeDraftParentToken(val) {
    const k = normKey(val);
    state.inlineParentDraft = state.inlineParentDraft.filter(function (p) { return normKey(p) !== k; });
  }

  function refreshInlineParentChipsUi() {
    if (!shellEl || state.editingInlineField !== "parent") return;
    const track = shellEl.querySelector(".pcd-inline-chips-track");
    const inp = shellEl.querySelector('[data-pc-role="inline-parent-input"]');
    if (!track || !inp) return;
    track.querySelectorAll(".pcd-inline-parent-chip").forEach(function (c) { c.remove(); });
    if (state.inlineParentDraft.length > 0) {
      inp.insertAdjacentHTML("beforebegin", renderDraftParentChipsHtml());
    }
    inp.placeholder = state.inlineParentDraft.length > 0 ? "Add another..." : "Parent / lemma...";
    track.scrollLeft = track.scrollWidth;

    const wrap = shellEl.querySelector(".pcd-inline-pill-wrap.is-parent-wrap");
    if (wrap) {
      const oldDrop = wrap.querySelector(".pcd-inline-dropdown");
      if (oldDrop) oldDrop.outerHTML = renderInlineParentDropdownHtml();
    }
    bindHorizontalChipWheel(track.parentNode || shellEl);
  }

  function startInlineParentEdit() {
    if (state.editingInlineField === "pron") {
      const curInp = shellEl ? shellEl.querySelector('[data-pc-role="inline-pron-input"]') : null;
      commitInlinePron(curInp ? curInp.value : state._inlinePronInitial);
    }
    const effParents = getEffectiveParents();
    state.editingInlineField = "parent";
    state.inlineParentDraft = effParents.slice();
    state._inlineParentInitial = effParents.map(normKey).join("|");
    state.parentSearchResults = [];
    renderInlineMetaSlot();
    const inp = shellEl ? shellEl.querySelector('[data-pc-role="inline-parent-input"]') : null;
    if (inp) {
      inp.focus();
      const track = shellEl ? shellEl.querySelector(".pcd-inline-chips-track") : null;
      if (track) track.scrollLeft = track.scrollWidth;
    }
  }

  function startInlinePronEdit() {
    if (state.editingInlineField === "parent") {
      commitInlineParentDraft();
    }
    const rawIpa = getEffectiveIpa().replace(/^\/|\/$/g, "");
    state.editingInlineField = "pron";
    state._inlinePronInitial = rawIpa;
    state._inlinePronPrevRom = state.romanization;
    state._inlinePronPrevDismissed = state.ipaDismissed;
    state._inlinePronWasDirty = state.dirtyFields.has("romanization");
    renderInlineMetaSlot();
    const inp = shellEl ? shellEl.querySelector('[data-pc-role="inline-pron-input"]') : null;
    if (inp) {
      inp.focus();
      try { inp.select(); } catch (e) {}
    }
  }

  function cancelInlineMetaEdit() {
    if (!state.editingInlineField) return;
    if (state.editingInlineField === "pron") {
      state.romanization = state._inlinePronPrevRom;
      state.ipaDismissed = state._inlinePronPrevDismissed;
      if (!state._inlinePronWasDirty) {
        state.dirtyFields.delete("romanization");
        updateSaveButtonUI();
      }
    }
    state.editingInlineField = null;
    state.inlineParentDraft = [];
    state.parentSearchResults = [];
    renderInlineMetaSlot();
  }

  function commitInlineParentDraft(opts) {
    if (state._committingInline) return;
    state._committingInline = true;
    try {
      const inp = shellEl ? shellEl.querySelector('[data-pc-role="inline-parent-input"]') : null;
      if (inp && cleanZws(inp.value)) {
        addDraftParentToken(inp.value);
      }
      const parsed = state.inlineParentDraft.slice();
      const force = Boolean(opts && opts.force);
      const prevKey = state._inlineParentInitial || "";
      const nextKey = parsed.map(normKey).join("|");

      state.editingInlineField = null;
      state.inlineParentDraft = [];
      state.parentSearchResults = [];

      if (!force && nextKey === prevKey) {
        renderInlineMetaSlot();
        return;
      }

      if (!parsed.length) {
        state.parents = [];
        state.parent_data = null;
        state.sync_status = false;
        state.pendingParent = "";
        state.parentDismissed = true;
        state.pages = state.pages.filter(function (p) { return p.owner !== "parent"; });
        if (state.preLinkSnapshot && state.id === 0) {
          state.status = state.preLinkSnapshot.status;
          if (!state.pages.length) state.pages = state.preLinkSnapshot.pages;
          state.preLinkSnapshot = null;
        }
        state.activePageIdx = Math.max(0, Math.min(Math.max(0, state.pages.length - 1), state.activePageIdx));
        markDirty("parents");
        markDirty("sync_status");
        renderInspector();
        return;
      }

      if (parsed.length === 1) {
        const pText = parsed[0];
        if (state.parents.length === 0 && !state.preLinkSnapshot && state.id === 0) {
          state.preLinkSnapshot = {
            status: state.status,
            sync_status: state.sync_status,
            pages: state.pages.slice()
          };
        }
        const parentChanged = state.parents.length !== 1 || normKey(state.parents[0]) !== normKey(pText);
        if (parentChanged) {
          state.parent_data = null;
          state.pages = state.pages.filter(function (p) { return p.owner !== "parent"; });
        }
        state.parents = [pText];
        state.pendingParent = "";
        state.parentDismissed = false;
        state.sync_status = true;
        markDirty("parents");
        markDirty("sync_status");
        renderInlineMetaSlot();
        renderMetaSlot();
        renderTopChrome();

        const mySeq = state.seq;
        Coord.fetchTermLookup({ langId: state.lang_id, text: pText })
          .then(function (pData) {
            if (mySeq !== state.seq) return null;
            if (pData && pData.id > 0) {
              state.parent_data = {
                id: pData.id,
                text: pData.text,
                status: pData.status,
                translation: pData.translation,
                romanization: pData.romanization,
                tags: pData.tags || [],
                image: pData.image || "",
                image_url: pData.image_url || ""
              };
              if (!state.statusUserChanged && state.status === 0 && pData.status > 0) {
                state.status = Number(pData.status);
              }
            }
            return Coord.fetchSensesCoordinated(state.text, state.sentence, state.lang_id, {
              parentTerm: pText,
              childLegacyImage: state.image,
              parentLegacyImage: (state.parent_data && state.parent_data.image) || ""
            });
          })
          .then(function (sRes) {
            if (!sRes || mySeq !== state.seq) return;
            if (sRes.senses && sRes.senses.length > 0) {
              state.pages = sRes.senses;
              state.activePageIdx = Math.max(0, Math.min(state.pages.length - 1, sRes.match_index || 0));
            }
            renderInspector();
          })
          .catch(function () {});
      } else {
        state.parents = parsed;
        state.parent_data = null;
        state.sync_status = false;
        state.pendingParent = "";
        state.parentDismissed = false;
        state.pages = state.pages.filter(function (p) { return p.owner !== "parent"; });
        state.activePageIdx = Math.max(0, Math.min(Math.max(0, state.pages.length - 1), state.activePageIdx));
        markDirty("parents");
        markDirty("sync_status");
        renderInspector();
      }
    } finally {
      state._committingInline = false;
    }
  }

  function commitInlinePron(rawVal) {
    if (state._committingInline) return;
    state._committingInline = true;
    try {
      const cleaned = cleanZws(rawVal || "").replace(/^\/|\/$/g, "");
      const initial = cleanZws(state._inlinePronInitial || "").replace(/^\/|\/$/g, "");
      state.editingInlineField = null;
      if (cleaned !== initial) {
        state.romanization = cleaned;
        state.ipaDismissed = !cleaned;
        if (!cleaned) state.pendingIpa = "";
        markDirty("romanization");
      }
      renderInlineMetaSlot();
    } finally {
      state._committingInline = false;
    }
  }

  function renderEditorSlot() {
    const s = ensureShellBuilt();
    if (!s) return;
    const slot = s.querySelector(".pcd-editor-card-slot");
    if (!slot) return;

    const page = getActivePage();
    const ai = page && page.ai ? page.ai : null;
    const isLoading = Boolean(state.loadingSenses || (page && page.loading));
    const transVal = page ? (page.translation || "") : (state.legacyTranslation || "");
    const imgUrl = (page && page.image_url) || (!page && state.image_url) || "";

    // Preserve active textarea focus & cursor if user is typing!
    const existingTa = slot.querySelector(".pcd-translation-input");
    const taFocused = existingTa && document.activeElement === existingTa;

    if (taFocused) {
      // Only update the suggestion chips & thumb without destroying the textarea
      let chipsHost = slot.querySelector(".pcd-meanings-section");
      const translations = (ai && Array.isArray(ai.translations)) ? ai.translations.slice(0, 8) : [];
      const chipsHtml = translations.length
        ? '<div class="pcd-meanings-grid">' + translations.map(function (tr) {
            const added = isTokenInTranslation(transVal, tr);
            return '<button type="button" class="pcd-toggle-chip' + (added ? " is-added" : "") + '" data-pc-action="toggle-meaning" data-val="' + escHtml(tr) + '">' +
              '<span>' + escHtml(tr) + '</span><span class="pcd-tc-badge">' + (added ? "✓" : "+") + '</span></button>';
          }).join("") + '</div>'
        : (isLoading ? '<div class="pcd-shimmer-wrap"><div class="pc-skel-line"></div></div>' : '');

      if (chipsHtml) {
        if (!chipsHost) {
          const card = slot.querySelector(".pcd-editor-card");
          if (card) {
            chipsHost = document.createElement("div");
            chipsHost.className = "pcd-meanings-section";
            card.appendChild(chipsHost);
          }
        }
        if (chipsHost) chipsHost.innerHTML = chipsHtml;
      } else if (chipsHost) {
        chipsHost.remove();
      }
      bindHorizontalChipWheel(slot);
      return;
    }

    const translations = (ai && Array.isArray(ai.translations)) ? ai.translations.slice(0, 8) : [];
    const meaningsHtml = translations.length
      ? '<div class="pcd-meanings-section"><div class="pcd-meanings-grid">' +
          translations.map(function (tr) {
            const added = isTokenInTranslation(transVal, tr);
            return '<button type="button" class="pcd-toggle-chip' + (added ? " is-added" : "") + '" data-pc-action="toggle-meaning" data-val="' + escHtml(tr) + '">' +
              '<span>' + escHtml(tr) + '</span><span class="pcd-tc-badge">' + (added ? "✓" : "+") + '</span></button>';
          }).join("") +
        '</div></div>'
      : (isLoading ? '<div class="pcd-meanings-section"><div class="pc-skel-chips"><span class="pc-skel-pill"></span><span class="pc-skel-pill"></span><span class="pc-skel-pill"></span></div></div>' : "");

    const thumbHtml = imgUrl
      ? '<img class="pcd-thumb" src="' + escHtml(imgUrl) + '" data-pc-action="open-lightbox" data-url="' + escHtml(imgUrl) + '" alt="' + escHtml(state.text) + '" title="View image">'
      : "";

    slot.innerHTML =
      '<div class="pcd-subcard pcd-editor-card">' +
        '<div class="pcd-trans-row">' +
          '<textarea id="pcd-trans-textarea" class="pcd-translation-input" rows="2" placeholder="Translation...">' + escHtml(transVal) + '</textarea>' +
          thumbHtml +
        '</div>' +
        meaningsHtml +
      '</div>';

    const ta = slot.querySelector(".pcd-translation-input");
    if (ta) autoResizeTextarea(ta);
    bindHorizontalChipWheel(slot);
  }

  function renderMetaSlot() {
    const s = ensureShellBuilt();
    if (!s) return;
    const slot = s.querySelector(".pcd-meta-slot");
    if (!slot) return;

    // Preserve focus inside active tag drawer input while typing
    const activeEl = document.activeElement;
    if (activeEl && slot.contains(activeEl) && activeEl.tagName === "INPUT") {
      return;
    }

    const parentTags = (state.parent_data && Array.isArray(state.parent_data.tags)) ? state.parent_data.tags : [];
    const ownTags = state.tags.filter(function (t) {
      return !parentTags.some(function (pt) { return normKey(pt) === normKey(t); });
    });

    const inheritedTagHtml = parentTags.map(function (t) {
      return '<span class="pcd-tag-pill is-inherited" title="Inherited from parent"><span>↳ ' + escHtml(t) + '</span><button type="button" class="pcd-tag-rm" data-pc-action="remove-inherited-tag" data-val="' + escHtml(t) + '" aria-label="Remove inherited tag">×</button></span>';
    }).join("");

    const ownTagHtml = ownTags.map(function (t) {
      return '<span class="pcd-tag-pill"><span>' + escHtml(t) + '</span><button type="button" class="pcd-tag-rm" data-pc-action="remove-tag" data-val="' + escHtml(t) + '" aria-label="Remove tag">×</button></span>';
    }).join("");

    const pendingPosHtml = (state.pendingPosTag && !ownTags.some(function (t) { return normKey(t) === normKey(state.pendingPosTag); }) && !parentTags.some(function (t) { return normKey(t) === normKey(state.pendingPosTag); }))
      ? '<span class="pcd-tag-pill is-pending" title="Suggested part of speech"><span>' + escHtml(state.pendingPosTag) + '</span><button type="button" class="pcd-tag-rm" data-pc-action="dismiss-pending-pos" aria-label="Dismiss">×</button></span>'
      : "";

    let drawerHtml = "";
    if (state.openMetaDrawer === "tags") {
      const unused = state.all_tags.filter(function (t) {
        return !state.tags.some(function (x) { return normKey(x) === normKey(t); }) &&
               !parentTags.some(function (x) { return normKey(x) === normKey(t); });
      }).slice(0, 18);
      drawerHtml =
        '<div class="pcd-drawer-slot">' +
          '<div class="pcd-drawer-input-row">' +
            '<input type="text" class="pcd-rm-input" data-pc-role="tag-input" maxlength="20" placeholder="New tag..." autocomplete="off">' +
            '<button type="button" class="pcd-circle-btn is-contrast is-sm" data-pc-action="add-typed-tag" title="Add tag" aria-label="Add tag">' + ICONS.plus + '</button>' +
          '</div>' +
          (unused.length
            ? '<div class="pcd-drawer-chips">' + unused.map(function (t) {
                return '<button type="button" class="pcd-quick-chip" data-pc-action="pick-tag" data-val="' + escHtml(t) + '">+ ' + escHtml(t) + '</button>';
              }).join("") + '</div>'
            : '') +
        '</div>';
    }

    slot.innerHTML =
      '<div class="pcd-meta-block">' +
        '<div class="pcd-meta-row">' +
          inheritedTagHtml +
          ownTagHtml +
          pendingPosHtml +
          '<button type="button" class="pcd-tag-plus-btn' + (state.openMetaDrawer === "tags" ? " is-active" : "") + '" data-pc-action="toggle-meta" data-meta="tags" title="Add tag" aria-label="Add tag">' + ICONS.tagPlus + '</button>' +
        '</div>' +
        drawerHtml +
      '</div>';
    bindHorizontalChipWheel(slot);
  }

  function renderDictSlot() {
    const s = ensureShellBuilt();
    if (!s) return;
    const slot = s.querySelector(".pcd-dict-slot");
    if (!slot) return;

    const page = getActivePage();
    const ai = page && page.ai ? page.ai : null;
    const isLoading = Boolean(state.loadingSenses || (page && page.loading));
    const transVal = page ? (page.translation || "") : (state.legacyTranslation || "");
    const anyLoading = state.pages.some(function (p) { return p && p.loading; });

    const isInherited = page && page.owner === "parent";
    const originLabel = isInherited ? cleanZws(page.owner_term || (state.parent_data && state.parent_data.text) || "") : "";
    const canMoveToParent = Boolean(page && !isInherited && page.id != null && state.parents.length === 1);

    const senseSwitcherHtml = state.pages.length > 1
      ? '<div class="pcd-sense-switcher">' + state.pages.map(function (p, i) {
          const act = i === state.activePageIdx ? " is-active" : "";
          const par = p.owner === "parent" ? " is-parent" : "";
          return '<button type="button" class="pcd-sense-mini-btn' + act + par + '" data-pc-action="select-sense" data-idx="' + i + '" title="' + escHtml(p.owner === "parent" ? "Parent sense" : "Sense " + (i + 1)) + '">' + (p.owner === "parent" ? "↳" + (i + 1) : (i + 1)) + '</button>';
        }).join("") + '</div>'
      : "";

    let defBodyHtml = "";
    if (isLoading) {
      defBodyHtml = '<div class="pc-ai-skeleton"><div class="pc-skel-line"></div><div class="pc-skel-line is-short"></div></div>';
    } else if (page && page.error) {
      defBodyHtml =
        '<div class="pc-ai-error">' +
          '<span>' + escHtml(page.error) + '</span>' +
          '<button type="button" class="pc-mini-btn" data-pc-action="regen-sense">' + ICONS.refresh + ' Retry</button>' +
        '</div>';
    } else if (ai && ai.contextual_meaning) {
      defBodyHtml = '<div class="pcd-def-text">' + escHtml(ai.contextual_meaning) + '</div>';
    } else {
      defBodyHtml =
        '<div class="pc-ai-virtual">' +
          '<span>No AI definition loaded yet.</span>' +
          '<button type="button" class="pc-mini-btn is-accent" data-pc-action="regen-sense">' + ICONS.sparkles + ' Generate AI</button>' +
        '</div>';
    }

    const syns = (!isLoading && ai && Array.isArray(ai.synonyms)) ? ai.synonyms.slice(0, 8) : [];
    const synsHtml = syns.length
      ? '<div class="pcd-synonyms-line">' + syns.map(function (sy) {
          const added = isTokenInTranslation(transVal, sy);
          return '<button type="button" class="pcd-toggle-chip' + (added ? " is-added" : "") + '" data-pc-action="toggle-meaning" data-val="' + escHtml(sy) + '">' +
            '<span>' + escHtml(sy) + '</span><span class="pcd-tc-badge">' + (added ? "✓" : "+") + '</span></button>';
        }).join("") + '</div>'
      : "";

    const notesHtml = (!isLoading && ai && cleanZws(ai.notes))
      ? '<div class="pcd-subcard pcd-context-notes-card">' +
          '<div class="pcd-dict-title">Context &amp; Notes</div>' +
          '<div class="pcd-context-notes-text">' + escHtml(cleanZws(ai.notes)) + '</div>' +
        '</div>'
      : "";

    let inlineAiExamplesHtml = "";
    if (!effectiveTwoCol && isTallPaneContext() && !isLoading && ai) {
      const inlineExamples = parseAiExampleItems(ai, state.language_name, currentTranslationLang);
      if (inlineExamples.length > 0) {
        const previewItems = inlineExamples.slice(0, 2);
        const showMoreLink = inlineExamples.length > 2 || state.sentencesCount > 0;
        const moreLabel = state.sentencesCount > 0
          ? ("All sentences (" + state.sentencesCount + ") ›")
          : "All examples ›";
        inlineAiExamplesHtml =
          '<div class="pcd-subcard pcd-inline-ai-examples">' +
            '<div class="pcd-inline-ex-hdr">' +
              '<span class="pcd-dict-title">AI Examples · Sense ' + (state.activePageIdx + 1) + '</span>' +
              (showMoreLink
                ? '<button type="button" class="pcd-inline-ex-more" data-pc-action="switch-tab" data-tab="sentences">' + escHtml(moreLabel) + '</button>'
                : '') +
            '</div>' +
            '<div class="pcd-inline-ex-list">' +
              previewItems.map(function (ex) {
                return (
                  '<div class="pcd-inline-ex-row">' +
                    '<div class="pcd-sent-body">' +
                      '<div class="pcd-sent-orig">' + escHtml(ex.sentence) + '</div>' +
                      (ex.translation ? '<div class="pcd-sent-tr">' + escHtml(ex.translation) + '</div>' : '') +
                    '</div>' +
                    '<button type="button" class="pcd-circle-btn is-sm pcd-sent-tts-btn" data-pc-action="play-example-tts" data-sent="' + escHtml(ex.sentence) + '" title="Listen to original sentence" aria-label="Listen">' + ICONS.speaker + '</button>' +
                  '</div>'
                );
              }).join("") +
            '</div>' +
          '</div>';
      }
    }

    slot.innerHTML =
      '<div class="pcd-subcard pcd-dict-card">' +
        '<div class="pcd-dict-hdr">' +
          '<span class="pcd-dict-title-wrap">' +
            '<span class="pcd-dict-title">Definition</span>' +
            (isInherited && originLabel ? '<button type="button" class="pcd-parent-origin-badge is-clickable" data-pc-action="open-parent-term" data-val="' + escHtml(originLabel) + '" title="Open parent term: ' + escHtml(originLabel) + '">↳ ' + escHtml(originLabel) + '</button>' : '') +
            senseSwitcherHtml +
          '</span>' +
          '<span class="pcd-dict-hdr-actions">' +
            (canMoveToParent
              ? '<button type="button" class="pcd-move-parent-btn" data-pc-action="move-sense-parent" title="Move sense to parent (' + escHtml(state.parents[0]) + ')">' + ICONS.moveToParent + '<span>Move</span></button>'
              : '') +
            '<button type="button" class="pcd-add-sense-btn" data-pc-action="add-sense" title="Add new AI sense" aria-label="Add new sense"' + (anyLoading ? " disabled" : "") + '>' + ICONS.plus + '</button>' +
          '</span>' +
        '</div>' +
        defBodyHtml +
        synsHtml +
      '</div>' +
      notesHtml +
      inlineAiExamplesHtml;
    bindHorizontalChipWheel(slot);
  }

  function renderImagesView() {
    const s = ensureShellBuilt();
    if (!s) return;
    const view = s.querySelector(".pcd-images-view");
    if (!view) return;

    const page = getActivePage();
    const imgUrl = (page && page.image_url) || (!page && state.image_url) || "";
    const curImgHtml = imgUrl
      ? '<div class="pcd-img-current-card">' +
          '<div class="pcd-img-current-left">' +
            '<img src="' + escHtml(imgUrl) + '" class="pcd-img-curr-thumb" data-pc-action="open-lightbox" data-url="' + escHtml(imgUrl) + '" alt="' + escHtml(state.text) + '">' +
            '<div><div class="pcd-img-curr-label">Current Image</div>' +
              (page && page.owner === "parent" ? '<button type="button" class="pcd-parent-origin-badge is-clickable" data-pc-action="open-parent-term" data-val="' + escHtml(page.owner_term || "Parent") + '" title="Open parent term">↳ ' + escHtml(page.owner_term || "Parent") + '</button>' : '') +
            '</div>' +
          '</div>' +
          '<button type="button" class="pcd-circle-btn is-danger is-sm" data-pc-action="remove-image" title="Remove image" aria-label="Remove image">' + ICONS.trash + '</button>' +
        '</div>'
      : "";

    const gridHtml = state.bingLoading
      ? '<div class="pc-empty-mini">Searching images...</div>'
      : (state.bingError
        ? '<div class="pc-ai-error"><span>' + escHtml(state.bingError) + '</span></div>'
        : (state.bingResults.length
          ? '<div class="pcd-bing-grid">' + state.bingResults.map(function (im) {
              const thumb = im.thumb || im.src || "";
              const full = im.src || im.thumb || "";
              if (!thumb) return "";
              return '<button type="button" class="pcd-bing-item" data-pc-action="pick-bing-img" data-src="' + escHtml(full) + '" data-fallback="' + escHtml(thumb) + '">' +
                '<img src="' + escHtml(thumb) + '" loading="lazy" alt="">' +
              '</button>';
            }).join("") + '</div>'
          : '<div class="pc-empty-mini">Search Bing images or upload your own.</div>'));

    view.innerHTML =
      '<div class="pcd-img-toolbar">' +
        '<input type="search" class="pcd-rm-input" data-pc-role="bing-query" value="' + escHtml(state.bingQuery || state.text) + '" placeholder="Search images...">' +
        '<button type="button" class="pcd-circle-btn is-sm" data-pc-action="trigger-upload-img" title="Upload image" aria-label="Upload image">' + ICONS.upload + '</button>' +
        '<input type="file" accept="image/*" data-pc-role="upload-img-input" style="display:none;">' +
        '<button type="button" class="pcd-circle-btn is-contrast is-sm" data-pc-action="search-bing" title="Search images" aria-label="Search images">' + ICONS.search + '</button>' +
      '</div>' +
      '<div class="pcd-images-sense-body">' +
        curImgHtml +
        gridHtml +
      '</div>';
  }

  function renderSentencesView() {
    const s = ensureShellBuilt();
    if (!s) return;
    const view = s.querySelector(".pcd-sentences-view");
    if (!view) return;

    const page = getActivePage();
    const ai = page && page.ai ? page.ai : null;
    const examples = parseAiExampleItems(ai, state.language_name, currentTranslationLang);

    const senseStrip = state.pages.length > 1
      ? '<div class="pcd-sent-sense-bar">' + state.pages.map(function (p, i) {
          return '<button type="button" class="pcd-sense-mini-btn' + (i === state.activePageIdx ? " is-active" : "") + (p.owner === "parent" ? " is-parent" : "") + '" data-pc-action="select-sense" data-idx="' + i + '">' + (p.owner === "parent" ? "↳" + (i + 1) : (i + 1)) + '</button>';
        }).join("") + '</div>'
      : "";

    const aiExHtml = examples.length
      ? '<div class="pcd-sent-group">' +
          '<div class="pcd-dict-title">AI Examples · Sense ' + (state.activePageIdx + 1) + '</div>' +
          examples.map(function (ex) {
            return (
              '<div class="pcd-subcard pcd-sent-item">' +
                '<div class="pcd-sent-body">' +
                  '<div class="pcd-sent-orig">' + escHtml(ex.sentence) + '</div>' +
                  (ex.translation ? '<div class="pcd-sent-tr">' + escHtml(ex.translation) + '</div>' : '') +
                '</div>' +
                '<button type="button" class="pcd-circle-btn is-sm pcd-sent-tts-btn" data-pc-action="play-example-tts" data-sent="' + escHtml(ex.sentence) + '" title="Listen to original sentence" aria-label="Listen">' + ICONS.speaker + '</button>' +
              '</div>'
            );
          }).join("") +
        '</div>'
      : "";

    const savedHtml = state.sentencesList.length
      ? '<div class="pcd-sent-group">' +
          '<div class="pcd-dict-title">Saved Sentences (' + state.sentencesCount + ')</div>' +
          state.sentencesList.map(function (sent) {
            const plain = cleanZws(String(sent.sentence_html || "").replace(/<[^>]+>/g, " "));
            return (
              '<div class="pcd-subcard pcd-sent-item">' +
                '<div class="pcd-sent-body">' +
                  '<div class="pcd-sent-orig">' + (sent.sentence_html || "") + '</div>' +
                  '<div class="pcd-sent-src">' + escHtml(sent.title || "Book") + (sent.page_number ? " · p." + sent.page_number : "") + '</div>' +
                '</div>' +
                '<button type="button" class="pcd-circle-btn is-sm pcd-sent-tts-btn" data-pc-action="play-example-tts" data-sent="' + escHtml(plain) + '" title="Listen" aria-label="Listen">' + ICONS.speaker + '</button>' +
              '</div>'
            );
          }).join("") +
        '</div>'
      : '<div class="pc-empty-mini">No saved sentences found in your books yet.</div>';

    view.innerHTML = senseStrip + '<div class="pcd-sentences-sense-body">' + aiExHtml + savedHtml + '</div>';
  }

  function renderDictsView() {
    const s = ensureShellBuilt();
    if (!s) return;
    const bar = s.querySelector(".pcd-ext-dict-bar");
    const slot = s.querySelector(".pcd-dicts-iframe-slot");
    if (!bar || !slot) return;

    const dicts = getExternalDicts();
    if (!dicts.length) {
      bar.innerHTML = '<div class="pc-empty-mini" style="padding:4px 0;">No external dictionaries configured for ' + escHtml(state.language_name) + '.</div>';
      slot.innerHTML = "";
      return;
    }

    bar.innerHTML = dicts.map(function (d) {
      const active = state.activeDictKey === d.key ? " is-active" : "";
      return '<button type="button" class="pcd-ext-dict-pill' + active + '" data-pc-action="select-ext-dict" data-key="' + escHtml(d.key) + '" title="' + escHtml(d.label) + '">' +
        (d.favicon ? '<img src="' + escHtml(d.favicon) + '" class="pc-ext-fav" alt="">' : '') +
        '<span>' + escHtml(d.label) + '</span>' +
        (d.isPopup ? ICONS.external : '') +
      '</button>';
    }).join("");

    const activeDict = dicts.find(function (d) { return d.key === state.activeDictKey; });
    if (activeDict && activeDict.isPopup) {
      slot.innerHTML = '<div class="pc-empty-mini">Opened in popup window. Click the dictionary pill again to re-open.</div>';
    } else if (!isStandaloneTermsPage()) {
      slot.innerHTML = "";
    } else if (!slot.querySelector("iframe.pcd-standalone-dict-frame")) {
      slot.innerHTML = "";
    }
    attachHostResizeObservers();
  }

  function renderStatusCapsule() {
    const s = ensureShellBuilt();
    if (!s) return;
    const dock = s.querySelector(".pcd-capsule-dock");
    if (!dock) return;

    const hasMulti = state.pages.length > 1;
    const safeIdx = hasMulti ? Math.max(0, Math.min(state.pages.length - 1, state.activePageIdx)) : 0;
    dock.classList.toggle("has-sense-dots", hasMulti);

    const circlesHtml = STATUS_DEFS.map(function (sd) {
      const active = Number(state.status) === sd.val ? " is-active" : "";
      return '<button type="button" class="pcd-status-circle' + active + '" data-pc-action="set-status" data-status="' + sd.val + '" title="' + escHtml(sd.title) + '" aria-label="' + escHtml(sd.title) + '">' + (sd.icon || sd.label) + '</button>';
    }).join("");

    const protrudingTabHtml = hasMulti
      ? '<div class="pcd-sense-protruding-tab" role="tablist" aria-label="Word senses">' +
          state.pages.map(function (p, i) {
            return '<button type="button" class="pcd-sense-dot' + (i === safeIdx ? " is-active" : "") + (p.owner === "parent" ? " is-parent" : "") + '" data-pc-action="select-sense" data-idx="' + i + '" title="' + escHtml(p.owner === "parent" ? "Parent sense" : "Sense " + (i + 1)) + '" aria-label="Sense ' + (i + 1) + '"></button>';
          }).join("") +
        '</div>'
      : "";

    dock.innerHTML =
      '<div class="pcd-capsule-anchor">' +
        '<button type="button" class="pcd-split-save-fab" data-pc-action="save-term" title="Save (Ctrl+S)" aria-label="Save (Ctrl+S)">' + ICONS.save + '</button>' +
        '<div class="pcd-status-capsule' + (hasMulti ? " has-sense-dots" : "") + '" role="group" aria-label="Term status">' +
          '<div class="pcd-capsule-top-row">' +
            '<div class="pcd-status-circles">' + circlesHtml + '</div>' +
            '<span class="pcd-capsule-save-wrap">' +
              '<span class="pcd-capsule-sep" aria-hidden="true"></span>' +
              '<button type="button" class="pcd-capsule-save-btn" data-pc-action="save-term" title="Save (Ctrl+S)" aria-label="Save (Ctrl+S)">' + ICONS.save + '</button>' +
            '</span>' +
          '</div>' +
        '</div>' +
        protrudingTabHtml +
      '</div>';
  }

  function renderInspector() {
    if (!isPcActive()) return;
    const host = ensureHostEl();
    if (!host) return;
    ensureShellBuilt();
    wireFloatingDragAndResize(host);
    recomputeEffectiveTwoCol();
    syncShellClasses();

    if (!state.open || state.bulkEditActive) {
      clearExternalDictOverlayRect();
      return;
    }

    renderTopChrome();
    if (effectiveTwoCol || state.activeTab === "meaning") {
      renderInlineMetaSlot();
      renderEditorSlot();
      renderMetaSlot();
    }
    if (state.activeTab === "meaning") {
      renderDictSlot();
    } else if (state.activeTab === "images") {
      renderImagesView();
    } else if (state.activeTab === "sentences") {
      renderSentencesView();
    } else if (state.activeTab === "dicts") {
      renderDictsView();
      requestAnimationFrame(syncExternalDictOverlayRect);
    }
    renderStatusCapsule();
    requestAnimationFrame(refreshAllScrollFades);

    if (state.editingTitle && shellEl) {
      const root = getActiveTermBarRoot();
      const inp = root ? root.querySelector(".pcd-term-edit-input") : null;
      if (inp && document.activeElement !== inp) {
        inp.focus();
        inp.select();
      }
    }

    // Keep shared senses cache warm when inspector finishes loading senses
    syncSensesCacheFromInspector();

    // Live-hydrate open Dual Sync / same-term tooltip directly from inspector state (prevents infinite skeleton!)
    if (!suppressInspectorTipSync && dualTipState.open && isDualTipSameTerm()) {
      syncTooltipFromInspector();
    }
  }

  function autoResizeTextarea(ta) {
    ta.style.height = "auto";
    ta.style.height = Math.max(46, Math.min(180, ta.scrollHeight + 2)) + "px";
  }

  // ---- In-Card AI & Audio Settings Subview Helpers ----
  function syncInCardPromptStatus() {
    if (!shellEl) return;
    const el = shellEl.querySelector('[data-pcd-ai-role="prompt-status"]');
    if (!el) return;
    const cur = cleanZws(inCardAiCache.system_prompt || "");
    const def = cleanZws(inCardAiDefaultPrompt || "");
    el.textContent = (!cur || cur === def) ? "Default" : "Custom";
  }

  function syncInCardAiForm() {
    if (!shellEl) return;
    const sub = shellEl.querySelector(".pcd-settings-subview");
    if (!sub) return;
    const lang = getBookLangName();
    shellEl.querySelectorAll('[data-pcd-ai-role^="study-lang"]').forEach(function (n) { n.textContent = lang; });

    const setV = function (f, v) {
      const inp = shellEl.querySelector('[data-pcd-ai-f="' + f + '"]');
      if (!inp) return;
      if (inp.type === "checkbox") inp.checked = Boolean(v);
      else inp.value = v != null ? String(v) : "";
    };
    setV("gemini_api_key", inCardAiCache.api_key || "");
    const stdModels = ["gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"];
    const cm = sub.querySelector('[data-pcd-ai-f="custom_model"]');
    if (stdModels.indexOf(inCardAiCache.model_name) !== -1) {
      setV("model_select", inCardAiCache.model_name);
      if (cm) cm.style.display = "none";
    } else {
      setV("model_select", "custom");
      setV("custom_model", inCardAiCache.model_name || "");
      if (cm) cm.style.display = "block";
    }
    const stdLangs = ["Spanish", "English", "French", "Portuguese", "German", "Italian", "Japanese", "Chinese", "Korean", "Russian", "Arabic"];
    const ct = sub.querySelector('[data-pcd-ai-f="custom_translation_language"]');
    if (stdLangs.indexOf(inCardAiCache.translation_language) !== -1) {
      setV("translation_language", inCardAiCache.translation_language);
      if (ct) ct.style.display = "none";
    } else {
      setV("translation_language", "custom");
      setV("custom_translation_language", inCardAiCache.translation_language || "");
      if (ct) ct.style.display = "block";
    }
    setV("audio_autoplay", Boolean(inCardAiCache.audio_autoplay));
    setV("audio_provider", inCardAiCache.audio_provider || "edge-tts");
    const elRow = sub.querySelector('[data-pcd-ai-role="elevenlabs-row"]');
    if (elRow) elRow.style.display = inCardAiCache.audio_provider === "elevenlabs" ? "flex" : "none";
    setV("elevenlabs_api_key", inCardAiCache.elevenlabs_api_key || "");
    setV("audio_rate", inCardAiCache.audio_rate || "-10%");
    setV("audio_voice", inCardAiCache.audio_voice || "");
    setV("system_prompt", inCardAiCache.system_prompt || inCardAiDefaultPrompt || "");

    const aSt = sub.querySelector('[data-pcd-ai-role="audio-stats"]');
    if (aSt) aSt.textContent = (inCardAiCache.audio_cache_count || 0) + " audios · " + (inCardAiCache.audio_cache_size || "0 B");
    const dSt = sub.querySelector('[data-pcd-ai-role="def-stats"]');
    if (dSt) dSt.textContent = (inCardAiCache.cache_count || 0) + " definitions · " + (inCardAiCache.cache_size || "0 B");
    syncInCardPromptStatus();
    sub.querySelectorAll(".pcd-cache-actions.is-confirming").forEach(function (w) { w.classList.remove("is-confirming"); });
  }

  function loadInCardAiSettings() {
    const lang = getBookLangName();
    fetch("/ai/api/settings?lang=" + encodeURIComponent(lang), { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        inCardAiDefaultPrompt = d.default_system_prompt || "";
        inCardAiCache = {
          api_key: d.api_key || "",
          model_name: d.model_name || "gemini-3.5-flash-lite",
          native_language: d.native_language || "Spanish",
          translation_language: d.translation_language_current || d.native_language || "Spanish",
          system_prompt: d.system_prompt || inCardAiDefaultPrompt,
          audio_provider: d.audio_provider || "edge-tts",
          audio_rate: d.audio_rate || "-10%",
          audio_autoplay: Boolean(d.audio_autoplay_current),
          audio_voice: d.audio_voice_current || "",
          elevenlabs_api_key: d.elevenlabs_api_key || "",
          cache_count: d.cache_count || 0,
          cache_size: d.cache_size || "0 B",
          audio_cache_count: d.audio_cache_count || 0,
          audio_cache_size: d.audio_cache_size || "0 B"
        };
        syncInCardAiForm();
      })
      .catch(function () {});
  }

  function openInCardAiSettings() {
    ensureShellBuilt();
    closePopovers();
    state.aiSettingsOpen = true;
    state.promptEditorOpen = false;
    syncBodyModeClasses();
    syncShellClasses();
    syncInCardAiForm();
    loadInCardAiSettings();
  }

  function closeInCardAiSettings() {
    state.aiSettingsOpen = false;
    state.promptEditorOpen = false;
    syncBodyModeClasses();
    syncShellClasses();
    if (state.activeTab === "dicts") {
      requestAnimationFrame(syncExternalDictOverlayRect);
    }
  }

  function saveInCardAiSettings() {
    if (!shellEl) return;
    const lang = getBookLangName();
    const gv = function (f) {
      const inp = shellEl.querySelector('[data-pcd-ai-f="' + f + '"]');
      if (!inp) return "";
      return inp.type === "checkbox" ? Boolean(inp.checked) : inp.value;
    };
    const modelSel = gv("model_select");
    const modelName = modelSel === "custom" ? (cleanZws(gv("custom_model")) || "gemini-3.5-flash-lite") : modelSel;
    const transSel = gv("translation_language");
    const transLang = transSel === "custom" ? (cleanZws(gv("custom_translation_language")) || "Spanish") : transSel;
    const autoplay = Boolean(gv("audio_autoplay"));
    const payload = {
      gemini_api_key: cleanZws(gv("gemini_api_key")),
      model_name: modelName,
      study_language: lang,
      translation_language: transLang,
      system_prompt: inCardAiCache.system_prompt || gv("system_prompt") || "",
      audio_provider: gv("audio_provider") || "edge-tts",
      elevenlabs_api_key: cleanZws(gv("elevenlabs_api_key")),
      audio_rate: gv("audio_rate") || "-10%"
    };
    payload["translation_lang_" + lang] = transLang;
    payload["audio_autoplay_" + lang] = autoplay ? "true" : "false";
    payload["audio_voice_" + lang] = cleanZws(gv("audio_voice"));

    fetchWithTimeout("/ai/api/settings", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }, 10000)
      .then(function (r) { return r.json(); })
      .then(function () {
        currentTranslationLang = transLang || currentTranslationLang;
        writePref("lute_ai_autoplay_" + lang.toLowerCase(), autoplay ? "true" : "false");
        try { window.postMessage({ type: "ai_settings_saved" }, "*"); } catch (e) {}
        closeInCardAiSettings();
        showToast("AI & Audio settings saved");
      })
      .catch(function () { showToast("Could not save settings"); });
  }

  function handleInCardAiAction(btn) {
    const act = btn.getAttribute("data-pcd-ai-act");
    if (act === "close-settings") {
      closeInCardAiSettings();
    } else if (act === "save-settings") {
      saveInCardAiSettings();
    } else if (act === "toggle-key-vis") {
      const target = btn.getAttribute("data-target");
      const inp = shellEl ? shellEl.querySelector('[data-pcd-ai-f="' + target + '"]') : null;
      if (inp) {
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        btn.innerHTML = show ? ICONS.eyeOff : ICONS.eye;
      }
    } else if (act === "open-prompt") {
      state.promptEditorOpen = true;
      const ta = shellEl ? shellEl.querySelector('[data-pcd-ai-f="system_prompt"]') : null;
      if (ta) ta.value = inCardAiCache.system_prompt || inCardAiDefaultPrompt || "";
      syncShellClasses();
    } else if (act === "close-prompt") {
      state.promptEditorOpen = false;
      syncShellClasses();
    } else if (act === "reset-prompt") {
      const ta = shellEl ? shellEl.querySelector('[data-pcd-ai-f="system_prompt"]') : null;
      if (ta && inCardAiDefaultPrompt) ta.value = inCardAiDefaultPrompt;
      showToast("Prompt reset");
    } else if (act === "apply-prompt") {
      const ta = shellEl ? shellEl.querySelector('[data-pcd-ai-f="system_prompt"]') : null;
      if (ta) inCardAiCache.system_prompt = ta.value;
      syncInCardPromptStatus();
      state.promptEditorOpen = false;
      syncShellClasses();
      showToast("Prompt updated");
    } else if (act === "ask-clear-cache") {
      const c = btn.getAttribute("data-cache");
      const w = shellEl ? shellEl.querySelector('.pcd-cache-actions[data-pcd-cache-group="' + c + '"]') : null;
      if (w) w.classList.add("is-confirming");
    } else if (act === "cancel-clear-cache") {
      const c = btn.getAttribute("data-cache");
      const w = shellEl ? shellEl.querySelector('.pcd-cache-actions[data-pcd-cache-group="' + c + '"]') : null;
      if (w) w.classList.remove("is-confirming");
    } else if (act === "confirm-clear-cache") {
      const c = btn.getAttribute("data-cache");
      const url = c === "audio" ? "/ai/api/audio/clear_cache" : "/ai/api/clear_cache";
      const w = shellEl ? shellEl.querySelector('.pcd-cache-actions[data-pcd-cache-group="' + c + '"]') : null;
      fetch(url, { method: "POST", credentials: "same-origin" })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (w) w.classList.remove("is-confirming");
          if (c === "audio") {
            const st = shellEl.querySelector('[data-pcd-ai-role="audio-stats"]');
            if (st) st.textContent = (res.audio_cache_count || 0) + " audios · " + (res.audio_cache_size || "0 B");
            showToast("Audio cache cleared");
          } else {
            const st = shellEl.querySelector('[data-pcd-ai-role="def-stats"]');
            if (st) st.textContent = (res.cache_count || 0) + " definitions · " + (res.cache_size || "0 B");
            Coord.invalidateCaches();
            showToast("Definitions cache cleared");
          }
        })
        .catch(function () { if (w) w.classList.remove("is-confirming"); });
    }
  }

  // Event delegation on #pc-term-inspector-host
  function wireInspectorEvents() {
    const el = ensureHostEl();
    if (!el || el.dataset.pcEventsBound === "1") return;
    el.dataset.pcEventsBound = "1";

    let parentSearchTimer = null;

    // Prevent dropdown items / confirm / chip-remove / clear buttons inside inline bar from blurring input before click fires
    el.addEventListener("mousedown", function (e) {
      if (e.target && e.target.closest && e.target.closest(".pcd-inline-search-results, .pcd-inline-clear-btn, .pcd-inline-confirm-btn, .pcd-inline-chip-rm")) {
        e.preventDefault();
      }
    });

    el.addEventListener("click", function (e) {
      const aiBtn = e.target.closest && e.target.closest("[data-pcd-ai-act]");
      if (aiBtn) {
        e.preventDefault();
        e.stopPropagation();
        handleInCardAiAction(aiBtn);
        return;
      }

      const btn = e.target.closest && e.target.closest("[data-pc-action]");
      if (!btn) return;
      const action = btn.getAttribute("data-pc-action");

      if (action === "play-term-tts") {
        const effParents = getEffectiveParents();
        const spoken = (state.showingParentHeader && effParents.length > 0)
          ? effParents[state.showingParentIdx % effParents.length]
          : state.text;
        playTtsAudio(spoken, state.language_name, btn);
        btn.blur();
      } else if (action === "play-example-tts") {
        const sent = extractPureExampleSentence(btn.getAttribute("data-sent") || "");
        playTtsAudio(sent, state.language_name, btn);
        btn.blur();
      } else if (action === "toggle-title-mode") {
        if (state.showingIpaInline) {
          state.showingIpaInline = false;
          renderTopChrome();
          return;
        }
        const effParents = getEffectiveParents();
        if (effParents.length === 0) return;
        if (!state.showingParentHeader) {
          state.showingParentHeader = true;
          state.showingParentIdx = 0;
        } else if (state.showingParentIdx + 1 < effParents.length) {
          state.showingParentIdx += 1;
        } else {
          state.showingParentHeader = false;
          state.showingParentIdx = 0;
        }
        renderTopChrome();
      } else if (action === "start-inline-parent") {
        startInlineParentEdit();
      } else if (action === "start-inline-pron") {
        startInlinePronEdit();
      } else if (action === "pick-inline-parent") {
        const pickedVal = btn.getAttribute("data-val") || "";
        addDraftParentToken(pickedVal);
        state.parentSearchResults = [];
        const inp = el.querySelector('[data-pc-role="inline-parent-input"]');
        if (inp) inp.value = "";
        refreshInlineParentChipsUi();
        if (inp) inp.focus();
      } else if (action === "open-parent-term") {
        e.stopPropagation();
        openParentTerm(btn.getAttribute("data-val") || "");
      } else if (action === "back-to-child") {
        e.stopPropagation();
        backToChildTerm();
      } else if (action === "rm-draft-parent") {
        removeDraftParentToken(btn.getAttribute("data-val") || "");
        refreshInlineParentChipsUi();
        const inp = el.querySelector('[data-pc-role="inline-parent-input"]');
        if (inp) inp.focus();
      } else if (action === "confirm-inline-parent") {
        commitInlineParentDraft();
      } else if (action === "confirm-inline-pron") {
        const inp = el.querySelector('[data-pc-role="inline-pron-input"]');
        commitInlinePron(inp ? inp.value : state._inlinePronInitial);
      } else if (action === "clear-inline-pron") {
        const inp = el.querySelector('[data-pc-role="inline-pron-input"]');
        if (inp) {
          inp.value = "";
          btn.classList.add("is-hidden");
          inp.focus();
        }
      } else if (action === "toggle-ipa") {
        startInlinePronEdit();
      } else if (action === "next-sense") {
        if (state.pages.length > 1) {
          const prevIdx = state.activePageIdx;
          const nextIdx = (prevIdx + 1) % state.pages.length;
          state.activePageIdx = nextIdx;
          const p = getActivePage();
          if (p && p.id != null) Coord.saveSensePref(state.text, state.lang_id, p.id);
          renderInspector();
          animateSenseChange("pcd-sense-enter-next");
          if (dualTipState.open && isDualTipSameTerm()) renderTooltip();
        }
      } else if (action === "toggle-layout") {
        setLayoutMode(getPreferredLayoutForContext() === "2col" ? "1col" : "2col");
      } else if (action === "toggle-more-popover") {
        e.stopPropagation();
        openMorePopover(btn);
      } else if (action === "toggle-delete-popover") {
        e.stopPropagation();
        openDeletePopover(btn, state.pages.length >= 2 ? "sense" : "term");
      } else if (action === "set-status") {
        const st = Number(btn.getAttribute("data-status"));
        quickSetStatus(st);
        btn.blur();
      } else if (action === "save-term") {
        performSave({ closeIfFloating: true });
        btn.blur();
      } else if (action === "switch-tab") {
        closePopovers();
        const prevTab = state.activeTab || "meaning";
        const nextTab = btn.getAttribute("data-tab") || "meaning";
        if (nextTab === prevTab) return;
        const animCls = (TAB_ORDER[nextTab] || 0) >= (TAB_ORDER[prevTab] || 0)
          ? "pcd-anim-from-right"
          : "pcd-anim-from-left";
        state.activeTab = nextTab;
        if (effectiveTwoCol) {
          syncBodyModeClasses();
          syncShellClasses();
          renderTopChrome();
          if (nextTab === "meaning") {
            renderDictSlot();
            animateElementOnce(shellEl ? shellEl.querySelector(".pcd-dict-slot") : null, animCls, 260);
          } else if (nextTab === "images") {
            renderImagesView();
            animateElementOnce(shellEl ? shellEl.querySelector(".pcd-images-view") : null, animCls, 260);
            if (!state.bingResults.length && !state.bingLoading) {
              runBingImageSearch(state.bingQuery || state.text);
            }
          } else if (nextTab === "sentences") {
            renderSentencesView();
            animateElementOnce(shellEl ? shellEl.querySelector(".pcd-sentences-view") : null, animCls, 260);
            ensureSentencesLoaded(state.seq);
          } else if (nextTab === "dicts") {
            loadExternalDictInSlot(state.activeDictKey, false);
            syncExternalDictOverlayRect();
            animateElementOnce(shellEl ? shellEl.querySelector(".pcd-ext-dict-bar") : null, animCls, 260);
            animateElementOnce(document.getElementById("media-fs-lookup-shell"), "pcd-overlay-fade-in", 240);
          }
        } else {
          syncBodyModeClasses();
          renderInspector();
          if (nextTab === "meaning") {
            const bodyEl = shellEl ? shellEl.querySelector(".pcd-body") : null;
            if (bodyEl) bodyEl.scrollTop = 0;
            animateElementOnce(bodyEl, animCls, 260);
          } else if (nextTab === "images") {
            const imgEl = shellEl ? shellEl.querySelector(".pcd-images-view") : null;
            if (imgEl) imgEl.scrollTop = 0;
            animateElementOnce(imgEl, animCls, 260);
            if (!state.bingResults.length && !state.bingLoading) {
              runBingImageSearch(state.bingQuery || state.text);
            }
          } else if (nextTab === "sentences") {
            const sentEl = shellEl ? shellEl.querySelector(".pcd-sentences-view") : null;
            if (sentEl) sentEl.scrollTop = 0;
            animateElementOnce(sentEl, animCls, 260);
            ensureSentencesLoaded(state.seq);
          } else if (nextTab === "dicts") {
            loadExternalDictInSlot(state.activeDictKey, false);
            syncExternalDictOverlayRect();
            animateElementOnce(shellEl ? shellEl.querySelector(".pcd-ext-dict-bar") : null, animCls, 260);
            animateElementOnce(document.getElementById("media-fs-lookup-shell"), "pcd-overlay-fade-in", 240);
          }
        }
      } else if (action === "select-sense") {
        const idx = Number(btn.getAttribute("data-idx"));
        if (!isNaN(idx) && idx >= 0 && idx < state.pages.length && idx !== state.activePageIdx) {
          const prevIdx = state.activePageIdx;
          const senseCls = idx >= prevIdx ? "pcd-sense-enter-next" : "pcd-sense-enter-prev";
          state.activePageIdx = idx;
          const p = getActivePage();
          if (p && p.id != null) Coord.saveSensePref(state.text, state.lang_id, p.id);
          renderInspector();
          animateSenseChange(senseCls);
          if (dualTipState.open && isDualTipSameTerm()) renderTooltip();
        }
      } else if (action === "add-sense") {
        addNewSensePage();
        animateSenseChange("pcd-sense-enter-next");
      } else if (action === "regen-sense") {
        regenerateActiveSense();
      } else if (action === "move-sense-parent") {
        moveActiveSenseToParent();
      } else if (action === "toggle-meaning") {
        toggleTranslationToken(btn.getAttribute("data-val") || "");
      } else if (action === "toggle-meta") {
        const m = btn.getAttribute("data-meta");
        state.openMetaDrawer = (state.openMetaDrawer === m) ? null : m;
        renderMetaSlot();
        if (state.openMetaDrawer) {
          const inp = el.querySelector(".pcd-drawer-slot input");
          if (inp) inp.focus();
        }
      } else if (action === "pick-parent") {
        addParent(btn.getAttribute("data-val") || "");
      } else if (action === "add-typed-parent") {
        const inp = el.querySelector('[data-pc-role="parent-search"]');
        if (inp && cleanZws(inp.value)) addParent(inp.value);
      } else if (action === "remove-parent") {
        removeParent(btn.getAttribute("data-val") || "");
      } else if (action === "dismiss-pending-parent") {
        state.pendingParent = "";
        state.parentDismissed = true;
        renderMetaSlot();
        renderTopChrome();
      } else if (action === "pick-tag") {
        addTag(btn.getAttribute("data-val") || "");
      } else if (action === "add-typed-tag") {
        const inp = el.querySelector('[data-pc-role="tag-input"]');
        if (inp && cleanZws(inp.value)) {
          const val = inp.value;
          inp.value = "";
          addTag(val);
        }
      } else if (action === "remove-tag") {
        removeTag(btn.getAttribute("data-val") || "");
      } else if (action === "remove-inherited-tag") {
        e.stopPropagation();
        openDeletePopover(btn, "parent-tag", btn.getAttribute("data-val") || "");
      } else if (action === "dismiss-pending-pos") {
        state.pendingPosTag = "";
        renderMetaSlot();
      } else if (action === "search-bing") {
        const qInp = el.querySelector('[data-pc-role="bing-query"]');
        runBingImageSearch(qInp ? qInp.value : state.text);
      } else if (action === "trigger-upload-img") {
        const fileInp = el.querySelector('[data-pc-role="upload-img-input"]');
        if (fileInp) fileInp.click();
      } else if (action === "pick-bing-img") {
        pickBingImage(btn.getAttribute("data-src") || "", btn.getAttribute("data-fallback") || "");
      } else if (action === "remove-image") {
        applyImageToActiveSense("", "");
        showToast("Image removed · Save to apply");
      } else if (action === "open-lightbox") {
        openLightbox(btn.getAttribute("data-url") || "");
      } else if (action === "select-ext-dict") {
        loadExternalDictInSlot(btn.getAttribute("data-key") || "", true);
      } else if (action === "open-ai-settings") {
        openAiSettings();
      } else if (action === "close-floating") {
        hideInspector({ resume: true });
      } else if (action === "close-bulk-edit") {
        state.bulkEditActive = false;
        if (isEffectiveFloating()) state.floatingVisible = false;
        syncBodyModeClasses();
        renderInspector();
      } else if (action === "start-edit-title") {
        state.editingTitle = true;
        renderTopChrome();
      }
    });

    el.addEventListener("input", function (e) {
      const tgt = e.target;
      if (!tgt) return;
      if (tgt.classList.contains("pcd-translation-input")) {
        autoResizeTextarea(tgt);
        let page = getActivePage();
        if (!page) {
          page = {
            id: null, term: state.text, lang_id: state.lang_id, ai: null,
            translation: "", context_sentence: state.sentence, image: "", image_url: "",
            owner: "child", owner_term: state.text, loading: false, error: ""
          };
          state.pages.push(page);
          state.activePageIdx = 0;
        }
        page.translation = tgt.value;
        page._dirty = true;
        markDirty("translation");
      } else if (tgt.getAttribute("data-pc-role") === "inline-pron-input") {
        const clr = tgt.parentNode ? tgt.parentNode.querySelector(".pcd-inline-clear-btn") : null;
        if (clr) clr.classList.toggle("is-hidden", !cleanZws(tgt.value));
      } else if (tgt.getAttribute("data-pc-role") === "inline-parent-input") {
        const q = cleanZws(tgt.value);
        if (parentSearchTimer) clearTimeout(parentSearchTimer);
        const drop = el.querySelector(".pcd-inline-dropdown");
        const resBox = el.querySelector(".pcd-inline-search-results");
        if (!q) {
          state.parentSearchResults = [];
          if (resBox) resBox.innerHTML = "";
          if (drop && !drop.querySelector(".pcd-inline-link-row")) drop.classList.add("is-empty");
          return;
        }
        parentSearchTimer = setTimeout(function () {
          if (state.editingInlineField !== "parent") return;
          fetch("/term/search/" + encodeURIComponent(q) + "/" + encodeURIComponent(String(state.lang_id)), { credentials: "same-origin" })
            .then(function (r) { return r.ok ? r.json() : []; })
            .then(function (list) {
              if (state.editingInlineField !== "parent") return;
              state.parentSearchResults = Array.isArray(list) ? list.slice(0, 8) : [];
              const liveDrop = el.querySelector(".pcd-inline-dropdown");
              const liveRes = el.querySelector(".pcd-inline-search-results");
              if (liveRes) {
                liveRes.innerHTML = state.parentSearchResults.map(function (item) {
                  return '<button type="button" class="pc-search-item" data-pc-action="pick-inline-parent" data-val="' + escHtml(item.text) + '">' +
                    '<span class="pc-search-term">' + escHtml(item.text) + '</span>' +
                    (item.translation ? '<span class="pc-search-tr">' + escHtml(item.translation) + '</span>' : '') +
                  '</button>';
                }).join("");
              }
              if (liveDrop) {
                const hasLink = Boolean(liveDrop.querySelector(".pcd-inline-link-row"));
                liveDrop.classList.toggle("is-empty", !state.parentSearchResults.length && !hasLink);
              }
            })
            .catch(function () {});
        }, 150);
      } else if (tgt.getAttribute("data-pc-role") === "romanization-input") {
        state.romanization = tgt.value;
        if (!cleanZws(tgt.value)) state.ipaDismissed = true;
        else state.ipaDismissed = false;
        markDirty("romanization");
        renderTopChrome();
      } else if (tgt.getAttribute("data-pc-role") === "parent-search") {
        const q = cleanZws(tgt.value);
        if (parentSearchTimer) clearTimeout(parentSearchTimer);
        if (!q) {
          state.parentSearchResults = [];
          const box = el.querySelector(".pc-search-results");
          if (box) box.innerHTML = "";
          return;
        }
        parentSearchTimer = setTimeout(function () {
          fetch("/term/search/" + encodeURIComponent(q) + "/" + encodeURIComponent(String(state.lang_id)), { credentials: "same-origin" })
            .then(function (r) { return r.ok ? r.json() : []; })
            .then(function (list) {
              state.parentSearchResults = Array.isArray(list) ? list.slice(0, 8) : [];
              const box = el.querySelector(".pc-search-results");
              if (box) {
                box.innerHTML = state.parentSearchResults.map(function (item) {
                  return '<button type="button" class="pc-search-item" data-pc-action="pick-parent" data-val="' + escHtml(item.text) + '">' +
                    '<span class="pc-search-term">' + escHtml(item.text) + '</span>' +
                    (item.translation ? '<span class="pc-search-tr">' + escHtml(item.translation) + '</span>' : '') +
                  '</button>';
                }).join("");
              }
            })
            .catch(function () {});
        }, 160);
      }
    });

    // Commit inline editors cleanly on blur (never auto-save; manual Save stays firm)
    el.addEventListener("focusout", function (e) {
      const tgt = e.target;
      if (!tgt) return;
      if (tgt.getAttribute("data-pc-role") === "inline-parent-input") {
        if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(".pcd-inline-pill-wrap.is-parent-wrap")) return;
        commitInlineParentDraft();
      } else if (tgt.getAttribute("data-pc-role") === "inline-pron-input") {
        if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(".pcd-inline-pill-wrap.is-pron-wrap")) return;
        commitInlinePron(tgt.value);
      } else if (tgt.getAttribute("data-pc-role") === "title-edit" && state.editingTitle) {
        const v = cleanZws(tgt.value);
        if (v && v !== state.text) {
          state.text = v;
          markDirty("text");
        }
        state.editingTitle = false;
        renderTopChrome();
      }
    });

    el.addEventListener("change", function (e) {
      const tgt = e.target;
      if (!tgt) return;
      const aiField = tgt.getAttribute("data-pcd-ai-f");
      if (aiField === "model_select") {
        const cm = el.querySelector('[data-pcd-ai-f="custom_model"]');
        if (cm) cm.style.display = tgt.value === "custom" ? "block" : "none";
        return;
      } else if (aiField === "translation_language") {
        const ct = el.querySelector('[data-pcd-ai-f="custom_translation_language"]');
        if (ct) ct.style.display = tgt.value === "custom" ? "block" : "none";
        return;
      } else if (aiField === "audio_provider") {
        const er = el.querySelector('[data-pcd-ai-role="elevenlabs-row"]');
        if (er) er.style.display = tgt.value === "elevenlabs" ? "flex" : "none";
        return;
      }
      if (tgt.getAttribute("data-pc-action") === "toggle-sync-status") {
        state.sync_status = Boolean(tgt.checked);
        markDirty("sync_status");
        if (state.editingInlineField === "parent") {
          const inp = el.querySelector('[data-pc-role="inline-parent-input"]');
          if (inp) inp.focus();
        }
      } else if (tgt.getAttribute("data-pc-role") === "upload-img-input") {
        if (tgt.files && tgt.files[0]) {
          uploadLocalImage(tgt.files[0]);
          tgt.value = "";
        }
      }
    });

    el.addEventListener("keydown", function (e) {
      const tgt = e.target;
      if (!tgt) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === "Enter" || e.key === "s" || e.key === "S")) {
        e.preventDefault();
        e.stopPropagation();
        if (state.editingInlineField === "parent") commitInlineParentDraft();
        else if (state.editingInlineField === "pron") {
          const pi = el.querySelector('[data-pc-role="inline-pron-input"]');
          commitInlinePron(pi ? pi.value : state._inlinePronInitial);
        }
        performSave({ closeIfFloating: true });
        return;
      }
      if (tgt.getAttribute("data-pc-role") === "title-edit") {
        if (e.key === "Enter") {
          e.preventDefault();
          const v = cleanZws(tgt.value);
          if (v && v !== state.text) {
            state.text = v;
            markDirty("text");
          }
          state.editingTitle = false;
          renderTopChrome();
        } else if (e.key === "Escape") {
          e.preventDefault();
          state.editingTitle = false;
          renderTopChrome();
        }
      } else if (tgt.getAttribute("data-pc-role") === "inline-parent-input") {
        if (e.key === "," || e.key === ";") {
          e.preventDefault();
          e.stopPropagation();
          if (cleanZws(tgt.value)) {
            addDraftParentToken(tgt.value);
            tgt.value = "";
            state.parentSearchResults = [];
            refreshInlineParentChipsUi();
          }
        } else if (e.key === "Backspace" && !tgt.value && state.inlineParentDraft.length > 0) {
          e.preventDefault();
          state.inlineParentDraft.pop();
          refreshInlineParentChipsUi();
        } else if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          commitInlineParentDraft();
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          cancelInlineMetaEdit();
        }
      } else if (tgt.getAttribute("data-pc-role") === "inline-pron-input") {
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          commitInlinePron(tgt.value);
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          cancelInlineMetaEdit();
        }
      } else if (tgt.getAttribute("data-pc-role") === "parent-search" && e.key === "Enter") {
        e.preventDefault();
        if (cleanZws(tgt.value)) addParent(tgt.value);
      } else if (tgt.getAttribute("data-pc-role") === "tag-input" && e.key === "Enter") {
        e.preventDefault();
        if (cleanZws(tgt.value)) {
          const v = tgt.value;
          tgt.value = "";
          addTag(v);
        }
      } else if (tgt.getAttribute("data-pc-role") === "romanization-input" && e.key === "Enter") {
        e.preventDefault();
        tgt.blur();
      } else if (tgt.getAttribute("data-pc-role") === "bing-query" && e.key === "Enter") {
        e.preventDefault();
        runBingImageSearch(tgt.value);
      }
    });
  }

  // =========================================================================
  // 13. PC MINI-TOOLTIP ENGINE (`Rich` | `Compact` | `Off` + `Dual Sync`)
  // =========================================================================
  let tipEl = null;
  let hoverShowTimer = null;
  let hoverHideTimer = null;
  let statusAutoCloseTimer = null;
  let tipScrollRaf = 0;
  let hoveredWordEl = null;
  let hoverPointerInside = false;
  let hoverGuardBound = false;
  let hoverPausedMedia = false;
  let suppressInspectorTipSync = false;
  let suppressOutsideClickUntil = 0;

  function isRightPanelHiddenForTooltip() {
    if (!isPcActive() || isFullscreenActive()) return false;
    if (isPanelsHiddenActive()) return true;
    if (document.documentElement.getAttribute("data-pc-panels-hidden") === "1") return true;
    const container = document.getElementById("read_pane_container");
    return Boolean(container && container.classList.contains("focus-mode-active"));
  }

  function expandRightPanelFromTooltip() {
    const anchorEl = dualTipState.anchorEl || (Array.isArray(dualTipState.anchorEls) ? dualTipState.anchorEls[0] : null);
    const isMultiword = Boolean(dualTipState.isMultiword);
    const termId = dualTipState.termId;
    const langId = dualTipState.langId || getBookLangId();
    const text = dualTipState.text;
    const sentence = dualTipState.sentence;
    const status = dualTipState.status;
    const alreadySynced = isDualTipSameTerm() && state.open && !state.bulkEditActive;

    anchorPagedReaderToActiveWord(anchorEl);

    hideTooltip({ resume: false, keepMultiwordMarks: isMultiword });

    const container = document.getElementById("read_pane_container");
    const hasFocusMode = Boolean(container && container.classList.contains("focus-mode-active"));

    if (panelsHidden) {
      setPanelsHidden(false, { anchorEl: anchorEl });
    }

    if (hasFocusMode) {
      const focusChk = document.getElementById("focus");
      if (focusChk && focusChk.checked) {
        focusChk.checked = false;
        focusChk.dispatchEvent(new Event("change", { bubbles: true }));
      } else if (container) {
        container.classList.remove("focus-mode-active");
        const bookEl = document.getElementById("book_id");
        if (bookEl && bookEl.value) {
          writePref("focusMode-book" + bookEl.value, "false");
        }
        if (typeof window.LutePcSyncColumns === "function") {
          window.LutePcSyncColumns();
        }
      }
    }

    if (!alreadySynced && text) {
      if (!isMultiword && anchorEl && anchorEl.isConnected) {
        syncPcActiveWordMark(anchorEl);
      }
      openTermPayload(
        {
          termId: termId,
          langId: langId,
          text: text,
          sentence: sentence,
          status: status,
          anchorEl: anchorEl && anchorEl.isConnected ? anchorEl : null,
          isMultiword: isMultiword
        },
        { skipDualTooltip: true }
      );
    } else if (state.open && state.inspectorDirty && !state.bulkEditActive) {
      state.inspectorDirty = false;
      recomputeEffectiveTwoCol();
      renderInspector();
      if (state.activeTab === "dicts") {
        loadExternalDictInSlot(state.activeDictKey, false);
      } else if (state.activeTab === "sentences") {
        ensureSentencesLoaded(state.seq);
      }
    }
  }

  function isPointInHoverSafeZone(x, y) {
    if (!dualTipState.open || dualTipState.mode !== "hover") return false;
    if (!tipEl || tipEl.style.display === "none") return false;
    if (typeof x !== "number" || typeof y !== "number" || !isFinite(x) || !isFinite(y)) return false;

    const t = tipEl.getBoundingClientRect();
    if (!t || (t.width <= 0 && t.height <= 0)) return false;
    if (x >= t.left - 2 && x <= t.right + 2 && y >= t.top - 2 && y <= t.bottom + 2) {
      return true;
    }

    const anchor = dualTipState.anchorEl;
    if (!anchor || !anchor.isConnected) return false;
    const a = anchor.getBoundingClientRect();
    if (!a || (a.width <= 0 && a.height <= 0)) return false;
    if (x >= a.left - 2 && x <= a.right + 2 && y >= a.top - 2 && y <= a.bottom + 2) {
      return true;
    }

    // Geometric trapezoid corridor connecting active word <-> tooltip so cursor can travel cleanly across the gap
    if (t.bottom <= a.top + 4) {
      if (y >= t.bottom - 2 && y <= a.top + 2) {
        const spanY = Math.max(1, a.top - t.bottom);
        const f = Math.max(0, Math.min(1, (y - t.bottom) / spanY));
        const leftBound = (t.left - 4) + ((a.left - 6) - (t.left - 4)) * f;
        const rightBound = (t.right + 4) + ((a.right + 6) - (t.right + 4)) * f;
        return x >= leftBound && x <= rightBound;
      }
    } else if (t.top >= a.bottom - 4) {
      if (y >= a.bottom - 2 && y <= t.top + 2) {
        const spanY = Math.max(1, t.top - a.bottom);
        const f = Math.max(0, Math.min(1, (y - a.bottom) / spanY));
        const leftBound = (a.left - 6) + ((t.left - 4) - (a.left - 6)) * f;
        const rightBound = (a.right + 6) + ((t.right + 4) - (a.right + 6)) * f;
        return x >= leftBound && x <= rightBound;
      }
    }
    return false;
  }

  function onHoverSafePointerMove(e) {
    if (!dualTipState.open || dualTipState.mode !== "hover") {
      detachHoverSafeZoneGuard();
      return;
    }
    if (e.pointerType && e.pointerType !== "mouse") return;
    if (!isPointInHoverSafeZone(e.clientX, e.clientY)) {
      hideTooltip({ resume: true });
    }
  }

  function onHoverSafePointerOut(e) {
    if (!dualTipState.open || dualTipState.mode !== "hover") {
      detachHoverSafeZoneGuard();
      return;
    }
    if (e.pointerType && e.pointerType !== "mouse") return;
    if (!e.relatedTarget) {
      hideTooltip({ resume: true });
      return;
    }
    if (typeof e.clientX === "number" && typeof e.clientY === "number" && !isPointInHoverSafeZone(e.clientX, e.clientY)) {
      hideTooltip({ resume: true });
    }
  }

  function onHoverSafeBlur() {
    if (dualTipState.open && dualTipState.mode === "hover") {
      hideTooltip({ resume: true });
    }
  }

  function attachHoverSafeZoneGuard() {
    if (hoverGuardBound) return;
    hoverGuardBound = true;
    document.addEventListener("pointermove", onHoverSafePointerMove, { passive: true, capture: true });
    document.addEventListener("pointerout", onHoverSafePointerOut, { passive: true, capture: true });
    window.addEventListener("blur", onHoverSafeBlur);
  }

  function detachHoverSafeZoneGuard() {
    if (!hoverGuardBound) return;
    hoverGuardBound = false;
    document.removeEventListener("pointermove", onHoverSafePointerMove, true);
    document.removeEventListener("pointerout", onHoverSafePointerOut, true);
    window.removeEventListener("blur", onHoverSafeBlur);
  }

  const dualTipState = {
    open: false,
    mode: "hover", // "hover" | "dual"
    seq: 0,
    anchorEl: null,
    anchorEls: null,
    isMultiword: false,
    inFsSubtitle: false,
    fsCueKey: "",
    fsCueText: "",
    fsWordOrder: "",
    termId: 0,
    langId: 0,
    languageName: "",
    text: "",
    sentence: "",
    status: 0,
    termData: null,
    translation: "",
    defText: "",
    romanization: "",
    parents: [],
    parentData: null,
    imageUrl: "",
    pages: [],
    activePageIdx: 0,
    loading: false,
    compactStatusPicker: false,
    senseAnimDir: "",
    morphAnim: false,
    opUnsubs: []
  };

  function clearTipUnsubs() {
    while (dualTipState.opUnsubs.length) {
      const fn = dualTipState.opUnsubs.pop();
      try { fn(); } catch (e) {}
    }
  }

  function isDualTipSameTerm() {
    return Boolean(
      dualTipState.open &&
      state.open &&
      normKey(dualTipState.text) === normKey(state.text) &&
      Number(dualTipState.langId) === Number(state.lang_id)
    );
  }

  function captureFsSubtitleContext(anchorEl) {
    const fsBox = anchorEl && anchorEl.closest ? anchorEl.closest("#media-fs-subtitle-box") : null;
    if (!fsBox) {
      dualTipState.inFsSubtitle = false;
      dualTipState.fsCueKey = "";
      dualTipState.fsCueText = "";
      dualTipState.fsWordOrder = "";
      return;
    }
    dualTipState.inFsSubtitle = true;
    dualTipState.fsCueText = cleanZws(fsBox.textContent || "");
    dualTipState.fsWordOrder = anchorEl.getAttribute("data-order") || "";
    const activeP = document.querySelector("#thetext p.media-cue-active");
    const pageEl = document.getElementById("page_num");
    let pIdx = -1;
    if (activeP) {
      const ps = document.querySelectorAll("#thetext p");
      for (let i = 0; i < ps.length; i++) {
        if (ps[i] === activeP) { pIdx = i; break; }
      }
    }
    dualTipState.fsCueKey = (pageEl ? pageEl.value : "") + ":" + pIdx;
  }

  function buildInspectorTermSnapshot() {
    return {
      id: state.id,
      lang_id: state.lang_id,
      language_name: state.language_name,
      text: state.text,
      status: state.status,
      translation: state.legacyTranslation,
      romanization: cleanZws(state.romanization || (!state.ipaDismissed ? state.pendingIpa : "")),
      image_url: state.image_url,
      parents: state.parents,
      parent_data: state.parent_data
    };
  }

  function getDomWordStatus(wordEl) {
    if (!wordEl) return 0;
    const attr = wordEl.getAttribute("data-status-class") || "";
    const m = attr.match(/status(\d+)/);
    if (m) return Number(m[1]);
    if (wordEl.classList) {
      const codes = [0, 1, 2, 3, 4, 5, 98, 99];
      for (let i = 0; i < codes.length; i++) {
        if (wordEl.classList.contains("status" + codes[i])) return codes[i];
      }
    }
    return 0;
  }

  function isHoverSuppressed() {
    if (!isPcHoverEnabled()) return true;
    if (tooltipMode === "off") return true;
    if (dualTipState.open && dualTipState.mode === "dual") return true;
    if (document.body.classList.contains("reading-menu-open")) return true;
    if (state.morePopoverOpen || state.deletePopoverOpen || aiModalOpen || scModalOpen || lightboxEl || state.aiSettingsOpen || state.promptEditorOpen) {
      return true;
    }
    if (isFullscreenActive()) {
      if (
        state.floatingVisible ||
        document.body.classList.contains("pc-floating-open") ||
        document.body.classList.contains("media-fs-lookup-open")
      ) {
        return true;
      }
    }
    const mediaPop = document.getElementById("media-settings-popover");
    if (mediaPop && mediaPop.classList.contains("is-open")) return true;
    return false;
  }

  function resolveSenseDisplay(data, rawPages, requestedIdx) {
    const pages = Array.isArray(rawPages) ? rawPages : [];
    const activeIdx = pages.length > 0
      ? Math.max(0, Math.min(pages.length - 1, typeof requestedIdx === "number" ? requestedIdx : 0))
      : 0;
    const activePage = pages[activeIdx] || null;
    const ai = activePage && activePage.ai ? activePage.ai : null;
    const pData = data && data.parent_data ? data.parent_data : null;
    const multiSense = pages.length > 1;

    // 1. Sense-specific translation priority: active sense user trans -> active sense AI trans -> DB fallback
    let translation = cleanZws(activePage ? activePage.translation : "");
    if (!translation && ai && Array.isArray(ai.translations) && ai.translations.length > 0) {
      translation = ai.translations.slice(0, 3).map(cleanZws).filter(Boolean).join("; ");
    }
    if (!translation && !multiSense) {
      translation = cleanZws(data && data.translation);
    }
    if (!translation && !multiSense && pData) {
      translation = cleanZws(pData.translation);
    }
    if (!translation && multiSense && activeIdx === 0) {
      translation = cleanZws(data && data.translation) || cleanZws(pData && pData.translation);
    }

    // 2. Brief cached definition for this sense (ZERO Gemini calls)
    let defText = cleanZws(ai && ai.contextual_meaning);
    if (!defText && !multiSense && pages.length > 0) {
      for (let i = 0; i < pages.length; i++) {
        const pd = cleanZws(pages[i] && pages[i].ai && pages[i].ai.contextual_meaning);
        if (pd) { defText = pd; break; }
      }
    }

    // 3. IPA (own romanization -> cached AI IPA -> parent romanization)
    const cleanText = cleanZws((data && data.text) || dualTipState.text);
    let ipa = cleanZws(data && data.romanization);
    if (!ipa && ai && isShortForIpa(cleanText)) ipa = cleanZws(ai.ipa);
    if (!ipa && pData) ipa = cleanZws(pData.romanization);

    // 4. Assigned image for this specific sense
    let imageUrl = String((activePage && activePage.image_url) || "").trim();
    if (!imageUrl && !multiSense) {
      imageUrl = String((data && data.image_url) || (pData && pData.image_url) || "").trim();
    }

    // 5. Check whether any meaningful field is filled (for status 98 / 99 hover gating)
    const hasOwnTrans = Boolean(cleanZws(data && data.translation));
    const hasParentTrans = Boolean(pData && cleanZws(pData.translation));
    const hasSenseData = pages.some(function (pg) {
      if (!pg) return false;
      if (cleanZws(pg.translation)) return true;
      if (pg.image_url) return true;
      if (pg.ai && (cleanZws(pg.ai.contextual_meaning) || (Array.isArray(pg.ai.translations) && pg.ai.translations.length > 0))) {
        return true;
      }
      return false;
    });
    const hasFilledData = Boolean(
      hasOwnTrans || hasParentTrans || imageUrl ||
      (data && data.image_url) || (pData && pData.image_url) ||
      hasSenseData || translation || defText
    );

    return {
      status: Number(data && data.status != null ? data.status : 0),
      translation: translation,
      defText: defText,
      ipa: ipa,
      imageUrl: imageUrl,
      pages: pages,
      activePageIdx: activeIdx,
      hasFilledData: hasFilledData
    };
  }

  function applyResolvedToTipState(termData, resolved) {
    dualTipState.termData = termData || dualTipState.termData;
    dualTipState.translation = resolved.translation;
    dualTipState.defText = resolved.defText;
    dualTipState.romanization = resolved.ipa;
    dualTipState.imageUrl = resolved.imageUrl;
    dualTipState.pages = resolved.pages;
    dualTipState.activePageIdx = resolved.activePageIdx;
  }

  function syncTooltipFromInspector() {
    if (!dualTipState.open || !isDualTipSameTerm()) return;
    const snap = buildInspectorTermSnapshot();
    const resolved = resolveSenseDisplay(snap, state.pages, state.activePageIdx);
    const activePage = state.pages[resolved.activePageIdx] || null;
    dualTipState.termId = Number(state.id || dualTipState.termId || 0);
    dualTipState.langId = Number(state.lang_id || dualTipState.langId || getBookLangId());
    dualTipState.languageName = cleanZws(state.language_name || dualTipState.languageName || getBookLangName());
    dualTipState.text = cleanZws(state.text || dualTipState.text);
    dualTipState.status = Number(state.status != null ? state.status : dualTipState.status);
    dualTipState.parents = Array.isArray(state.parents) ? state.parents.slice() : [];
    dualTipState.parentData = state.parent_data || null;
    applyResolvedToTipState(snap, resolved);
    dualTipState.loading = Boolean(state.loadingTerm || state.loadingSenses || (activePage && activePage.loading));
    renderTooltip({ animate: false });
  }

  function switchTooltipSense(delta) {
    if (!dualTipState.open) return;
    const synced = isDualTipSameTerm();
    const pages = synced ? state.pages : dualTipState.pages;
    if (!Array.isArray(pages) || pages.length < 2) return;

    const curIdx = synced ? state.activePageIdx : dualTipState.activePageIdx;
    const nextIdx = (curIdx + delta + pages.length) % pages.length;
    const nextPage = pages[nextIdx] || null;

    if (nextPage && nextPage.id != null) {
      Coord.saveSensePref(dualTipState.text, dualTipState.langId, nextPage.id);
    }

    if (synced) {
      state.activePageIdx = nextIdx;
      suppressInspectorTipSync = true;
      try {
        renderInspector();
        animateSenseChange(delta > 0 ? "pcd-sense-enter-next" : "pcd-sense-enter-prev");
      } finally {
        suppressInspectorTipSync = false;
      }
      const snap = buildInspectorTermSnapshot();
      const resolved = resolveSenseDisplay(snap, state.pages, nextIdx);
      applyResolvedToTipState(snap, resolved);
    } else {
      const resolved = resolveSenseDisplay(dualTipState.termData, pages, nextIdx);
      applyResolvedToTipState(dualTipState.termData, resolved);
    }

    dualTipState.senseAnimDir = delta > 0 ? "next" : "prev";
    renderTooltip({ animate: false });
  }

  function renderStatusCirclesForTooltip(curStatus) {
    return '<div class="pct-status-circles">' + STATUS_DEFS.map(function (sd) {
      const active = Number(curStatus) === sd.val ? " is-active" : "";
      const content = sd.icon || sd.label;
      return '<button type="button" class="pct-status-circle' + active + '" data-tip-action="status" data-status="' + sd.val + '" title="' + escHtml(sd.title) + '" aria-label="' + escHtml(sd.title) + '" aria-pressed="' + (active ? "true" : "false") + '">' + content + "</button>";
    }).join("") + "</div>";
  }

  function renderSingleStatusBadge(curStatus) {
    const st = Number(curStatus || 0);
    let def = STATUS_DEFS.find(function (sd) { return sd.val === st; });
    if (!def) def = { val: st, label: String(st || "•"), icon: null, title: "Status " + st };
    const content = def.icon || def.label;
    return '<button type="button" class="pct-compact-badge" data-tip-action="compact-status-open" data-status="' + st + '" title="Change status (' + escHtml(def.title) + ')" aria-label="Change status">' + content + "</button>";
  }

  function renderSensePagerForTooltip(pageIdx, total, cls) {
    if (total <= 1) return "";
    return '<div class="' + (cls || "pct-sense-pager") + '">' +
      '<button type="button" class="pct-pager-btn" data-tip-action="prev-sense" title="Previous sense" aria-label="Previous sense">' + ICONS.chevronLeft + "</button>" +
      '<span class="pct-pager-count">' + (pageIdx + 1) + "/" + total + "</span>" +
      '<button type="button" class="pct-pager-btn" data-tip-action="next-sense" title="Next sense" aria-label="Next sense">' + ICONS.chevronRight + "</button>" +
    "</div>";
  }

  function setTooltipStatus(newStatus, btnEl) {
    const nextSt = Number(newStatus);
    if (isNaN(nextSt) || !dualTipState.open) return;

    if (btnEl) {
      btnEl.classList.remove("is-popping");
      void btnEl.offsetWidth;
      btnEl.classList.add("is-popping");
    }

    const reqLangId = dualTipState.langId || getBookLangId();
    const reqText = dualTipState.text;
    const reqTermId = dualTipState.termId;
    const reqAnchorEl = dualTipState.anchorEl;
    const reqSeq = dualTipState.seq;

    const scheduleStatusAutoClose = function () {
      if (statusAutoCloseTimer) clearTimeout(statusAutoCloseTimer);
      statusAutoCloseTimer = setTimeout(function () {
        statusAutoCloseTimer = null;
        if (dualTipState.open && dualTipState.seq === reqSeq) {
          hideTooltip({ resume: true });
        }
      }, 150);
    };

    if (isDualTipSameTerm()) {
      dualTipState.status = nextSt;
      if (tipEl) {
        tipEl.querySelectorAll(".pct-status-circle").forEach(function (b) {
          const isAct = Number(b.getAttribute("data-status")) === nextSt;
          b.classList.toggle("is-active", isAct);
          b.setAttribute("aria-pressed", isAct ? "true" : "false");
        });
      }
      suppressInspectorTipSync = true;
      try {
        quickSetStatus(nextSt);
      } finally {
        suppressInspectorTipSync = false;
      }
      Coord.updateCachedTermStatus(state.id || reqTermId, reqLangId, reqText, nextSt);
      scheduleStatusAutoClose();
      return;
    }

    // Independent hover quick-status update (saves to Lute DB, repaints DOM & FS subtitles, syncs inspector if affected)
    const prevSt = dualTipState.status;
    dualTipState.status = nextSt;
    if (dualTipState.termData) dualTipState.termData.status = nextSt;
    if (tipEl) {
      tipEl.querySelectorAll(".pct-status-circle").forEach(function (b) {
        const isAct = Number(b.getAttribute("data-status")) === nextSt;
        b.classList.toggle("is-active", isAct);
        b.setAttribute("aria-pressed", isAct ? "true" : "false");
      });
    }
    scheduleStatusAutoClose();

    const payload = {
      lang_id: reqLangId,
      text: reqText,
      status: nextSt
    };
    if (reqTermId > 0) payload.term_id = reqTermId;

    fetch("/read/quick_term_update", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        if (!res || !res.ok) {
          if (dualTipState.open && dualTipState.seq === reqSeq) {
            dualTipState.status = prevSt;
            if (dualTipState.termData) dualTipState.termData.status = prevSt;
            renderTooltip({ animate: false });
          }
          showToast("Could not update status");
          return;
        }
        const finalId = Number(res.term_id || reqTermId || 0);
        const finalSt = res.status != null ? Number(res.status) : nextSt;
        if (dualTipState.open && dualTipState.seq === reqSeq) {
          dualTipState.termId = finalId;
          dualTipState.status = finalSt;
          if (dualTipState.termData) {
            dualTipState.termData.id = finalId || dualTipState.termData.id;
            dualTipState.termData.status = finalSt;
          }
        }
        Coord.updateCachedTermStatus(finalId, reqLangId, reqText, finalSt);
        if (window.LuteQuickTooltip && typeof window.LuteQuickTooltip.invalidateCache === "function") {
          window.LuteQuickTooltip.invalidateCache();
        }
        if (res.created && finalId > 0 && reqAnchorEl) {
          applySingleWordNewTermId(reqAnchorEl, finalId, finalSt);
        } else {
          updateDomWordsAfterSave({
            term_id: finalId,
            status: finalSt,
            affected_term_ids: res.affected_term_ids || (finalId ? [finalId] : [])
          });
        }
        // Sync side dictionary if an affected term (or same text) happens to be open
        const affectedIds = Array.isArray(res.affected_term_ids) && res.affected_term_ids.length
          ? res.affected_term_ids
          : (finalId > 0 ? [finalId] : []);
        if (state.open && affectedIds.length > 0) {
          syncStatusFromHotkey(affectedIds, finalSt);
        }
      })
      .catch(function () {
        if (dualTipState.open && dualTipState.seq === reqSeq) {
          dualTipState.status = prevSt;
          if (dualTipState.termData) dualTipState.termData.status = prevSt;
          renderTooltip({ animate: false });
        }
        showToast("Could not update status");
      });
  }

  function ensureTipEl() {
    if (tipEl && tipEl.isConnected) return tipEl;
    tipEl = document.createElement("div");
    tipEl.id = "pc-mini-tooltip";
    tipEl.className = "pc-mini-tooltip";
    tipEl.setAttribute("role", "tooltip");
    tipEl.setAttribute("aria-live", "polite");
    tipEl.style.display = "none";

    const markPointerInside = function () {
      hoverPointerInside = true;
      hoveredWordEl = null;
      if (hoverHideTimer) {
        clearTimeout(hoverHideTimer);
        hoverHideTimer = null;
      }
    };
    const markPointerOutside = function (e) {
      hoverPointerInside = false;
      const rel = e && e.relatedTarget;
      if (!(rel && rel.closest && rel.closest("span.word"))) {
        hoveredWordEl = null;
      }
      if (dualTipState.open && dualTipState.mode === "hover") {
        if (!e || typeof e.clientX !== "number" || !isPointInHoverSafeZone(e.clientX, e.clientY)) {
          hideTooltip({ resume: true });
        }
      }
    };
    tipEl.addEventListener("pointerenter", markPointerInside);
    tipEl.addEventListener("mouseenter", markPointerInside);
    tipEl.addEventListener("pointermove", markPointerInside, { passive: true });
    tipEl.addEventListener("pointerleave", markPointerOutside);
    tipEl.addEventListener("mouseleave", markPointerOutside);
    tipEl.addEventListener("mousedown", function (e) {
      e.stopPropagation();
    });
    tipEl.addEventListener("click", function (e) {
      e.stopPropagation();
      const btn = e.target.closest && e.target.closest("[data-tip-action]");
      if (!btn) return;
      const action = btn.getAttribute("data-tip-action");
      if (action === "tts") {
        playTtsAudio(dualTipState.text, dualTipState.languageName || getBookLangName(), btn);
        btn.blur();
      } else if (action === "expand-panel") {
        expandRightPanelFromTooltip();
      } else if (action === "close") {
        hideTooltip({ resume: true });
      } else if (action === "compact-status-open") {
        if (statusAutoCloseTimer) { clearTimeout(statusAutoCloseTimer); statusAutoCloseTimer = null; }
        dualTipState.compactStatusPicker = true;
        dualTipState.morphAnim = true;
        renderTooltip({ animate: false });
      } else if (action === "compact-open-word") {
        const anchor = dualTipState.anchorEl;
        if (anchor && anchor.isConnected) {
          openWord(anchor);
        }
      } else if (action === "status") {
        const st = Number(btn.getAttribute("data-status"));
        setTooltipStatus(st, btn);
        btn.blur();
      } else if (action === "prev-sense") {
        switchTooltipSense(-1);
        btn.blur();
      } else if (action === "next-sense") {
        switchTooltipSense(1);
        btn.blur();
      }
    });

    document.body.appendChild(tipEl);
    return tipEl;
  }

  function getTooltipSafeTop() {
    if (isFullscreenActive()) return 12;
    let safeTop = 12;
    const hdr = document.getElementById("reading-header");
    if (hdr) {
      try {
        const cs = window.getComputedStyle(hdr);
        if (cs.display !== "none" && cs.visibility !== "hidden") {
          const hr = hdr.getBoundingClientRect();
          if (hr.height > 0 && hr.bottom > 0 && hr.top <= 4) {
            safeTop = Math.max(safeTop, Math.ceil(hr.bottom) + 8);
          }
        }
      } catch (e) {}
    }
    return safeTop;
  }

  function getReadingClipBounds(anchorEl) {
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    let clipTop = 0;
    let clipBottom = vh;
    let clipLeft = 0;
    let clipRight = vw;

    const hdr = document.getElementById("reading-header");
    if (hdr) {
      try {
        const cs = window.getComputedStyle(hdr);
        if (cs.display !== "none" && cs.visibility !== "hidden") {
          const hr = hdr.getBoundingClientRect();
          if (hr.height > 0 && hr.bottom > 0 && hr.top <= 4) {
            clipTop = Math.max(clipTop, Math.ceil(hr.bottom));
          }
        }
      } catch (e) {}
    }

    const scroller = (anchorEl && anchorEl.closest && (anchorEl.closest("#media-text-scroll") || anchorEl.closest("#read_pane_left"))) ||
      document.getElementById("media-text-scroll") ||
      document.getElementById("read_pane_left");
    if (scroller) {
      const sr = scroller.getBoundingClientRect();
      if (sr.height > 0 && sr.width > 0) {
        clipTop = Math.max(clipTop, sr.top);
        clipBottom = Math.min(clipBottom, sr.bottom);
        clipLeft = Math.max(clipLeft, sr.left);
        clipRight = Math.min(clipRight, sr.right);
      }
    }

    return { top: clipTop, bottom: clipBottom, left: clipLeft, right: clipRight };
  }

  function getTooltipAnchorRect() {
    const els = Array.isArray(dualTipState.anchorEls) && dualTipState.anchorEls.length > 0
      ? dualTipState.anchorEls
      : null;
    if (els) {
      const rects = [];
      for (let i = 0; i < els.length; i++) {
        const node = els[i];
        if (!node || !node.isConnected) continue;
        const list = typeof node.getClientRects === "function" ? node.getClientRects() : null;
        if (list && list.length > 0) {
          for (let j = 0; j < list.length; j++) {
            const cr = list[j];
            if (cr && (cr.width > 0 || cr.height > 0)) rects.push(cr);
          }
        } else {
          const br = node.getBoundingClientRect();
          if (br && (br.width > 0 || br.height > 0)) rects.push(br);
        }
      }
      if (rects.length > 0) {
        let minL = Infinity, minT = Infinity, maxR = -Infinity, maxB = -Infinity;
        for (let i = 0; i < rects.length; i++) {
          const r = rects[i];
          if (r.left < minL) minL = r.left;
          if (r.top < minT) minT = r.top;
          if (r.right > maxR) maxR = r.right;
          if (r.bottom > maxB) maxB = r.bottom;
        }
        // Guard cross-column 2-col paged selections: anchor to first line/cluster instead of viewport-tall union
        if (maxB - minT > 180) {
          const baseTop = rects[0].top;
          minL = Infinity; minT = Infinity; maxR = -Infinity; maxB = -Infinity;
          for (let i = 0; i < rects.length; i++) {
            const r = rects[i];
            if (Math.abs(r.top - baseTop) <= 90) {
              if (r.left < minL) minL = r.left;
              if (r.top < minT) minT = r.top;
              if (r.right > maxR) maxR = r.right;
              if (r.bottom > maxB) maxB = r.bottom;
            }
          }
        }
        if (isFinite(minL) && isFinite(minT) && maxR > minL && maxB > minT) {
          return { left: minL, top: minT, right: maxR, bottom: maxB, width: maxR - minL, height: maxB - minT };
        }
      }
    }
    if (dualTipState.anchorEl && dualTipState.anchorEl.isConnected) {
      return dualTipState.anchorEl.getBoundingClientRect();
    }
    return null;
  }

  function positionTooltip(opts) {
    if (!tipEl || !dualTipState.open || !dualTipState.anchorEl) return;
    const anchorRect = getTooltipAnchorRect();
    if (!anchorRect || (anchorRect.width === 0 && anchorRect.height === 0)) return;

    const fromScroll = Boolean(opts && opts.fromScroll);
    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    const edgePad = 12;
    const gap = 8;
    const safeTop = getTooltipSafeTop();
    const safeBottom = vh - edgePad;

    let w = tipEl.offsetWidth;
    let h = tipEl.offsetHeight;
    if (!fromScroll || tipEl.style.display === "none" || !w || !h) {
      // Measure real dimensions cleanly on initial open or content reflow
      tipEl.style.visibility = "hidden";
      tipEl.style.display = "block";
      tipEl.style.left = "0px";
      tipEl.style.top = "0px";
      w = tipEl.offsetWidth || 260;
      h = tipEl.offsetHeight || 80;
    }

    let left = anchorRect.left + (anchorRect.width / 2) - (w / 2);
    left = Math.max(edgePad, Math.min(vw - w - edgePad, left));

    const aboveTop = anchorRect.top - h - gap;
    const belowTop = anchorRect.bottom + gap;
    let top = aboveTop;
    let placement = "above";

    if (aboveTop >= safeTop) {
      top = aboveTop;
      placement = "above";
    } else if (belowTop + h <= safeBottom) {
      top = belowTop;
      placement = "below";
    } else if (fromScroll) {
      // Never detach/pin tooltip on screen during scroll if neither side fits cleanly
      hideTooltip({ resume: false });
      return;
    } else {
      // Initial open on very tall/tight viewport: pick side with more room
      const roomAbove = anchorRect.top - safeTop;
      const roomBelow = safeBottom - anchorRect.bottom;
      if (roomBelow >= roomAbove) {
        placement = "below";
        top = Math.max(safeTop, Math.min(safeBottom - h, belowTop));
      } else {
        placement = "above";
        top = Math.max(safeTop, Math.min(safeBottom - h, aboveTop));
      }
    }

    tipEl.style.left = Math.round(left) + "px";
    tipEl.style.top = Math.round(top) + "px";
    tipEl.setAttribute("data-placement", placement);
    tipEl.style.visibility = "visible";
  }

  function updateTooltipOnScroll() {
    tipScrollRaf = 0;
    if (!dualTipState.open || !tipEl) return;
    if (isFullscreenActive()) return;

    const anchor = dualTipState.anchorEl;
    if (!anchor || !anchor.isConnected) {
      hideTooltip({ resume: false });
      return;
    }

    const r = getTooltipAnchorRect();
    if (!r || (r.width === 0 && r.height === 0)) {
      hideTooltip({ resume: false });
      return;
    }

    const bounds = getReadingClipBounds(anchor);
    if (r.top <= bounds.top + 2 || r.bottom >= bounds.bottom - 2 || r.right <= bounds.left || r.left >= bounds.right) {
      hideTooltip({ resume: false });
      return;
    }

    positionTooltip({ fromScroll: true });
  }

  function renderTooltip(opts) {
    if (!dualTipState.open) return;
    const el = ensureTipEl();
    const isDual = dualTipState.mode === "dual";
    const isCompact = !isDual && tooltipMode === "compact";
    const isRich = isDual || !isCompact;
    const synced = isDualTipSameTerm();

    const curStatus = synced ? state.status : dualTipState.status;
    const pages = synced ? state.pages : dualTipState.pages;
    const pageIdx = Math.max(0, Math.min(Math.max(0, pages.length - 1), synced ? state.activePageIdx : dualTipState.activePageIdx));
    const activePage = pages[pageIdx] || null;
    const termSnap = synced ? buildInspectorTermSnapshot() : dualTipState.termData;
    const display = resolveSenseDisplay(termSnap, pages, pageIdx);

    const curTrans = display.translation || dualTipState.translation;
    const curDef = display.defText || (!pages.length ? dualTipState.defText : "");
    const curRom = display.ipa || dualTipState.romanization;
    const curImg = display.imageUrl || (!pages.length ? dualTipState.imageUrl : "");
    const isLoading = synced
      ? Boolean(state.loadingTerm || state.loadingSenses || (activePage && activePage.loading))
      : Boolean(dualTipState.loading);

    const senseAnimCls = dualTipState.senseAnimDir === "next"
      ? " pct-sense-next"
      : (dualTipState.senseAnimDir === "prev" ? " pct-sense-prev" : "");
    const morphAnimCls = dualTipState.morphAnim ? " is-morph-in" : "";
    dualTipState.senseAnimDir = "";
    dualTipState.morphAnim = false;

    el.setAttribute("role", isDual ? "dialog" : "tooltip");
    el.classList.toggle("is-dual", isDual);
    el.classList.toggle("is-hover", !isDual);
    el.classList.toggle("is-rich", isRich);
    el.classList.toggle("is-compact", isCompact);
    el.classList.toggle("is-compact-picking", isCompact && dualTipState.compactStatusPicker);

    if (isCompact) {
      if (dualTipState.compactStatusPicker) {
        // In-place Snappy Spring morph to 7-status bar
        el.innerHTML =
          '<div class="pct-compact-status-bar' + morphAnimCls + '">' +
            renderStatusCirclesForTooltip(curStatus) +
          "</div>";
      } else {
        // Mode 2 — Compact (interactive status circle + bold word + translation + optional sense arrows)
        const fallbackText = curTrans || curDef || "No translation";
        const isMutedFallback = !curTrans && !curDef;
        const compactPagerHtml = renderSensePagerForTooltip(pageIdx, pages.length, "pct-compact-pager");
        el.innerHTML =
          '<div class="pct-compact-row' + morphAnimCls + '">' +
            renderSingleStatusBadge(curStatus) +
            '<div class="pct-compact-text" data-tip-action="compact-open-word" title="Open term">' +
              '<div class="pct-compact-word">' + escHtml(dualTipState.text) + "</div>" +
              '<div class="pct-compact-trans' + (isMutedFallback ? " is-muted" : "") + senseAnimCls + '">' + escHtml(fallbackText) + "</div>" +
            "</div>" +
            compactPagerHtml +
          "</div>";
      }
    } else {
      // Unified Rich Tooltip (used by BOTH Hover Rich AND click-anchored Dual Sync!)
      const ipaFormatted = curRom ? "/" + curRom.replace(/^\/+|\/+$/g, "") + "/" : "";
      const pagerHtml = renderSensePagerForTooltip(pageIdx, pages.length, "pct-sense-pager");
      const expandBtnHtml = isRightPanelHiddenForTooltip()
        ? '<button type="button" class="pct-expand-btn" data-tip-action="expand-panel" title="Expand side panel" aria-label="Expand side panel">' + ICONS.panelRightOpen + "</button>"
        : "";
      const closeBtnHtml = isDual
        ? '<button type="button" class="pct-close-btn" data-tip-action="close" title="Close (Esc)" aria-label="Close">' + ICONS.close + "</button>"
        : "";
      const hasBodyContent = Boolean(curTrans || curDef || curImg);
      let bodyHtml = "";

      if (isDual && isLoading && !hasBodyContent) {
        bodyHtml =
          '<div class="pct-rich-skel" aria-busy="true">' +
            '<span class="pct-skel-bar"></span>' +
            '<span class="pct-skel-bar is-short"></span>' +
          "</div>";
      } else if (hasBodyContent) {
        const inlineDefLoading = (isDual && isLoading && !curDef)
          ? '<div class="pct-rich-skel is-inline"><span class="pct-skel-bar is-short"></span></div>'
          : "";
        bodyHtml =
          '<div class="pct-rich-body' + (curImg ? " has-thumb" : "") + senseAnimCls + '">' +
            '<div class="pct-rich-text-col">' +
              (curTrans ? '<div class="pct-rich-trans">' + escHtml(curTrans) + "</div>" : "") +
              (curDef ? '<div class="pct-rich-def">' + escHtml(curDef) + "</div>" : inlineDefLoading) +
              (!curTrans && !curDef && !inlineDefLoading ? '<div class="pct-rich-empty">No translation yet</div>' : "") +
            "</div>" +
            (curImg ? '<img class="pct-rich-thumb" src="' + escHtml(curImg) + '" alt="" loading="lazy">' : "") +
          "</div>";
      } else {
        const errMsg = activePage && activePage.error ? cleanZws(activePage.error) : "";
        bodyHtml =
          '<div class="pct-rich-body' + senseAnimCls + '">' +
            '<div class="pct-rich-text-col"><div class="pct-rich-empty">' + escHtml(errMsg || "No translation yet") + "</div></div>" +
          "</div>";
      }

      const rightActionsHtml = (pagerHtml || expandBtnHtml || closeBtnHtml)
        ? '<div class="pct-rich-head-actions">' + pagerHtml + expandBtnHtml + closeBtnHtml + "</div>"
        : "";
      el.innerHTML =
        '<div class="pct-rich-head">' +
          '<div class="pct-rich-title-wrap">' +
            '<span class="pct-rich-word">' + escHtml(dualTipState.text) + "</span>" +
            (ipaFormatted ? '<span class="pct-rich-ipa">' + escHtml(ipaFormatted) + "</span>" : "") +
            '<button type="button" class="pct-audio-btn" data-tip-action="tts" title="Listen (A)" aria-label="Listen">' + ICONS.speaker + "</button>" +
          "</div>" +
          rightActionsHtml +
        "</div>" +
        bodyHtml +
        '<div class="pct-rich-footer">' +
          renderStatusCirclesForTooltip(curStatus) +
        "</div>";
    }

    const animate = Boolean(opts && opts.animate);
    const wasVisible = el.classList.contains("is-visible");
    if (animate) {
      el.classList.remove("is-visible");
    }
    positionTooltip();
    if (animate && wasVisible) {
      void el.offsetWidth;
    }
    el.classList.add("is-visible");
  }

  function scheduleHover(wordEl) {
    if (isHoverSuppressed()) return;
    if (!wordEl || isSpoilerBlockedEl(wordEl)) return;

    // Strict LingQ rule: Unknown words (status 0) and disabled status buckets NEVER trigger hover tooltip or fetch!
    const domStatus = getDomWordStatus(wordEl);
    if (!isStatusAllowedForHover(domStatus)) {
      hoveredWordEl = null;
      if (hoverShowTimer) { clearTimeout(hoverShowTimer); hoverShowTimer = null; }
      if (dualTipState.open && dualTipState.mode === "hover" && !hoverPointerInside) {
        hideTooltip({ resume: true });
      }
      return;
    }

    hoveredWordEl = wordEl;
    if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }

    // Already showing hover tooltip for this exact word element
    if (dualTipState.open && dualTipState.mode === "hover" && dualTipState.anchorEl === wordEl) {
      return;
    }

    if (hoverShowTimer) { clearTimeout(hoverShowTimer); hoverShowTimer = null; }

    hoverShowTimer = setTimeout(function () {
      hoverShowTimer = null;
      if (isHoverSuppressed()) return;
      if (hoveredWordEl !== wordEl || !wordEl.isConnected || isSpoilerBlockedEl(wordEl)) return;
      openHoverTooltip(wordEl);
    }, HOVER_ENTER_DELAY_MS);
  }

  function cancelHover(evt) {
    hoveredWordEl = null;
    if (hoverShowTimer) { clearTimeout(hoverShowTimer); hoverShowTimer = null; }
    const rel = evt && evt.relatedTarget;
    if (rel && rel.closest && rel.closest("#pc-mini-tooltip")) {
      hoverPointerInside = true;
      if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }
      return;
    }
    if (dualTipState.open && dualTipState.mode === "hover" && !hoverPointerInside) {
      if (evt && typeof evt.clientX === "number" && typeof evt.clientY === "number") {
        if (!isPointInHoverSafeZone(evt.clientX, evt.clientY)) {
          hideTooltip({ resume: true });
        }
      }
    }
  }

  function finalizeHoverTooltip(wordEl, mySeq, domStatus, termId, langId, text, sentence, termData, sRes) {
    if (!termData || sRes === null) return;
    if (mySeq !== dualTipState.seq || isHoverSuppressed()) return;
    if (!wordEl.isConnected || (hoveredWordEl !== wordEl && !hoverPointerInside)) return;

    const pages = (sRes && Array.isArray(sRes.senses)) ? sRes.senses : [];
    const matchIdx = (sRes && typeof sRes.match_index === "number") ? sRes.match_index : 0;
    const resolved = resolveSenseDisplay(termData, pages, matchIdx);
    const finalStatus = resolved.status || domStatus;
    if (!isStatusAllowedForHover(finalStatus)) return;

    // Strict LingQ rule for Known (99) / Ignored (98): show ONLY if at least one field is filled
    if ((finalStatus === 98 || finalStatus === 99) && !resolved.hasFilledData) {
      if (dualTipState.open && dualTipState.mode === "hover" && !hoverPointerInside) {
        hideTooltip({ resume: true });
      }
      return;
    }

    const wasOpen = dualTipState.open && dualTipState.mode === "hover";
    const prevAnchor = dualTipState.anchorEl;
    if (statusAutoCloseTimer) { clearTimeout(statusAutoCloseTimer); statusAutoCloseTimer = null; }
    dualTipState.open = true;
    dualTipState.mode = "hover";
    dualTipState.anchorEl = wordEl;
    dualTipState.anchorEls = null;
    dualTipState.isMultiword = false;
    captureFsSubtitleContext(wordEl);
    dualTipState.termId = Number(termData.id || termId || 0);
    dualTipState.langId = Number(termData.lang_id || langId || getBookLangId());
    dualTipState.languageName = cleanZws(termData.language_name || getBookLangName());
    dualTipState.text = cleanZws(termData.text || text);
    dualTipState.sentence = sentence;
    dualTipState.status = finalStatus;
    dualTipState.parents = Array.isArray(termData.parents) ? termData.parents : [];
    dualTipState.parentData = termData.parent_data || null;
    dualTipState.loading = false;
    dualTipState.compactStatusPicker = false;
    dualTipState.senseAnimDir = "";
    dualTipState.morphAnim = false;
    applyResolvedToTipState(termData, resolved);

    // Optional hover auto-pause on media books (ONLY once we actually display a valid tooltip)
    try {
      if (!hoverPausedMedia && readPref("lute_media_hover_autopause", "0") === "1" && window.LuteMediaSync && typeof window.LuteMediaSync.isPlaying === "function" && window.LuteMediaSync.isPlaying()) {
        hoverPausedMedia = true;
        window.LuteMediaSync.pauseMedia();
      }
    } catch (e) {}

    renderTooltip({ animate: !wasOpen || prevAnchor !== wordEl });
    attachHoverSafeZoneGuard();
  }

  function openHoverTooltip(wordEl) {
    if (isHoverSuppressed()) return;
    const domStatus = getDomWordStatus(wordEl);
    if (!isStatusAllowedForHover(domStatus)) return;

    const mySeq = ++dualTipState.seq;
    clearTipUnsubs();

    const termId = Number(wordEl.getAttribute("data-wid") || 0);
    const langId = Number(wordEl.getAttribute("data-lang-id") || getBookLangId());
    const text = cleanZws(wordEl.textContent || "");
    if (!text) return;
    const sentence = getSentenceForWordEl(wordEl);

    // 0-ms Fast Path 1: exact same term already open & loaded in the side dictionary
    if (
      state.open &&
      !state.loadingTerm &&
      !state.loadingSenses &&
      normKey(state.text) === normKey(text) &&
      Number(state.lang_id) === Number(langId)
    ) {
      const snap = buildInspectorTermSnapshot();
      finalizeHoverTooltip(wordEl, mySeq, domStatus, termId, langId, text, sentence, snap, {
        senses: state.pages,
        match_index: state.activePageIdx
      });
      return;
    }

    // 0-ms Fast Path 2: shared in-memory Coord caches hit (ZERO network requests, ZERO Gemini calls)
    const cachedTerm = Coord.getCachedTerm({ termId: termId, langId: langId, text: text });
    if (cachedTerm) {
      const dbStatus = Number(cachedTerm.status != null ? cachedTerm.status : domStatus);
      if (dbStatus === 0) return;
      const parents = Array.isArray(cachedTerm.parents) ? cachedTerm.parents : [];
      const parentTerm = parents.length === 1 ? parents[0] : "";
      const cachedSenses = Coord.getCachedSenses(cachedTerm.text || text, sentence, cachedTerm.lang_id || langId, parentTerm);
      if (cachedSenses) {
        finalizeHoverTooltip(wordEl, mySeq, domStatus, termId, langId, text, sentence, cachedTerm, cachedSenses);
        return;
      }
    }

    // Cache miss: Read-only DB + SQLite sense cache lookup (ZERO Gemini calls on hover!)
    let termData = null;
    Coord.fetchTermLookup({ termId: termId, langId: langId, text: text })
      .then(function (data) {
        if (mySeq !== dualTipState.seq || isHoverSuppressed()) return null;
        if (!wordEl.isConnected || (hoveredWordEl !== wordEl && !hoverPointerInside)) return null;
        termData = data || {};
        const dbStatus = Number(termData.status != null ? termData.status : domStatus);
        if (dbStatus === 0) return null;

        const parents = Array.isArray(termData.parents) ? termData.parents : [];
        const parentTerm = parents.length === 1 ? parents[0] : "";
        return Coord.fetchSensesReadOnly(text, sentence, langId, {
          parentTerm: parentTerm,
          childLegacyImage: termData.image || "",
          parentLegacyImage: (termData.parent_data && termData.parent_data.image) || ""
        });
      })
      .then(function (sRes) {
        finalizeHoverTooltip(wordEl, mySeq, domStatus, termId, langId, text, sentence, termData, sRes);
      })
      .catch(function () {});
  }

  function openDualSyncTooltip(anchorEl, info) {
    const mySeq = ++dualTipState.seq;
    clearTipUnsubs();
    detachHoverSafeZoneGuard();
    if (hoverShowTimer) { clearTimeout(hoverShowTimer); hoverShowTimer = null; }
    if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }
    if (statusAutoCloseTimer) { clearTimeout(statusAutoCloseTimer); statusAutoCloseTimer = null; }
    hoveredWordEl = null;

    const lid = Number(info.langId || getBookLangId());
    const cleanText = cleanZws(info.text || "");
    const cleanSent = cleanZws(info.sentence || "");
    const termId = Number(info.termId || 0);

    dualTipState.open = true;
    dualTipState.mode = "dual";
    dualTipState.anchorEl = anchorEl;
    dualTipState.anchorEls = Array.isArray(info && info.anchorEls) && info.anchorEls.length > 0 ? info.anchorEls.slice() : null;
    dualTipState.isMultiword = Boolean(info && info.isMultiword);
    if (dualTipState.isMultiword) {
      suppressOutsideClickUntil = Date.now() + 140;
    }
    captureFsSubtitleContext(anchorEl);
    dualTipState.termId = termId;
    dualTipState.langId = lid;
    dualTipState.languageName = getBookLangName();
    dualTipState.text = cleanText;
    dualTipState.sentence = cleanSent;
    dualTipState.status = Number(info.status || 0);
    dualTipState.termData = null;
    dualTipState.translation = "";
    dualTipState.defText = "";
    dualTipState.romanization = "";
    dualTipState.parents = [];
    dualTipState.parentData = null;
    dualTipState.imageUrl = "";
    dualTipState.pages = [];
    dualTipState.activePageIdx = 0;
    dualTipState.loading = true;
    dualTipState.compactStatusPicker = false;
    dualTipState.senseAnimDir = "";
    dualTipState.morphAnim = false;

    // 0-ms Hydrate 1: exact same term already loaded in right dictionary
    if (
      state.open &&
      normKey(state.text) === normKey(cleanText) &&
      Number(state.lang_id) === lid &&
      !state.loadingTerm &&
      (!state.loadingSenses || state.pages.length > 0)
    ) {
      const snap = buildInspectorTermSnapshot();
      const resolved = resolveSenseDisplay(snap, state.pages, state.activePageIdx);
      const activePage = state.pages[resolved.activePageIdx] || null;
      dualTipState.termId = Number(state.id || termId || 0);
      dualTipState.languageName = cleanZws(state.language_name || getBookLangName());
      dualTipState.status = Number(state.status != null ? state.status : dualTipState.status);
      dualTipState.parents = Array.isArray(state.parents) ? state.parents.slice() : [];
      dualTipState.parentData = state.parent_data || null;
      applyResolvedToTipState(snap, resolved);
      dualTipState.loading = Boolean(state.loadingSenses || (activePage && activePage.loading));
    } else {
      // 0-ms Hydrate 2: shared Coord caches hit
      const cachedTerm = Coord.getCachedTerm({ termId: termId, langId: lid, text: cleanText });
      if (cachedTerm) {
        const parents = Array.isArray(cachedTerm.parents) ? cachedTerm.parents : [];
        const parentTerm = parents.length === 1 ? parents[0] : "";
        const cachedSenses = Coord.getCachedSenses(cachedTerm.text || cleanText, cleanSent, cachedTerm.lang_id || lid, parentTerm);
        const pages = (cachedSenses && Array.isArray(cachedSenses.senses)) ? cachedSenses.senses : [];
        const matchIdx = (cachedSenses && typeof cachedSenses.match_index === "number") ? cachedSenses.match_index : 0;
        const resolved = resolveSenseDisplay(cachedTerm, pages, matchIdx);
        dualTipState.termId = Number(cachedTerm.id || termId || 0);
        dualTipState.languageName = cleanZws(cachedTerm.language_name || getBookLangName());
        dualTipState.status = Number(cachedTerm.status != null ? cachedTerm.status : dualTipState.status);
        dualTipState.parents = parents;
        dualTipState.parentData = cachedTerm.parent_data || null;
        applyResolvedToTipState(cachedTerm, resolved);
        if (cachedSenses) {
          dualTipState.loading = false;
        }
      }
    }

    renderTooltip({ animate: true });

    // Subscribe to shared coordinator sense-op events (backup alongside renderInspector live sync)
    const unsub = Coord.subscribe(function () {
      if (mySeq === dualTipState.seq && dualTipState.open && isDualTipSameTerm()) {
        syncTooltipFromInspector();
      }
    });
    dualTipState.opUnsubs.push(unsub);
  }

  function hideTooltip(opts) {
    const o = opts || {};
    const shouldClearMultiword = Boolean(dualTipState.open && dualTipState.mode === "dual" && dualTipState.isMultiword && !o.keepMultiwordMarks);
    detachHoverSafeZoneGuard();
    if (hoverShowTimer) { clearTimeout(hoverShowTimer); hoverShowTimer = null; }
    if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }
    if (statusAutoCloseTimer) { clearTimeout(statusAutoCloseTimer); statusAutoCloseTimer = null; }
    if (tipScrollRaf) { cancelAnimationFrame(tipScrollRaf); tipScrollRaf = 0; }
    hoveredWordEl = null;
    clearTipUnsubs();
    dualTipState.open = false;
    dualTipState.anchorEls = null;
    dualTipState.isMultiword = false;
    dualTipState.inFsSubtitle = false;
    dualTipState.fsCueKey = "";
    dualTipState.fsCueText = "";
    dualTipState.fsWordOrder = "";
    dualTipState.compactStatusPicker = false;
    dualTipState.senseAnimDir = "";
    dualTipState.morphAnim = false;
    dualTipState.seq++;
    hoverPointerInside = false;
    suppressOutsideClickUntil = 0;
    if (shouldClearMultiword) {
      clearPcSelectionMarks();
    }
    if (tipEl) {
      tipEl.classList.remove("is-visible", "is-rich", "is-compact", "is-compact-picking", "is-dual", "is-hover");
      tipEl.style.display = "none";
      tipEl.style.visibility = "";
    }
    if (hoverPausedMedia && o.resume !== false) {
      hoverPausedMedia = false;
      try {
        if (window.LuteMediaSync && typeof window.LuteMediaSync.playMedia === "function") {
          window.LuteMediaSync.playMedia();
        }
      } catch (e) {}
    } else if (o.resume === false) {
      hoverPausedMedia = false;
    }
  }

  // =========================================================================
  // 14. AI & AUDIO SETTINGS MODAL (PC)
  // =========================================================================
  let aiModalEl = null;
  let aiModalOpen = false;
  let aiSettingsCache = null;

  function ensureAiModal() {
    if (aiModalEl && aiModalEl.isConnected) return aiModalEl;
    aiModalEl = document.createElement("div");
    aiModalEl.id = "pc-ai-settings-modal";
    aiModalEl.className = "pc-modal-backdrop";
    aiModalEl.style.display = "none";
    aiModalEl.setAttribute("role", "dialog");
    aiModalEl.setAttribute("aria-modal", "true");
    aiModalEl.setAttribute("aria-label", "AI & Audio Settings");

    aiModalEl.innerHTML =
      '<div class="pc-modal-card pc-ai-modal-card">' +
        '<div class="pc-modal-hdr">' +
          '<div class="pc-modal-title">' + ICONS.sparkles + '<span>AI &amp; Audio Settings</span></div>' +
          '<button type="button" class="pc-icon-btn" data-ai-act="close" aria-label="Close">' + ICONS.close + "</button>" +
        "</div>" +
        '<div class="pc-modal-body" data-ai-view="main">' +
          '<div class="pc-modal-section">' +
            '<div class="pc-modal-sec-title">AI Provider (Gemini)</div>' +
            '<div class="pc-field">' +
              '<div class="pc-field-head"><label>Gemini API Key</label><a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">Get free key ↗</a></div>' +
              '<div class="pc-key-wrap">' +
                '<input type="password" class="pc-input" data-ai-f="gemini_api_key" placeholder="AIzaSy..." autocomplete="off" spellcheck="false">' +
                '<button type="button" class="pc-icon-btn" data-ai-act="toggle-vis" data-target="gemini_api_key" aria-label="Show key">' + ICONS.eye + "</button>" +
              "</div>" +
            "</div>" +
            '<div class="pc-field-grid-2">' +
              '<div class="pc-field">' +
                '<label>Gemini Model</label>' +
                '<select class="pc-select" data-ai-f="model_select">' +
                  '<option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Default)</option>' +
                  '<option value="gemini-2.5-flash">gemini-2.5-flash</option>' +
                  '<option value="gemini-2.0-flash">gemini-2.0-flash</option>' +
                  '<option value="custom">Custom model...</option>' +
                "</select>" +
                '<input type="text" class="pc-input" data-ai-f="custom_model" placeholder="e.g. gemini-2.5-pro" style="display:none;margin-top:6px;">' +
              "</div>" +
              '<div class="pc-field">' +
                '<label>Translation language (<span data-ai-role="study-lang">Language</span>)</label>' +
                '<select class="pc-select" data-ai-f="translation_language">' +
                  '<option value="Spanish">Spanish</option><option value="English">English</option><option value="French">French</option>' +
                  '<option value="Portuguese">Portuguese</option><option value="German">German</option><option value="Italian">Italian</option>' +
                  '<option value="Japanese">Japanese</option><option value="Chinese">Chinese</option><option value="Korean">Korean</option>' +
                  '<option value="Russian">Russian</option><option value="Arabic">Arabic</option><option value="custom">Custom language...</option>' +
                "</select>" +
                '<input type="text" class="pc-input" data-ai-f="custom_translation_language" placeholder="e.g. Dutch, Polish" style="display:none;margin-top:6px;">' +
              "</div>" +
            "</div>" +
            '<div class="pc-field">' +
              '<div class="pc-field-head"><label>System Prompt</label><button type="button" class="pc-mini-btn" data-ai-act="reset-prompt">' + ICONS.reset + " Reset default</button></div>" +
              '<textarea class="pc-input pc-prompt-area" rows="4" data-ai-f="system_prompt" spellcheck="false"></textarea>' +
            "</div>" +
          "</div>" +

          '<div class="pc-modal-section">' +
            '<div class="pc-modal-sec-title">Audio &amp; TTS · <span data-ai-role="study-lang-2">Language</span></div>' +
            '<label class="pc-switch-row"><span>Auto-play pronunciation when opening a word</span><input type="checkbox" class="pc-switch" data-ai-f="audio_autoplay"></label>' +
            '<div class="pc-field-grid-2">' +
              '<div class="pc-field">' +
                '<label>TTS Provider</label>' +
                '<select class="pc-select" data-ai-f="audio_provider">' +
                  '<option value="edge-tts">Edge Neural TTS (Free)</option>' +
                  '<option value="elevenlabs">ElevenLabs (API Key)</option>' +
                "</select>" +
              "</div>" +
              '<div class="pc-field">' +
                '<label>Playback Speed</label>' +
                '<select class="pc-select" data-ai-f="audio_rate">' +
                  '<option value="-15%">Very Slow (-15%)</option>' +
                  '<option value="-10%">Slightly Slow (-10%)</option>' +
                  '<option value="0%">Normal (0%)</option>' +
                  '<option value="+10%">Fast (+10%)</option>' +
                "</select>" +
              "</div>" +
            "</div>" +
            '<div class="pc-field" data-ai-role="elevenlabs-wrap" style="display:none;">' +
              '<label>ElevenLabs API Key</label>' +
              '<div class="pc-key-wrap">' +
                '<input type="password" class="pc-input" data-ai-f="elevenlabs_api_key" placeholder="sk_..." autocomplete="off" spellcheck="false">' +
                '<button type="button" class="pc-icon-btn" data-ai-act="toggle-vis" data-target="elevenlabs_api_key" aria-label="Show key">' + ICONS.eye + "</button>" +
              "</div>" +
            "</div>" +
            '<div class="pc-field">' +
              '<label>TTS Voice (<span data-ai-role="study-lang-3">Language</span>)</label>' +
              '<input type="text" class="pc-input" data-ai-f="audio_voice" placeholder="e.g. fr-FR-HenriNeural">' +
            "</div>" +
          "</div>" +

          '<div class="pc-modal-section">' +
            '<div class="pc-modal-sec-title">Storage &amp; Cache</div>' +
            '<div class="pc-cache-row">' +
              '<div><div class="pc-cache-name">Audio Cache</div><div class="pc-cache-sub" data-ai-role="audio-stats">0 audios · 0 B</div></div>' +
              '<button type="button" class="pc-mini-btn is-danger" data-ai-act="clear-audio-cache">Clear</button>' +
            "</div>" +
            '<div class="pc-cache-row">' +
              '<div><div class="pc-cache-name">Definitions Cache</div><div class="pc-cache-sub" data-ai-role="def-stats">0 definitions · 0 B</div></div>' +
              '<button type="button" class="pc-mini-btn is-danger" data-ai-act="clear-def-cache">Clear</button>' +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="pc-modal-ftr">' +
          '<button type="button" class="pc-pill-btn" data-ai-act="close">Cancel</button>' +
          '<button type="button" class="pc-pill-btn is-primary" data-ai-act="save">' + ICONS.check + " Save Settings</button>" +
        "</div>" +
      "</div>";

    aiModalEl.addEventListener("click", function (e) {
      if (e.target === aiModalEl) {
        closeAiSettings();
        return;
      }
      const btn = e.target.closest && e.target.closest("[data-ai-act]");
      if (!btn) return;
      const act = btn.getAttribute("data-ai-act");
      if (act === "close") {
        closeAiSettings();
      } else if (act === "save") {
        saveAiSettingsModal();
      } else if (act === "toggle-vis") {
        const target = btn.getAttribute("data-target");
        const inp = aiModalEl.querySelector('[data-ai-f="' + target + '"]');
        if (inp) {
          const showing = inp.type === "text";
          inp.type = showing ? "password" : "text";
          btn.innerHTML = showing ? ICONS.eye : ICONS.eyeOff;
        }
      } else if (act === "reset-prompt") {
        const ta = aiModalEl.querySelector('[data-ai-f="system_prompt"]');
        if (ta && aiSettingsCache && aiSettingsCache.default_system_prompt) {
          ta.value = aiSettingsCache.default_system_prompt;
        }
      } else if (act === "clear-audio-cache") {
        if (btn.dataset.armed !== "1") {
          btn.dataset.armed = "1";
          btn.textContent = "Confirm clear";
          setTimeout(function () { if (btn.dataset.armed === "1") { btn.dataset.armed = ""; btn.textContent = "Clear"; } }, 3500);
          return;
        }
        btn.dataset.armed = "";
        btn.textContent = "Clearing...";
        fetch("/ai/api/audio/clear_cache", { method: "POST", credentials: "same-origin" })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            btn.textContent = "Clear";
            const st = aiModalEl.querySelector('[data-ai-role="audio-stats"]');
            if (st) st.textContent = (res.audio_cache_count || 0) + " audios · " + (res.audio_cache_size || "0 B");
            showToast("Audio cache cleared");
          })
          .catch(function () { btn.textContent = "Clear"; });
      } else if (act === "clear-def-cache") {
        if (btn.dataset.armed !== "1") {
          btn.dataset.armed = "1";
          btn.textContent = "Confirm clear";
          setTimeout(function () { if (btn.dataset.armed === "1") { btn.dataset.armed = ""; btn.textContent = "Clear"; } }, 3500);
          return;
        }
        btn.dataset.armed = "";
        btn.textContent = "Clearing...";
        fetch("/ai/api/clear_cache", { method: "POST", credentials: "same-origin" })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            btn.textContent = "Clear";
            const st = aiModalEl.querySelector('[data-ai-role="def-stats"]');
            if (st) st.textContent = (res.cache_count || 0) + " definitions · " + (res.cache_size || "0 B");
            Coord.invalidateCaches();
            showToast("Definitions cache cleared");
          })
          .catch(function () { btn.textContent = "Clear"; });
      }
    });

    aiModalEl.addEventListener("change", function (e) {
      const f = e.target && e.target.getAttribute("data-ai-f");
      if (f === "model_select") {
        const cm = aiModalEl.querySelector('[data-ai-f="custom_model"]');
        if (cm) cm.style.display = e.target.value === "custom" ? "block" : "none";
      } else if (f === "translation_language") {
        const ct = aiModalEl.querySelector('[data-ai-f="custom_translation_language"]');
        if (ct) ct.style.display = e.target.value === "custom" ? "block" : "none";
      } else if (f === "audio_provider") {
        const elWrap = aiModalEl.querySelector('[data-ai-role="elevenlabs-wrap"]');
        if (elWrap) elWrap.style.display = e.target.value === "elevenlabs" ? "block" : "none";
      }
    });

    document.body.appendChild(aiModalEl);
    return aiModalEl;
  }

  function openAiSettings() {
    if (!isPcActive()) return;
    hideTooltip({ resume: false });
    if (typeof window.closeMenu === "function" && document.body.classList.contains("reading-menu-open")) {
      window.closeMenu();
    }
    const cardVisible = state.open && !state.bulkEditActive && (!isEffectiveFloating() || state.floatingVisible);
    if (cardVisible) {
      openInCardAiSettings();
      return;
    }
    const modal = ensureAiModal();
    aiModalOpen = true;
    modal.style.display = "flex";
    requestAnimationFrame(function () { modal.classList.add("is-open"); });

    const lang = getBookLangName();
    modal.querySelectorAll('[data-ai-role^="study-lang"]').forEach(function (s) { s.textContent = lang; });

    fetch("/ai/api/settings?lang=" + encodeURIComponent(lang), { credentials: "same-origin" })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        aiSettingsCache = d;
        const setVal = function (field, val) {
          const el = modal.querySelector('[data-ai-f="' + field + '"]');
          if (!el) return;
          if (el.type === "checkbox") el.checked = Boolean(val);
          else el.value = val != null ? String(val) : "";
        };
        setVal("gemini_api_key", d.api_key || "");
        const stdModels = ["gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"];
        if (stdModels.indexOf(d.model_name) !== -1) {
          setVal("model_select", d.model_name);
          modal.querySelector('[data-ai-f="custom_model"]').style.display = "none";
        } else {
          setVal("model_select", "custom");
          setVal("custom_model", d.model_name || "");
          modal.querySelector('[data-ai-f="custom_model"]').style.display = "block";
        }

        const transLang = d.translation_language_current || d.native_language || "Spanish";
        const stdLangs = ["Spanish", "English", "French", "Portuguese", "German", "Italian", "Japanese", "Chinese", "Korean", "Russian", "Arabic"];
        if (stdLangs.indexOf(transLang) !== -1) {
          setVal("translation_language", transLang);
          modal.querySelector('[data-ai-f="custom_translation_language"]').style.display = "none";
        } else {
          setVal("translation_language", "custom");
          setVal("custom_translation_language", transLang);
          modal.querySelector('[data-ai-f="custom_translation_language"]').style.display = "block";
        }

        setVal("system_prompt", d.system_prompt || d.default_system_prompt || "");
        setVal("audio_autoplay", typeof d.audio_autoplay_current === "boolean" ? d.audio_autoplay_current : getAutoplayPref(lang));
        setVal("audio_provider", d.audio_provider || "edge-tts");
        modal.querySelector('[data-ai-role="elevenlabs-wrap"]').style.display = (d.audio_provider === "elevenlabs") ? "block" : "none";
        setVal("elevenlabs_api_key", d.elevenlabs_api_key || "");
        setVal("audio_rate", d.audio_rate || "-10%");
        setVal("audio_voice", d.audio_voice_current || d["audio_voice_" + lang] || "");

        const aSt = modal.querySelector('[data-ai-role="audio-stats"]');
        if (aSt) aSt.textContent = (d.audio_cache_count || 0) + " audios · " + (d.audio_cache_size || "0 B");
        const dSt = modal.querySelector('[data-ai-role="def-stats"]');
        if (dSt) dSt.textContent = (d.cache_count || 0) + " definitions · " + (d.cache_size || "0 B");
      })
      .catch(function () {});
  }

  function saveAiSettingsModal() {
    if (!aiModalEl) return;
    const lang = getBookLangName();
    const getVal = function (field) {
      const el = aiModalEl.querySelector('[data-ai-f="' + field + '"]');
      if (!el) return "";
      return el.type === "checkbox" ? Boolean(el.checked) : el.value;
    };
    const modelSel = getVal("model_select");
    const modelName = modelSel === "custom" ? cleanZws(getVal("custom_model")) : modelSel;
    const transSel = getVal("translation_language");
    const transLang = transSel === "custom" ? cleanZws(getVal("custom_translation_language")) : transSel;
    const autoplay = getVal("audio_autoplay");

    const payload = {
      gemini_api_key: cleanZws(getVal("gemini_api_key")),
      model_name: modelName || "gemini-3.5-flash-lite",
      study_language: lang,
      translation_language: transLang || "Spanish",
      system_prompt: getVal("system_prompt"),
      audio_provider: getVal("audio_provider") || "edge-tts",
      elevenlabs_api_key: cleanZws(getVal("elevenlabs_api_key")),
      audio_rate: getVal("audio_rate") || "-10%"
    };
    payload["translation_lang_" + lang] = transLang || "Spanish";
    payload["audio_autoplay_" + lang] = autoplay;
    payload["audio_voice_" + lang] = cleanZws(getVal("audio_voice"));

    fetchWithTimeout("/ai/api/settings", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }, 10000)
      .then(function (r) { return r.json(); })
      .then(function () {
        currentTranslationLang = transLang || currentTranslationLang;
        writePref("lute_ai_autoplay_" + lang.toLowerCase(), autoplay ? "true" : "false");
        try { window.postMessage({ type: "ai_settings_saved" }, "*"); } catch (e) {}
        closeAiSettings();
        showToast("AI & Audio settings saved");
      })
      .catch(function () { showToast("Could not save settings"); });
  }

  function closeAiSettings() {
    aiModalOpen = false;
    if (aiModalEl) {
      aiModalEl.classList.remove("is-open");
      aiModalEl.style.display = "none";
    }
  }

  // =========================================================================
  // 15. KEYBOARD SHORTCUTS CHEAT SHEET MODAL (?)
  // =========================================================================
  let scModalEl = null;
  let scModalOpen = false;

  function formatHotkeyDisplay(codeStr) {
    if (!codeStr) return "—";
    return String(codeStr)
      .replace(/Digit(\d)/g, "$1")
      .replace(/Key([A-Z])/g, "$1")
      .replace(/ArrowLeft/g, "←")
      .replace(/ArrowRight/g, "→")
      .replace(/ArrowUp/g, "↑")
      .replace(/ArrowDown/g, "↓")
      .replace(/Escape/g, "Esc")
      .replace(/ctrl\+/gi, "Ctrl+")
      .replace(/shift\+/gi, "Shift+");
  }

  function ensureShortcutsModal() {
    if (scModalEl && scModalEl.isConnected) return scModalEl;
    scModalEl = document.createElement("div");
    scModalEl.id = "pc-shortcuts-modal";
    scModalEl.className = "pc-modal-backdrop";
    scModalEl.style.display = "none";
    scModalEl.setAttribute("role", "dialog");
    scModalEl.setAttribute("aria-modal", "true");
    scModalEl.setAttribute("aria-label", "Keyboard shortcuts");

    scModalEl.addEventListener("click", function (e) {
      if (e.target === scModalEl || (e.target.closest && e.target.closest('[data-sc-act="close"]'))) {
        closeShortcutsModal();
      }
    });
    document.body.appendChild(scModalEl);
    return scModalEl;
  }

  function openShortcutsModal() {
    if (!isPcActive()) return;
    hideTooltip({ resume: false });
    if (typeof window.closeMenu === "function" && document.body.classList.contains("reading-menu-open")) {
      window.closeMenu();
    }
    const modal = ensureShortcutsModal();
    const hk = (typeof window.LUTE_USER_HOTKEYS === "object" && window.LUTE_USER_HOTKEYS) ? window.LUTE_USER_HOTKEYS : {};
    const isMedia = document.body.classList.contains("has-media-book");
    const isClassicAudio = !isMedia && document.body.classList.contains("has-classic-audio");

    const row = function (keys, label) {
      const kHtml = keys.map(function (k) { return "<kbd>" + escHtml(k) + "</kbd>"; }).join(" ");
      return '<div class="pc-sc-row"><span>' + escHtml(label) + '</span><span class="pc-sc-keys">' + kHtml + "</span></div>";
    };

    const pagedRows =
      row(["PageDown", "PageUp"], "Next / Previous sheet") +
      row(["Alt+→", "Alt+←"], "Next / Previous sheet") +
      (!isClassicAudio && !isMedia ? row(["Space", "Shift+Space"], "Next / Previous sheet") : "");

    const mediaSec = isMedia
      ? '<div class="pc-sc-col">' +
          '<div class="pc-modal-sec-title">Video, Audio &amp; Subtitles</div>' +
          row(["Space", "K"], "Play / Pause") +
          row(["J", "L"], "Rewind / Forward skip") +
          row(["[", "]"], "Previous / Next subtitle cue") +
          row(["R"], "Repeat current cue") +
          row(["Shift+R"], "Cycle loop (Off / 3× / ∞)") +
          row(["S"], "Toggle Spoiler / Blur") +
          row(["V"], "Toggle Podcast mode") +
          row(["P"], "Toggle Auto-pause per cue") +
          row(["F"], "Toggle Fullscreen") +
          row(["C"], "Toggle Fullscreen CC") +
          '<div class="pc-modal-sec-title pc-sc-subsec-title">Paged Mode</div>' +
          pagedRows +
        "</div>"
      : (isClassicAudio
          ? '<div class="pc-sc-col">' +
              '<div class="pc-modal-sec-title">Audiobook Controls</div>' +
              row(["Space"], "Play / Pause") +
              row(["J", "L"], "Rewind / Forward skip") +
              row(["[", "]"], "Previous / Next bookmark") +
              '<div class="pc-modal-sec-title pc-sc-subsec-title">Paged Mode</div>' +
              pagedRows +
            "</div>"
          : '<div class="pc-sc-col">' +
              '<div class="pc-modal-sec-title">Paged Mode</div>' +
              pagedRows +
            "</div>");

    modal.innerHTML =
      '<div class="pc-modal-card pc-sc-modal-card">' +
        '<div class="pc-modal-hdr">' +
          '<div class="pc-modal-title">' + ICONS.keyboard + "<span>Keyboard Shortcuts</span></div>" +
          '<button type="button" class="pc-icon-btn" data-sc-act="close" aria-label="Close">' + ICONS.close + "</button>" +
        "</div>" +
        '<div class="pc-modal-body pc-sc-grid">' +
          '<div class="pc-sc-col">' +
            '<div class="pc-modal-sec-title">Reading &amp; Terms</div>' +
            row([formatHotkeyDisplay(hk.hotkey_Status1 || "Digit1") + "–" + formatHotkeyDisplay(hk.hotkey_Status5 || "Digit5")], "Set status 1 to 5") +
            row([formatHotkeyDisplay(hk.hotkey_StatusIgnore || "KeyI"), formatHotkeyDisplay(hk.hotkey_StatusWellKnown || "KeyW")], "Ignore / Well Known") +
            row([formatHotkeyDisplay(hk.hotkey_PrevWord || "ArrowLeft"), formatHotkeyDisplay(hk.hotkey_NextWord || "ArrowRight")], "Previous / Next word") +
            row(["Ctrl+S", "Ctrl+Enter"], "Save term changes") +
            row(["A"], "Play active term TTS audio") +
            row([formatHotkeyDisplay(hk.hotkey_TranslateSentence || "KeyT")], "Translate sentence") +
            row([formatHotkeyDisplay(hk.hotkey_ToggleHighlight || "KeyH")], "Toggle highlights") +
            row(["\\"], "Toggle side panels (Text-only)") +
            row([formatHotkeyDisplay(hk.hotkey_StartHover || "Escape")], "Clear selection / Close panel") +
            row(["?"], "Toggle this shortcuts guide") +
          "</div>" +
          mediaSec +
        "</div>" +
        '<div class="pc-modal-ftr">' +
          '<a href="/settings/shortcuts" target="_blank" class="pc-pill-btn">' + ICONS.external + " Customize Lute Hotkeys</a>" +
          '<button type="button" class="pc-pill-btn is-primary" data-sc-act="close">Done</button>' +
        "</div>" +
      "</div>";

    scModalOpen = true;
    modal.style.display = "flex";
    requestAnimationFrame(function () { modal.classList.add("is-open"); });
  }

  function closeShortcutsModal() {
    scModalOpen = false;
    if (scModalEl) {
      scModalEl.classList.remove("is-open");
      scModalEl.style.display = "none";
    }
  }

  function toggleShortcutsModal() {
    if (scModalOpen) closeShortcutsModal();
    else openShortcutsModal();
  }

  // =========================================================================
  // 16. GLOBAL EVENT WIRING (PC HOTKEYS, MENU CONTROLS, CLICK-AWAY, RESIZE)
  // =========================================================================
  function syncStatusFromHotkey(termIds, newStatus) {
    if (!isPcActive() || !state.open) return;
    const ids = Array.isArray(termIds) ? termIds.map(Number) : [];
    let matched = state.id > 0 && ids.indexOf(Number(state.id)) !== -1;
    if (!matched && state.id === 0) {
      const anchorWid = state.anchorEl && Number(state.anchorEl.getAttribute("data-wid") || 0);
      if (anchorWid > 0 && ids.indexOf(anchorWid) !== -1) {
        state.id = anchorWid;
        matched = true;
      } else {
        const marked = document.querySelector("#thetext span.word.kwordmarked");
        if (marked && normKey(marked.textContent || "") === normKey(state.text)) {
          const mw = Number(marked.getAttribute("data-wid") || 0);
          if (mw > 0 && ids.indexOf(mw) !== -1) {
            state.id = mw;
            matched = true;
          }
        }
      }
    }
    if (matched) {
      state.status = Number(newStatus);
      state.dirtyFields.delete("status");
      Coord.invalidateCaches(state.id, state.lang_id, state.text);
      renderTopChrome();
      renderStatusCapsule();
      if (dualTipState.open && isDualTipSameTerm()) renderTooltip();
    }
  }

  function playActiveTermTts() {
    if (!isPcActive()) return false;
    if (state.open && state.text) {
      const barRoot = getActiveTermBarRoot();
      const btn = barRoot ? barRoot.querySelector('[data-pc-action="play-term-tts"]') : null;
      playTtsAudio(state.text, state.language_name, btn);
      return true;
    }
    const hovered = document.querySelector("#thetext span.word.wordhover, #thetext span.word.kwordmarked");
    if (hovered && !isSpoilerBlockedEl(hovered)) {
      playTtsAudio(hovered.textContent || "", getBookLangName(), null);
      return true;
    }
    return false;
  }

  function wireGlobalEvents() {
    // Auto-dismiss Mini-Tooltip when interacting with the right pane (dictionary, popovers, or right video/podcast)
    document.addEventListener("pointerdown", function (e) {
      if (!isPcActive() || !dualTipState.open) return;
      const tgt = e.target;
      if (!tgt || !tgt.closest) return;
      if (tgt.closest("#pc-mini-tooltip") || tgt.closest("span.word") || tgt.closest("#media-fs-subtitle-box")) return;
      if (tgt.closest("#read_pane_right") || tgt.closest("#pcd-popover-portal")) {
        cancelHover();
        hideTooltip({ resume: false, keepMultiwordMarks: true });
      }
    }, true);

    // Menu & header controls delegation
    document.addEventListener("click", function (e) {
      if (!isPcActive()) return;

      const tipModeBtn = e.target.closest && e.target.closest("[data-pc-tooltip-mode]");
      if (tipModeBtn && !tipModeBtn.closest("#pcd-popover-portal")) {
        e.preventDefault();
        setTooltipMode(tipModeBtn.getAttribute("data-pc-tooltip-mode"));
        return;
      }
      const tipStatusBtn = e.target.closest && e.target.closest("[data-pc-tip-status]");
      if (tipStatusBtn) {
        e.preventDefault();
        toggleTooltipStatusFilter(tipStatusBtn.getAttribute("data-pc-tip-status"));
        return;
      }
      if (e.target.closest && (e.target.closest("#media-settings-btn") || e.target.closest("#reading-menu-btn"))) {
        if (dualTipState.open && dualTipState.mode === "hover") {
          hideTooltip({ resume: false });
        }
      }
      const panelsToggleBtn = e.target.closest && e.target.closest("#pc-hdr-panels-toggle-btn");
      if (panelsToggleBtn) {
        e.preventDefault();
        setPanelsHidden(!panelsHidden);
        try { panelsToggleBtn.blur(); } catch (err) {}
        return;
      }
      const mpExpandBtn = e.target.closest && e.target.closest("#pc-mp-expand-btn");
      if (mpExpandBtn) {
        e.preventDefault();
        setPanelsHidden(false);
        try { mpExpandBtn.blur(); } catch (err) {}
        return;
      }
      if (e.target.closest && (e.target.closest("#pc-hdr-shortcuts-btn") || e.target.closest("#rm-pc-shortcuts-btn"))) {
        e.preventDefault();
        openShortcutsModal();
        return;
      }

      // Close open portal popovers when clicking outside
      if ((state.morePopoverOpen || state.deletePopoverOpen) &&
          !e.target.closest("#pcd-popover-portal") &&
          !e.target.closest(".pcd-more-btn") &&
          !e.target.closest(".pcd-delete-btn")) {
        closePopovers();
      }

      // Close Dual Sync tooltip when clicking outside word & tooltip (including right dictionary/popovers)
      if (dualTipState.open && dualTipState.mode === "dual") {
        if (Date.now() < suppressOutsideClickUntil) {
          suppressOutsideClickUntil = 0;
        } else if (!e.target.closest("#pc-mini-tooltip") && !e.target.closest("span.word") && !e.target.closest("#pc-mini-player")) {
          hideTooltip({ resume: false });
        }
      }
    });

    const dualSwitch = document.getElementById("rm-pc-dual-sync-switch");
    if (dualSwitch) {
      dualSwitch.addEventListener("change", function () {
        setDualSync(dualSwitch.checked);
      });
    }

    const tipRange = document.getElementById("rm-pc-tip-scale");
    if (tipRange) {
      tipRange.addEventListener("input", function () {
        applyTooltipScale(tipRange.value);
      });
    }

    // Global PC shortcuts (Ctrl+S, ?, A for TTS, Esc layering)
    window.addEventListener("keydown", function (e) {
      if (!isPcActive()) return;

      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "s" || e.key === "S")) {
        if (state.open && !state.bulkEditActive && !aiModalOpen && !scModalOpen && !state.aiSettingsOpen && !state.promptEditorOpen) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (state.editingInlineField === "parent") commitInlineParentDraft();
          else if (state.editingInlineField === "pron") {
            const pi = shellEl ? shellEl.querySelector('[data-pc-role="inline-pron-input"]') : null;
            commitInlinePron(pi ? pi.value : state._inlinePronInitial);
          }
          performSave({ closeIfFloating: true });
          return;
        }
      }

      if (e.key === "Escape") {
        if (state.editingInlineField) {
          e.preventDefault(); e.stopImmediatePropagation(); cancelInlineMetaEdit(); return;
        }
        if (state.editingTitle) {
          e.preventDefault(); e.stopImmediatePropagation(); state.editingTitle = false; renderTopChrome(); return;
        }
        if (lightboxEl) {
          e.preventDefault(); e.stopImmediatePropagation(); closeLightbox(); return;
        }
        if (state.morePopoverOpen || state.deletePopoverOpen) {
          e.preventDefault(); e.stopImmediatePropagation(); closePopovers(); return;
        }
        if (state.promptEditorOpen) {
          e.preventDefault(); e.stopImmediatePropagation(); state.promptEditorOpen = false; syncShellClasses(); return;
        }
        if (state.aiSettingsOpen) {
          e.preventDefault(); e.stopImmediatePropagation(); closeInCardAiSettings(); return;
        }
        if (scModalOpen) {
          e.preventDefault(); e.stopImmediatePropagation(); closeShortcutsModal(); return;
        }
        if (aiModalOpen) {
          e.preventDefault(); e.stopImmediatePropagation(); closeAiSettings(); return;
        }
        if (dualTipState.open) {
          e.preventDefault(); e.stopImmediatePropagation(); hideTooltip({ resume: true }); return;
        }
        if (isEffectiveFloating() && state.floatingVisible) {
          e.preventDefault(); e.stopImmediatePropagation(); hideInspector({ resume: true }); return;
        }
        if (isStandaloneModalMode() && state.open) {
          e.preventDefault(); e.stopImmediatePropagation(); hideInspector(); return;
        }
        return;
      }

      const tgt = e.target;
      const tag = (tgt && tgt.tagName || "").toUpperCase();
      if (["INPUT", "TEXTAREA", "SELECT"].indexOf(tag) !== -1 || (tgt && tgt.isContentEditable)) return;
      if (aiModalOpen || scModalOpen || lightboxEl || state.aiSettingsOpen || state.promptEditorOpen) return;

      if (isReaderPage() && e.key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        e.stopImmediatePropagation();
        toggleShortcutsModal();
        return;
      }

      // '\' toggles Text-only mode (collapse/expand right panels) in Window Mode
      if (isReaderPage() && e.code === "Backslash" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !isFullscreenActive()) {
        const userBoundBs = (typeof window.get_hotkey_name === "function") ? window.get_hotkey_name(e) : null;
        if (!userBoundBs) {
          e.preventDefault();
          e.stopImmediatePropagation();
          setPanelsHidden(!panelsHidden);
          return;
        }
      }

      // 'A' plays TTS of active/hovered word unless user bound 'KeyA' in LUTE_USER_HOTKEYS
      if (e.code === "KeyA" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        if (isStandaloneTermsPage() && !state.open) return;
        const userBound = (typeof window.get_hotkey_name === "function") ? window.get_hotkey_name(e) : null;
        if (!userBound && playActiveTermTts()) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      }
    }, true);

    // Reposition tooltip / floating card / external dict overlay on scroll & resize
    window.addEventListener("resize", function () {
      closePopovers();
      syncBodyModeClasses();
      if (isPcActive()) {
        if (isEffectiveFloating() && state.floatingVisible) applyFloatingGeometry();
        if (recomputeEffectiveTwoCol()) {
          if (state.open && !state.bulkEditActive) {
            renderInspector();
          } else {
            syncShellClasses();
            renderTopChrome();
            renderStatusCapsule();
          }
        }
        if (state.activeTab === "dicts") syncExternalDictOverlayRect();
        if (dualTipState.open) positionTooltip();
      } else {
        clearExternalDictOverlayRect();
        hideTooltip({ resume: false });
      }
    }, { passive: true });

    // Smooth rAF scroll anchoring in Window Mode (hides cleanly when word grazes #reading-header or leaves reading area)
    const onReadingScroll = function (e) {
      if (!dualTipState.open || isFullscreenActive()) return;
      const tgt = e && e.target;
      if (tgt && tgt.nodeType === 1 && tgt.closest && (
        tgt.closest("#pc-term-inspector-host") ||
        tgt.closest("#reading_menu") ||
        tgt.closest("#pcd-popover-portal") ||
        tgt.closest("#pc-mini-tooltip") ||
        tgt.closest(".pc-modal-backdrop")
      )) {
        return;
      }
      if (!tipScrollRaf) {
        tipScrollRaf = requestAnimationFrame(updateTooltipOnScroll);
      }
    };
    document.addEventListener("scroll", onReadingScroll, { passive: true, capture: true });
    window.addEventListener("scroll", onReadingScroll, { passive: true });

    // Fullscreen subtitle cue change: ONLY dismiss when cue/text actually changed; rebind anchor on same-cue re-render
    window.addEventListener("lute-media-fs-subtitle-updated", function (ev) {
      if (!isPcActive() || !dualTipState.open || !dualTipState.inFsSubtitle) return;
      const d = (ev && ev.detail) || {};
      const nextKey = typeof d.cueKey === "string" ? d.cueKey : "";
      const nextText = typeof d.text === "string" ? d.text : "";
      const cueReallyChanged = Boolean(
        (d.cueChanged && (!dualTipState.fsCueKey || nextKey !== dualTipState.fsCueKey)) ||
        (d.textChanged && nextText !== dualTipState.fsCueText) ||
        (!nextText && dualTipState.fsCueText)
      );

      if (!cueReallyChanged) {
        // Same cue re-rendered (e.g. status repaint or resize): keep tooltip open & rebind detached anchor cleanly
        if ((!dualTipState.anchorEl || !dualTipState.anchorEl.isConnected) && d.box && dualTipState.fsWordOrder) {
          const rebound = d.box.querySelector('span.word[data-order="' + dualTipState.fsWordOrder + '"]');
          if (rebound) {
            dualTipState.anchorEl = rebound;
            if (hoveredWordEl && !hoveredWordEl.isConnected) hoveredWordEl = rebound;
          }
        }
        return;
      }

      if (dualTipState.mode === "hover") {
        if (!hoverPointerInside) {
          hideTooltip({ resume: false });
        }
      } else {
        hideTooltip({ resume: false });
      }
    });

    // Fullscreen, menu-open, dock-pos & podcast change listener (strictly guarded against self-trigger loops)
    let lastObsInFs = isFullscreenActive();
    let lastObsDockRight = Boolean(document.body && document.body.classList.contains("media-dock-right"));
    let lastObsPodcast = Boolean(document.body && document.body.classList.contains("media-podcast-active"));
    let lastObsAudioOnly = Boolean(document.body && document.body.classList.contains("has-media-audio-only"));
    let lastObsMenuOpen = Boolean(document.body && document.body.classList.contains("reading-menu-open"));
    const obs = new MutationObserver(function () {
      if (!isPcActive()) return;
      const inFs = isFullscreenActive();
      const dockRight = document.body.classList.contains("media-dock-right");
      const podcastActive = document.body.classList.contains("media-podcast-active");
      const audioOnly = document.body.classList.contains("has-media-audio-only");
      const menuOpen = document.body.classList.contains("reading-menu-open");
      if (menuOpen && !lastObsMenuOpen && dualTipState.open && dualTipState.mode === "hover") {
        hideTooltip({ resume: false });
      }
      lastObsMenuOpen = menuOpen;
      if (
        inFs === lastObsInFs &&
        dockRight === lastObsDockRight &&
        podcastActive === lastObsPodcast &&
        audioOnly === lastObsAudioOnly
      ) return;
      const fsChanged = (inFs !== lastObsInFs);
      const geometryChanged = (
        dockRight !== lastObsDockRight ||
        podcastActive !== lastObsPodcast ||
        audioOnly !== lastObsAudioOnly
      );
      lastObsInFs = inFs;
      lastObsDockRight = dockRight;
      lastObsPodcast = podcastActive;
      lastObsAudioOnly = audioOnly;

      if (fsChanged) {
        closePopovers();
        hideTooltip({ resume: false });
        if (inFs) {
          if (state.open && state.floatingVisible) applyFloatingGeometry();
        } else {
          state.floatingVisible = false;
          clearFloatingInlineGeometry();
        }
      }
      syncBodyModeClasses();
      const layoutFlipped = recomputeEffectiveTwoCol();
      if (fsChanged || layoutFlipped || geometryChanged) {
        renderInspector();
        if (state.morePopoverOpen && state.morePopoverView === "layout") {
          renderMorePopover();
        }
      } else if (state.activeTab === "dicts") {
        requestAnimationFrame(syncExternalDictOverlayRect);
      }
    });
    if (document.body) {
      obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }
  }

  // Initialize once DOM is ready
  function init() {
    if (isStandaloneTermsPage()) {
      ensureHostEl();
      wireInspectorEvents();
      wireGlobalEvents();
      syncBodyModeClasses();
      if (isPcActive() && !isStandaloneModalMode()) {
        renderInspector();
      }
      return;
    }
    if (isPcActive()) {
      setAttrIfChanged(document.documentElement, "data-pc-panel-style", preferredPanelStyle);
    }
    applyTooltipScale(readPref(TIP_SCALE_KEY, "100"));
    ensureHostEl();
    wireInspectorEvents();
    wireGlobalEvents();
    syncBodyModeClasses();
    if (isPcActive()) {
      renderInspector();
      preloadLangAiSettings();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.LutePcPreserveScrollAround = function (fn) {
    if (!isPcActive() || isFullscreenActive()) {
      if (typeof fn === "function") fn();
      return;
    }
    if (window.LutePagedReader && typeof window.LutePagedReader.isActive === "function" && window.LutePagedReader.isActive()) {
      window.LutePagedReader.preserveAnchorAround(fn);
      return;
    }
    const snap = capturePcReadingAnchor();
    if (typeof fn === "function") fn();
    if (snap && (snap.atBottom || snap.scrollY > 4)) {
      trackPcReadingAnchorAcrossReflow(snap);
    }
  };

  window.LutePcTermCard = {
    isActive: isPcActive,
    getLayoutMode: function () { return getPreferredLayoutForContext(); },
    isTallPaneContext: isTallPaneContext,
    setLayoutMode: setLayoutMode,
    getPanelStyle: function () { return preferredPanelStyle; },
    setPanelStyle: setPanelStyle,
    isPanelsHidden: isPanelsHiddenActive,
    setPanelsHidden: setPanelsHidden,
    togglePanelsHidden: function () { setPanelsHidden(!panelsHidden); },
    getTooltipMode: function () { return tooltipMode; },
    setTooltipMode: setTooltipMode,
    getTooltipStatusFilter: function () { return Object.assign({}, tooltipStatusFilter); },
    toggleTooltipStatusFilter: toggleTooltipStatusFilter,
    getDualSync: function () { return dualSyncEnabled; },
    setDualSync: setDualSync,
    applyTooltipScale: applyTooltipScale,
    openWord: openWord,
    openTerm: openTerm,
    openMultiword: openMultiword,
    showBulkEdit: showBulkEdit,
    hide: hideInspector,
    scheduleHover: scheduleHover,
    cancelHover: cancelHover,
    hideTooltip: hideTooltip,
    isTooltipOpen: function () { return dualTipState.open; },
    isPointerInsideTooltip: function () { return hoverPointerInside; },
    syncStatusFromHotkey: syncStatusFromHotkey,
    invalidateCaches: Coord.invalidateCaches,
    playActiveTermTts: playActiveTermTts,
    openAiSettings: openAiSettings,
    closeAiSettings: function () { closeInCardAiSettings(); closeAiSettings(); },
    openShortcutsModal: openShortcutsModal,
    closeShortcutsModal: closeShortcutsModal,
    toggleShortcutsModal: toggleShortcutsModal,
    isAnyModalOpen: function () { return Boolean(aiModalOpen || scModalOpen || lightboxEl || state.aiSettingsOpen || state.promptEditorOpen); },
    isInspectorOpen: function () { return Boolean(state.open && (!isEffectiveFloating() || state.floatingVisible)); }
  };
})();
