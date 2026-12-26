(function () {
  "use strict";

  const SHOW_IPA_KEY = "lute_mobile_show_ipa";
  const BING_SEARCH_PARAMS = "q=[LUTE]&form=HDRSC2&first=1&tsc=ImageHoverTitle";

  const STATUS_DEFS = [
    {
      v: 98,
      label: "Ignored",
      icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><line x1="5.64" y1="5.64" x2="18.36" y2="18.36"></line></svg>'
    },
    { v: 1, label: "1" },
    { v: 2, label: "2" },
    { v: 3, label: "3" },
    { v: 4, label: "4" },
    { v: 5, label: "5" },
    {
      v: 99,
      label: "Well Known",
      icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="4.5 12.75 10.5 18.75 19.5 5.25"></polyline></svg>'
    }
  ];

  const ICONS = {
    speaker: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>',
    speakerSm: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>',
    expand: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>',
    tag: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>',
    more: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle></svg>',
    trash: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
    close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>',
    back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>',
    copy: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>',
    refresh: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>',
    play: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>',
    floppy: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>',
    book: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>',
    image: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>',
    sentences: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
    tagPlus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none"></circle><line x1="12" y1="12" x2="16" y2="12"></line><line x1="14" y1="10" x2="14" y2="14"></line></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>',
    arrowBack: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>',
    check: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    checkSm: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    reset: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><polyline points="3 3 3 8 8 8"></polyline></svg>',
    eye: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>',
    eyeOff: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>',
    plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>',
    plusLg: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>',
    edit: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>',
    settings: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"></path></svg>',
    chevronRight: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>',
    trashSm: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
    speakerSmClean: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>',
    branch: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="18" r="3"></circle><circle cx="6" cy="6" r="3"></circle><path d="M6 21V9a9 9 0 0 0 9 9"></path></svg>',
    branchSm: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="18" r="3"></circle><circle cx="6" cy="6" r="3"></circle><path d="M6 21V9a9 9 0 0 0 9 9"></path></svg>',
    waveSm: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h2"></path><path d="M6 8v8"></path><path d="M10 4v16"></path><path d="M14 7v10"></path><path d="M18 9v6"></path><path d="M22 12h0"></path></svg>'
  };

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cleanZws(str) {
    return String(str || "").replace(/\u200b/g, "").trim();
  }

  function isShortForIpa(text) {
    const clean = cleanZws(text);
    if (!clean || clean.length > 24) return false;
    const wc = clean.split(/\s+/).filter(Boolean).length;
    return wc >= 1 && wc <= 2;
  }

  function isShowIpaEnabled() {
    try {
      return window.localStorage.getItem(SHOW_IPA_KEY) !== "0";
    } catch (e) {
      return true;
    }
  }

  function setShowIpaEnabled(flag) {
    try {
      window.localStorage.setItem(SHOW_IPA_KEY, flag ? "1" : "0");
    } catch (e) {}
  }

  function getBookLangId() {
    return parseInt(window.LUTE_BOOK_LANG_ID, 10) || (typeof LookupButton !== "undefined" && parseInt(LookupButton.LANG_ID, 10)) || 0;
  }

  function getBookLangName() {
    return String(window.LUTE_BOOK_LANG_NAME || "English").trim();
  }

  function hasTagCI(tags, candidate) {
    if (!Array.isArray(tags) || !candidate) return false;
    const lower = String(candidate).trim().toLowerCase();
    return tags.some(function (t) { return String(t || "").trim().toLowerCase() === lower; });
  }

  function renderStatusCirclesHtml(activeStatus, actionAttr) {
    let html = '<div class="lute-mob-status-circles" role="radiogroup" aria-label="Term status">';
    for (let i = 0; i < STATUS_DEFS.length; i++) {
      const st = STATUS_DEFS[i];
      const act = Number(activeStatus) === st.v;
      html += '<button type="button" class="lute-status-circle' + (act ? " is-active" : "") + '" ' +
        actionAttr + ' data-status="' + st.v + '" aria-label="Status ' + escapeHtml(st.label) + '" ' +
        'aria-checked="' + (act ? "true" : "false") + '">' + (st.icon || st.label) + "</button>";
    }
    html += "</div>";
    return html;
  }

  function extractSentenceFromWord(wordEl) {
    if (!wordEl) return "";
    const sid = wordEl.getAttribute && wordEl.getAttribute("data-sentence-id");
    if (sid !== null && sid !== "") {
      const spans = document.querySelectorAll('#thetext span.textitem[data-sentence-id="' + sid + '"]');
      if (spans && spans.length > 0) {
        let s = "";
        for (let i = 0; i < spans.length; i++) s += (spans[i].textContent || "");
        const clean = cleanZws(s);
        if (clean) return clean;
      }
    }
    const sentEl = wordEl.closest && wordEl.closest(".textsentence");
    return sentEl ? cleanZws(sentEl.textContent) : "";
  }

  function extractMultiwordText(selectedArr) {
    const cjkRe = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/;
    const closingPunctRe = /^[\s.,;:!?)\]\}»”’、。！？）】」』]/;
    let text = "";
    let prevPara = null;
    for (let i = 0; i < selectedArr.length; i++) {
      const el = selectedArr[i];
      const part = el.textContent || "";
      const paraId = el.getAttribute("data-paragraph-id");
      if (
        prevPara !== null &&
        paraId !== prevPara &&
        text.length > 0 &&
        part.length > 0 &&
        !/\s$/.test(text) &&
        !closingPunctRe.test(part) &&
        !cjkRe.test(text[text.length - 1]) &&
        !cjkRe.test(part[0])
      ) {
        text += " ";
      }
      text += part;
      prevPara = paraId;
    }
    return cleanZws(text);
  }

  function getFullscreenMountTarget() {
    if (document.body.classList.contains("media-fullscreen-active")) {
      const nativeFs = document.fullscreenElement || document.webkitFullscreenElement || null;
      if (nativeFs && nativeFs !== document.documentElement && nativeFs.appendChild) {
        return nativeFs;
      }
      return document.getElementById("media-player-viewport") || document.body;
    }
    return document.body;
  }

  function syncFullscreenMount(el) {
    if (!el) return;
    const target = getFullscreenMountTarget();
    if (el.parentNode !== target) {
      target.appendChild(el);
    }
  }

  function getCardFullscreenMountTarget() {
    if (document.body.classList.contains("media-fullscreen-active")) {
      const nativeFs = document.fullscreenElement || document.webkitFullscreenElement || null;
      if (nativeFs && nativeFs !== document.documentElement && nativeFs.appendChild) {
        return nativeFs;
      }
      return document.body;
    }
    return document.body;
  }

  function syncCardFullscreenMount(el) {
    if (!el) return;
    const target = getCardFullscreenMountTarget();
    if (el.parentNode !== target) {
      target.appendChild(el);
    }
  }

  // Shared playback controller across Mini Tooltip -> Expanded Card
  const playback = {
    wasPlaying: false,
    source: null, // 'media' | 'audio' | null
    pause: function () {
      if (this.wasPlaying) return;
      if (window.LuteMediaSync && typeof window.LuteMediaSync.isPlaying === "function" && window.LuteMediaSync.isPlaying()) {
        this.wasPlaying = true;
        this.source = "media";
        if (typeof window.LuteMediaSync.pauseMedia === "function") {
          window.LuteMediaSync.pauseMedia();
        }
        return;
      }
      const audioEl = document.getElementById("player");
      if (audioEl && !audioEl.paused && !audioEl.ended) {
        this.wasPlaying = true;
        this.source = "audio";
        try { audioEl.pause(); } catch (e) {}
      }
    },
    resume: function () {
      if (!this.wasPlaying) return;
      const src = this.source;
      this.wasPlaying = false;
      this.source = null;
      if (src === "audio") {
        const audioEl = document.getElementById("player");
        if (audioEl && audioEl.paused) {
          audioEl.play().catch(function () {});
        }
      } else if (window.LuteMediaSync && typeof window.LuteMediaSync.playMedia === "function") {
        window.LuteMediaSync.playMedia();
      }
    },
    clear: function () {
      this.wasPlaying = false;
      this.source = null;
    }
  };

  // Shared LingQ-style selection border across Fullscreen subtitles & #thetext
  let activeSelectionOrders = [];

  function applySelectionBorder(orders) {
    const prev = document.querySelectorAll("#media-fs-subtitle-box span.word.lute-lingq-selected, #thetext span.word.lute-lingq-selected");
    for (let i = 0; i < prev.length; i++) {
      prev[i].classList.remove("lute-lingq-selected");
    }
    const clean = [];
    const seen = Object.create(null);
    if (Array.isArray(orders)) {
      for (let i = 0; i < orders.length; i++) {
        const val = String(orders[i] == null ? "" : orders[i]).trim();
        if (val && !seen[val]) {
          seen[val] = true;
          clean.push(val);
        }
      }
    }
    activeSelectionOrders = clean;
    if (!clean.length) return;
    for (let j = 0; j < clean.length; j++) {
      const sel = '#media-fs-subtitle-box span.word[data-order="' + clean[j] + '"], #thetext span.word[data-order="' + clean[j] + '"]';
      const nodes = document.querySelectorAll(sel);
      for (let k = 0; k < nodes.length; k++) {
        nodes[k].classList.add("lute-lingq-selected");
      }
    }
  }

  function clearSelectionBorder() {
    activeSelectionOrders = [];
    const prev = document.querySelectorAll("#media-fs-subtitle-box span.word.lute-lingq-selected, #thetext span.word.lute-lingq-selected");
    for (let i = 0; i < prev.length; i++) {
      prev[i].classList.remove("lute-lingq-selected");
    }
  }

  function syncSelectionBorder() {
    if (!activeSelectionOrders.length) return;
    applySelectionBorder(activeSelectionOrders);
  }

  // Shared audio player for TTS
  let sharedAudio = null;
  function stopAudio() {
    if (sharedAudio) {
      try {
        sharedAudio.pause();
        sharedAudio.currentTime = 0;
      } catch (e) {}
      sharedAudio = null;
    }
    const btns = document.querySelectorAll(".lqt-audio-btn.is-playing, .lmc-audio-btn.is-playing, .lmc-sent-audio-btn.is-playing");
    for (let i = 0; i < btns.length; i++) btns[i].classList.remove("is-playing");
  }

  function playTtsAudio(text, langName, btnEl) {
    const clean = cleanZws(text);
    if (!clean) return;
    stopAudio();
    if (btnEl) btnEl.classList.add("is-playing");
    const url = "/ai/api/audio?term=" + encodeURIComponent(clean) + "&lang=" + encodeURIComponent(langName || getBookLangName());
    const a = new Audio(url);
    sharedAudio = a;
    a.onended = function () { if (btnEl) btnEl.classList.remove("is-playing"); };
    a.onerror = function () { if (btnEl) btnEl.classList.remove("is-playing"); };
    a.play().catch(function () { if (btnEl) btnEl.classList.remove("is-playing"); });
  }

  // Shared caches
  let htmlHoverCache = Object.create(null);
  let termLookupCache = Object.create(null);
  let aiCache = Object.create(null);

  function termCacheKey(id, langId, text) {
    if (id && Number(id) > 0) return "id:" + String(id);
    return "tx:" + String(langId || getBookLangId()) + "|" + cleanZws(text).toLowerCase();
  }

  function aiCacheKey(langId, text) {
    return String(langId || getBookLangId()) + "|" + cleanZws(text).toLowerCase();
  }

  function invalidateTermCaches(termId) {
    if (termId) {
      delete htmlHoverCache[String(termId)];
      delete termLookupCache["id:" + String(termId)];
    } else {
      htmlHoverCache = Object.create(null);
      termLookupCache = Object.create(null);
    }
  }

  function fetchTermLookupJson(opts) {
    const key = termCacheKey(opts.termId, opts.langId, opts.text);
    if (!opts.force && Object.prototype.hasOwnProperty.call(termLookupCache, key)) {
      return Promise.resolve(termLookupCache[key]);
    }
    let url = "/read/term_lookup_json?";
    if (opts.termId && Number(opts.termId) > 0) {
      url += "term_id=" + encodeURIComponent(String(opts.termId));
    } else {
      url += "lang_id=" + encodeURIComponent(String(opts.langId || getBookLangId())) +
        "&text=" + encodeURIComponent(cleanZws(opts.text).replace(/\//g, "LUTESLASH"));
    }
    return fetch(url, { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.error) return null;
        termLookupCache[key] = d;
        if (d.id) termLookupCache["id:" + String(d.id)] = d;
        if (d.lang_id && d.text) termLookupCache[termCacheKey(null, d.lang_id, d.text)] = d;
        return d;
      })
      .catch(function () { return null; });
  }

  function fetchAiLookup(term, sentence, langId, langName, forceRefresh) {
    const cleanTerm = cleanZws(term);
    if (!cleanTerm) return Promise.resolve(null);
    const lid = parseInt(langId, 10) || getBookLangId();
    const lname = String(langName || getBookLangName());
    const key = aiCacheKey(lid, cleanTerm);
    if (!forceRefresh && Object.prototype.hasOwnProperty.call(aiCache, key)) {
      return Promise.resolve(aiCache[key]);
    }
    return fetch("/ai/api/lookup", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        term: cleanTerm,
        sentence: cleanZws(sentence),
        lang_id: lid,
        language_name: lname,
        force_refresh: Boolean(forceRefresh)
      })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.error) return null;
        aiCache[key] = d;
        return d;
      })
      .catch(function () { return null; });
  }

  function normalizeSenseItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    return {
      id: raw.id != null ? Number(raw.id) : null,
      term: cleanZws(raw.term || ""),
      context_hash: raw.context_hash || "",
      lang_id: raw.lang_id != null ? Number(raw.lang_id) : 0,
      ai: raw.ai && typeof raw.ai === "object" ? raw.ai : null,
      translation: cleanZws(raw.user_translation != null ? raw.user_translation : (raw.translation || "")),
      context_sentence: cleanZws(raw.context_sentence || ""),
      loading: Boolean(raw.loading)
    };
  }

  function fetchTermSenses(term, sentence, langId) {
    const cleanTerm = cleanZws(term);
    if (!cleanTerm) return Promise.resolve({ senses: [], match_index: -1 });
    const lid = parseInt(langId, 10) || getBookLangId();
    return fetch("/ai/api/senses", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        term: cleanTerm,
        sentence: cleanZws(sentence),
        lang_id: lid
      })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !Array.isArray(d.senses)) return { senses: [], match_index: -1 };
        const senses = d.senses.map(normalizeSenseItem).filter(Boolean);
        return {
          senses: senses,
          match_index: typeof d.match_index === "number" ? d.match_index : -1
        };
      })
      .catch(function () { return { senses: [], match_index: -1 }; });
  }

  function createTermSenseApi(term, sentence, langId, langName) {
    const cleanTerm = cleanZws(term);
    if (!cleanTerm) return Promise.resolve(null);
    const lid = parseInt(langId, 10) || getBookLangId();
    const lname = String(langName || getBookLangName());
    return fetch("/ai/api/senses/create", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        term: cleanTerm,
        sentence: cleanZws(sentence),
        lang_id: lid,
        language_name: lname
      })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.error || !d.sense) return null;
        return normalizeSenseItem(d.sense);
      })
      .catch(function () { return null; });
  }

  function regenTermSenseApi(senseId, term, sentence, langName) {
    if (!senseId) return Promise.resolve(null);
    return fetch("/ai/api/senses/" + encodeURIComponent(String(senseId)) + "/regen", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        term: cleanZws(term),
        sentence: cleanZws(sentence),
        language_name: String(langName || getBookLangName())
      })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.error || !d.sense) return null;
        return normalizeSenseItem(d.sense);
      })
      .catch(function () { return null; });
  }

  function patchSenseTranslationApi(senseId, translation) {
    if (!senseId) return Promise.resolve(null);
    return fetch("/ai/api/senses/" + encodeURIComponent(String(senseId)), {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_translation: cleanZws(translation) })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function deleteTermSenseApi(senseId) {
    if (!senseId) return Promise.resolve(null);
    return fetch("/ai/api/senses/" + encodeURIComponent(String(senseId)), {
      method: "DELETE",
      credentials: "same-origin"
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function restoreTermSenseApi(snapshot) {
    if (!snapshot) return Promise.resolve(null);
    return fetch("/ai/api/senses/restore", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot: snapshot })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.error || !d.sense) return null;
        return normalizeSenseItem(d.sense);
      })
      .catch(function () { return null; });
  }

  function buildMirroredTranslation(pages, fallbackTranslation) {
    if (!Array.isArray(pages) || pages.length === 0) {
      return cleanZws(fallbackTranslation || "");
    }
    return pages
      .map(function (p) { return cleanZws(p && p.translation); })
      .filter(Boolean)
      .join("\n");
  }

  function applyLegacyFallbackToPages(pages, legacyWoTranslation) {
    if (!Array.isArray(pages) || pages.length === 0) return;
    const legacy = cleanZws(legacyWoTranslation || "");
    if (!legacy) return;
    const anyHasTrans = pages.some(function (p) { return Boolean(cleanZws(p && p.translation)); });
    if (!anyHasTrans) {
      pages[0].translation = legacy;
    }
  }

  function syncSwipeViewportHeight(viewportEl, activeIdx, animate) {
    if (!viewportEl) return;
    const slides = viewportEl.querySelectorAll(".lqt-sense-slide, .lmc-sense-slide");
    if (!slides || slides.length <= 1) {
      viewportEl.style.transition = "";
      viewportEl.style.height = "";
      return;
    }
    const idx = Math.max(0, Math.min(slides.length - 1, Number(activeIdx) || 0));
    const slide = slides[idx];
    const h = slide ? Math.ceil(slide.offsetHeight) : 0;
    if (h <= 0) return;
    if (!animate) {
      viewportEl.style.transition = "none";
      viewportEl.style.height = h + "px";
      void viewportEl.offsetHeight;
      viewportEl.style.transition = "";
    } else {
      viewportEl.style.transition = "height 260ms cubic-bezier(0.22, 1, 0.36, 1)";
      viewportEl.style.height = h + "px";
    }
  }

  function animateSenseDots(dotsRoot, activeIdx, shouldPulse) {
    if (!dotsRoot) return;
    const dots = dotsRoot.querySelectorAll(".lqt-dot, .lmc-sense-dot");
    for (let i = 0; i < dots.length; i++) {
      const dot = dots[i];
      const isAct = i === activeIdx;
      dot.classList.toggle("is-active", isAct);
      dot.setAttribute("aria-selected", isAct ? "true" : "false");
      if (dot._switchTimer) {
        clearTimeout(dot._switchTimer);
        dot._switchTimer = null;
      }
      dot.classList.remove("is-switching");
      if (isAct && shouldPulse) {
        void dot.offsetWidth;
        dot.classList.add("is-switching");
        dot._switchTimer = setTimeout(function () {
          dot._switchTimer = null;
          dot.classList.remove("is-switching");
        }, 260);
      }
    }
  }

  function attachHorizontalSwipe(containerEl, opts) {
    if (!containerEl || containerEl.dataset.luteSwipeBound === "1") return;
    containerEl.dataset.luteSwipeBound = "1";
    const fullPage = Boolean(opts && opts.fullPage);
    let dragging = false;
    let locked = null; // 'h' | 'v' | null
    let startX = 0;
    let startY = 0;
    let lastDx = 0;
    let lastMoveX = 0;
    let lastMoveTime = 0;
    let velocityX = 0;
    let activePointerId = null;
    let suppressClickUntil = 0;
    let overscrollArmed = false;
    let snapResetTimer = null;

    function getTrack() {
      return typeof opts.getTrack === "function" ? opts.getTrack() : containerEl;
    }

    function getIndicator() {
      return typeof opts.getOverscrollIndicator === "function" ? opts.getOverscrollIndicator() : null;
    }

    function canCreate() {
      return typeof opts.canOverscrollCreate === "function" && Boolean(opts.canOverscrollCreate());
    }

    function resetIndicator() {
      overscrollArmed = false;
      const ind = getIndicator();
      if (ind) {
        ind.classList.remove("is-visible", "is-armed");
        ind.style.opacity = "";
        ind.style.transform = "";
      }
    }

    function onMove(ev) {
      if (!dragging || ev.pointerId !== activePointerId) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (locked === null) {
        if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          locked = "h";
        } else {
          locked = "v";
          cleanup(false);
          return;
        }
      }
      if (locked !== "h") return;
      const count = typeof opts.getCount === "function" ? opts.getCount() : 0;
      const idx = typeof opts.getIndex === "function" ? opts.getIndex() : 0;
      const allowCreate = !fullPage && canCreate();
      if (count <= 1 && !allowCreate) return;

      const now = Date.now();
      const dt = Math.max(1, now - lastMoveTime);
      velocityX = (ev.clientX - lastMoveX) / dt;
      lastMoveX = ev.clientX;
      lastMoveTime = now;

      let effDx = dx;
      const atLeftEdge = idx === 0 && dx > 0;
      const atRightEdge = idx >= Math.max(0, count - 1) && dx < 0;

      if (atRightEdge && allowCreate) {
        // Elastic resistance while pulling left at the last sense to reveal '+'
        const pull = Math.abs(dx);
        const damped = Math.min(76, pull * 0.44);
        effDx = -damped;
        const armThreshold = 46;
        const progress = Math.min(1, damped / armThreshold);
        const armed = damped >= armThreshold;
        const ind = getIndicator();
        if (ind) {
          ind.classList.add("is-visible");
          ind.style.opacity = String(Math.min(1, Math.max(0.15, progress * 1.15)).toFixed(2));
          const shiftX = Math.max(0, 18 - progress * 18);
          const scale = armed ? 1.12 : (0.72 + progress * 0.28);
          ind.style.transform = "translate3d(" + shiftX.toFixed(1) + "px, -50%, 0) scale(" + scale.toFixed(2) + ")";
          if (armed !== overscrollArmed) {
            ind.classList.toggle("is-armed", armed);
          }
        }
        overscrollArmed = armed;
      } else {
        if (overscrollArmed || getIndicator()) {
          resetIndicator();
        }
        if (atLeftEdge || atRightEdge) {
          effDx = count <= 1 ? 0 : dx * 0.24;
        }
      }

      lastDx = effDx;
      const track = getTrack();
      if (track) {
        if (fullPage) {
          if (snapResetTimer) { clearTimeout(snapResetTimer); snapResetTimer = null; }
          track.style.transition = "none";
          track.style.transform = "translate3d(" + effDx.toFixed(1) + "px, 0, 0)";
        } else {
          const w = containerEl.offsetWidth || 280;
          const basePx = -idx * w;
          track.style.transition = "none";
          track.style.transform = "translate3d(" + (basePx + effDx).toFixed(1) + "px, 0, 0)";
        }
      }
    }

    function cleanup(commit) {
      const wasArmed = overscrollArmed;
      dragging = false;
      activePointerId = null;
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onCancel, true);
      resetIndicator();

      const track = getTrack();
      const count = typeof opts.getCount === "function" ? opts.getCount() : 0;
      const idx = typeof opts.getIndex === "function" ? opts.getIndex() : 0;

      if (commit && locked === "h" && wasArmed && typeof opts.onOverscrollCreate === "function") {
        suppressClickUntil = Date.now() + 180;
        if (track && !fullPage) {
          track.style.transition = "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)";
          track.style.transform = "translate3d(" + (-idx * 100) + "%, 0, 0)";
        }
        opts.onOverscrollCreate();
        return;
      }

      if (!commit) {
        if (track) {
          if (fullPage) {
            track.style.transition = "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)";
            track.style.transform = "translate3d(0, 0, 0)";
            snapResetTimer = setTimeout(function () {
              snapResetTimer = null;
              track.style.transition = "";
              track.style.transform = "";
            }, 250);
          } else if (count >= 1) {
            track.style.transition = "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)";
            track.style.transform = "translate3d(" + (-idx * 100) + "%, 0, 0)";
          }
        }
        return;
      }

      const w = containerEl.offsetWidth || 280;
      const threshold = Math.min(56, Math.max(30, w * 0.18));
      const isQuickFlick = Math.abs(velocityX) > 0.32 && Math.abs(lastDx) > 16;
      let nextIdx = idx;
      if (locked === "h" && count > 1 && (Math.abs(lastDx) > threshold || isQuickFlick)) {
        if (lastDx < 0 && idx < count - 1) nextIdx = idx + 1;
        else if (lastDx > 0 && idx > 0) nextIdx = idx - 1;
      }
      if (locked === "h" && Math.abs(lastDx) > 10) {
        suppressClickUntil = Date.now() + 140;
      }

      if (fullPage) {
        if (nextIdx !== idx && typeof opts.onChange === "function") {
          opts.onChange(nextIdx, nextIdx > idx ? 1 : -1);
        } else if (track) {
          track.style.transition = "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)";
          track.style.transform = "translate3d(0, 0, 0)";
          snapResetTimer = setTimeout(function () {
            snapResetTimer = null;
            track.style.transition = "";
            track.style.transform = "";
          }, 250);
        }
        return;
      }

      if (track && count >= 1) {
        track.style.transition = "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)";
        track.style.transform = "translate3d(" + (-nextIdx * 100) + "%, 0, 0)";
      }
      if (nextIdx !== idx && typeof opts.onChange === "function") {
        opts.onChange(nextIdx, nextIdx > idx ? 1 : -1);
      }
    }

    function onUp(ev) {
      if (!dragging || ev.pointerId !== activePointerId) return;
      cleanup(true);
    }

    function onCancel(ev) {
      if (!dragging || ev.pointerId !== activePointerId) return;
      cleanup(false);
    }

    containerEl.addEventListener("pointerdown", function (e) {
      if (e.button && e.button !== 0) return;
      if (typeof opts.canSwipe === "function" && !opts.canSwipe()) return;
      const count = typeof opts.getCount === "function" ? opts.getCount() : 0;
      const allowCreate = !fullPage && canCreate();
      if (count <= 1 && !allowCreate) return;
      const tgt = e.target;
      if (tgt && tgt.closest) {
        if (tgt.closest("input, textarea, select")) return;
        const hStrip = tgt.closest(".lqt-suggest-line, .lmc-synonyms-line, .lmc-meta-scroll-row");
        if (hStrip && hStrip.scrollWidth > hStrip.clientWidth + 4) return;
      }
      dragging = true;
      locked = null;
      overscrollArmed = false;
      startX = e.clientX;
      startY = e.clientY;
      lastMoveX = e.clientX;
      lastMoveTime = Date.now();
      velocityX = 0;
      lastDx = 0;
      activePointerId = e.pointerId;
      window.addEventListener("pointermove", onMove, { capture: true, passive: true });
      window.addEventListener("pointerup", onUp, { capture: true, passive: true });
      window.addEventListener("pointercancel", onCancel, { capture: true, passive: true });
    }, { passive: true });

    containerEl.addEventListener("click", function (e) {
      if (Date.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  function updateDomWordsAfterSave(termId, status, forceRefreshPage) {
    if (forceRefreshPage) {
      const bookIdEl = document.getElementById("book_id");
      const pageNumEl = document.getElementById("page_num");
      const theText = document.getElementById("thetext");
      if (bookIdEl && pageNumEl && theText && window.$) {
        const url = "/read/refresh_page/" + encodeURIComponent(bookIdEl.value) + "/" + encodeURIComponent(pageNumEl.value);
        if (window.LuteMediaSync && typeof window.LuteMediaSync.setTheTextRefreshing === "function") {
          window.LuteMediaSync.setTheTextRefreshing(true);
        }
        window.$(theText).load(url, function () {
          if (typeof window.add_status_classes === "function") window.add_status_classes();
          if (window.LuteMediaSync && typeof window.LuteMediaSync.onTheTextRefreshed === "function") {
            window.LuteMediaSync.onTheTextRefreshed();
          } else if (window.LuteMediaSync && typeof window.LuteMediaSync.renderFsSubtitle === "function") {
            window.LuteMediaSync.renderFsSubtitle();
          }
        });
        return;
      }
    }
    if (termId && status !== undefined && status !== null) {
      const cls = "status" + String(status);
      const nodes = document.querySelectorAll('#thetext span.word[data-wid="' + termId + '"]');
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        const prev = el.getAttribute("data-status-class");
        if (prev) el.classList.remove(prev);
        el.classList.remove("status0", "status1", "status2", "status3", "status4", "status5", "status98", "status99");
        el.setAttribute("data-status-class", cls);
        const showHl = typeof window._show_highlights === "function" ? window._show_highlights() : true;
        if (showHl) el.classList.add(cls);
      }
    }
    if (window.LuteMediaSync && typeof window.LuteMediaSync.renderFsSubtitle === "function") {
      window.LuteMediaSync.renderFsSubtitle();
    }
  }

  function highlightTermInSentence(sentence, term) {
    const safeSent = escapeHtml(cleanZws(sentence));
    const cleanTerm = cleanZws(term);
    if (!cleanTerm) return safeSent;
    try {
      const esc = cleanTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp("(" + esc + ")", "gi");
      return safeSent.replace(re, "<strong>$1</strong>");
    } catch (e) {
      return safeSent;
    }
  }

  function parseFetchResponse(r) {
    return r.text().then(function (txt) {
      let data = null;
      try {
        data = txt ? JSON.parse(txt) : null;
      } catch (e) {
        data = null;
      }
      let errorText = "";
      if (data && (data.error || data.reason || data.message)) {
        errorText = String(data.error || data.reason || data.message);
      } else if (!r.ok) {
        const plain = String(txt || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
        errorText = plain ? plain.slice(0, 140) : (r.statusText || "Request failed");
      }
      return {
        ok: r.ok,
        status: r.status,
        data: data,
        errorText: errorText
      };
    });
  }

  // =========================================================================
  // IMAGE LIGHTBOX
  // =========================================================================
  let lightboxEl = null;
  let lightboxOpen = false;
  let lightboxBackPushed = false;

  function ensureLightbox() {
    if (lightboxEl) return lightboxEl;
    lightboxEl = document.createElement("div");
    lightboxEl.id = "lute-mobile-lightbox";
    lightboxEl.className = "lute-mobile-lightbox";
    lightboxEl.innerHTML = '<img class="lute-lightbox-img" alt="Term image preview">';
    lightboxEl.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      closeLightbox();
    });
    document.body.appendChild(lightboxEl);
    return lightboxEl;
  }

  function openLightbox(src) {
    if (!src) return;
    const el = ensureLightbox();
    syncFullscreenMount(el);
    const img = el.querySelector("img");
    if (img) img.src = src;
    el.classList.add("is-open");
    lightboxOpen = true;
    if (!lightboxBackPushed && window.LuteMobileBackNav) {
      lightboxBackPushed = true;
      window.LuteMobileBackNav.push("mobile-lightbox", function () {
        lightboxBackPushed = false;
        closeLightbox();
      });
    }
  }

  function closeLightbox() {
    if (!lightboxEl || !lightboxOpen) return;
    lightboxOpen = false;
    lightboxEl.classList.remove("is-open");
    if (lightboxBackPushed && window.LuteMobileBackNav) {
      lightboxBackPushed = false;
      window.LuteMobileBackNav.popManual("mobile-lightbox");
    }
    if (lightboxEl.parentNode !== document.body) {
      document.body.appendChild(lightboxEl);
    }
  }

  // =========================================================================
  // EXPANDED FLOATING CARD (window.LuteMobileTermCard)
  // =========================================================================
  window.LuteMobileTermCard = (function () {
    const FS_WIDTH_KEY = "lute_mob_card_fs_width";
    const STD_MODELS = ["gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"];

    let backdropEl = null;
    let cardEl = null;
    let isOpen = false;
    let backPushed = false;
    let popoverOpen = false;
    let popoverBackPushed = false;
    let aiSettingsOpen = false;
    let aiSettingsBackPushed = false;
    let promptEditorOpen = false;
    let promptBackPushed = false;
    let deleteBarOpen = false;
    let deleteBackPushed = false;
    let activeTab = "term"; // 'term' | 'images' | 'sentences'
    let activeDrawer = null; // 'tags' | 'parent' | 'pron' | null
    let drawerBackPushed = false;
    let showingIpa = false;
    let showingParent = false;
    let showingParentIdx = 0;
    let editingTitle = false;
    let isDirty = false;
    let isSaving = false;
    let aiLoading = false;
    let reqSeq = 0;
    let toastTimer = null;
    let parentSearchTimer = null;
    let defaultSystemPrompt = "";

    let state = null;
    let aiData = null;
    let pages = [];
    let activePageIdx = 0;
    let undoSenseData = null;
    let undoTimer = null;
    let sentencesData = [];
    let sentencesCount = null;
    let bingImages = [];
    let bingLoading = false;
    let bingQuery = "";
    let aiSettings = {
      api_key: "",
      model_name: "gemini-3.5-flash-lite",
      native_language: "Spanish",
      system_prompt: "",
      default_system_prompt: "",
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

    function showToast(msg, durationMs, actionOpts) {
      if (!cardEl) return;
      const t = cardEl.querySelector(".lmc-toast");
      if (!t) return;
      if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
      if (actionOpts && actionOpts.label && typeof actionOpts.onAction === "function") {
        t.classList.add("has-action");
        t.innerHTML =
          '<span class="lmc-toast-msg">' + escapeHtml(msg) + "</span>" +
          '<button type="button" class="lmc-toast-action-btn">' + escapeHtml(actionOpts.label) + "</button>";
        const btn = t.querySelector(".lmc-toast-action-btn");
        if (btn) {
          btn.addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();
            t.classList.remove("is-visible", "has-action");
            if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
            actionOpts.onAction();
          });
        }
      } else {
        t.classList.remove("has-action");
        t.textContent = msg;
      }
      t.classList.add("is-visible");
      toastTimer = setTimeout(function () {
        t.classList.remove("is-visible", "has-action");
        toastTimer = null;
      }, durationMs || 1800);
    }

    function getActivePage() {
      if (!Array.isArray(pages) || pages.length === 0) return null;
      if (activePageIdx < 0) activePageIdx = 0;
      if (activePageIdx >= pages.length) activePageIdx = pages.length - 1;
      return pages[activePageIdx];
    }

    function syncActivePageToState() {
      const p = getActivePage();
      if (!p) {
        aiData = null;
        aiLoading = false;
        return;
      }
      aiData = p.ai || null;
      aiLoading = Boolean(p.loading);
      if (state) {
        state.translation = p.translation || "";
        if (aiData && aiData.part_of_speech && !hasTagCI(state.tags, aiData.part_of_speech)) {
          state.pendingPosTag = String(aiData.part_of_speech).trim().slice(0, 20);
        }
        if (aiData) applyAiAutoFill(aiData);
      }
    }

    let bodySlideTimer = null;

    function goToPage(idx, dirHint) {
      if (!Array.isArray(pages) || pages.length === 0) return;
      const clamped = Math.max(0, Math.min(pages.length - 1, Number(idx) || 0));
      if (clamped === activePageIdx) return;
      const prevIdx = activePageIdx;
      const dir = dirHint === -1 || dirHint === 1 ? dirHint : (clamped > prevIdx ? 1 : -1);
      activePageIdx = clamped;
      showingIpa = false;
      syncActivePageToState();
      renderHeader();
      renderEditorCol();
      renderDictCol();
      animateSenseDots(cardEl ? cardEl.querySelector(".lute-mob-status-capsule .lmc-sense-dots") : null, activePageIdx, true);

      const bodyEl = cardEl ? cardEl.querySelector(".lmc-body") : null;
      if (bodyEl) {
        const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (bodySlideTimer) {
          clearTimeout(bodySlideTimer);
          bodySlideTimer = null;
        }
        if (reduceMotion) {
          bodyEl.style.transition = "";
          bodyEl.style.transform = "";
          bodyEl.style.opacity = "";
        } else {
          const offsetPx = dir > 0 ? 44 : -44;
          bodyEl.style.transition = "none";
          bodyEl.style.transform = "translate3d(" + offsetPx + "px, 0, 0)";
          bodyEl.style.opacity = "0.28";
          void bodyEl.offsetWidth;
          bodyEl.style.transition = "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out";
          bodyEl.style.transform = "translate3d(0, 0, 0)";
          bodyEl.style.opacity = "1";
          bodySlideTimer = setTimeout(function () {
            bodySlideTimer = null;
            bodyEl.style.transition = "";
            bodyEl.style.transform = "";
            bodyEl.style.opacity = "";
          }, 260);
        }
      }
    }

    function copyTextToClipboard(text) {
      const clean = cleanZws(text);
      if (!clean) return;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(clean).then(function () {
          showToast("Sentence copied");
        }).catch(function () {
          fallbackCopyText(clean);
        });
        return;
      }
      fallbackCopyText(clean);
    }

    function fallbackCopyText(text) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        showToast("Sentence copied");
      } catch (e) {
        showToast("Copy failed");
      }
    }

    function stripHtmlText(html) {
      const d = document.createElement("div");
      d.innerHTML = String(html || "");
      return cleanZws(d.textContent || "");
    }

    function applySavedFsWidth() {
      if (!cardEl) return;
      try {
        const saved = window.localStorage.getItem(FS_WIDTH_KEY);
        if (saved && /^\d+px$/.test(saved)) {
          const px = Math.max(310, Math.min(window.innerWidth - 20, parseInt(saved, 10)));
          cardEl.style.setProperty("--lmc-fs-width", px + "px");
        } else {
          cardEl.style.removeProperty("--lmc-fs-width");
        }
      } catch (e) {}
    }

    let lastSplitCheckWidth = -1;
    let lastSplitCheckFs = false;
    let fsBaseHeight = 0;
    let fsBaseWidth = 0;
    let kbSettleTimer = null;
    let kbFallbackTimer = null;
    let kbSettling = false;
    let kbActive = false;

    function isSplitMode() {
      return Boolean(cardEl && cardEl.classList.contains("is-fs-split"));
    }

    function updateFsSplitMode(force) {
      if (!cardEl || (!isOpen && !force)) return;
      if (!force && (kbSettling || kbActive)) return;
      const inFs = document.body.classList.contains("media-fullscreen-active");
      const actualW = Math.floor(cardEl.getBoundingClientRect().width || 0);
      if (!force && inFs === lastSplitCheckFs && Math.abs(actualW - lastSplitCheckWidth) < 2) {
        return;
      }
      lastSplitCheckFs = inFs;
      lastSplitCheckWidth = actualW;
      const circlesEl = cardEl.querySelector(".lute-mob-status-capsule .lute-mob-status-circles");
      const natCapW = circlesEl ? Math.max(284, Math.ceil(circlesEl.scrollWidth + 16)) : 284;
      const minSplitW = (natCapW + 22) * 2;
      const prevSplit = cardEl.classList.contains("is-fs-split");
      const nextSplit = Boolean(inFs && actualW >= minSplitW);
      cardEl.classList.toggle("is-fs-split", nextSplit);
      if (prevSplit !== nextSplit && state) {
        renderEditorCol();
        renderDictCol();
      }
    }

    function clearFsKeyboardTimers() {
      if (kbSettleTimer) {
        clearTimeout(kbSettleTimer);
        kbSettleTimer = null;
      }
      if (kbFallbackTimer) {
        clearTimeout(kbFallbackTimer);
        kbFallbackTimer = null;
      }
    }

    function clearFsKeyboardViewport() {
      clearFsKeyboardTimers();
      kbSettling = false;
      kbActive = false;
      if (!cardEl) return;
      cardEl.classList.remove("is-kb-open", "is-kb-tight", "is-kb-settling");
      cardEl.style.removeProperty("--lmc-fs-top");
      cardEl.style.removeProperty("--lmc-fs-height");
      cardEl.style.removeProperty("--lmc-fs-lock-width");
    }

    function scrollFocusedInputIntoPane(targetEl) {
      if (!cardEl || !targetEl || !cardEl.contains(targetEl)) return;
      const pane = targetEl.closest(".lmc-left-pane, .lmc-right-pane, .lmc-settings-body, .lmc-body");
      if (!pane) return;
      const paneRect = pane.getBoundingClientRect();
      const elRect = targetEl.getBoundingClientRect();
      if (paneRect.height <= 0) return;
      const padTop = 10;
      const padBottom = 18;
      if (elRect.bottom > paneRect.bottom - padBottom) {
        pane.scrollTop += (elRect.bottom - (paneRect.bottom - padBottom));
      } else if (elRect.top < paneRect.top + padTop) {
        pane.scrollTop -= ((paneRect.top + padTop) - elRect.top);
      }
    }

    function beginFsKeyboardSettle(targetEl) {
      if (!cardEl || !isOpen || !document.body.classList.contains("media-fullscreen-active")) return;
      if (!kbActive && !kbSettling) {
        const rect = cardEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          cardEl.style.setProperty("--lmc-fs-top", Math.round(rect.top) + "px");
          cardEl.style.setProperty("--lmc-fs-height", Math.round(rect.height) + "px");
          cardEl.style.setProperty("--lmc-fs-lock-width", Math.round(rect.width) + "px");
          cardEl.classList.add("is-kb-settling");
          kbSettling = true;
        }
      }
      scheduleFsKeyboardSync(110, targetEl);
      if (kbFallbackTimer) clearTimeout(kbFallbackTimer);
      kbFallbackTimer = setTimeout(function () {
        kbFallbackTimer = null;
        if (kbSettling) {
          syncFsKeyboardViewport(targetEl);
        }
      }, 320);
    }

    function scheduleFsKeyboardSync(delayMs, targetEl) {
      if (!cardEl || !isOpen || !document.body.classList.contains("media-fullscreen-active")) {
        clearFsKeyboardViewport();
        return;
      }
      if (kbSettleTimer) clearTimeout(kbSettleTimer);
      kbSettleTimer = setTimeout(function () {
        kbSettleTimer = null;
        syncFsKeyboardViewport(targetEl);
      }, delayMs);
    }

    function syncFsKeyboardViewport(preferredTarget) {
      if (!cardEl || !isOpen || !document.body.classList.contains("media-fullscreen-active")) {
        clearFsKeyboardViewport();
        return;
      }
      const vv = window.visualViewport;
      const activeEl = document.activeElement;
      const focusTarget = (preferredTarget && cardEl.contains(preferredTarget)) ? preferredTarget : activeEl;
      const isTextInputFocused = Boolean(
        activeEl &&
        cardEl.contains(activeEl) &&
        (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.isContentEditable)
      );
      if (!vv) {
        if (!isTextInputFocused) clearFsKeyboardViewport();
        return;
      }
      const vvH = Math.round(vv.height || 0);
      const vvTop = Math.round(vv.offsetTop || 0);
      const layoutH = Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0, fsBaseHeight || 0);
      if (!isTextInputFocused && vvH >= layoutH - 40) {
        fsBaseHeight = Math.max(fsBaseHeight, vvH);
      }
      const kbThreshold = Math.max(105, Math.min(140, Math.round(layoutH * 0.25)));
      const kbOpen = vvH > 0 && (layoutH - vvH > kbThreshold);
      if (kbOpen) {
        clearFsKeyboardTimers();
        kbSettling = false;
        kbActive = true;
        if (!cardEl.style.getPropertyValue("--lmc-fs-lock-width")) {
          const w = Math.round(cardEl.getBoundingClientRect().width || 0);
          if (w > 0) cardEl.style.setProperty("--lmc-fs-lock-width", w + "px");
        }
        const topPx = Math.max(4, vvTop + 6);
        const heightPx = Math.max(132, vvH - 12);
        cardEl.style.setProperty("--lmc-fs-top", topPx + "px");
        cardEl.style.setProperty("--lmc-fs-height", heightPx + "px");
        cardEl.classList.remove("is-kb-settling");
        cardEl.classList.add("is-kb-open");
        cardEl.classList.toggle("is-kb-tight", heightPx < 250);
        if (isTextInputFocused && focusTarget) {
          requestAnimationFrame(function () {
            scrollFocusedInputIntoPane(focusTarget);
          });
        }
      } else {
        const wasLocked = kbActive || kbSettling;
        clearFsKeyboardViewport();
        if (wasLocked) {
          updateFsSplitMode(false);
        }
      }
    }

    function attachResizeHandles() {
      if (!cardEl) return;
      const handles = cardEl.querySelectorAll(".lmc-fs-resize-handle");
      const badge = cardEl.querySelector(".lmc-fs-resize-badge");
      for (let i = 0; i < handles.length; i++) {
        (function (handle) {
          handle.addEventListener("pointerdown", function (e) {
            if (!document.body.classList.contains("media-fullscreen-active")) return;
            e.preventDefault();
            e.stopPropagation();
            const side = handle.getAttribute("data-fs-resize");
            const startX = e.clientX;
            const startW = cardEl.getBoundingClientRect().width;
            const maxW = Math.max(310, window.innerWidth - 20);
            let latestW = startW;
            let rafId = 0;
            try { handle.setPointerCapture(e.pointerId); } catch (err) {}
            handle.classList.add("is-dragging");
            if (badge) badge.classList.add("is-visible");

            function onMove(ev) {
              const dx = ev.clientX - startX;
              const delta = side === "right" ? dx * 2 : -dx * 2;
              latestW = Math.round(Math.max(310, Math.min(maxW, startW + delta)));
              if (!rafId) {
                rafId = window.requestAnimationFrame(function () {
                  rafId = 0;
                  cardEl.style.setProperty("--lmc-fs-width", latestW + "px");
                  updateFsSplitMode();
                  if (badge) {
                    const pct = Math.round((latestW / Math.max(1, window.innerWidth)) * 100);
                    badge.textContent = pct + "%";
                  }
                });
              }
            }

            function onUp() {
              if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
              }
              handle.classList.remove("is-dragging");
              if (badge) badge.classList.remove("is-visible");
              window.removeEventListener("pointermove", onMove);
              window.removeEventListener("pointerup", onUp);
              window.removeEventListener("pointercancel", onUp);
              try {
                window.localStorage.setItem(FS_WIDTH_KEY, Math.round(latestW) + "px");
              } catch (err) {}
              updateFsSplitMode();
            }

            window.addEventListener("pointermove", onMove);
            window.addEventListener("pointerup", onUp);
            window.addEventListener("pointercancel", onUp);
          });
        })(handles[i]);
      }
    }

    function ensureCardDom() {
      if (cardEl && backdropEl) return;

      backdropEl = document.createElement("div");
      backdropEl.id = "lute-mobile-card-backdrop";
      backdropEl.className = "lute-mob-card-backdrop";
      backdropEl.style.display = "none";
      backdropEl.addEventListener("click", function (e) {
        if (e.target === backdropEl) close();
      });

      cardEl = document.createElement("div");
      cardEl.id = "lute-mobile-term-card";
      cardEl.className = "lute-mobile-term-card";
      cardEl.style.display = "none";
      cardEl.setAttribute("role", "dialog");
      cardEl.setAttribute("aria-modal", "true");

      cardEl.innerHTML = [
        '<div class="lmc-fs-resize-handle is-left" data-fs-resize="left" aria-hidden="true"></div>',
        '<div class="lmc-fs-resize-handle is-right" data-fs-resize="right" aria-hidden="true"></div>',
        '<div class="lmc-fs-resize-badge" aria-hidden="true"></div>',

        '<div class="lmc-top-chrome">',
        '<div class="lmc-header">',
        '  <div class="lmc-nav-circles" role="tablist" aria-label="Term sections">',
        '    <button type="button" class="lmc-circle-btn lmc-nav-circle is-active" data-lmc-action="switch-tab" data-tab="term" role="tab" aria-selected="true" aria-label="Term">' + ICONS.book + "</button>",
        '    <button type="button" class="lmc-circle-btn lmc-nav-circle" data-lmc-action="switch-tab" data-tab="images" role="tab" aria-selected="false" aria-label="Images">' + ICONS.image + '<span class="lmc-nav-dot"></span></button>',
        '    <button type="button" class="lmc-circle-btn lmc-nav-circle" data-lmc-action="switch-tab" data-tab="sentences" role="tab" aria-selected="false" aria-label="Sentences">' + ICONS.sentences + '<span class="lmc-nav-badge is-hidden"></span></button>',
        "  </div>",
        '  <div class="lmc-header-right">',
        '    <button type="button" id="exp-settings-btn" class="lmc-circle-btn is-ghost" data-lmc-action="toggle-popover" aria-label="More options">' + ICONS.more + "</button>",
        '    <button type="button" id="exp-delete-btn" class="lmc-circle-btn is-danger is-sm lmc-delete-btn is-hidden" data-lmc-action="toggle-delete" aria-label="Delete term">' + ICONS.trashSm + "</button>",
        '    <button type="button" id="exp-close-btn" class="lmc-circle-btn is-ghost" data-lmc-action="close" aria-label="Close">' + ICONS.close + "</button>",
        "  </div>",
        "</div>",

        '<div id="exp-settings-popover" class="exp-settings-popover">',
        '  <button type="button" class="exp-pop-item" data-lmc-action="regen-ai">' + ICONS.refresh + "<span>Regenerate AI</span></button>",
        '  <button type="button" class="exp-pop-item" data-lmc-action="edit-title">' + ICONS.edit + "<span>Edit term text</span></button>",
        '  <div class="exp-pop-sep"></div>',
        '  <button type="button" class="exp-pop-item is-accent" data-lmc-action="open-ai-settings">',
        '    <span class="exp-pop-item-left">' + ICONS.settings + "<span>AI &amp; Audio Settings</span></span>",
        "    " + ICONS.chevronRight,
        "  </button>",
        "</div>",

        '<div id="exp-delete-popover" class="lmc-delete-popover" role="alertdialog" aria-label="Delete term confirmation">',
        '  <span class="lmc-delete-msg">Delete term?</span>',
        '  <div class="lmc-delete-actions">',
        '    <button type="button" class="lmc-del-cancel" data-lmc-action="cancel-delete">Cancel</button>',
        '    <button type="button" class="lmc-del-confirm" data-lmc-action="confirm-delete">Delete</button>',
        "  </div>",
        "</div>",

        '<div class="lmc-term-bar">',
        '  <div class="lmc-term-bar-left">',
        '    <button type="button" class="lmc-title-btn" data-lmc-action="toggle-ipa"></button>',
        '    <input type="text" class="lmc-term-edit-input" style="display:none;" enterkeyhint="done" aria-label="Edit term text">',
        '    <button type="button" class="lmc-circle-btn is-sm lmc-audio-btn" data-lmc-action="audio" aria-label="Play audio">' + ICONS.speakerSmClean + "</button>",
        '    <button type="button" class="lmc-circle-btn is-sm lmc-parent-btn is-hidden" data-lmc-action="toggle-parent" aria-label="Toggle parent term">' + ICONS.branch + "</button>",
        "  </div>",
        "</div>",
        "</div>",

        '<div class="lmc-content-wrap">',
        '  <div class="lmc-body">',
        '    <div class="lmc-left-pane">',
        '      <div class="lmc-editor-col"></div>',
        "    </div>",
        '    <div class="lmc-right-pane">',
        '      <div class="lmc-tab-panel is-active" data-panel="term">',
        '        <div class="lmc-dict-col"></div>',
        "      </div>",
        '      <div class="lmc-tab-panel" data-panel="images">',
        '        <div class="lmc-images-panel"></div>',
        "      </div>",
        '      <div class="lmc-tab-panel" data-panel="sentences">',
        '        <div class="lmc-sentences-panel"></div>',
        "      </div>",
        "    </div>",
        "  </div>",
        '  <button type="button" class="lmc-save-fab" data-lmc-action="save" aria-label="Save changes">' + ICONS.floppy + "</button>",
        '  <div class="lute-mob-status-capsule"></div>',
        "</div>",

        '<div class="lmc-settings-subview" aria-hidden="true" inert>',
        '  <div class="lmc-subview-hdr">',
        '    <button type="button" class="lmc-circle-btn is-ghost" data-lmc-action="close-ai-settings" aria-label="Back">' + ICONS.arrowBack + "</button>",
        '    <span class="lmc-subview-title">AI &amp; Audio Settings</span>',
        '    <button type="button" class="lmc-circle-btn is-contrast" data-lmc-action="save-ai-settings" aria-label="Save settings">' + ICONS.check + "</button>",
        "  </div>",
        '  <div class="lmc-settings-body">',
        '    <div class="lmc-rm-group">',
        '      <div class="lmc-rm-label">AI Provider</div>',
        '      <div class="lmc-rm-subcard">',
        '        <div class="lmc-rm-row">',
        '          <div class="lmc-rm-row-top">',
        '            <span class="lmc-rm-field-title">Gemini API Key</span>',
        '            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" class="lmc-rm-link">Get free key ↗</a>',
        "          </div>",
        '          <div class="lmc-key-wrap">',
        '            <input type="text" class="lmc-rm-input lmc-key-masked" data-ai-field="gemini_api_key" placeholder="Paste Gemini API key (AIzaSy...)" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true">',
        '            <button type="button" class="lmc-eye-btn" data-lmc-action="toggle-key-vis" data-target="gemini_api_key" aria-label="Show or hide key">' + ICONS.eye + "</button>",
        "          </div>",
        "        </div>",
        '        <div class="lmc-rm-row">',
        '          <span class="lmc-rm-field-title">Gemini Model</span>',
        '          <select class="lmc-rm-select" data-ai-field="model_select">',
        '            <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Default)</option>',
        '            <option value="gemini-2.5-flash">gemini-2.5-flash</option>',
        '            <option value="gemini-2.0-flash">gemini-2.0-flash</option>',
        '            <option value="custom">Custom Model...</option>',
        "          </select>",
        '          <input type="text" class="lmc-rm-input" data-ai-field="custom_model" placeholder="e.g. gemini-2.5-pro" style="display:none;">',
        "        </div>",
        '        <div class="lmc-rm-row">',
        '          <span class="lmc-rm-field-title">Native Language (Translations)</span>',
        '          <input type="text" class="lmc-rm-input" data-ai-field="native_language" placeholder="e.g. Spanish, German, French">',
        "        </div>",
        '        <button type="button" class="lmc-rm-nav-btn" data-lmc-action="open-prompt-editor">',
        '          <span class="lmc-rm-field-title">System Prompt</span>',
        '          <span class="lmc-rm-nav-right"><span data-role="prompt-status">Default</span>' + ICONS.chevronRight + "</span>",
        "        </button>",
        "      </div>",
        "    </div>",

        '    <div class="lmc-rm-group">',
        '      <div class="lmc-rm-label">Audio &amp; TTS · <span data-role="settings-lang-label">English</span></div>',
        '      <div class="lmc-rm-subcard">',
        '        <div class="lmc-rm-row is-inline">',
        '          <span class="lmc-rm-row-text">Auto-play in <strong data-role="autoplay-lang-label">English</strong></span>',
        '          <label class="lmc-rm-switch"><input type="checkbox" data-ai-field="audio_autoplay"><span class="lmc-rm-slider"></span></label>',
        "        </div>",
        '        <div class="lmc-rm-row">',
        '          <span class="lmc-rm-field-title">TTS Provider</span>',
        '          <select class="lmc-rm-select" data-ai-field="audio_provider">',
        '            <option value="edge-tts">Edge Neural TTS (Free)</option>',
        '            <option value="elevenlabs">ElevenLabs (API Key)</option>',
        "          </select>",
        "        </div>",
        '        <div class="lmc-rm-row" data-role="elevenlabs-row" style="display:none;">',
        '          <span class="lmc-rm-field-title">ElevenLabs API Key</span>',
        '          <div class="lmc-key-wrap">',
        '            <input type="text" class="lmc-rm-input lmc-key-masked" data-ai-field="elevenlabs_api_key" placeholder="sk_..." autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true">',
        '            <button type="button" class="lmc-eye-btn" data-lmc-action="toggle-key-vis" data-target="elevenlabs_api_key" aria-label="Show or hide key">' + ICONS.eye + "</button>",
        "          </div>",
        "        </div>",
        '        <div class="lmc-rm-row">',
        '          <span class="lmc-rm-field-title">Playback Speed</span>',
        '          <select class="lmc-rm-select" data-ai-field="audio_rate">',
        '            <option value="-15%">Very Slow (-15%)</option>',
        '            <option value="-10%">Slightly Slow (-10% · Recommended)</option>',
        '            <option value="0%">Normal (0%)</option>',
        '            <option value="+10%">Fast (+10%)</option>',
        "          </select>",
        "        </div>",
        '        <div class="lmc-rm-row">',
        '          <span class="lmc-rm-field-title">TTS Voice (<span data-role="voice-lang-label">English</span>)</span>',
        '          <input type="text" class="lmc-rm-input" data-ai-field="audio_voice" placeholder="e.g. fr-FR-HenriNeural">',
        "        </div>",
        "      </div>",
        "    </div>",

        '    <div class="lmc-rm-group">',
        '      <div class="lmc-rm-label">Display</div>',
        '      <div class="lmc-rm-subcard">',
        '        <div class="lmc-rm-row is-inline">',
        '          <span class="lmc-rm-row-text">Show IPA on short terms</span>',
        '          <label class="lmc-rm-switch"><input type="checkbox" data-setting="show_ipa"><span class="lmc-rm-slider"></span></label>',
        "        </div>",
        "      </div>",
        "    </div>",

        '    <div class="lmc-rm-group">',
        '      <div class="lmc-rm-label">Storage &amp; Cache</div>',
        '      <div class="lmc-rm-subcard">',
        '        <div class="lmc-rm-row is-inline">',
        '          <div class="lmc-cache-meta">',
        '            <div class="lmc-rm-field-title">Audio Cache</div>',
        '            <div class="lmc-cache-stats" data-role="audio-cache-stats">0 audios · 0 B</div>',
        "          </div>",
        '          <div class="lmc-cache-actions" data-cache-group="audio">',
        '            <button type="button" class="lmc-circle-btn is-danger is-sm lmc-cache-trigger" data-lmc-action="ask-clear-cache" data-cache="audio" aria-label="Clear audio cache">' + ICONS.trashSm + "</button>",
        '            <div class="lmc-cache-confirm">',
        '              <button type="button" class="lmc-chip-btn lmc-cache-cancel" data-lmc-action="cancel-clear-cache" data-cache="audio">Cancel</button>',
        '              <button type="button" class="lmc-circle-btn is-danger is-sm" data-lmc-action="confirm-clear-cache" data-cache="audio" aria-label="Confirm clear audio cache">' + ICONS.checkSm + "</button>",
        "            </div>",
        "          </div>",
        "        </div>",
        '        <div class="lmc-rm-row is-inline">',
        '          <div class="lmc-cache-meta">',
        '            <div class="lmc-rm-field-title">Definitions Cache</div>',
        '            <div class="lmc-cache-stats" data-role="def-cache-stats">0 definitions · 0 B</div>',
        "          </div>",
        '          <div class="lmc-cache-actions" data-cache-group="defs">',
        '            <button type="button" class="lmc-circle-btn is-danger is-sm lmc-cache-trigger" data-lmc-action="ask-clear-cache" data-cache="defs" aria-label="Clear definitions cache">' + ICONS.trashSm + "</button>",
        '            <div class="lmc-cache-confirm">',
        '              <button type="button" class="lmc-chip-btn lmc-cache-cancel" data-lmc-action="cancel-clear-cache" data-cache="defs">Cancel</button>',
        '              <button type="button" class="lmc-circle-btn is-danger is-sm" data-lmc-action="confirm-clear-cache" data-cache="defs" aria-label="Confirm clear definitions cache">' + ICONS.checkSm + "</button>",
        "            </div>",
        "          </div>",
        "        </div>",
        "      </div>",
        "    </div>",
        "  </div>",
        "</div>",

        '<div class="lmc-prompt-subview" aria-hidden="true" inert>',
        '  <div class="lmc-subview-hdr">',
        '    <button type="button" class="lmc-circle-btn is-ghost" data-lmc-action="close-prompt-editor" aria-label="Back">' + ICONS.arrowBack + "</button>",
        '    <span class="lmc-subview-title">System Prompt</span>',
        '    <div class="lmc-subview-hdr-actions">',
        '      <button type="button" class="lmc-circle-btn is-ghost" data-lmc-action="reset-prompt" aria-label="Reset to default">' + ICONS.reset + "</button>",
        '      <button type="button" class="lmc-circle-btn is-contrast" data-lmc-action="apply-prompt" aria-label="Apply prompt">' + ICONS.check + "</button>",
        "    </div>",
        "  </div>",
        '  <div class="lmc-prompt-body">',
        '    <textarea class="lmc-prompt-textarea" data-ai-field="system_prompt" spellcheck="false"></textarea>',
        "  </div>",
        "</div>",

        '<div class="lmc-toast" role="status" aria-live="polite"></div>'
      ].join("");

      document.body.appendChild(backdropEl);
      document.body.appendChild(cardEl);

      attachResizeHandles();
      const bodySwipeEl = cardEl.querySelector(".lmc-body");
      if (bodySwipeEl) {
        attachHorizontalSwipe(bodySwipeEl, {
          fullPage: true,
          canSwipe: function () {
            return activeTab === "term" && !popoverOpen && !deleteBarOpen && !aiSettingsOpen && !promptEditorOpen;
          },
          getCount: function () { return pages.length; },
          getIndex: function () { return activePageIdx; },
          onChange: function (nextIdx, dir) { goToPage(nextIdx, dir); }
        });
      }
      cardEl.addEventListener("click", handleCardClick);
      cardEl.addEventListener("input", handleCardInput);
      cardEl.addEventListener("change", handleCardChange);
      cardEl.addEventListener("keydown", handleCardKeydown);
      cardEl.addEventListener("submit", handleCardSubmit);
      cardEl.addEventListener("focusin", function (e) {
        if (!isOpen || !document.body.classList.contains("media-fullscreen-active")) return;
        const t = e.target;
        if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) {
          beginFsKeyboardSettle(t);
        }
      });
      cardEl.addEventListener("focusout", function () {
        if (!isOpen || !document.body.classList.contains("media-fullscreen-active")) return;
        scheduleFsKeyboardSync(140);
      });
      window.addEventListener("resize", function () {
        const curW = window.innerWidth || 0;
        if (fsBaseWidth > 0 && Math.abs(curW - fsBaseWidth) > 140) {
          fsBaseWidth = curW;
          fsBaseHeight = Math.max(
            window.innerHeight || 0,
            document.documentElement.clientHeight || 0,
            (window.visualViewport && Math.round(window.visualViewport.height || 0)) || 0
          );
          clearFsKeyboardViewport();
        }
        updateFsSplitMode(false);
        scheduleFsKeyboardSync(95);
      });
      if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", function () {
          scheduleFsKeyboardSync(kbActive ? 65 : 95);
        });
        window.visualViewport.addEventListener("scroll", function () {
          if (kbActive) scheduleFsKeyboardSync(50);
        });
      }
      if (window.ResizeObserver) {
        new ResizeObserver(function () { updateFsSplitMode(false); }).observe(cardEl);
      }
    }

    function markDirty() {
      isDirty = true;
      if (cardEl) {
        cardEl.classList.add("is-dirty");
        const fab = cardEl.querySelector(".lmc-save-fab");
        const body = cardEl.querySelector(".lmc-body");
        if (fab) fab.classList.add("is-visible");
        if (body) body.classList.add("has-fab");
      }
    }

    function clearDirty() {
      isDirty = false;
      if (cardEl) {
        cardEl.classList.remove("is-dirty");
        const fab = cardEl.querySelector(".lmc-save-fab");
        const body = cardEl.querySelector(".lmc-body");
        if (fab) fab.classList.remove("is-visible");
        if (body) body.classList.remove("has-fab");
      }
    }

    function renderNavTabs() {
      if (!cardEl) return;
      cardEl.setAttribute("data-active-tab", activeTab);
      const btns = cardEl.querySelectorAll(".lmc-nav-circle");
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        const t = b.getAttribute("data-tab");
        const active = t === activeTab;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
        if (t === "images") {
          b.classList.toggle("has-dot", Boolean(state && state.image_url));
        }
        if (t === "sentences") {
          const badge = b.querySelector(".lmc-nav-badge");
          if (badge) {
            if (sentencesCount && sentencesCount > 0) {
              badge.textContent = sentencesCount > 99 ? "99+" : String(sentencesCount);
              badge.classList.remove("is-hidden");
            } else {
              badge.classList.add("is-hidden");
            }
          }
        }
      }

      const panels = cardEl.querySelectorAll(".lmc-tab-panel");
      for (let j = 0; j < panels.length; j++) {
        panels[j].classList.toggle("is-active", panels[j].getAttribute("data-panel") === activeTab);
      }

      const termBar = cardEl.querySelector(".lmc-term-bar");
      if (termBar) termBar.classList.toggle("is-hidden", activeTab !== "term");
    }

    function switchTab(tabName) {
      if (!tabName || activeTab === tabName) return;
      activeTab = tabName;
      setPopoverOpen(false);
      renderNavTabs();
      const body = cardEl ? cardEl.querySelector(".lmc-body") : null;
      if (body) body.scrollTop = 0;
      const rightPane = cardEl ? cardEl.querySelector(".lmc-right-pane") : null;
      if (rightPane) rightPane.scrollTop = 0;
      if (activeTab === "images") {
        renderImagesPanel();
        if (bingImages.length === 0 && !bingLoading) {
          runBingSearch();
        }
      } else if (activeTab === "sentences") {
        renderSentencesPanel();
      }
    }

    function getEffectiveParents() {
      if (!state) return [];
      if (Array.isArray(state.parents) && state.parents.length > 0) return state.parents.slice();
      if (state.pendingParent) return [state.pendingParent];
      return [];
    }

    function getEffectiveRomanization() {
      if (!state) return "";
      return cleanZws(state.romanization) || cleanZws(state.pendingIpa) || "";
    }

    function applyAiAutoFill(ai) {
      if (!state || !ai) return;
      const lemma = cleanZws(ai.lemma || "");
      if (
        (!Array.isArray(state.parents) || state.parents.length === 0) &&
        !state.parentDismissed &&
        lemma &&
        lemma.toLowerCase() !== cleanZws(state.text).toLowerCase()
      ) {
        state.pendingParent = lemma;
      }
      const ipa = cleanZws(ai.ipa || "");
      if (!cleanZws(state.romanization) && !state.ipaDismissed && ipa) {
        state.pendingIpa = ipa;
      }
    }

    function hasTranslationToken(rawVal) {
      if (!state) return false;
      const val = cleanZws(rawVal).toLowerCase();
      if (!val) return false;
      const parts = String(state.translation || "").split(/[;\n]+/).map(function (s) { return cleanZws(s).toLowerCase(); }).filter(Boolean);
      return parts.indexOf(val) !== -1;
    }

    function syncToggleChipStates() {
      if (!cardEl) return;
      const chips = cardEl.querySelectorAll('[data-lmc-action="toggle-meaning"]');
      for (let i = 0; i < chips.length; i++) {
        const chip = chips[i];
        const added = hasTranslationToken(chip.getAttribute("data-val"));
        chip.classList.toggle("is-added", added);
        const badge = chip.querySelector(".lmc-tc-badge");
        if (badge) badge.textContent = added ? "✓" : "+";
      }
    }

    function toggleTranslationToken(rawVal) {
      if (!state) return;
      const val = cleanZws(rawVal);
      if (!val) return;
      const lower = val.toLowerCase();
      const parts = String(state.translation || "").split(/[;\n]+/).map(function (s) { return cleanZws(s); }).filter(Boolean);
      const next = [];
      let removed = false;
      for (let i = 0; i < parts.length; i++) {
        if (parts[i].toLowerCase() === lower) {
          removed = true;
        } else {
          next.push(parts[i]);
        }
      }
      if (!removed) next.push(val);
      state.translation = next.join("; ");
      const activeP = getActivePage();
      if (activeP) activeP.translation = state.translation;
      markDirty();
      const ta = cardEl ? cardEl.querySelector(".lmc-translation-input") : null;
      if (ta) ta.value = state.translation;
      syncToggleChipStates();
    }

    function renderHeader() {
      if (!cardEl || !state) return;
      const titleBtn = cardEl.querySelector(".lmc-title-btn");
      const titleInput = cardEl.querySelector(".lmc-term-edit-input");
      const parentBtn = cardEl.querySelector(".lmc-parent-btn");
      const delBtn = cardEl.querySelector("#exp-delete-btn");
      const effParents = getEffectiveParents();
      const canIpa = Boolean(isShowIpaEnabled() && isShortForIpa(state.text) && aiData && aiData.ipa);

      if (parentBtn) {
        parentBtn.classList.toggle("is-hidden", effParents.length === 0 || editingTitle);
        parentBtn.classList.toggle("is-active", Boolean(showingParent && effParents.length > 0));
      }

      if (editingTitle) {
        titleBtn.style.display = "none";
        titleInput.style.display = "block";
        if (document.activeElement !== titleInput) {
          titleInput.value = state.text || "";
          setTimeout(function () { try { titleInput.focus(); titleInput.select(); } catch (e) {} }, 20);
        }
      } else {
        titleInput.style.display = "none";
        titleBtn.style.display = "inline-flex";
        if (showingParent && effParents.length > 0) {
          const pText = effParents[showingParentIdx % effParents.length];
          titleBtn.textContent = pText;
          titleBtn.classList.remove("is-showing-ipa", "has-ipa");
        } else if (canIpa && showingIpa) {
          titleBtn.textContent = aiData.ipa;
          titleBtn.classList.add("is-showing-ipa", "has-ipa");
        } else {
          titleBtn.textContent = state.text || "";
          titleBtn.classList.remove("is-showing-ipa");
          titleBtn.classList.toggle("has-ipa", canIpa);
        }
      }

      if (delBtn) {
        const isPageDel = Array.isArray(pages) && pages.length >= 2;
        const canDel = isPageDel || Boolean(state.id && Number(state.id) > 0);
        delBtn.classList.toggle("is-hidden", !canDel);
        delBtn.classList.toggle("is-page-delete", isPageDel);
        delBtn.setAttribute("aria-label", isPageDel ? "Delete this sense" : "Delete term");
      }
    }

    function renderStatusCapsule() {
      if (!cardEl || !state) return;
      const cap = cardEl.querySelector(".lute-mob-status-capsule");
      if (!cap) return;
      const hasMulti = Array.isArray(pages) && pages.length > 1;
      const safeIdx = hasMulti ? Math.max(0, Math.min(pages.length - 1, activePageIdx)) : 0;
      cap.classList.toggle("has-sense-dots", hasMulti);
      let html =
        '<div class="lmc-capsule-top-row">' +
        renderStatusCirclesHtml(state.status, 'data-lmc-action="set-status"') +
        '<span class="lmc-capsule-save-wrap">' +
        '  <span class="lmc-capsule-sep" aria-hidden="true"></span>' +
        '  <button type="button" class="lmc-capsule-save-btn" data-lmc-action="save" aria-label="Save changes">' + ICONS.floppy + "</button>" +
        "</span>" +
        "</div>";
      if (hasMulti) {
        html += '<div class="lmc-sense-dots" role="tablist" aria-label="Word senses">';
        for (let pi = 0; pi < pages.length; pi++) {
          html += '  <button type="button" class="lmc-sense-dot' + (pi === safeIdx ? " is-active" : "") + '" data-lmc-action="go-page" data-page-idx="' + pi + '" aria-label="Sense ' + (pi + 1) + '" aria-selected="' + (pi === safeIdx ? "true" : "false") + '"></button>';
        }
        html += "</div>";
      }
      cap.innerHTML = html;
    }

    function getEffectiveTags() {
      const list = Array.isArray(state.tags) ? state.tags.slice() : [];
      if (state.pendingPosTag && !hasTagCI(list, state.pendingPosTag)) {
        list.push(state.pendingPosTag);
      }
      return list;
    }

    function renderMetaBlockHtml() {
      if (!state) return "";
      const tags = getEffectiveTags();
      const effParents = getEffectiveParents();
      const parentCount = effParents.length;
      const parentLabel = parentCount === 1
        ? (effParents[0].length > 22 ? effParents[0].slice(0, 22) + "…" : effParents[0])
        : (parentCount > 1 ? (parentCount + " Parents") : "Parent");
      const effRom = getEffectiveRomanization();
      const pronLabel = effRom
        ? (effRom.length > 18 ? effRom.slice(0, 18) + "…" : effRom)
        : "Pronunciation";

      let html = '<div class="lmc-meta-block">';
      html += '  <div class="lmc-meta-scroll-row">';
      for (let i = 0; i < tags.length; i++) {
        html += '    <span class="lmc-tag-pill"><span>' + escapeHtml(tags[i]) + '</span><button type="button" class="lmc-tag-rm" data-lmc-action="remove-tag" data-tag="' + escapeHtml(tags[i]) + '" aria-label="Remove tag">×</button></span>';
      }
      html += '    <button type="button" class="lmc-tag-plus-btn' + (activeDrawer === "tags" ? " is-active" : "") + '" data-lmc-action="toggle-drawer" data-drawer="tags" aria-label="Add tag">' + ICONS.tagPlus + "</button>";
      html += '    <button type="button" class="lmc-meta-chip' + (parentCount > 0 ? " is-filled" : "") + (activeDrawer === "parent" ? " is-active" : "") + '" data-lmc-action="toggle-drawer" data-drawer="parent">' + ICONS.branchSm + "<span>" + escapeHtml(parentLabel) + "</span>" + (parentCount > 0 ? '<span class="lmc-meta-dot"></span>' : "") + "</button>";
      if (state.show_romanization || effRom) {
        html += '    <button type="button" class="lmc-meta-chip' + (effRom ? " is-filled" : "") + (activeDrawer === "pron" ? " is-active" : "") + '" data-lmc-action="toggle-drawer" data-drawer="pron">' + ICONS.waveSm + "<span>" + escapeHtml(pronLabel) + "</span>" + (effRom ? '<span class="lmc-meta-dot"></span>' : "") + "</button>";
      }
      html += "  </div>";

      // Single inline drawer slot (tags / parent / pron)
      if (activeDrawer === "tags" || activeDrawer === "parent" || activeDrawer === "pron") {
        html += '  <div class="lmc-drawer-slot">';
        if (activeDrawer === "tags") {
          const allTags = Array.isArray(state.all_tags) ? state.all_tags : [];
          html += '    <div class="lmc-drawer-input-row">';
          html += '      <input type="text" class="lmc-drawer-input" data-role="new-tag" placeholder="New tag..." maxlength="20" enterkeyhint="done">';
          html += '      <button type="button" class="lmc-circle-btn is-contrast" data-lmc-action="add-new-tag" aria-label="Add tag">' + ICONS.plus + "</button>";
          html += "    </div>";
          if (allTags.length > 0) {
            html += '    <div class="lmc-drawer-chips">';
            for (let t = 0; t < allTags.length; t++) {
              const tg = allTags[t];
              if (hasTagCI(tags, tg)) continue;
              html += '      <button type="button" class="lmc-quick-chip" data-lmc-action="quick-add-tag" data-tag="' + escapeHtml(tg) + '">+ ' + escapeHtml(tg) + "</button>";
            }
            html += "    </div>";
          }
        } else if (activeDrawer === "parent") {
          if (parentCount > 0) {
            html += '    <div class="lmc-drawer-chips">';
            for (let p = 0; p < effParents.length; p++) {
              html += '      <span class="lmc-tag-pill"><span>' + escapeHtml(effParents[p]) + '</span><button type="button" class="lmc-tag-rm" data-lmc-action="remove-parent" data-parent="' + escapeHtml(effParents[p]) + '">×</button></span>';
            }
            html += "    </div>";
          }
          html += '    <input type="text" class="lmc-drawer-input" data-role="parent-search" placeholder="Search or add parent...">';
          html += '    <div class="lmc-parent-results"></div>';
          html += '    <label class="lmc-link-status-row' + (parentCount !== 1 ? " is-disabled" : "") + '">';
          html += '      <input type="checkbox" data-role="sync-status" ' + (state.sync_status && parentCount === 1 ? "checked " : "") + (parentCount !== 1 ? "disabled" : "") + ">";
          html += "      <span>Link status with parent</span>";
          html += "    </label>";
        } else if (activeDrawer === "pron") {
          html += '    <input type="text" class="lmc-drawer-input" data-role="romanization" placeholder="Pronunciation / reading..." value="' + escapeHtml(effRom) + '">';
        }
        html += "  </div>";
      }

      html += "</div>";
      return html;
    }

    function renderEditorCol() {
      if (!cardEl || !state) return;
      const col = cardEl.querySelector(".lmc-editor-col");
      if (!col) return;

      const aiTranslations = (aiData && Array.isArray(aiData.translations)) ? aiData.translations.slice(0, 6) : [];

      let html = "";
      html += '<div class="lmc-editor-card">';
      html += '  <div class="lmc-trans-row">';
      html += '    <textarea class="lmc-translation-input" rows="2" placeholder="Translation...">' + escapeHtml(state.translation || "") + "</textarea>";
      if (state.image_url) {
        html += '  <img class="lmc-thumb" src="' + escapeHtml(state.image_url) + '" data-lmc-action="zoom-image" alt="Term image">';
      }
      html += "  </div>";
      if (aiTranslations.length > 0) {
        html += '  <div class="lmc-meanings-section">';
        html += '    <div class="lmc-meanings-grid">';
        for (let i = 0; i < aiTranslations.length; i++) {
          const m = String(aiTranslations[i] || "").trim();
          if (!m) continue;
          const added = hasTranslationToken(m);
          html += '      <button type="button" class="lmc-toggle-chip' + (added ? " is-added" : "") + '" data-lmc-action="toggle-meaning" data-val="' + escapeHtml(m) + '">';
          html += '        <span>' + escapeHtml(m) + '</span><span class="lmc-tc-badge">' + (added ? "✓" : "+") + "</span>";
          html += "      </button>";
        }
        html += "    </div>";
        html += "  </div>";
      } else if (aiLoading) {
        html += '  <div class="lmc-shimmer-wrap"><div class="lqt-shimmer lqt-shimmer-line"></div></div>';
      }
      html += "</div>";

      if (isSplitMode()) {
        html += renderMetaBlockHtml();
      }

      col.innerHTML = html;
    }

    function renderDictCol() {
      if (!cardEl || !state) return;
      const col = cardEl.querySelector(".lmc-dict-col");
      if (!col) return;

      const ai = aiData;
      let html = "";

      // Definition + 1-line scrollable synonyms (full-page swipe handled on .lmc-body)
      html += '<div class="lmc-dict-card">';
      html += '  <div class="lmc-dict-hdr">';
      html += '    <span class="lmc-dict-title">Definition</span>';
      html += '    <div class="lmc-dict-hdr-actions">';
      html += '      <button type="button" class="lmc-circle-btn is-sm lmc-add-sense-icon-btn" data-lmc-action="add-sense" aria-label="Add new sense">' + ICONS.plus + "</button>";
      html += "    </div>";
      html += "  </div>";
      if (aiLoading) {
        html += '  <div class="lqt-shimmer lqt-shimmer-def"></div>';
        html += '  <div class="lqt-shimmer lqt-shimmer-def short"></div>';
      } else if (ai && ai.contextual_meaning) {
        html += '  <div class="lmc-def-text">' + escapeHtml(ai.contextual_meaning) + "</div>";
      } else {
        html += '  <div class="lmc-empty-text">No AI definition loaded yet.</div>';
      }
      if (!aiLoading && ai && Array.isArray(ai.synonyms) && ai.synonyms.length > 0) {
        html += '  <div class="lmc-synonyms-line">';
        for (let s = 0; s < ai.synonyms.length; s++) {
          const sy = String(ai.synonyms[s] || "").trim();
          if (!sy) continue;
          const added = hasTranslationToken(sy);
          html += '    <button type="button" class="lmc-toggle-chip' + (added ? " is-added" : "") + '" data-lmc-action="toggle-meaning" data-val="' + escapeHtml(sy) + '">';
          html += '      <span>' + escapeHtml(sy) + '</span><span class="lmc-tc-badge">' + (added ? "✓" : "+") + "</span>";
          html += "    </button>";
        }
        html += "  </div>";
      }
      html += "</div>";

      // Context & Notes card (replaces old italic notes line)
      if (!aiLoading && ai && cleanZws(ai.notes)) {
        html += '<div class="lmc-dict-card lmc-context-notes-card">';
        html += '  <div class="lmc-dict-title">Context &amp; Notes</div>';
        html += '  <div class="lmc-context-notes-text">' + escapeHtml(cleanZws(ai.notes)) + "</div>";
        html += "</div>";
      }

      if (!isSplitMode()) {
        html += renderMetaBlockHtml();
      }

      col.innerHTML = html;
    }

    function renderImagesPanel() {
      if (!cardEl || !state) return;
      const panel = cardEl.querySelector(".lmc-images-panel");
      if (!panel) return;

      const parentCount = Array.isArray(state.parents) ? state.parents.length : 0;
      const defaultQ = bingQuery || (parentCount === 1 ? state.parents[0] : state.text) || "";
      let html = "";

      html += '<form class="lmc-img-search-row" data-lmc-form="search-images" action="javascript:void(0)">';
      html += '  <input type="search" class="lmc-rm-input" data-role="bing-query" placeholder="Search images..." enterkeyhint="search" autocomplete="off" value="' + escapeHtml(defaultQ) + '">';
      html += '  <button type="submit" class="lmc-circle-btn is-contrast lmc-img-search-btn" data-lmc-action="search-images" aria-label="Search images">' + ICONS.search + "</button>";
      html += "</form>";

      if (state.image_url) {
        html += '<div class="lmc-img-current-card">';
        html += '  <div class="lmc-img-current-left">';
        html += '    <img src="' + escapeHtml(state.image_url) + '" class="lmc-img-curr-thumb" data-lmc-action="zoom-image" alt="Current image">';
        html += '    <span class="lmc-img-curr-label">Current Image</span>';
        html += "  </div>";
        html += '  <button type="button" class="lmc-circle-btn is-danger is-sm" data-lmc-action="remove-image" aria-label="Remove image">' + ICONS.trashSm + "</button>";
        html += "</div>";
      }

      if (bingLoading) {
        html += '<div class="lmc-bing-loading">Searching…</div>';
      } else if (bingImages.length > 0) {
        html += '<div class="lmc-bing-grid">';
        for (let b = 0; b < bingImages.length; b++) {
          const imgSrc = bingImages[b].src;
          const imgThumb = bingImages[b].thumb || "";
          if (!imgSrc) continue;
          html += '<button type="button" class="lmc-bing-item" data-lmc-action="pick-image" data-src="' + escapeHtml(imgSrc) + '" data-thumb="' + escapeHtml(imgThumb) + '"><img src="' + escapeHtml(imgThumb || imgSrc) + '" loading="lazy" alt=""></button>';
        }
        html += "</div>";
      } else {
        html += '<div class="lmc-empty-text">No images found yet.</div>';
      }

      panel.innerHTML = html;
    }

    function renderSentencesPanel() {
      if (!cardEl || !state) return;
      const panel = cardEl.querySelector(".lmc-sentences-panel");
      if (!panel) return;

      const aiExamples = (aiData && Array.isArray(aiData.examples)) ? aiData.examples : [];
      let html = "";

      if (aiExamples.length > 0) {
        html += '<div class="lmc-rm-label lmc-sent-list-label">AI Examples</div>';
        for (let e = 0; e < aiExamples.length; e++) {
          const raw = String(aiExamples[e] || "").trim();
          if (!raw) continue;
          const m = raw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
          const targetSent = m ? m[1] : raw;
          html += '<div class="lmc-sent-item lmc-ai-ex-row">';
          html += '  <div class="lmc-ai-ex-body">';
          html += '    <div class="lmc-sent-item-text">' + highlightTermInSentence(targetSent, state.text) + "</div>";
          if (m && m[2]) {
            html += '  <div class="lmc-ex-tr">' + escapeHtml(m[2]) + "</div>";
          }
          html += "  </div>";
          html += '  <button type="button" class="lmc-circle-btn is-sm lmc-sent-audio-btn" data-lmc-action="play-saved-sentence" data-sent-text="' + escapeHtml(cleanZws(targetSent)) + '" aria-label="Play example audio">' + ICONS.speakerSmClean + "</button>";
          html += "</div>";
        }
      }

      html += '<div class="lmc-rm-label lmc-sent-list-label">Saved Sentences (' + sentencesData.length + ")</div>";

      if (!sentencesData.length) {
        html += '<div class="lmc-empty-text">No saved sentences found for this term.</div>';
      } else {
        for (let i = 0; i < sentencesData.length; i++) {
          const s = sentencesData[i];
          const plain = stripHtmlText(s.sentence_html);
          html += '<div class="lmc-sent-item">';
          html += '  <div class="lmc-sent-item-text">' + s.sentence_html + "</div>";
          html += '  <div class="lmc-sent-item-footer">';
          html += '    <span class="lmc-sent-item-meta">' + escapeHtml(s.title || "") + "</span>";
          html += '    <button type="button" class="lmc-circle-btn is-sm lmc-sent-audio-btn" data-lmc-action="play-saved-sentence" data-sent-text="' + escapeHtml(plain) + '" aria-label="Play sentence audio">' + ICONS.speakerSmClean + "</button>";
          html += "  </div>";
          html += "</div>";
        }
      }

      panel.innerHTML = html;
    }

    function setPopoverOpen(flag) {
      if (!cardEl) return;
      popoverOpen = Boolean(flag);
      const pop = cardEl.querySelector("#exp-settings-popover");
      if (pop) pop.classList.toggle("is-open", popoverOpen);
      if (popoverOpen) {
        if (!popoverBackPushed && window.LuteMobileBackNav) {
          popoverBackPushed = true;
          window.LuteMobileBackNav.push("mobile-card-popover", function () {
            popoverBackPushed = false;
            setPopoverOpen(false);
          });
        }
      } else if (popoverBackPushed && window.LuteMobileBackNav) {
        popoverBackPushed = false;
        window.LuteMobileBackNav.popManual("mobile-card-popover");
      }
    }

    function updatePromptStatusLabel() {
      if (!cardEl) return;
      const lbl = cardEl.querySelector('[data-role="prompt-status"]');
      if (!lbl) return;
      const cur = String(aiSettings.system_prompt || "").trim();
      const def = String(defaultSystemPrompt || "").trim();
      lbl.textContent = (cur && def && cur !== def) ? "Custom" : "Default";
    }

    function resetCacheConfirmStates() {
      if (!cardEl) return;
      const groups = cardEl.querySelectorAll(".lmc-cache-actions");
      for (let i = 0; i < groups.length; i++) {
        groups[i].classList.remove("is-confirming");
      }
    }

    function syncAiSettingsForm() {
      if (!cardEl) return;
      const sub = cardEl.querySelector(".lmc-settings-subview");
      if (!sub) return;
      const langName = (state && state.language_name) || getBookLangName();

      const langLabels = sub.querySelectorAll('[data-role="settings-lang-label"], [data-role="autoplay-lang-label"], [data-role="voice-lang-label"]');
      for (let i = 0; i < langLabels.length; i++) {
        langLabels[i].textContent = langName;
      }

      const keyInp = sub.querySelector('[data-ai-field="gemini_api_key"]');
      if (keyInp) {
        keyInp.value = aiSettings.api_key || "";
        keyInp.classList.add("lmc-key-masked");
      }
      const elevenInp = sub.querySelector('[data-ai-field="elevenlabs_api_key"]');
      if (elevenInp) {
        elevenInp.value = aiSettings.elevenlabs_api_key || "";
        elevenInp.classList.add("lmc-key-masked");
      }
      const eyeBtns = sub.querySelectorAll(".lmc-eye-btn");
      for (let j = 0; j < eyeBtns.length; j++) {
        eyeBtns[j].innerHTML = ICONS.eye;
      }

      const modelSel = sub.querySelector('[data-ai-field="model_select"]');
      const customInp = sub.querySelector('[data-ai-field="custom_model"]');
      if (modelSel && customInp) {
        const curModel = aiSettings.model_name || "gemini-3.5-flash-lite";
        if (STD_MODELS.indexOf(curModel) !== -1) {
          modelSel.value = curModel;
          customInp.style.display = "none";
          customInp.value = "";
        } else {
          modelSel.value = "custom";
          customInp.style.display = "block";
          customInp.value = curModel;
        }
      }

      const natInp = sub.querySelector('[data-ai-field="native_language"]');
      if (natInp) natInp.value = aiSettings.native_language || "Spanish";

      const autoChk = sub.querySelector('[data-ai-field="audio_autoplay"]');
      if (autoChk) autoChk.checked = Boolean(aiSettings.audio_autoplay);

      const provSel = sub.querySelector('[data-ai-field="audio_provider"]');
      const elevenRow = sub.querySelector('[data-role="elevenlabs-row"]');
      const provider = aiSettings.audio_provider || "edge-tts";
      if (provSel) provSel.value = provider;
      if (elevenRow) elevenRow.style.display = provider === "elevenlabs" ? "flex" : "none";

      const rateSel = sub.querySelector('[data-ai-field="audio_rate"]');
      if (rateSel) rateSel.value = aiSettings.audio_rate || "-10%";

      const voiceInp = sub.querySelector('[data-ai-field="audio_voice"]');
      if (voiceInp) voiceInp.value = aiSettings.audio_voice || "";

      const ipaChk = sub.querySelector('[data-setting="show_ipa"]');
      if (ipaChk) ipaChk.checked = isShowIpaEnabled();

      const audioStats = sub.querySelector('[data-role="audio-cache-stats"]');
      if (audioStats) {
        audioStats.textContent = String(aiSettings.audio_cache_count || 0) + " audios · " + String(aiSettings.audio_cache_size || "0 B");
      }
      const defStats = sub.querySelector('[data-role="def-cache-stats"]');
      if (defStats) {
        defStats.textContent = String(aiSettings.cache_count || 0) + " definitions · " + String(aiSettings.cache_size || "0 B");
      }

      const promptTa = cardEl.querySelector('[data-ai-field="system_prompt"]');
      if (promptTa) {
        promptTa.value = aiSettings.system_prompt || defaultSystemPrompt || "";
      }
      updatePromptStatusLabel();
      resetCacheConfirmStates();
    }

    function loadAiSettings() {
      const langName = (state && state.language_name) || getBookLangName();
      fetch("/ai/api/settings?lang=" + encodeURIComponent(langName), { credentials: "same-origin" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d) return;
          defaultSystemPrompt = d.default_system_prompt || "";
          aiSettings.api_key = d.api_key || "";
          aiSettings.model_name = d.model_name || "gemini-3.5-flash-lite";
          aiSettings.native_language = d.native_language || "Spanish";
          aiSettings.system_prompt = d.system_prompt || defaultSystemPrompt;
          aiSettings.default_system_prompt = defaultSystemPrompt;
          aiSettings.audio_provider = d.audio_provider || "edge-tts";
          aiSettings.audio_rate = d.audio_rate || "-10%";
          aiSettings.audio_autoplay = Boolean(d.audio_autoplay_current);
          aiSettings.audio_voice = d.audio_voice_current || "";
          aiSettings.elevenlabs_api_key = d.elevenlabs_api_key || "";
          aiSettings.cache_count = d.cache_count || 0;
          aiSettings.cache_size = d.cache_size || "0 B";
          aiSettings.audio_cache_count = d.audio_cache_count || 0;
          aiSettings.audio_cache_size = d.audio_cache_size || "0 B";
          syncAiSettingsForm();
        })
        .catch(function () {});
    }

    function setAiSettingsOpen(flag) {
      if (!cardEl) return;
      aiSettingsOpen = Boolean(flag);
      const sub = cardEl.querySelector(".lmc-settings-subview");
      if (sub) {
        sub.classList.toggle("is-open", aiSettingsOpen);
        sub.setAttribute("aria-hidden", aiSettingsOpen ? "false" : "true");
        sub.inert = !aiSettingsOpen;
      }
      if (aiSettingsOpen) {
        setPopoverOpen(false);
        syncAiSettingsForm();
        loadAiSettings();
        if (!aiSettingsBackPushed && window.LuteMobileBackNav) {
          aiSettingsBackPushed = true;
          window.LuteMobileBackNav.push("mobile-card-ai-settings", function () {
            aiSettingsBackPushed = false;
            setAiSettingsOpen(false);
          });
        }
      } else {
        resetCacheConfirmStates();
        if (promptEditorOpen) setPromptEditorOpen(false);
        if (aiSettingsBackPushed && window.LuteMobileBackNav) {
          aiSettingsBackPushed = false;
          window.LuteMobileBackNav.popManual("mobile-card-ai-settings");
        }
      }
    }

    function setPromptEditorOpen(flag) {
      if (!cardEl) return;
      promptEditorOpen = Boolean(flag);
      const sub = cardEl.querySelector(".lmc-prompt-subview");
      if (sub) {
        sub.classList.toggle("is-open", promptEditorOpen);
        sub.setAttribute("aria-hidden", promptEditorOpen ? "false" : "true");
        sub.inert = !promptEditorOpen;
      }
      if (promptEditorOpen) {
        const ta = cardEl.querySelector('[data-ai-field="system_prompt"]');
        if (ta) ta.value = aiSettings.system_prompt || defaultSystemPrompt || "";
        if (!promptBackPushed && window.LuteMobileBackNav) {
          promptBackPushed = true;
          window.LuteMobileBackNav.push("mobile-card-prompt-editor", function () {
            promptBackPushed = false;
            setPromptEditorOpen(false);
          });
        }
      } else if (promptBackPushed && window.LuteMobileBackNav) {
        promptBackPushed = false;
        window.LuteMobileBackNav.popManual("mobile-card-prompt-editor");
      }
    }

    function saveAiSettingsFull() {
      if (!cardEl) return;
      const sub = cardEl.querySelector(".lmc-settings-subview");
      if (!sub) return;
      const langName = (state && state.language_name) || getBookLangName();

      const keyVal = (sub.querySelector('[data-ai-field="gemini_api_key"]')?.value || "").trim();
      const modelSelVal = sub.querySelector('[data-ai-field="model_select"]')?.value || "gemini-3.5-flash-lite";
      const customModelVal = (sub.querySelector('[data-ai-field="custom_model"]')?.value || "").trim();
      const modelName = modelSelVal === "custom" ? (customModelVal || "gemini-3.5-flash-lite") : modelSelVal;
      const nativeLang = (sub.querySelector('[data-ai-field="native_language"]')?.value || "").trim() || "Spanish";
      const autoplay = Boolean(sub.querySelector('[data-ai-field="audio_autoplay"]')?.checked);
      const provider = sub.querySelector('[data-ai-field="audio_provider"]')?.value || "edge-tts";
      const rate = sub.querySelector('[data-ai-field="audio_rate"]')?.value || "-10%";
      const voice = (sub.querySelector('[data-ai-field="audio_voice"]')?.value || "").trim();
      const elevenKey = (sub.querySelector('[data-ai-field="elevenlabs_api_key"]')?.value || "").trim();
      const promptVal = (aiSettings.system_prompt || "").trim();

      const payload = {
        gemini_api_key: keyVal,
        model_name: modelName,
        native_language: nativeLang,
        system_prompt: promptVal,
        audio_provider: provider,
        audio_rate: rate,
        elevenlabs_api_key: elevenKey
      };
      payload["audio_autoplay_" + langName] = autoplay ? "true" : "false";
      payload["audio_voice_" + langName] = voice;

      fetch("/ai/api/settings", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(parseFetchResponse)
        .then(function (resp) {
          if (!resp.ok) {
            showToast("Failed to save settings", 2400);
            return;
          }
          aiSettings.api_key = keyVal;
          aiSettings.model_name = modelName;
          aiSettings.native_language = nativeLang;
          aiSettings.audio_autoplay = autoplay;
          aiSettings.audio_provider = provider;
          aiSettings.audio_rate = rate;
          aiSettings.audio_voice = voice;
          aiSettings.elevenlabs_api_key = elevenKey;
          setAiSettingsOpen(false);
          showToast("Settings saved");
          const aiFrame = document.querySelector('iframe[name="frame_for_dict-ai-btn"]');
          if (aiFrame && aiFrame.contentWindow) {
            aiFrame.contentWindow.postMessage({ type: "ai_settings_saved" }, "*");
          }
        })
        .catch(function () {
          showToast("Network error saving settings", 2400);
        });
    }

    function clearCacheAction(cacheType) {
      const url = cacheType === "audio" ? "/ai/api/audio/clear_cache" : "/ai/api/clear_cache";
      fetch(url, { method: "POST", credentials: "same-origin" })
        .then(parseFetchResponse)
        .then(function (resp) {
          resetCacheConfirmStates();
          if (!resp.ok) {
            showToast("Failed to clear cache");
            return;
          }
          const d = resp.data || {};
          if (cacheType === "audio") {
            aiSettings.audio_cache_count = 0;
            aiSettings.audio_cache_size = d.audio_cache_size || "0 B";
            const el = cardEl && cardEl.querySelector('[data-role="audio-cache-stats"]');
            if (el) el.textContent = "0 audios · " + aiSettings.audio_cache_size;
            showToast("Audio cache cleared");
          } else {
            aiSettings.cache_count = 0;
            aiSettings.cache_size = d.cache_size || "0 B";
            aiCache = Object.create(null);
            const el = cardEl && cardEl.querySelector('[data-role="def-cache-stats"]');
            if (el) el.textContent = "0 definitions · " + aiSettings.cache_size;
            showToast("Definitions cache cleared");
            const aiFrame = document.querySelector('iframe[name="frame_for_dict-ai-btn"]');
            if (aiFrame && aiFrame.contentWindow) {
              aiFrame.contentWindow.postMessage({ type: "ai_cache_cleared" }, "*");
            }
          }
        })
        .catch(function () {
          resetCacheConfirmStates();
          showToast("Network error");
        });
    }

    function setDeleteBarOpen(flag) {
      if (!cardEl) return;
      deleteBarOpen = Boolean(flag);
      const pop = cardEl.querySelector("#exp-delete-popover");
      if (pop) pop.classList.toggle("is-open", deleteBarOpen);
      if (deleteBarOpen) {
        if (!deleteBackPushed && window.LuteMobileBackNav) {
          deleteBackPushed = true;
          window.LuteMobileBackNav.push("mobile-card-delete-confirm", function () {
            deleteBackPushed = false;
            setDeleteBarOpen(false);
          });
        }
      } else if (deleteBackPushed && window.LuteMobileBackNav) {
        deleteBackPushed = false;
        window.LuteMobileBackNav.popManual("mobile-card-delete-confirm");
      }
    }

    function setDrawer(name) {
      const next = (activeDrawer === name) ? null : name;
      activeDrawer = next;
      if (activeDrawer) {
        if (!drawerBackPushed && window.LuteMobileBackNav) {
          drawerBackPushed = true;
          window.LuteMobileBackNav.push("mobile-card-drawer", function () {
            drawerBackPushed = false;
            activeDrawer = null;
            renderEditorCol();
            renderDictCol();
          });
        }
      } else if (drawerBackPushed && window.LuteMobileBackNav) {
        drawerBackPushed = false;
        window.LuteMobileBackNav.popManual("mobile-card-drawer");
      }
      renderEditorCol();
      renderDictCol();
      if (activeDrawer) {
        requestAnimationFrame(function () {
          const scroller = cardEl
            ? cardEl.querySelector(isSplitMode() ? ".lmc-left-pane" : ".lmc-body")
            : null;
          if (scroller) {
            scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
          }
        });
      }
    }

    function runBingSearch(customQuery) {
      if (!state) return;
      const q = cleanZws(customQuery !== undefined ? customQuery : (bingQuery || (state.parents.length === 1 ? state.parents[0] : state.text)));
      if (!q) return;
      bingQuery = q;
      bingLoading = true;
      renderImagesPanel();
      const url = "/bing/search/" + encodeURIComponent(String(state.lang_id)) + "/" +
        encodeURIComponent(q) + "/" + encodeURIComponent(BING_SEARCH_PARAMS);
      fetch(url, { credentials: "same-origin" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          bingLoading = false;
          bingImages = (d && Array.isArray(d.images)) ? d.images.slice(0, 18) : [];
          if (isOpen && activeTab === "images") renderImagesPanel();
        })
        .catch(function () {
          bingLoading = false;
          if (isOpen && activeTab === "images") renderImagesPanel();
        });
    }

    function appendToTranslation(rawVal) {
      if (!state) return;
      const val = cleanZws(rawVal);
      if (!val) return;
      const cur = cleanZws(state.translation);
      if (!cur) {
        state.translation = val;
      } else if (cur.toLowerCase().indexOf(val.toLowerCase()) === -1) {
        state.translation = cur + "; " + val;
      } else {
        showToast("Already in translation");
        return;
      }
      const activeP = getActivePage();
      if (activeP) activeP.translation = state.translation;
      markDirty();
      renderEditorCol();
      showToast("Added");
    }

    function addNewSensePage() {
      if (!state) return;
      if (pages.some(function (p) { return p && p.loading; })) return;
      const placeholder = {
        id: null,
        term: state.text,
        context_hash: "",
        lang_id: state.lang_id,
        ai: null,
        translation: "",
        context_sentence: state.sentence || "",
        loading: true
      };
      pages.push(placeholder);
      activePageIdx = pages.length - 1;
      showingIpa = false;
      syncActivePageToState();
      renderHeader();
      renderEditorCol();
      renderDictCol();
      renderStatusCapsule();
      const mySeq = reqSeq;
      createTermSenseApi(state.text, state.sentence, state.lang_id, state.language_name).then(function (sense) {
        if (!isOpen || mySeq !== reqSeq) return;
        const idx = pages.indexOf(placeholder);
        if (sense) {
          sense.translation = placeholder.translation || sense.translation || "";
          if (idx !== -1) pages[idx] = sense;
          else pages.push(sense);
          activePageIdx = idx !== -1 ? idx : pages.length - 1;
          syncActivePageToState();
          renderHeader();
          renderEditorCol();
          renderDictCol();
          renderStatusCapsule();
          if (activeTab === "sentences") renderSentencesPanel();
        } else {
          if (idx !== -1) pages.splice(idx, 1);
          activePageIdx = Math.max(0, Math.min(activePageIdx, pages.length - 1));
          syncActivePageToState();
          renderHeader();
          renderEditorCol();
          renderDictCol();
          renderStatusCapsule();
          showToast("Could not add sense", 2200);
        }
      });
    }

    function syncMirrorToLuteDb() {
      if (!state || !state.id) return Promise.resolve(null);
      const mirrored = buildMirroredTranslation(pages, state.translation);
      return fetch("/read/quick_term_update", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          term_id: state.id,
          lang_id: state.lang_id,
          text: state.text,
          translation: mirrored
        })
      })
        .then(parseFetchResponse)
        .then(function (resp) {
          if (resp.ok && resp.data && resp.data.ok) {
            invalidateTermCaches(state.id);
          }
          return resp;
        })
        .catch(function () { return null; });
    }

    function deleteCurrentSensePage() {
      if (!state || !Array.isArray(pages) || pages.length < 2) return;
      const delIdx = activePageIdx;
      const targetPage = pages[delIdx];
      if (!targetPage) return;

      pages.splice(delIdx, 1);
      activePageIdx = Math.max(0, Math.min(delIdx, pages.length - 1));
      showingIpa = false;
      syncActivePageToState();
      renderHeader();
      renderEditorCol();
      renderDictCol();
      renderStatusCapsule();

      if (undoTimer) { clearTimeout(undoTimer); undoTimer = null; }
      undoSenseData = null;

      const doSync = function (snapshot) {
        undoSenseData = snapshot ? { snapshot: snapshot, prevIdx: delIdx } : null;
        syncMirrorToLuteDb();
        showToast("Acepción eliminada", 4000, snapshot ? {
          label: "Deshacer",
          onAction: function () {
            if (!undoSenseData || !undoSenseData.snapshot) return;
            const snap = undoSenseData.snapshot;
            undoSenseData = null;
            restoreTermSenseApi(snap).then(function (restored) {
              if (!restored || !isOpen) return;
              // Re-insert in chronological id ASC order
              let insertAt = pages.length;
              for (let i = 0; i < pages.length; i++) {
                if (pages[i].id && restored.id && pages[i].id > restored.id) {
                  insertAt = i;
                  break;
                }
              }
              pages.splice(insertAt, 0, restored);
              activePageIdx = insertAt;
              syncActivePageToState();
              renderHeader();
              renderEditorCol();
              renderDictCol();
              renderStatusCapsule();
              syncMirrorToLuteDb();
            });
          }
        } : null);
      };

      if (targetPage.id) {
        deleteTermSenseApi(targetPage.id).then(function (res) {
          doSync(res && res.deleted ? res.deleted : null);
        });
      } else {
        doSync(null);
      }
    }

    function regenerateAi() {
      if (!state) return;
      const curPage = getActivePage();
      const mySeq = reqSeq;

      if (curPage && curPage.id) {
        curPage.loading = true;
        aiLoading = true;
        renderDictCol();
        regenTermSenseApi(curPage.id, state.text, state.sentence || curPage.context_sentence, state.language_name).then(function (updated) {
          if (!isOpen || mySeq !== reqSeq) return;
          curPage.loading = false;
          if (updated) {
            curPage.ai = updated.ai;
            curPage.context_hash = updated.context_hash;
            curPage.context_sentence = updated.context_sentence;
          }
          syncActivePageToState();
          renderHeader();
          renderEditorCol();
          renderDictCol();
          if (activeTab === "sentences") renderSentencesPanel();
        });
        return;
      }

      aiLoading = true;
      renderDictCol();
      createTermSenseApi(state.text, state.sentence, state.lang_id, state.language_name).then(function (sense) {
        if (!isOpen || mySeq !== reqSeq) return;
        aiLoading = false;
        if (sense) {
          if (curPage) {
            sense.translation = curPage.translation || sense.translation || "";
            pages[activePageIdx] = sense;
          } else {
            pages = [sense];
            activePageIdx = 0;
          }
          syncActivePageToState();
        }
        renderHeader();
        renderEditorCol();
        renderDictCol();
        if (activeTab === "sentences") renderSentencesPanel();
      });
    }

    function performSave() {
      if (!state || isSaving) return;
      isSaving = true;
      const fab = cardEl ? cardEl.querySelector(".lmc-save-fab") : null;
      const capSave = cardEl ? cardEl.querySelector(".lmc-capsule-save-btn") : null;
      if (fab) fab.classList.add("is-saving");
      if (capSave) capSave.classList.add("is-saving");

      const activeP = getActivePage();
      if (activeP) activeP.translation = cleanZws(state.translation);

      const patchPromises = [];
      for (let i = 0; i < pages.length; i++) {
        if (pages[i] && pages[i].id) {
          patchPromises.push(patchSenseTranslationApi(pages[i].id, pages[i].translation));
        }
      }

      const finalTags = getEffectiveTags();
      const finalParents = getEffectiveParents();
      const mirroredTranslation = buildMirroredTranslation(pages, state.translation);
      const payload = {
        term_id: state.id || undefined,
        lang_id: state.lang_id,
        text: state.text,
        status: state.status || 1,
        translation: mirroredTranslation,
        romanization: getEffectiveRomanization(),
        tags: finalTags,
        parents: finalParents,
        sync_status: Boolean(state.sync_status && finalParents.length === 1),
        image: state.image || ""
      };
      const wasNewMulti = !state.id;

      Promise.all(patchPromises).then(function () {
        return fetch("/read/mobile_term_save", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      })
        .then(parseFetchResponse)
        .then(function (resp) {
          isSaving = false;
          if (fab) fab.classList.remove("is-saving");
          if (capSave) capSave.classList.remove("is-saving");
          const res = resp.data;
          if (!resp.ok || !res || !res.ok) {
            const detail = (res && res.error) || resp.errorText || "Unknown error";
            showToast("Save failed (" + resp.status + "): " + detail, 2800);
            return;
          }
          clearDirty();
          invalidateTermCaches(res.term_id);
          invalidateTermCaches();
          updateDomWordsAfterSave(res.term_id, res.status, wasNewMulti);
          close({ resume: true });
        })
        .catch(function (err) {
          isSaving = false;
          if (fab) fab.classList.remove("is-saving");
          if (capSave) capSave.classList.remove("is-saving");
          showToast("Network error: " + (err && err.message ? err.message : "request failed"), 2800);
        });
    }

    function performDelete() {
      if (!state || !state.id) return;
      const tid = state.id;
      fetch("/term/bulk_delete", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wordids: [tid] })
      })
        .then(parseFetchResponse)
        .then(function (resp) {
          if (!resp.ok) {
            showToast("Delete failed (" + resp.status + "): " + (resp.errorText || "Unknown error"), 2800);
            return;
          }
          invalidateTermCaches();
          updateDomWordsAfterSave(tid, 0, true);
          close({ resume: true });
        })
        .catch(function (err) {
          showToast("Network error: " + (err && err.message ? err.message : "request failed"), 2800);
        });
    }

    function handleCardInput(e) {
      if (!state) return;
      const tgt = e.target;
      if (tgt.classList.contains("lmc-translation-input")) {
        state.translation = tgt.value;
        const activeP = getActivePage();
        if (activeP) activeP.translation = tgt.value;
        syncToggleChipStates();
        markDirty();
      } else if (tgt.matches('[data-role="romanization"]')) {
        state.romanization = tgt.value;
        state.pendingIpa = "";
        state.ipaDismissed = !cleanZws(tgt.value);
        markDirty();
      } else if (tgt.matches('[data-role="parent-search"]')) {
        const q = cleanZws(tgt.value);
        if (parentSearchTimer) clearTimeout(parentSearchTimer);
        const box = cardEl.querySelector(".lmc-parent-results");
        if (!box) return;
        if (!q) { box.innerHTML = ""; return; }
        parentSearchTimer = setTimeout(function () {
          fetch("/term/search/" + encodeURIComponent(q) + "/" + encodeURIComponent(String(state.lang_id)), { credentials: "same-origin" })
            .then(function (r) { return r.ok ? r.json() : []; })
            .then(function (rows) {
              if (!box.isConnected) return;
              let h = '<button type="button" class="lmc-parent-option" data-lmc-action="add-parent" data-parent="' + escapeHtml(q) + '">+ Create "' + escapeHtml(q) + '"</button>';
              for (let i = 0; i < Math.min(rows.length, 8); i++) {
                const row = rows[i];
                if (row.text === state.text) continue;
                h += '<button type="button" class="lmc-parent-option" data-lmc-action="add-parent" data-parent="' + escapeHtml(row.text) + '" data-pstatus="' + escapeHtml(row.status) + '"><b>' + escapeHtml(row.text) + "</b>" + (row.translation ? " <span>(" + escapeHtml(row.translation.slice(0, 32)) + ")</span>" : "") + "</button>";
              }
              box.innerHTML = h;
            })
            .catch(function () {});
        }, 160);
      } else if (tgt.matches('[data-role="bing-query"]')) {
        bingQuery = tgt.value;
      } else if (tgt.classList.contains("lmc-term-edit-input")) {
        state.text = tgt.value;
        markDirty();
      }
    }

    function handleCardChange(e) {
      if (!state) return;
      const tgt = e.target;
      if (tgt.matches('[data-role="sync-status"]')) {
        state.sync_status = tgt.checked;
        markDirty();
      } else if (tgt.matches('[data-setting="show_ipa"]')) {
        setShowIpaEnabled(tgt.checked);
        if (!tgt.checked) showingIpa = false;
        renderHeader();
      } else if (tgt.matches('[data-ai-field="model_select"]')) {
        const customInp = cardEl && cardEl.querySelector('[data-ai-field="custom_model"]');
        if (customInp) customInp.style.display = tgt.value === "custom" ? "block" : "none";
      } else if (tgt.matches('[data-ai-field="audio_provider"]')) {
        const elevenRow = cardEl && cardEl.querySelector('[data-role="elevenlabs-row"]');
        if (elevenRow) elevenRow.style.display = tgt.value === "elevenlabs" ? "flex" : "none";
      } else if (tgt.classList.contains("lmc-term-edit-input")) {
        editingTitle = false;
        renderHeader();
      }
    }

    function handleCardSubmit(e) {
      if (!state) return;
      const form = e.target && e.target.closest ? e.target.closest('form[data-lmc-form="search-images"]') : null;
      if (!form) return;
      e.preventDefault();
      e.stopPropagation();
      const inp = form.querySelector('[data-role="bing-query"]');
      if (inp && typeof inp.blur === "function") inp.blur();
      runBingSearch(inp ? inp.value : state.text);
    }

    function handleCardKeydown(e) {
      if (e.key === "Enter" && e.target.classList.contains("lmc-term-edit-input")) {
        e.preventDefault();
        e.stopPropagation();
        state.text = cleanZws(e.target.value) || state.text;
        editingTitle = false;
        markDirty();
        renderHeader();
      } else if (e.key === "Enter" && e.target.matches('[data-role="new-tag"]')) {
        e.preventDefault();
        e.stopPropagation();
        const v = cleanZws(e.target.value).slice(0, 20);
        if (v && !hasTagCI(state.tags, v)) {
          state.tags.push(v);
          markDirty();
          renderEditorCol();
          renderDictCol();
        }
      } else if ((e.key === "Enter" || e.keyCode === 13) && e.target.matches('[data-role="bing-query"]')) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.target.blur === "function") e.target.blur();
        runBingSearch(e.target.value);
      }
    }

    function handleCardClick(e) {
      const btn = e.target && e.target.closest ? e.target.closest("[data-lmc-action]") : null;
      if (!btn) {
        if (popoverOpen && !e.target.closest("#exp-settings-popover") && !e.target.closest("#exp-settings-btn")) {
          setPopoverOpen(false);
        }
        if (deleteBarOpen && !e.target.closest("#exp-delete-popover") && !e.target.closest("#exp-delete-btn")) {
          setDeleteBarOpen(false);
        }
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      const action = btn.getAttribute("data-lmc-action");

      if (action === "close") { close({ resume: true }); return; }
      if (action === "switch-tab") { switchTab(btn.getAttribute("data-tab")); return; }
      if (action === "toggle-popover") { setDeleteBarOpen(false); setPopoverOpen(!popoverOpen); return; }
      if (action === "open-ai-settings") { setAiSettingsOpen(true); return; }
      if (action === "close-ai-settings") { setAiSettingsOpen(false); return; }
      if (action === "save-ai-settings") { saveAiSettingsFull(); return; }
      if (action === "open-prompt-editor") { setPromptEditorOpen(true); return; }
      if (action === "close-prompt-editor") { setPromptEditorOpen(false); return; }
      if (action === "reset-prompt") {
        const ta = cardEl && cardEl.querySelector('[data-ai-field="system_prompt"]');
        if (ta && defaultSystemPrompt) ta.value = defaultSystemPrompt;
        showToast("Prompt reset");
        return;
      }
      if (action === "apply-prompt") {
        const ta = cardEl && cardEl.querySelector('[data-ai-field="system_prompt"]');
        if (ta) aiSettings.system_prompt = ta.value;
        updatePromptStatusLabel();
        setPromptEditorOpen(false);
        showToast("Prompt updated");
        return;
      }
      if (action === "toggle-key-vis") {
        const fieldName = btn.getAttribute("data-target");
        const inp = cardEl && cardEl.querySelector('[data-ai-field="' + fieldName + '"]');
        if (inp) {
          const masked = inp.classList.toggle("lmc-key-masked");
          btn.innerHTML = masked ? ICONS.eye : ICONS.eyeOff;
        }
        return;
      }
      if (action === "ask-clear-cache") {
        const cache = btn.getAttribute("data-cache");
        const wrap = cardEl && cardEl.querySelector('.lmc-cache-actions[data-cache-group="' + cache + '"]');
        if (wrap) wrap.classList.add("is-confirming");
        return;
      }
      if (action === "cancel-clear-cache") {
        const cache = btn.getAttribute("data-cache");
        const wrap = cardEl && cardEl.querySelector('.lmc-cache-actions[data-cache-group="' + cache + '"]');
        if (wrap) wrap.classList.remove("is-confirming");
        return;
      }
      if (action === "confirm-clear-cache") {
        clearCacheAction(btn.getAttribute("data-cache"));
        return;
      }
      if (action === "toggle-delete") {
        setPopoverOpen(false);
        if (Array.isArray(pages) && pages.length >= 2) {
          deleteCurrentSensePage();
        } else {
          setDeleteBarOpen(!deleteBarOpen);
        }
        return;
      }
      if (action === "cancel-delete") { setDeleteBarOpen(false); return; }
      if (action === "confirm-delete") { performDelete(); return; }
      if (action === "go-page") { goToPage(parseInt(btn.getAttribute("data-page-idx"), 10)); return; }
      if (action === "add-sense") { addNewSensePage(); return; }
      if (action === "toggle-parent") {
        const effParents = getEffectiveParents();
        if (effParents.length === 0) return;
        showingIpa = false;
        if (!showingParent) {
          showingParent = true;
          showingParentIdx = 0;
        } else if (showingParentIdx + 1 < effParents.length) {
          showingParentIdx += 1;
        } else {
          showingParent = false;
          showingParentIdx = 0;
        }
        renderHeader();
        return;
      }
      if (action === "toggle-ipa") {
        if (showingParent) {
          showingParent = false;
          showingParentIdx = 0;
          renderHeader();
          return;
        }
        if (isShowIpaEnabled() && isShortForIpa(state.text) && aiData && aiData.ipa) {
          showingIpa = !showingIpa;
          renderHeader();
        }
        return;
      }
      if (action === "edit-title") {
        setPopoverOpen(false);
        switchTab("term");
        editingTitle = true;
        renderHeader();
        return;
      }
      if (action === "regen-ai") {
        setPopoverOpen(false);
        regenerateAi();
        return;
      }
      if (action === "audio") {
        const effParents = getEffectiveParents();
        const spoken = (showingParent && effParents.length > 0)
          ? effParents[showingParentIdx % effParents.length]
          : state.text;
        playTtsAudio(spoken, state.language_name, btn);
        return;
      }
      if (action === "sentence-audio") {
        playTtsAudio(state.sentence, state.language_name, btn);
        return;
      }
      if (action === "play-saved-sentence") {
        playTtsAudio(btn.getAttribute("data-sent-text") || "", state.language_name, btn);
        return;
      }
      if (action === "copy-sentence") {
        copyTextToClipboard(state.sentence);
        return;
      }
      if (action === "play-from-here") {
        if (window.LuteMediaSync && typeof window.LuteMediaSync.playFromWordEl === "function") {
          playback.clear();
          const anchor = state.anchorEl;
          close({ resume: false });
          window.LuteMediaSync.playFromWordEl(anchor);
        }
        return;
      }
      if (action === "zoom-image") {
        openLightbox(state.image_url);
        return;
      }
      if (action === "copy-def") {
        const def = (aiData && aiData.contextual_meaning) || "";
        if (!def) return;
        appendToTranslation(def);
        return;
      }
      if (action === "toggle-meaning" || action === "append-meaning") {
        toggleTranslationToken(btn.getAttribute("data-val"));
        return;
      }
      if (action === "toggle-drawer") {
        setDrawer(btn.getAttribute("data-drawer"));
        return;
      }
      if (action === "remove-tag") {
        const rm = (btn.getAttribute("data-tag") || "").toLowerCase();
        state.tags = state.tags.filter(function (t) { return t.toLowerCase() !== rm; });
        if (state.pendingPosTag && state.pendingPosTag.toLowerCase() === rm) {
          state.pendingPosTag = "";
        }
        markDirty();
        renderEditorCol();
        renderDictCol();
        return;
      }
      if (action === "add-new-tag") {
        const inp = cardEl.querySelector('[data-role="new-tag"]');
        const v = inp ? cleanZws(inp.value).slice(0, 20) : "";
        if (v && !hasTagCI(state.tags, v)) {
          state.tags.push(v);
          markDirty();
          renderEditorCol();
          renderDictCol();
        }
        return;
      }
      if (action === "quick-add-tag") {
        const v = cleanZws(btn.getAttribute("data-tag")).slice(0, 20);
        if (v && !hasTagCI(state.tags, v)) {
          state.tags.push(v);
          markDirty();
          renderEditorCol();
          renderDictCol();
        }
        return;
      }
      if (action === "add-parent" || action === "add-lemma-parent") {
        const p = cleanZws(btn.getAttribute("data-parent") || btn.getAttribute("data-lemma"));
        if (!p) return;
        if (state.pendingParent && !state.parents.length) {
          state.parents.push(state.pendingParent);
        }
        state.pendingParent = "";
        state.parentDismissed = false;
        if (!hasTagCI(state.parents, p)) {
          state.parents.push(p);
          if (state.parents.length === 1) {
            state.sync_status = true;
            const ps = parseInt(btn.getAttribute("data-pstatus"), 10);
            if (!isNaN(ps) && ps > 0) {
              state.status = ps;
              renderStatusCapsule();
            }
          }
          markDirty();
          renderHeader();
          renderEditorCol();
          renderDictCol();
          showToast("Parent added");
        }
        return;
      }
      if (action === "remove-parent") {
        const rm = cleanZws(btn.getAttribute("data-parent")).toLowerCase();
        state.parents = state.parents.filter(function (p) { return p.toLowerCase() !== rm; });
        if (state.pendingParent && state.pendingParent.toLowerCase() === rm) {
          state.pendingParent = "";
          state.parentDismissed = true;
        }
        if (getEffectiveParents().length !== 1) state.sync_status = false;
        showingParent = false;
        showingParentIdx = 0;
        markDirty();
        renderHeader();
        renderEditorCol();
        renderDictCol();
        return;
      }
      if (action === "remove-image") {
        state.image = "";
        state.image_url = null;
        markDirty();
        renderNavTabs();
        renderEditorCol();
        renderImagesPanel();
        return;
      }
      if (action === "search-images") {
        const inp = cardEl.querySelector('[data-role="bing-query"]');
        runBingSearch(inp ? inp.value : state.text);
        return;
      }
      if (action === "pick-image") {
        const src = btn.getAttribute("data-src");
        const thumb = btn.getAttribute("data-thumb") || "";
        if (!src || !state) return;
        btn.classList.add("is-loading");
        const fd = new FormData();
        fd.append("src", src);
        if (thumb) fd.append("fallback_src", thumb);
        fd.append("text", state.text || "term");
        fd.append("langid", String(state.lang_id));
        fetch("/bing/save", { method: "POST", credentials: "same-origin", body: fd })
          .then(parseFetchResponse)
          .then(function (resp) {
            btn.classList.remove("is-loading");
            const res = resp.data;
            if (!resp.ok || !res || !res.filename) {
              const detail = (res && res.reason) || resp.errorText || "No filename returned";
              showToast("Image save failed (" + resp.status + "): " + detail, 2800);
              return;
            }
            state.image = res.filename;
            state.image_url = res.url || ("/userimages/" + state.lang_id + "/" + res.filename);
            markDirty();
            renderNavTabs();
            renderEditorCol();
            renderImagesPanel();
            showToast("Image ready");
          })
          .catch(function (err) {
            btn.classList.remove("is-loading");
            showToast("Network error saving image: " + (err && err.message ? err.message : "request failed"), 2800);
          });
        return;
      }
      if (action === "set-status") {
        const ns = parseInt(btn.getAttribute("data-status"), 10);
        if (isNaN(ns)) return;
        state.status = ns;
        markDirty();
        renderStatusCapsule();
        return;
      }
      if (action === "save") {
        performSave();
      }
    }

    function open(payload, opts) {
      ensureCardDom();
      const o = opts || {};
      const mySeq = ++reqSeq;
      stopAudio();
      showingIpa = false;
      showingParent = false;
      showingParentIdx = 0;
      editingTitle = false;
      popoverOpen = false;
      aiSettingsOpen = false;
      promptEditorOpen = false;
      deleteBarOpen = false;
      if (o.initialDrawer === "image") {
        activeTab = "images";
        activeDrawer = null;
      } else {
        activeTab = "term";
        activeDrawer = o.initialDrawer || null;
      }
      sentencesData = [];
      sentencesCount = null;
      bingImages = [];
      bingLoading = false;
      bingQuery = "";
      clearDirty();
      applySavedFsWidth();

      state = {
        id: payload.termData?.id || payload.termId || null,
        text: cleanZws(payload.termData?.text || payload.text || ""),
        lang_id: payload.termData?.lang_id || payload.langId || getBookLangId(),
        language_name: payload.termData?.language_name || payload.langName || getBookLangName(),
        status: Number(payload.termData?.status ?? payload.status ?? 0) || 1,
        translation: cleanZws(payload.termData?.translation || ""),
        legacyTranslation: cleanZws(payload.termData?.translation || ""),
        romanization: cleanZws(payload.termData?.romanization || ""),
        show_romanization: payload.termData?.show_romanization !== false,
        tags: Array.isArray(payload.termData?.tags) ? payload.termData.tags.slice() : [],
        all_tags: Array.isArray(payload.termData?.all_tags) ? payload.termData.all_tags.slice() : [],
        parents: Array.isArray(payload.termData?.parents) ? payload.termData.parents.slice() : [],
        sync_status: Boolean(payload.termData?.sync_status),
        image: payload.termData?.image || "",
        image_url: payload.termData?.image_url || null,
        sentence: cleanZws(payload.sentence || ""),
        anchorEl: payload.anchorEl || null,
        pendingPosTag: "",
        pendingParent: "",
        parentDismissed: false,
        pendingIpa: "",
        ipaDismissed: false
      };

      const hasPassedPages = Array.isArray(payload.pages) && payload.pages.length > 0;
      if (hasPassedPages) {
        pages = payload.pages.map(function (p) { return Object.assign({}, p); });
        activePageIdx = Math.max(0, Math.min(pages.length - 1, Number(payload.activePageIdx) || 0));
        applyLegacyFallbackToPages(pages, state.legacyTranslation);
        syncActivePageToState();
      } else {
        pages = [];
        activePageIdx = 0;
        aiData = payload.aiData || null;
        aiLoading = !aiData;
        if (aiData && aiData.part_of_speech && !hasTagCI(state.tags, aiData.part_of_speech)) {
          state.pendingPosTag = String(aiData.part_of_speech).trim().slice(0, 20);
        }
        if (aiData) applyAiAutoFill(aiData);
      }

      syncCardFullscreenMount(backdropEl);
      syncCardFullscreenMount(cardEl);
      clearFsKeyboardViewport();
      fsBaseWidth = window.innerWidth || 0;
      fsBaseHeight = Math.max(
        window.innerHeight || 0,
        document.documentElement.clientHeight || 0,
        (window.visualViewport && Math.round(window.visualViewport.height || 0)) || 0
      );
      backdropEl.style.display = "block";
      cardEl.style.display = "flex";
      cardEl.classList.remove("is-closing");
      updateFsSplitMode(true);
      void cardEl.offsetWidth;
      cardEl.classList.add("is-open");
      document.body.classList.add("lute-mob-card-open");
      isOpen = true;

      setPopoverOpen(false);
      setAiSettingsOpen(false);
      setPromptEditorOpen(false);
      setDeleteBarOpen(false);
      renderNavTabs();
      renderHeader();
      renderEditorCol();
      renderDictCol();
      renderImagesPanel();
      renderSentencesPanel();
      renderStatusCapsule();
      const body = cardEl.querySelector(".lmc-body");
      if (body) body.scrollTop = 0;

      if (activeTab === "images") {
        runBingSearch();
      }

      if (!backPushed && window.LuteMobileBackNav) {
        backPushed = true;
        window.LuteMobileBackNav.push("mobile-term-card", function () {
          backPushed = false;
          close({ resume: true });
        });
      }
      if (activeDrawer) {
        requestAnimationFrame(function () {
          const scroller = cardEl
            ? cardEl.querySelector(isSplitMode() ? ".lmc-left-pane" : ".lmc-body")
            : null;
          if (scroller) {
            scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
          }
        });
      }
      if (activeDrawer && !drawerBackPushed && window.LuteMobileBackNav) {
        drawerBackPushed = true;
        window.LuteMobileBackNav.push("mobile-card-drawer", function () {
          drawerBackPushed = false;
          activeDrawer = null;
          renderEditorCol();
          renderDictCol();
        });
      }

      // Refresh full lookup JSON if needed (guarantees all_tags, image_url, sync_status)
      fetchTermLookupJson({ termId: state.id, langId: state.lang_id, text: state.text, force: !payload.termData }).then(function (d) {
        if (!isOpen || mySeq !== reqSeq || !d) return;
        state.id = d.id;
        state.text = d.text || state.text;
        state.lang_id = d.lang_id || state.lang_id;
        state.language_name = d.language_name || state.language_name;
        if (d.status > 0) state.status = d.status;
        if (!isDirty) {
          state.legacyTranslation = cleanZws(d.translation || "");
          if (pages.length > 0) {
            applyLegacyFallbackToPages(pages, state.legacyTranslation);
            syncActivePageToState();
          } else {
            state.translation = d.translation || "";
          }
          state.romanization = d.romanization || "";
          state.tags = Array.isArray(d.tags) ? d.tags.slice() : [];
          state.parents = Array.isArray(d.parents) ? d.parents.slice() : [];
          state.sync_status = Boolean(d.sync_status);
          state.image = d.image || "";
          state.image_url = d.image_url || null;
        }
        if (Array.isArray(d.parents) && d.parents.length > 0) state.pendingParent = "";
        if (cleanZws(d.romanization)) state.pendingIpa = "";
        if (aiData) applyAiAutoFill(aiData);
        state.show_romanization = d.show_romanization !== false;
        state.all_tags = Array.isArray(d.all_tags) ? d.all_tags.slice() : [];
        renderNavTabs();
        renderHeader();
        renderEditorCol();
        renderDictCol();
        renderImagesPanel();
        renderStatusCapsule();
      });

      // Fetch senses list if not passed from Mini Tooltip
      if (!hasPassedPages) {
        fetchTermSenses(state.text, state.sentence, state.lang_id).then(function (res) {
          if (!isOpen || mySeq !== reqSeq) return;
          if (res && Array.isArray(res.senses) && res.senses.length > 0) {
            pages = res.senses;
            activePageIdx = res.match_index >= 0 ? res.match_index : 0;
            applyLegacyFallbackToPages(pages, state.legacyTranslation);
            syncActivePageToState();
            renderHeader();
            renderEditorCol();
            renderDictCol();
            renderStatusCapsule();
            if (activeTab === "sentences") renderSentencesPanel();
          } else {
            const placeholder = {
              id: null,
              term: state.text,
              context_hash: "",
              lang_id: state.lang_id,
              ai: null,
              translation: state.legacyTranslation || "",
              context_sentence: state.sentence || "",
              loading: true
            };
            pages = [placeholder];
            activePageIdx = 0;
            syncActivePageToState();
            renderDictCol();
            createTermSenseApi(state.text, state.sentence, state.lang_id, state.language_name).then(function (sense) {
              if (!isOpen || mySeq !== reqSeq) return;
              if (sense) {
                sense.translation = placeholder.translation || sense.translation || "";
                pages = [sense];
                activePageIdx = 0;
              } else {
                placeholder.loading = false;
              }
              syncActivePageToState();
              renderHeader();
              renderEditorCol();
              renderDictCol();
              if (activeTab === "sentences") renderSentencesPanel();
            });
          }
        });
      }

      // Preload sentences count
      fetch("/read/term_sentences_json?lang_id=" + encodeURIComponent(String(state.lang_id)) + "&text=" + encodeURIComponent(state.text), { credentials: "same-origin" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!isOpen || mySeq !== reqSeq || !d) return;
          sentencesData = Array.isArray(d.sentences) ? d.sentences : [];
          sentencesCount = sentencesData.length;
          renderNavTabs();
          if (activeTab === "sentences") renderSentencesPanel();
        })
        .catch(function () {});
    }

    function close(opts) {
      const o = opts || {};
      if (!isOpen) return;
      isOpen = false;
      undoSenseData = null;
      if (undoTimer) { clearTimeout(undoTimer); undoTimer = null; }
      stopAudio();
      closeLightbox();
      setPromptEditorOpen(false);
      setAiSettingsOpen(false);
      setPopoverOpen(false);
      setDeleteBarOpen(false);
      activeDrawer = null;
      if (drawerBackPushed && window.LuteMobileBackNav) {
        drawerBackPushed = false;
        window.LuteMobileBackNav.popManual("mobile-card-drawer");
      }
      if (backPushed && window.LuteMobileBackNav) {
        backPushed = false;
        window.LuteMobileBackNav.popManual("mobile-term-card");
      }
      clearFsKeyboardViewport();
      document.body.classList.remove("lute-mob-card-open");
      if (cardEl) {
        cardEl.classList.remove("is-open");
        cardEl.style.display = "none";
        if (cardEl.parentNode !== document.body) document.body.appendChild(cardEl);
      }
      if (backdropEl) {
        backdropEl.style.display = "none";
        if (backdropEl.parentNode !== document.body) document.body.appendChild(backdropEl);
      }
      if (o.resume !== false) {
        playback.resume();
      }
      clearSelectionBorder();
    }

    function syncMount() {
      if (isOpen && cardEl && backdropEl) {
        syncCardFullscreenMount(backdropEl);
        syncCardFullscreenMount(cardEl);
        updateFsSplitMode(true);
        syncFsKeyboardViewport();
      }
    }

    return {
      isOpen: function () { return isOpen; },
      open: open,
      close: close,
      syncMount: syncMount
    };
  })();

  // =========================================================================
  // UNIFIED QUICK TOOLTIP (PC Hover preserved + Mobile Interactive Maqueta v4)
  // =========================================================================
  window.LuteQuickTooltip = (function () {
    const tipEl = document.getElementById("lute-quick-tooltip");
    let isOpen = false;
    let mode = null; // 'hover' | 'touch' | null
    let activeKey = null;
    let activeEl = null;
    let openedAt = 0;
    let hoverTimer = null;
    let hideHoverTimer = null;
    let isPointerInsideTooltip = false;
    let fetchSeq = 0;
    let activeRequestId = 0;
    let backPushed = false;

    let currentTerm = null;
    let currentAi = null;
    let pages = [];
    let activePageIdx = 0;
    let sensesLoaded = false;
    let aiLoading = false;
    let showingIpa = false;
    let activeSentence = "";
    let pendingPosTag = "";
    let swipeUndoEl = null;
    let swipeUndoTimer = null;
    let pendingSwipeCreate = null;

    function hideSwipeUndoToast() {
      if (swipeUndoTimer) {
        clearTimeout(swipeUndoTimer);
        swipeUndoTimer = null;
      }
      if (swipeUndoEl) {
        swipeUndoEl.classList.remove("is-visible");
        swipeUndoEl.style.display = "none";
      }
    }

    function positionSwipeUndoToast() {
      if (!swipeUndoEl || !swipeUndoEl.classList.contains("is-visible") || !tipEl || !isOpen) return;
      const vw = window.innerWidth || document.documentElement.clientWidth || 360;
      const vh = window.innerHeight || document.documentElement.clientHeight || 640;
      const tipRect = tipEl.getBoundingClientRect();
      swipeUndoEl.style.display = "inline-flex";
      swipeUndoEl.style.visibility = "hidden";
      swipeUndoEl.style.bottom = "";
      swipeUndoEl.style.top = "0px";
      swipeUndoEl.style.left = "0px";
      const tw = swipeUndoEl.offsetWidth || 164;
      const th = swipeUndoEl.offsetHeight || 36;
      const pad = 10;
      let left = tipRect.left + (tipRect.width / 2) - (tw / 2);
      left = Math.max(pad, Math.min(vw - tw - pad, left));

      const isAbove = tipEl.classList.contains("lqt-above");
      let top = isAbove ? (tipRect.top - th - 8) : (tipRect.bottom + 8);
      if (top < pad || top + th > vh - pad) {
        // Fallback to bottom edge of viewport if it doesn't fit on the opposite side
        top = Math.max(pad, vh - th - 16);
      }
      swipeUndoEl.style.left = Math.round(left) + "px";
      swipeUndoEl.style.top = Math.round(top) + "px";
      swipeUndoEl.style.visibility = "visible";
    }

    function showSwipeUndoToast(onUndo) {
      if (!swipeUndoEl) {
        swipeUndoEl = document.createElement("div");
        swipeUndoEl.id = "lute-lqt-undo-toast";
        swipeUndoEl.className = "lqt-undo-toast";
        swipeUndoEl.setAttribute("role", "status");
        swipeUndoEl.setAttribute("aria-live", "polite");
        swipeUndoEl.innerHTML =
          '<span class="lqt-undo-label">New sense</span>' +
          '<span class="lqt-undo-sep" aria-hidden="true">·</span>' +
          '<button type="button" class="lqt-undo-btn">Undo</button>';
        swipeUndoEl.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
        swipeUndoEl.addEventListener("click", function (e) {
          e.stopPropagation();
          const btn = e.target && e.target.closest ? e.target.closest(".lqt-undo-btn") : null;
          if (!btn) return;
          e.preventDefault();
          const cb = swipeUndoEl._onUndo;
          swipeUndoEl._onUndo = null;
          hideSwipeUndoToast();
          if (typeof cb === "function") cb();
        });
        document.body.appendChild(swipeUndoEl);
      }
      syncFullscreenMount(swipeUndoEl);
      swipeUndoEl._onUndo = onUndo;
      if (swipeUndoTimer) clearTimeout(swipeUndoTimer);
      swipeUndoEl.classList.remove("is-visible");
      swipeUndoEl.style.display = "inline-flex";
      swipeUndoEl.classList.add("is-visible");
      positionSwipeUndoToast();
      swipeUndoTimer = setTimeout(function () {
        swipeUndoTimer = null;
        if (swipeUndoEl) swipeUndoEl._onUndo = null;
        hideSwipeUndoToast();
      }, 4000);
    }

    function getActivePage() {
      if (!Array.isArray(pages) || pages.length === 0) return null;
      if (activePageIdx < 0) activePageIdx = 0;
      if (activePageIdx >= pages.length) activePageIdx = pages.length - 1;
      return pages[activePageIdx];
    }

    function goToPage(idx) {
      if (!Array.isArray(pages) || pages.length === 0) return;
      const clamped = Math.max(0, Math.min(pages.length - 1, Number(idx) || 0));
      if (clamped === activePageIdx) return;
      activePageIdx = clamped;
      showingIpa = false;
      const p = getActivePage();
      currentAi = p ? p.ai : null;
      aiLoading = Boolean(p && p.loading);

      // Update mini tooltip carousel smoothly in-place without rebuilding DOM
      const swipeVp = tipEl ? tipEl.querySelector(".lqt-swipe-viewport") : null;
      const track = swipeVp ? swipeVp.querySelector(".lqt-swipe-track") : null;
      const slides = track ? track.querySelectorAll(".lqt-sense-slide") : null;
      if (tipEl && swipeVp && track && slides && slides.length === pages.length) {
        track.style.transition = "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)";
        track.style.transform = "translate3d(" + (-activePageIdx * 100) + "%, 0, 0)";
        syncSwipeViewportHeight(swipeVp, activePageIdx, true);
        animateSenseDots(tipEl.querySelector(".lqt-dots"), activePageIdx, true);

        const termBtn = tipEl.querySelector(".lqt-term-toggle");
        if (termBtn && currentTerm) {
          const termText = cleanZws(currentTerm.text);
          const canIpa = Boolean(isShowIpaEnabled() && isShortForIpa(termText) && currentAi && currentAi.ipa);
          termBtn.textContent = termText;
          termBtn.classList.remove("is-showing-ipa");
          termBtn.classList.toggle("has-ipa", canIpa);
        }
        return;
      }

      renderInteractive(false);
    }

    function addNewSensePage(opts) {
      const o = opts || {};
      if (!currentTerm) return;
      if (pages.some(function (p) { return p && p.loading; })) return;
      const myReq = activeRequestId;
      const prevIdx = activePageIdx;
      const placeholder = {
        id: null,
        term: currentTerm.text,
        context_hash: "",
        lang_id: currentTerm.lang_id,
        ai: null,
        translation: "",
        context_sentence: activeSentence || "",
        loading: true
      };
      const createToken = {
        placeholder: placeholder,
        createdSense: null,
        cancelled: false
      };
      pendingSwipeCreate = createToken;

      pages.push(placeholder);
      activePageIdx = pages.length - 1;
      showingIpa = false;
      currentAi = null;
      aiLoading = true;
      renderInteractive(false);

      if (o.fromSwipe) {
        showSwipeUndoToast(function () {
          createToken.cancelled = true;
          const targetObj = createToken.createdSense || createToken.placeholder;
          const rmIdx = pages.indexOf(targetObj);
          if (rmIdx !== -1) {
            pages.splice(rmIdx, 1);
          }
          if (createToken.createdSense && createToken.createdSense.id) {
            deleteTermSenseApi(createToken.createdSense.id);
            if (currentTerm && currentTerm.id) invalidateTermCaches(currentTerm.id);
          }
          if (isOpen && mode === "touch" && myReq === activeRequestId) {
            activePageIdx = Math.max(0, Math.min(prevIdx, pages.length - 1));
            const p = getActivePage();
            currentAi = p ? p.ai : null;
            aiLoading = Boolean(p && p.loading);
            renderInteractive(false);
          }
        });
      }

      createTermSenseApi(currentTerm.text, activeSentence, currentTerm.lang_id, currentTerm.language_name).then(function (sense) {
        if (createToken.cancelled) {
          if (sense && sense.id) {
            deleteTermSenseApi(sense.id);
            if (currentTerm && currentTerm.id) invalidateTermCaches(currentTerm.id);
          }
          return;
        }
        if (myReq !== activeRequestId || !isOpen || mode !== "touch") return;
        const idx = pages.indexOf(placeholder);
        if (sense) {
          createToken.createdSense = sense;
          if (idx !== -1) pages[idx] = sense;
          else pages.push(sense);
          activePageIdx = idx !== -1 ? idx : pages.length - 1;
          currentAi = sense.ai || null;
          aiLoading = false;
        } else {
          if (idx !== -1) pages.splice(idx, 1);
          activePageIdx = Math.max(0, Math.min(activePageIdx, pages.length - 1));
          const p = getActivePage();
          currentAi = p ? p.ai : null;
          aiLoading = Boolean(p && p.loading);
          hideSwipeUndoToast();
        }
        renderInteractive(false);
      });
    }

    function isHoverAutoPauseEnabled() {
      try {
        return window.localStorage.getItem("lute_media_hover_autopause") === "1";
      } catch (e) {
        return false;
      }
    }

    function applyScale(rawPct) {
      let pct = parseInt(rawPct, 10);
      if (isNaN(pct)) {
        try {
          pct = parseInt(window.localStorage.getItem("lute_quick_tooltip_scale") || "100", 10);
        } catch (e) {
          pct = 100;
        }
      }
      if (isNaN(pct)) pct = 100;
      pct = Math.max(100, Math.min(160, pct));
      document.documentElement.style.setProperty("--lute-tip-scale", (pct / 100).toFixed(2));
      return pct;
    }
    applyScale();

    function syncMount() {
      if (tipEl && isOpen) syncFullscreenMount(tipEl);
      if (window.LuteMobileTermCard) window.LuteMobileTermCard.syncMount();
    }
    document.addEventListener("fullscreenchange", syncMount);
    document.addEventListener("webkitfullscreenchange", syncMount);

    function fetchPopupHtml(wid) {
      const key = String(wid);
      if (Object.prototype.hasOwnProperty.call(htmlHoverCache, key)) {
        return Promise.resolve(htmlHoverCache[key]);
      }
      return fetch("/read/termpopup/" + encodeURIComponent(key), { credentials: "same-origin" })
        .then(function (r) { return r.ok ? r.text() : ""; })
        .then(function (html) {
          const clean = (html || "").trim();
          htmlHoverCache[key] = clean;
          return clean;
        })
        .catch(function () { return ""; });
    }

    function positionNear(anchorEl) {
      if (!tipEl || !anchorEl) return;
      const rect = anchorEl.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) return;
      const vw = window.innerWidth || document.documentElement.clientWidth || 360;
      const vh = window.innerHeight || document.documentElement.clientHeight || 640;

      tipEl.style.visibility = "hidden";
      tipEl.style.display = "block";
      tipEl.style.left = "0px";
      tipEl.style.top = "0px";

      const tipW = tipEl.offsetWidth || 320;
      const tipH = tipEl.offsetHeight || 200;
      const pad = 12;

      let left = rect.left + (rect.width / 2) - (tipW / 2);
      left = Math.max(pad, Math.min(vw - tipW - pad, left));

      let placedAbove = true;
      let top = rect.top - tipH - 10;
      if (top < pad) {
        top = rect.bottom + 10;
        placedAbove = false;
      }
      if (top + tipH > vh - pad) {
        top = Math.max(pad, vh - tipH - pad);
      }

      tipEl.classList.toggle("lqt-above", placedAbove);
      tipEl.classList.toggle("lqt-below", !placedAbove);
      tipEl.style.left = Math.round(left) + "px";
      tipEl.style.top = Math.round(top) + "px";
      tipEl.style.visibility = "visible";
      positionSwipeUndoToast();
    }

    function hide(opts) {
      const o = opts || {};
      const wasTouch = mode === "touch";
      if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = null; }
      if (hideHoverTimer) { clearTimeout(hideHoverTimer); hideHoverTimer = null; }
      hideSwipeUndoToast();
      pendingSwipeCreate = null;
      stopAudio();
      isPointerInsideTooltip = false;
      fetchSeq += 1;
      activeRequestId = fetchSeq;
      isOpen = false;
      mode = null;
      activeKey = null;
      activeEl = null;
      currentTerm = null;
      currentAi = null;
      pages = [];
      activePageIdx = 0;
      sensesLoaded = false;
      aiLoading = false;
      showingIpa = false;
      pendingPosTag = "";
      openedAt = 0;

      if (wasTouch && backPushed && window.LuteMobileBackNav) {
        backPushed = false;
        window.LuteMobileBackNav.popManual("mobile-quick-tooltip");
      } else if (!wasTouch) {
        backPushed = false;
      }

      if (tipEl) {
        tipEl.style.display = "none";
        tipEl.classList.remove("is-interactive", "lqt-above", "lqt-below", "lqt-snap-in");
        tipEl.innerHTML = "";
        if (tipEl.parentNode !== document.body) document.body.appendChild(tipEl);
      }

      if (o.resume !== false) {
        playback.resume();
      } else if (o.clearResume) {
        playback.clear();
      }
      if (!o.keepSelection) {
        clearSelectionBorder();
      }
    }

    function consumeHoverForLookup() {
      if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = null; }
      if (hideHoverTimer) { clearTimeout(hideHoverTimer); hideHoverTimer = null; }
      const inherited = playback.wasPlaying;
      playback.clear();
      isPointerInsideTooltip = false;
      hide({ resume: false });
      return inherited;
    }

    function showHoverHtml(anchorEl, html, key) {
      if (!tipEl || !anchorEl || !html) return;
      syncFullscreenMount(tipEl);
      tipEl.classList.remove("is-interactive", "lqt-above", "lqt-below", "lqt-snap-in");
      tipEl.innerHTML = html;
      isOpen = true;
      mode = "hover";
      activeKey = key;
      activeEl = anchorEl;
      openedAt = Date.now();
      positionNear(anchorEl);
    }

    function renderInteractive(animate) {
      if (!tipEl || !currentTerm) return;
      const t = currentTerm;
      const page = getActivePage();
      const ai = page ? page.ai : currentAi;
      const pageLoading = page ? Boolean(page.loading) : Boolean(aiLoading);
      const termText = cleanZws(t.text);
      const canIpa = Boolean(isShowIpaEnabled() && isShortForIpa(termText) && ai && ai.ipa);
      const savedTrans = page ? cleanZws(page.translation) : cleanZws(t.translation);
      const aiTranslations = (ai && Array.isArray(ai.translations)) ? ai.translations.slice(0, 3) : [];
      const briefDef = (ai && ai.contextual_meaning) ? cleanZws(ai.contextual_meaning) : "";
      const tags = Array.isArray(t.tags) ? t.tags.slice() : [];
      if (pendingPosTag && !hasTagCI(tags, pendingPosTag)) {
        tags.push(pendingPosTag);
      }

      let html = "";
      // Header
      html += '<div class="lqt-header">';
      html += '  <button type="button" class="lqt-term-toggle' + (canIpa ? " has-ipa" : "") + (canIpa && showingIpa ? " is-showing-ipa" : "") + '" data-lqt-action="toggle-ipa">' + escapeHtml(canIpa && showingIpa ? ai.ipa : termText) + "</button>";
      html += '  <div class="lqt-header-actions">';
      html += '    <button type="button" class="lqt-bare-btn lqt-audio-btn" data-lqt-action="audio" aria-label="Play audio">' + ICONS.speaker + "</button>";
      html += '    <button type="button" class="lqt-bare-btn lqt-expand-btn" data-lqt-action="expand" aria-label="Expand dictionary">' + ICONS.expand + "</button>";
      html += '    <button type="button" class="lqt-bare-btn lqt-close-btn" data-lqt-action="close" aria-label="Close">' + ICONS.close + "</button>";
      html += "  </div>";
      html += "</div>";

      // Swipeable Body (multi-sense side-by-side carousel: translation + definition)
      const slideList = (Array.isArray(pages) && pages.length > 0)
        ? pages
        : [{ ai: ai, translation: savedTrans, loading: pageLoading }];
      const safeIdx = Math.max(0, Math.min(slideList.length - 1, activePageIdx));

      html += '<div class="lqt-swipe-viewport">';
      html += '<div class="lqt-overscroll-add" aria-hidden="true">' + ICONS.plus + "</div>";
      html += '<div class="lqt-body lqt-swipe-track" style="transform: translate3d(' + (-safeIdx * 100) + '%, 0, 0);">';
      for (let pi = 0; pi < slideList.length; pi++) {
        const sp = slideList[pi] || {};
        const spAi = sp.ai || null;
        const spLoading = Boolean(sp.loading);
        const spTrans = cleanZws(sp.translation);
        const spAiTrans = (spAi && Array.isArray(spAi.translations)) ? spAi.translations.slice(0, 3) : [];
        const spBriefDef = (spAi && spAi.contextual_meaning) ? cleanZws(spAi.contextual_meaning) : "";

        html += '  <div class="lqt-sense-slide">';
        if (spTrans) {
          html += '    <div class="lqt-translation">' + escapeHtml(spTrans).replace(/\n/g, "<br>") + "</div>";
        } else if (spAiTrans.length > 0 && !spLoading) {
          html += '    <div class="lqt-suggest-line">';
          for (let i = 0; i < spAiTrans.length; i++) {
            const sug = cleanZws(spAiTrans[i]);
            if (!sug) continue;
            html += '      <button type="button" class="lqt-toggle-chip" data-lqt-action="add-trans" data-trans="' + escapeHtml(sug) + '" aria-label="Save translation">';
            html += '        <span>' + escapeHtml(sug) + '</span><span class="lqt-tc-badge">+</span>';
            html += "      </button>";
          }
          html += "    </div>";
        } else if (spLoading) {
          html += '    <div class="lqt-shimmer lqt-shimmer-line"></div>';
        }

        // Brief definition + Thumbnail
        if (spBriefDef || t.image_url || spLoading) {
          html += '    <div class="lqt-def-row">';
          html += '      <div class="lqt-def-col">';
          if (spBriefDef && !spLoading) {
            html += '        <div class="lqt-definition">' + escapeHtml(spBriefDef) + "</div>";
          } else if (spLoading) {
            html += '        <div class="lqt-shimmer lqt-shimmer-def"></div>';
            html += '        <div class="lqt-shimmer lqt-shimmer-def short"></div>';
          }
          html += "      </div>";
          if (t.image_url) {
            html += '      <img class="lqt-thumb" src="' + escapeHtml(t.image_url) + '" data-lqt-action="zoom-image" alt="Term image">';
          }
          html += "    </div>";
        }
        html += "  </div>";
      }
      html += "</div>";
      html += "</div>";

      // Sense pagination dots (centered, only when 2+ senses)
      if (pages.length > 1) {
        html += '<div class="lqt-dots" role="tablist" aria-label="Word senses">';
        for (let pi = 0; pi < pages.length; pi++) {
          html += '  <button type="button" class="lqt-dot' + (pi === safeIdx ? " is-active" : "") + '" data-lqt-action="go-page" data-page-idx="' + pi + '" aria-label="Sense ' + (pi + 1) + '" aria-selected="' + (pi === safeIdx ? "true" : "false") + '"></button>';
        }
        html += "</div>";
      }

      // Tags row (full width, up to 2 rows)
      if (tags.length > 0) {
        html += '<div class="lqt-tags-row">';
        html += '  <div class="lqt-tags-list">';
        for (let j = 0; j < tags.length; j++) {
          html += '    <span class="lqt-tag-pill">' + escapeHtml(tags[j]) + "</span>";
        }
        html += "  </div>";
        html += "</div>";
      }

      // 7 Status circles
      html += '<div class="lqt-footer">';
      html += renderStatusCirclesHtml(t.status, 'data-lqt-action="status"');
      html += "</div>";

      tipEl.classList.add("is-interactive");
      tipEl.innerHTML = html;

      const swipeVp = tipEl.querySelector(".lqt-swipe-viewport");
      if (swipeVp) {
        if (tipEl.style.display === "none" || !tipEl.style.display) {
          tipEl.style.visibility = "hidden";
          tipEl.style.display = "block";
        }
        syncSwipeViewportHeight(swipeVp, safeIdx, false);
        attachHorizontalSwipe(swipeVp, {
          getTrack: function () { return swipeVp.querySelector(".lqt-swipe-track"); },
          getCount: function () { return Math.max(1, pages.length); },
          getIndex: function () { return activePageIdx; },
          canOverscrollCreate: function () {
            return Boolean(currentTerm && (sensesLoaded || pages.length > 0) && !pages.some(function (p) { return p && p.loading; }));
          },
          getOverscrollIndicator: function () { return swipeVp.querySelector(".lqt-overscroll-add"); },
          onOverscrollCreate: function () { addNewSensePage({ fromSwipe: true }); },
          onChange: function (nextIdx) { goToPage(nextIdx); }
        });
      }

      if (activeEl && activeEl.isConnected) positionNear(activeEl);
      if (animate) {
        tipEl.classList.remove("lqt-snap-in");
        void tipEl.offsetWidth;
        tipEl.classList.add("lqt-snap-in");
      }
    }

    function openInteractive(opts) {
      if (!tipEl || !opts || !opts.text) return;
      const key = termCacheKey(opts.termId, opts.langId, opts.text) + ":" + String(opts.anchorKey || "");
      if (isOpen && mode === "touch" && activeKey === key) {
        hide({ resume: true });
        return;
      }

      stopAudio();
      playback.pause();
      syncFullscreenMount(tipEl);

      const lid = parseInt(opts.langId, 10) || getBookLangId();
      const lname = opts.langName || getBookLangName();
      const cleanText = cleanZws(opts.text);
      activeSentence = cleanZws(opts.sentence || "");
      if (activeSentence) window.LUTE_ACTIVE_SENTENCE = activeSentence;

      const tKey = termCacheKey(opts.termId, lid, cleanText);
      const cachedTerm = Object.prototype.hasOwnProperty.call(termLookupCache, tKey) ? termLookupCache[tKey] : null;

      const myReq = ++fetchSeq;
      activeRequestId = myReq;
      isOpen = true;
      mode = "touch";
      activeKey = key;
      activeEl = opts.anchorEl || null;
      openedAt = Date.now();
      showingIpa = false;
      pages = [];
      activePageIdx = 0;
      sensesLoaded = false;
      currentTerm = cachedTerm ? Object.assign({}, cachedTerm) : {
        id: opts.termId || null,
        text: cleanText,
        lang_id: lid,
        language_name: lname,
        status: Number(opts.status || 0),
        translation: "",
        romanization: "",
        show_romanization: true,
        tags: [],
        all_tags: [],
        parents: [],
        sync_status: false,
        image: "",
        image_url: null
      };
      currentAi = null;
      aiLoading = true;
      pendingPosTag = "";

      if (!backPushed && window.LuteMobileBackNav) {
        backPushed = true;
        window.LuteMobileBackNav.push("mobile-quick-tooltip", function () {
          backPushed = false;
          hide({ resume: true });
        });
      }

      renderInteractive(true);

      // Parallel fetch 1: term_lookup_json
      fetchTermLookupJson({ termId: opts.termId, langId: lid, text: cleanText, force: !cachedTerm }).then(function (d) {
        if (myReq !== activeRequestId || !isOpen || mode !== "touch" || !d) return;
        currentTerm = Object.assign({}, d);
        if (pages.length > 0) {
          applyLegacyFallbackToPages(pages, currentTerm.translation);
        }
        if (currentAi && currentAi.part_of_speech && !hasTagCI(currentTerm.tags, currentAi.part_of_speech)) {
          pendingPosTag = String(currentAi.part_of_speech).trim().slice(0, 20);
        } else if (hasTagCI(currentTerm.tags, pendingPosTag)) {
          pendingPosTag = "";
        }
        renderInteractive(false);
      });

      // Parallel fetch 2: Multi-sense lookup from ai_cache.db (no AI call if cached senses exist)
      fetchTermSenses(cleanText, activeSentence, lid).then(function (res) {
        if (myReq !== activeRequestId || !isOpen || mode !== "touch") return;
        if (res && Array.isArray(res.senses) && res.senses.length > 0) {
          pages = res.senses;
          activePageIdx = res.match_index >= 0 ? res.match_index : 0;
          applyLegacyFallbackToPages(pages, currentTerm.translation);
          sensesLoaded = true;
          aiLoading = false;
          const activeP = getActivePage();
          currentAi = activeP ? activeP.ai : null;
          if (currentAi && currentAi.part_of_speech && !hasTagCI(currentTerm.tags, currentAi.part_of_speech)) {
            pendingPosTag = String(currentAi.part_of_speech).trim().slice(0, 20);
          }
          renderInteractive(false);
        } else {
          // No cached sense yet -> create first sense via Gemini
          const placeholder = {
            id: null,
            term: cleanText,
            context_hash: "",
            lang_id: lid,
            ai: null,
            translation: cleanZws(currentTerm.translation),
            context_sentence: activeSentence,
            loading: true
          };
          pages = [placeholder];
          activePageIdx = 0;
          sensesLoaded = true;
          renderInteractive(false);
          createTermSenseApi(cleanText, activeSentence, lid, lname).then(function (sense) {
            if (myReq !== activeRequestId || !isOpen || mode !== "touch") return;
            aiLoading = false;
            if (sense) {
              sense.translation = placeholder.translation || sense.translation || "";
              pages = [sense];
              activePageIdx = 0;
              currentAi = sense.ai || null;
              if (currentAi && currentAi.part_of_speech && !hasTagCI(currentTerm.tags, currentAi.part_of_speech)) {
                pendingPosTag = String(currentAi.part_of_speech).trim().slice(0, 20);
              }
            } else {
              placeholder.loading = false;
              currentAi = null;
            }
            renderInteractive(false);
          });
        }
      });
    }

    function handleMobileWordTap(wordEl) {
      if (!wordEl) return;
      const wid = parseInt(wordEl.getAttribute("data-wid"), 10) || null;
      const statusCls = wordEl.getAttribute("data-status-class") || "";
      const statusNum = parseInt(statusCls.replace(/\D/g, ""), 10) || 0;
      const ord = wordEl.getAttribute("data-order");
      openInteractive({
        termId: wid,
        langId: parseInt(wordEl.getAttribute("data-lang-id"), 10) || getBookLangId(),
        langName: getBookLangName(),
        text: wordEl.getAttribute("data-text") || wordEl.textContent || "",
        status: statusNum,
        sentence: extractSentenceFromWord(wordEl),
        anchorEl: wordEl,
        anchorKey: ord || wordEl.id || ""
      });
      if (isOpen && mode === "touch") {
        applySelectionBorder(ord ? [ord] : []);
      }
    }

    function handleMobileMultiwordSelection(selected, anchorEl) {
      const arr = Array.isArray(selected) ? selected : (selected && selected.toArray ? selected.toArray() : []);
      if (!arr.length) return;
      const text = extractMultiwordText(arr);
      if (!text) return;
      const firstEl = arr[0];
      const useAnchor = anchorEl || firstEl;
      const orders = [];
      for (let i = 0; i < arr.length; i++) {
        const el = arr[i];
        if (el && el.classList && el.classList.contains("word")) {
          const o = el.getAttribute("data-order");
          if (o !== null && o !== "") orders.push(o);
        }
      }
      openInteractive({
        termId: null,
        langId: parseInt(firstEl.getAttribute("data-lang-id"), 10) || getBookLangId(),
        langName: getBookLangName(),
        text: text,
        status: 0,
        sentence: extractSentenceFromWord(firstEl),
        anchorEl: useAnchor,
        anchorKey: "mw:" + (firstEl.getAttribute("data-order") || "") + ":" + text
      });
      if (isOpen && mode === "touch") {
        applySelectionBorder(orders);
      }
    }

    function sendQuickUpdate(payload) {
      return fetch("/read/quick_term_update", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(parseFetchResponse)
        .then(function (resp) {
          if (!resp.ok || !resp.data || !resp.data.ok) {
            console.warn("Quick term update failed (" + resp.status + "):", resp.errorText);
            return null;
          }
          return resp.data;
        })
        .catch(function (err) {
          console.warn("Quick term update network error:", err);
          return null;
        });
    }

    function expandToCard(initialDrawer) {
      if (!currentTerm) return;
      const payload = {
        termData: Object.assign({}, currentTerm),
        termId: currentTerm.id,
        langId: currentTerm.lang_id,
        langName: currentTerm.language_name,
        text: currentTerm.text,
        status: currentTerm.status,
        aiData: currentAi,
        pages: pages.map(function (p) { return Object.assign({}, p); }),
        activePageIdx: activePageIdx,
        sentence: activeSentence,
        anchorEl: activeEl
      };
      // Keep video paused and selection border visible while transitioning to Expanded Floating Card!
      hide({ resume: false, keepSelection: true });
      window.LuteMobileTermCard.open(payload, { initialDrawer: initialDrawer || null });
    }

    function scheduleHover(wordEl) {
      if (!tipEl || !wordEl) return;
      if (!document.body.classList.contains("media-fullscreen-active")) return;
      if (document.body.classList.contains("media-fs-lookup-open")) return;
      try {
        if (window.matchMedia && !window.matchMedia("(hover: hover)").matches) return;
      } catch (e) {}

      const wid = parseInt(wordEl.getAttribute("data-wid"), 10);
      if (isNaN(wid) || wid <= 0) { cancelHover(); return; }
      if (hideHoverTimer) { clearTimeout(hideHoverTimer); hideHoverTimer = null; }
      const key = (wordEl.getAttribute("data-order") || wordEl.id || "") + ":" + wid;
      if (isOpen && mode === "hover" && activeKey === key) return;

      if (hoverTimer) clearTimeout(hoverTimer);
      const mySeq = ++fetchSeq;
      hoverTimer = setTimeout(function () {
        hoverTimer = null;
        if (!document.body.classList.contains("media-fullscreen-active") || document.body.classList.contains("media-fs-lookup-open")) return;
        fetchPopupHtml(wid).then(function (html) {
          if (mySeq !== fetchSeq || !wordEl.isConnected) return;
          if (!html) {
            if (isOpen && mode === "hover") hide({ resume: true });
            return;
          }
          if (isHoverAutoPauseEnabled()) playback.pause();
          showHoverHtml(wordEl, html, key);
        });
      }, 180);
    }

    function cancelHover(immediate) {
      if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = null; }
      fetchSeq += 1;
      if (!isOpen || mode !== "hover") return;
      if (immediate === true) { hide({ resume: true }); return; }
      if (isPointerInsideTooltip) return;
      if (hideHoverTimer) clearTimeout(hideHoverTimer);
      hideHoverTimer = setTimeout(function () {
        hideHoverTimer = null;
        if (!isPointerInsideTooltip && isOpen && mode === "hover") hide({ resume: true });
      }, 220);
    }

    if (tipEl) {
      const stop = function (e) { e.stopPropagation(); };
      tipEl.addEventListener("mousedown", stop);
      tipEl.addEventListener("touchstart", stop, { passive: true });
      tipEl.addEventListener("wheel", stop, { passive: true });
      tipEl.addEventListener("pointerdown", stop);
      tipEl.addEventListener("pointerup", stop);
      tipEl.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse") return;
        isPointerInsideTooltip = true;
        if (hideHoverTimer) { clearTimeout(hideHoverTimer); hideHoverTimer = null; }
      });
      tipEl.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse") return;
        isPointerInsideTooltip = false;
        if (isOpen && mode === "hover") {
          if (hideHoverTimer) clearTimeout(hideHoverTimer);
          hideHoverTimer = setTimeout(function () {
            hideHoverTimer = null;
            if (!isPointerInsideTooltip && isOpen && mode === "hover") hide({ resume: true });
          }, 220);
        }
      });

      tipEl.addEventListener("click", function (e) {
        e.stopPropagation();
        if (!isOpen || mode !== "touch") return;
        const btn = e.target && e.target.closest ? e.target.closest("[data-lqt-action]") : null;
        if (!btn) return;
        e.preventDefault();
        const action = btn.getAttribute("data-lqt-action");

        if (action === "toggle-ipa") {
          if (currentTerm && isShowIpaEnabled() && isShortForIpa(currentTerm.text) && currentAi && currentAi.ipa) {
            showingIpa = !showingIpa;
            renderInteractive(false);
          }
          return;
        }
        if (action === "audio") {
          if (currentTerm) playTtsAudio(currentTerm.text, currentTerm.language_name, btn);
          return;
        }
        if (action === "expand") { expandToCard(null); return; }
        if (action === "close") { hide({ resume: true }); return; }
        if (action === "open-tags") { expandToCard("tags"); return; }
        if (action === "go-page") { goToPage(parseInt(btn.getAttribute("data-page-idx"), 10)); return; }
        if (action === "add-sense") { addNewSensePage(); return; }
        if (action === "zoom-image") {
          if (currentTerm && currentTerm.image_url) openLightbox(currentTerm.image_url);
          return;
        }
        if (action === "add-trans" && currentTerm) {
          const trans = btn.getAttribute("data-trans") || "";
          if (!trans) return;
          btn.disabled = true;
          const activeP = getActivePage();
          if (activeP) {
            activeP.translation = trans;
            if (activeP.id) patchSenseTranslationApi(activeP.id, trans);
          }
          const mirrored = buildMirroredTranslation(pages, trans);
          const payload = {
            term_id: currentTerm.id || undefined,
            lang_id: currentTerm.lang_id,
            text: currentTerm.text,
            translation: mirrored
          };
          if (!currentTerm.status || currentTerm.status === 0) payload.status = 1;
          if (pendingPosTag && !hasTagCI(currentTerm.tags, pendingPosTag)) {
            payload.add_tags = [pendingPosTag];
          }
          sendQuickUpdate(payload).then(function (res) {
            if (!res || !res.ok) { btn.disabled = false; return; }
            currentTerm.id = res.term_id;
            currentTerm.status = res.status;
            currentTerm.translation = res.translation;
            currentTerm.tags = res.tags;
            pendingPosTag = "";
            invalidateTermCaches(res.term_id);
            updateDomWordsAfterSave(res.term_id, res.status, Boolean(res.created));
            renderInteractive(false);
          });
          return;
        }
        if (action === "status" && currentTerm) {
          const ns = parseInt(btn.getAttribute("data-status"), 10);
          if (isNaN(ns)) return;
          btn.classList.add("is-active");
          const payload = {
            term_id: currentTerm.id || undefined,
            lang_id: currentTerm.lang_id,
            text: currentTerm.text,
            status: ns
          };
          if (pendingPosTag && !hasTagCI(currentTerm.tags, pendingPosTag)) {
            payload.add_tags = [pendingPosTag];
          }
          const activeP = getActivePage();
          const pageAi = activeP ? activeP.ai : currentAi;
          const pageTrans = activeP ? cleanZws(activeP.translation) : cleanZws(currentTerm.translation);
          if (ns >= 1 && ns <= 5 && !pageTrans && pageAi && Array.isArray(pageAi.translations) && pageAi.translations[0]) {
            const autoTrans = cleanZws(pageAi.translations[0]);
            if (activeP) {
              activeP.translation = autoTrans;
              if (activeP.id) patchSenseTranslationApi(activeP.id, autoTrans);
            }
            payload.translation = buildMirroredTranslation(pages, autoTrans);
          }
          sendQuickUpdate(payload).then(function (res) {
            const finalId = (res && res.ok) ? res.term_id : currentTerm.id;
            const finalSt = (res && res.ok) ? res.status : ns;
            const created = Boolean(res && res.created);
            invalidateTermCaches(finalId);
            updateDomWordsAfterSave(finalId, finalSt, created);
            hide({ resume: true });
          });
        }
      });
    }

    document.addEventListener("pointerdown", function (e) {
      if (!isOpen || mode !== "touch") return;
      if (lightboxOpen) return;
      if (Date.now() - openedAt < 260) return;
      const tgt = e.target;
      if (tgt && tgt.closest && (tgt.closest("#lute-quick-tooltip") || tgt.closest("#lute-lqt-undo-toast") || tgt.closest("span.word"))) return;
      const hitVideo = Boolean(tgt && tgt.closest && (tgt.closest("#media-click-shield") || tgt.closest("#media-player-viewport")));
      if (hitVideo) {
        e.preventDefault();
        e.stopPropagation();
        if (e.pointerType === "touch" && window.LuteMediaSync && typeof window.LuteMediaSync.markTouchTs === "function") {
          window.LuteMediaSync.markTouchTs();
        }
      }
      hide({ resume: true });
    }, true);

    window.addEventListener("scroll", function () {
      if (isOpen && mode === "touch" && activeEl && activeEl.isConnected) positionNear(activeEl);
    }, { passive: true });
    window.addEventListener("resize", function () {
      if (isOpen && activeEl && activeEl.isConnected) positionNear(activeEl);
    });

    return {
      isOpen: function () { return isOpen; },
      getMode: function () { return mode; },
      isPointerInside: function () { return isPointerInsideTooltip; },
      applyScale: applyScale,
      syncMount: syncMount,
      syncSelectionBorder: syncSelectionBorder,
      invalidateCache: invalidateTermCaches,
      scheduleHover: scheduleHover,
      cancelHover: cancelHover,
      consumeHoverForLookup: consumeHoverForLookup,
      handleMobileWordTap: handleMobileWordTap,
      handleMobileMultiwordSelection: handleMobileMultiwordSelection,
      hide: hide
    };
  })();
})();
