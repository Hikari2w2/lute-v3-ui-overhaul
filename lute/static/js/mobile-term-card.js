(function () {
  "use strict";

  const SLIDE_GAP_PX = 20;
  const BING_SEARCH_PARAMS = "q=[LUTE]&form=HDRSC2&first=1&tsc=ImageHoverTitle";

  function slideOffsetCss(idx) {
    return idx === 0 ? "0px" : ("calc(" + (-idx * 100) + "% - " + (idx * SLIDE_GAP_PX) + "px)");
  }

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
    arrowBack: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>',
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
    waveSm: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h2"></path><path d="M6 8v8"></path><path d="M10 4v16"></path><path d="M14 7v10"></path><path d="M18 9v6"></path><path d="M22 12h0"></path></svg>',
    upload: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>',
    moveToParent: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 14 20 9 15 4"></polyline><path d="M4 20v-7a4 4 0 0 1 4-4h12"></path></svg>'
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
    if (!clean || clean.length > 40) return false;
    const words = clean.split(/\s+/).filter(Boolean);
    return words.length >= 1 && words.length <= 5;
  }

  function haptic(ms) {
    try {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (navigator && typeof navigator.vibrate === "function") {
        navigator.vibrate(ms || 8);
      }
    } catch (e) {}
  }

  function pushMoveSample(samples, y, now) {
    samples.push({ y: y, t: now });
    const cutoff = now - 100;
    while (samples.length > 2 && samples[0].t < cutoff) samples.shift();
    if (samples.length > 16) samples.splice(0, samples.length - 16);
  }

  function computeVerticalRelease(samples, now) {
    if (!samples || samples.length < 2) {
      return { vy: 0, recentDy: 0, upwardLiftFromPeak: 0, downwardDropFromMin: 0 };
    }
    const last = samples[samples.length - 1];
    if (now - last.t > 110) {
      return { vy: 0, recentDy: 0, upwardLiftFromPeak: 0, downwardDropFromMin: 0 };
    }
    const winStart = last.t - 100;
    let firstIdx = samples.length - 2;
    for (let i = samples.length - 2; i >= 0; i--) {
      if (samples[i].t >= winStart) firstIdx = i;
      else break;
    }
    const first = samples[firstIdx];
    const dt = Math.max(12, last.t - first.t);
    const recentDy = last.y - first.y;
    const vy = recentDy / dt;
    let peakY = first.y;
    let minY = first.y;
    for (let i = firstIdx + 1; i < samples.length; i++) {
      if (samples[i].y > peakY) peakY = samples[i].y;
      if (samples[i].y < minY) minY = samples[i].y;
    }
    return {
      vy: vy,
      recentDy: recentDy,
      upwardLiftFromPeak: peakY - last.y,
      downwardDropFromMin: last.y - minY
    };
  }

  function getBookLangId() {
    return parseInt(window.LUTE_BOOK_LANG_ID, 10) || (typeof LookupButton !== "undefined" && parseInt(LookupButton.LANG_ID, 10)) || 0;
  }

  function getBookLangName() {
    return String(window.LUTE_BOOK_LANG_NAME || "").trim();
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
    const prev = document.querySelectorAll("#media-fs-subtitle-box span.word.lute-lingq-selected, #thetext span.word.lute-lingq-selected, #thetext span.textitem.lute-lingq-mt, #thetext span.textitem.mob-mt-start, #thetext span.textitem.mob-mt-end");
    for (let i = 0; i < prev.length; i++) {
      prev[i].classList.remove("lute-lingq-selected", "lute-lingq-mt", "mob-mt-start", "mob-mt-end");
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
    if (clean.length === 1) {
      const sel = '#media-fs-subtitle-box span.word[data-order="' + clean[0] + '"], #thetext span.word[data-order="' + clean[0] + '"]';
      const nodes = document.querySelectorAll(sel);
      for (let k = 0; k < nodes.length; k++) {
        nodes[k].classList.add("lute-lingq-selected");
      }
      return;
    }
    let minOrd = Infinity;
    let maxOrd = -Infinity;
    for (let j = 0; j < clean.length; j++) {
      const fsSel = '#media-fs-subtitle-box span.word[data-order="' + clean[j] + '"]';
      const fsNodes = document.querySelectorAll(fsSel);
      for (let k = 0; k < fsNodes.length; k++) {
        fsNodes[k].classList.add("lute-lingq-selected");
      }
      const numOrd = parseInt(clean[j], 10);
      if (!isNaN(numOrd)) {
        if (numOrd < minOrd) minOrd = numOrd;
        if (numOrd > maxOrd) maxOrd = numOrd;
      }
    }
    if (minOrd <= maxOrd && isFinite(minOrd) && isFinite(maxOrd)) {
      const items = document.querySelectorAll("#thetext span.textitem[data-order]");
      let firstEl = null;
      let lastEl = null;
      for (let m = 0; m < items.length; m++) {
        const ord = parseInt(items[m].getAttribute("data-order"), 10);
        if (!isNaN(ord) && ord >= minOrd && ord <= maxOrd) {
          items[m].classList.add("lute-lingq-mt");
          if (!firstEl) firstEl = items[m];
          lastEl = items[m];
        }
      }
      if (firstEl) firstEl.classList.add("mob-mt-start");
      if (lastEl) lastEl.classList.add("mob-mt-end");
    }
  }

  function clearSelectionBorder() {
    activeSelectionOrders = [];
    const prev = document.querySelectorAll("#media-fs-subtitle-box span.word.lute-lingq-selected, #thetext span.word.lute-lingq-selected, #thetext span.textitem.lute-lingq-mt, #thetext span.textitem.mob-mt-start, #thetext span.textitem.mob-mt-end");
    for (let i = 0; i < prev.length; i++) {
      prev[i].classList.remove("lute-lingq-selected", "lute-lingq-mt", "mob-mt-start", "mob-mt-end");
    }
  }

  function syncSelectionBorder() {
    if (!activeSelectionOrders.length) return;
    applySelectionBorder(activeSelectionOrders);
  }

  // Shared audio player for TTS + gesture-safe autoplay cache
  let sharedAudio = null;
  let activeAudioTerm = "";
  const AUTOPLAY_LS_PREFIX = "lute_ai_autoplay_";
  const autoplayByLang = Object.create(null);

  function getCachedAutoplay(langName) {
    const lang = String(langName || getBookLangName()).trim();
    if (!lang) return false;
    const key = lang.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(autoplayByLang, key)) {
      return Boolean(autoplayByLang[key]);
    }
    try {
      const raw = localStorage.getItem(AUTOPLAY_LS_PREFIX + key);
      if (raw === "true" || raw === "1") {
        autoplayByLang[key] = true;
        return true;
      }
      if (raw === "false" || raw === "0") {
        autoplayByLang[key] = false;
        return false;
      }
    } catch (e) {}
    const defVal = key === "french";
    autoplayByLang[key] = defVal;
    return defVal;
  }

  function setCachedAutoplay(langName, enabled) {
    const lang = String(langName || getBookLangName()).trim();
    if (!lang) return;
    const key = lang.toLowerCase();
    const flag = Boolean(enabled);
    autoplayByLang[key] = flag;
    try {
      localStorage.setItem(AUTOPLAY_LS_PREFIX + key, flag ? "true" : "false");
    } catch (e) {}
  }

  function preloadAutoplaySetting(langName) {
    const lang = String(langName || getBookLangName()).trim();
    if (!lang) return;
    fetch("/ai/api/settings?lang=" + encodeURIComponent(lang), { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        if (typeof d.audio_autoplay_current === "boolean") {
          setCachedAutoplay(lang, d.audio_autoplay_current);
        }
      })
      .catch(function () {});
  }

  function isAudioActivelyPlaying(term) {
    if (!sharedAudio || sharedAudio.paused || sharedAudio.ended) return false;
    if (!term) return true;
    return cleanZws(term).toLowerCase() === activeAudioTerm;
  }

  function stopAudio() {
    if (sharedAudio) {
      try {
        sharedAudio.pause();
        sharedAudio.currentTime = 0;
      } catch (e) {}
      sharedAudio = null;
    }
    activeAudioTerm = "";
    const btns = document.querySelectorAll(".lqt-audio-btn.is-playing, .lmc-audio-btn.is-playing, .lmc-sent-audio-btn.is-playing");
    for (let i = 0; i < btns.length; i++) btns[i].classList.remove("is-playing");
  }

  function playTtsAudio(text, langName, btnEl) {
    const clean = cleanZws(text);
    if (!clean) return;
    stopAudio();
    activeAudioTerm = clean.toLowerCase();
    if (btnEl) btnEl.classList.add("is-playing");
    const url = "/ai/api/audio?term=" + encodeURIComponent(clean) + "&lang=" + encodeURIComponent(langName || getBookLangName() || "English");
    const a = new Audio(url);
    sharedAudio = a;
    const clearPlaying = function () {
      if (sharedAudio === a) {
        sharedAudio = null;
        activeAudioTerm = "";
      }
      const btns = document.querySelectorAll(".lqt-audio-btn.is-playing, .lmc-audio-btn.is-playing, .lmc-sent-audio-btn.is-playing");
      for (let i = 0; i < btns.length; i++) btns[i].classList.remove("is-playing");
    };
    a.onended = clearPlaying;
    a.onerror = clearPlaying;
    const p = a.play();
    if (p && typeof p.catch === "function") {
      p.catch(clearPlaying);
    }
  }

  function fetchWithTimeout(url, options, timeoutMs) {
    const ms = Number(timeoutMs) > 0 ? Number(timeoutMs) : 12000;
    if (typeof AbortController === "undefined") {
      return fetch(url, options);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(function () {
      try { ctrl.abort(); } catch (e) {}
    }, ms);
    const merged = Object.assign({}, options || {}, { signal: ctrl.signal });
    return fetch(url, merged).then(
      function (res) { clearTimeout(timer); return res; },
      function (err) { clearTimeout(timer); throw err; }
    );
  }

  function isAbortError(err) {
    return Boolean(err && (err.name === "AbortError" || String(err.message || "").toLowerCase().indexOf("abort") !== -1));
  }

  function formatAiErrorMessage(code, rawMsg, status) {
    if (code === "NO_API_KEY") return "Gemini API key missing";
    if (code === "timeout") return "AI request timed out";
    if (status === 429) return "AI rate limit reached";
    if (rawMsg && String(rawMsg).trim()) return String(rawMsg).trim().slice(0, 80);
    return "Couldn't load AI definition";
  }

  // Preload autoplay setting once if a book language is explicitly set
  function _preloadActiveAutoplay() {
    const bookLang = getBookLangName();
    if (bookLang) {
      preloadAutoplaySetting(bookLang);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", _preloadActiveAutoplay, { once: true });
  } else {
    _preloadActiveAutoplay();
  }
  window.addEventListener("message", function (e) {
    if (e && e.data && e.data.type === "ai_settings_saved") {
      _preloadActiveAutoplay();
      if (window.LuteMobileTermCard && typeof window.LuteMobileTermCard.preloadCurrentLang === "function") {
        window.LuteMobileTermCard.preloadCurrentLang();
      }
    }
  });

  // Shared caches
  let htmlHoverCache = Object.create(null);
  let termLookupCache = Object.create(null);
  let aiCache = Object.create(null);
  let cachedAllTags = null;

  function mergeCachedAllTags(tags) {
    if (!Array.isArray(tags) || !tags.length) return;
    if (cachedAllTags === null) cachedAllTags = [];
    for (let i = 0; i < tags.length; i++) {
      const t = cleanZws(tags[i]);
      if (!t) continue;
      let exists = false;
      const tLow = t.toLowerCase();
      for (let j = 0; j < cachedAllTags.length; j++) {
        if (String(cachedAllTags[j]).toLowerCase() === tLow) {
          exists = true;
          break;
        }
      }
      if (!exists) cachedAllTags.push(t);
    }
  }

  function termCacheKey(id, langId, text) {
    if (id && Number(id) > 0) return "id:" + String(id);
    return "tx:" + String(langId || getBookLangId()) + "|" + cleanZws(text).toLowerCase();
  }

  function aiCacheKey(langId, text) {
    return String(langId || getBookLangId()) + "|" + cleanZws(text).toLowerCase();
  }

  function invalidateTermCaches(termId, langId, text) {
    if (termId) {
      delete htmlHoverCache[String(termId)];
      delete termLookupCache["id:" + String(termId)];
      if (text) {
        delete termLookupCache[termCacheKey(null, langId, text)];
        delete aiCache[aiCacheKey(langId, text)];
      }
    } else {
      htmlHoverCache = Object.create(null);
      termLookupCache = Object.create(null);
      aiCache = Object.create(null);
    }
  }

  const inFlightTermLookup = Object.create(null);

  function fetchTermLookupJson(opts) {
    const key = termCacheKey(opts.termId, opts.langId, opts.text);
    if (!opts.force && Object.prototype.hasOwnProperty.call(termLookupCache, key)) {
      return Promise.resolve(termLookupCache[key]);
    }
    if (!opts.force && inFlightTermLookup[key]) {
      return inFlightTermLookup[key];
    }
    let url = "/read/term_lookup_json?";
    if (opts.termId && Number(opts.termId) > 0) {
      url += "term_id=" + encodeURIComponent(String(opts.termId));
    } else {
      url += "lang_id=" + encodeURIComponent(String(opts.langId || getBookLangId())) +
        "&text=" + encodeURIComponent(cleanZws(opts.text).replace(/\//g, "LUTESLASH"));
    }
    if (cachedAllTags !== null) {
      url += "&include_tags=0";
    }
    const p = fetch(url, { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.error) return null;
        if (Array.isArray(d.all_tags)) {
          cachedAllTags = d.all_tags.slice();
        } else if (cachedAllTags !== null) {
          d.all_tags = cachedAllTags.slice();
        }
        termLookupCache[key] = d;
        if (d.id) termLookupCache["id:" + String(d.id)] = d;
        if (d.lang_id && d.text) termLookupCache[termCacheKey(null, d.lang_id, d.text)] = d;
        return d;
      })
      .catch(function () { return null; })
      .then(function (res) {
        delete inFlightTermLookup[key];
        return res;
      });
    inFlightTermLookup[key] = p;
    return p;
  }

  function fetchAiLookup(term, sentence, langId, langName, forceRefresh) {
    const cleanTerm = cleanZws(term);
    if (!cleanTerm) return Promise.resolve(null);
    const lid = parseInt(langId, 10) || getBookLangId();
    const lname = String(langName || getBookLangName() || "English");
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

  function hasMeaningfulAi(ai) {
    if (!ai || typeof ai !== "object") return false;
    if (cleanZws(ai.contextual_meaning || "")) return true;
    const arrKeys = ["translations", "synonyms", "examples"];
    for (let i = 0; i < arrKeys.length; i++) {
      const v = ai[arrKeys[i]];
      if (Array.isArray(v) && v.some(function (x) { return Boolean(cleanZws(x)); })) return true;
    }
    if (cleanZws(ai.notes || "")) return true;
    return false;
  }

  function normalizeSenseItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    const normAi = hasMeaningfulAi(raw.ai) ? raw.ai : null;
    const lid = raw.lang_id != null ? Number(raw.lang_id) : 0;
    const img = cleanZws(raw.image || "");
    const imgUrl = raw.image_url || (img && lid > 0 ? ("/userimages/" + lid + "/" + img) : null);
    const owner = raw.owner === "parent" ? "parent" : "child";
    const termTxt = cleanZws(raw.term || "");
    return {
      id: raw.id != null ? Number(raw.id) : null,
      term: termTxt,
      context_hash: raw.context_hash || "",
      lang_id: lid,
      ai: normAi,
      translation: cleanZws(raw.user_translation != null ? raw.user_translation : (raw.translation || "")),
      context_sentence: cleanZws(raw.context_sentence || ""),
      image: img,
      image_url: imgUrl,
      owner: owner,
      owner_term: cleanZws(raw.owner_term || termTxt),
      loading: Boolean(raw.loading),
      error: cleanZws(raw.error || "")
    };
  }

  function fetchTermSenses(term, sentence, langId, opts) {
    const cleanTerm = cleanZws(term);
    if (!cleanTerm) return Promise.resolve({ senses: [], match_index: -1, error: null });
    const lid = parseInt(langId, 10) || getBookLangId();
    const o = opts || {};
    const body = {
      term: cleanTerm,
      sentence: cleanZws(sentence),
      lang_id: lid
    };
    if (o.parentTerm) body.parent_term = cleanZws(o.parentTerm);
    if (o.childLegacyImage != null) body.child_legacy_image = cleanZws(o.childLegacyImage);
    if (o.parentLegacyImage != null) body.parent_legacy_image = cleanZws(o.parentLegacyImage);
    return fetchWithTimeout("/ai/api/senses", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }, 12000)
      .then(function (r) {
        if (!r.ok) {
          return { senses: [], match_index: -1, error: formatAiErrorMessage("", "", r.status) };
        }
        return r.json().then(function (d) {
          if (!d || !Array.isArray(d.senses)) return { senses: [], match_index: -1, error: null };
          const senses = d.senses.map(normalizeSenseItem).filter(Boolean);
          return {
            senses: senses,
            match_index: typeof d.match_index === "number" ? d.match_index : -1,
            error: null
          };
        });
      })
      .catch(function (err) {
        return {
          senses: [],
          match_index: -1,
          error: isAbortError(err) ? formatAiErrorMessage("timeout") : "Couldn't load AI definition"
        };
      });
  }

  function createTermSenseDetailed(term, sentence, langId, langName, opts) {
    const cleanTerm = cleanZws(term);
    if (!cleanTerm) return Promise.resolve({ sense: null, aiError: "PARAM_ERROR", error: "No term provided", errorCode: "PARAM_ERROR" });
    const lid = parseInt(langId, 10) || getBookLangId();
    const lname = String(langName || getBookLangName() || "English");
    const skipAi = Boolean(opts && opts.skipAi);
    const bodyObj = {
      term: cleanTerm,
      sentence: cleanZws(sentence),
      lang_id: lid,
      language_name: lname,
      skip_ai: skipAi
    };
    if (opts && opts.userTranslation != null) {
      bodyObj.user_translation = cleanZws(opts.userTranslation);
    }
    if (opts && opts.image !== undefined) {
      bodyObj.image = opts.image === null ? null : cleanZws(opts.image);
    }
    return fetchWithTimeout("/ai/api/senses/create", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyObj)
    }, skipAi ? 8000 : 12000)
      .then(function (r) {
        return r.text().then(function (txt) {
          let d = null;
          try { d = txt ? JSON.parse(txt) : null; } catch (e) { d = null; }
          if (r.ok && d && d.sense) {
            const aiErr = d.ai_error || null;
            const aiErrMsg = aiErr ? formatAiErrorMessage(aiErr, d.ai_error_message, r.status) : null;
            return {
              sense: normalizeSenseItem(d.sense),
              aiError: aiErr,
              error: aiErrMsg,
              errorCode: aiErr
            };
          }
          const code = (d && d.error) || "";
          const msg = formatAiErrorMessage(code, d && d.message, r.status);
          return { sense: null, aiError: code || "error", error: msg, errorCode: code };
        });
      })
      .catch(function (err) {
        const isTimeout = isAbortError(err);
        return {
          sense: null,
          aiError: isTimeout ? "timeout" : "network",
          error: formatAiErrorMessage(isTimeout ? "timeout" : "", "", 0),
          errorCode: isTimeout ? "timeout" : "network"
        };
      });
  }

  function createTermSenseApi(term, sentence, langId, langName) {
    return createTermSenseDetailed(term, sentence, langId, langName).then(function (res) {
      return res && res.sense ? res.sense : null;
    });
  }

  function regenTermSenseDetailed(senseId, term, sentence, langName) {
    if (!senseId) return Promise.resolve({ sense: null, error: "Invalid sense id", errorCode: "PARAM_ERROR" });
    return fetchWithTimeout("/ai/api/senses/" + encodeURIComponent(String(senseId)) + "/regen", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        term: cleanZws(term),
        sentence: cleanZws(sentence),
        language_name: String(langName || getBookLangName() || "English")
      })
    }, 20000)
      .then(function (r) {
        return r.text().then(function (txt) {
          let d = null;
          try { d = txt ? JSON.parse(txt) : null; } catch (e) { d = null; }
          if (!r.ok || !d || d.error || !d.sense) {
            const code = (d && d.error) || "";
            const msg = formatAiErrorMessage(code, d && d.message, r.status);
            return { sense: null, error: msg, errorCode: code };
          }
          return { sense: normalizeSenseItem(d.sense), error: null, errorCode: null };
        });
      })
      .catch(function (err) {
        const isTimeout = isAbortError(err);
        return {
          sense: null,
          error: formatAiErrorMessage(isTimeout ? "timeout" : "", "", 0),
          errorCode: isTimeout ? "timeout" : "network"
        };
      });
  }

  function regenTermSenseApi(senseId, term, sentence, langName) {
    return regenTermSenseDetailed(senseId, term, sentence, langName).then(function (res) {
      return res && res.sense ? res.sense : null;
    });
  }

  // =========================================================================
  // SHARED IN-FLIGHT SENSE COORDINATOR (Tooltip <-> Expanded Card handoff)
  // =========================================================================
  let senseFlightSeq = 0;
  const SENSE_OP_SETTLED_TTL_MS = 20000;
  const inFlightFetchSensesByKey = Object.create(null);
  const inFlightSenseOps = Object.create(null);
  const inFlightOpsBySenseId = Object.create(null);
  const inFlightOpsByFlowKey = Object.create(null);
  const settledSenseOps = Object.create(null);
  const settledOpsBySenseId = Object.create(null);

  function senseFlightKey(langId, term, sentence) {
    const lid = parseInt(langId, 10) || getBookLangId();
    return String(lid) + "|" + cleanZws(term).toLowerCase() + "|" + cleanZws(sentence);
  }

  function cloneSenseObj(s) {
    if (!s || typeof s !== "object") return s;
    const copy = Object.assign({}, s);
    if (s.ai && typeof s.ai === "object") {
      try {
        copy.ai = JSON.parse(JSON.stringify(s.ai));
      } catch (e) {
        copy.ai = Object.assign({}, s.ai);
      }
    }
    return copy;
  }

  function notifySenseOp(op, phase) {
    if (!op || !Array.isArray(op.listeners) || op.listeners.length === 0) return;
    const snap = op.listeners.slice();
    for (let i = 0; i < snap.length; i++) {
      try {
        snap[i](phase, op);
      } catch (e) {
        console.warn("Sense op listener error:", e);
      }
    }
  }

  function scheduleSettledOpCleanup(op) {
    setTimeout(function () {
      if (settledSenseOps[op.opId] === op) {
        delete settledSenseOps[op.opId];
      }
      if (op.senseId != null && settledOpsBySenseId[String(op.senseId)] === op) {
        delete settledOpsBySenseId[String(op.senseId)];
      }
    }, SENSE_OP_SETTLED_TTL_MS);
  }

  function settleSenseOp(op, status, sense, error, errorCode) {
    if (!op || op.status !== "pending") return;
    op.status = status;
    if (sense) {
      op.sense = cloneSenseObj(sense);
      if (sense.id != null) op.senseId = Number(sense.id);
    }
    op.error = cleanZws(error || "");
    op.errorCode = errorCode || null;

    if (status === "resolved" && op.sense && hasMeaningfulAi(op.sense.ai)) {
      aiCache[aiCacheKey(op.langId, op.term)] = op.sense.ai;
    }

    delete inFlightSenseOps[op.opId];
    if (op.flowKey && inFlightOpsByFlowKey[op.flowKey] === op) {
      delete inFlightOpsByFlowKey[op.flowKey];
    }
    if (op.senseId != null && inFlightOpsBySenseId[String(op.senseId)] === op) {
      delete inFlightOpsBySenseId[String(op.senseId)];
    }

    if (status !== "cancelled") {
      settledSenseOps[op.opId] = op;
      if (op.senseId != null) {
        settledOpsBySenseId[String(op.senseId)] = op;
      }
      scheduleSettledOpCleanup(op);
    }

    const listeners = op.listeners ? op.listeners.slice() : [];
    op.listeners = [];
    for (let i = 0; i < listeners.length; i++) {
      try {
        listeners[i]("settled", op);
      } catch (e) {
        console.warn("Sense op settled listener error:", e);
      }
    }
  }

  function getSenseOp(opId, senseId, flowKey) {
    if (opId && inFlightSenseOps[opId]) return inFlightSenseOps[opId];
    if (opId && settledSenseOps[opId]) return settledSenseOps[opId];
    if (senseId != null) {
      const sid = String(senseId);
      if (inFlightOpsBySenseId[sid]) return inFlightOpsBySenseId[sid];
      if (settledOpsBySenseId[sid]) return settledOpsBySenseId[sid];
    }
    if (flowKey && inFlightOpsByFlowKey[flowKey]) return inFlightOpsByFlowKey[flowKey];
    return null;
  }

  function subscribeSenseOp(op, listener) {
    if (!op || typeof listener !== "function") return;
    if (op.status === "pending") {
      op.listeners.push(listener);
    } else {
      try {
        listener("settled", op);
      } catch (e) {
        console.warn("Sense op immediate listener error:", e);
      }
    }
  }

  function runSharedSenseCreateAndRegen(opts) {
    const o = opts || {};
    const flowKey = o.flowKey || "";
    if (flowKey && inFlightOpsByFlowKey[flowKey] && inFlightOpsByFlowKey[flowKey].status === "pending") {
      return inFlightOpsByFlowKey[flowKey];
    }
    const lid = parseInt(o.langId, 10) || getBookLangId();
    const lname = String(o.langName || getBookLangName() || "English");
    const termText = cleanZws(o.term);
    const sentText = cleanZws(o.sentence);
    const op = {
      opId: "sop:" + String(++senseFlightSeq),
      kind: "create-and-regen",
      flowKey: flowKey,
      term: termText,
      sentence: sentText,
      langId: lid,
      langName: lname,
      owner: o.owner === "parent" ? "parent" : "child",
      senseId: null,
      sense: null,
      status: "pending",
      error: "",
      errorCode: null,
      listeners: []
    };
    inFlightSenseOps[op.opId] = op;
    if (flowKey) {
      inFlightOpsByFlowKey[flowKey] = op;
    }

    const createToken = o.createToken || null;
    const isCancelled = function () {
      return Boolean(createToken && createToken.cancelled);
    };

    Promise.resolve(o.beforeCreatePromise)
      .catch(function () { return null; })
      .then(function () {
        if (isCancelled()) {
          settleSenseOp(op, "cancelled", null, "", "CANCELLED");
          return null;
        }
        return createTermSenseDetailed(termText, sentText, lid, lname, {
          skipAi: true,
          userTranslation: o.userTranslation !== undefined ? cleanZws(o.userTranslation) : undefined,
          image: o.image !== undefined ? (o.image === null ? null : cleanZws(o.image)) : undefined
        });
      })
      .then(function (cres) {
        if (op.status !== "pending") return null;
        if (isCancelled()) {
          if (cres && cres.sense && cres.sense.id) {
            deleteTermSenseApi(cres.sense.id);
            invalidateTermCaches(null, lid, termText);
          }
          settleSenseOp(op, "cancelled", null, "", "CANCELLED");
          return null;
        }
        if (!cres || !cres.sense || !cres.sense.id) {
          settleSenseOp(
            op,
            "error",
            null,
            (cres && cres.error) || "Couldn't load AI definition",
            (cres && cres.errorCode) || "ERROR"
          );
          return null;
        }
        op.senseId = Number(cres.sense.id);
        op.sense = cloneSenseObj(cres.sense);
        inFlightOpsBySenseId[String(op.senseId)] = op;
        notifySenseOp(op, "created");

        return regenTermSenseDetailed(op.senseId, termText, sentText, lname)
          .then(function (rres) {
            if (op.status !== "pending") return;
            if (isCancelled()) {
              deleteTermSenseApi(op.senseId);
              invalidateTermCaches(null, lid, termText);
              settleSenseOp(op, "cancelled", null, "", "CANCELLED");
              return;
            }
            if (rres && rres.sense) {
              settleSenseOp(op, "resolved", rres.sense, "", null);
            } else {
              settleSenseOp(
                op,
                "error",
                op.sense,
                (rres && rres.error) || "Couldn't load AI definition",
                (rres && rres.errorCode) || "ERROR"
              );
            }
          });
      })
      .catch(function (err) {
        if (op.status !== "pending") return;
        const msg = isAbortError(err) ? formatAiErrorMessage("timeout") : "Couldn't load AI definition";
        settleSenseOp(op, "error", op.sense, msg, isAbortError(err) ? "timeout" : "network");
      });

    return op;
  }

  function runSharedSenseRegen(senseId, term, sentence, langId, langName, owner) {
    const sidNum = Number(senseId);
    if (!sidNum) {
      return {
        opId: "sop:" + String(++senseFlightSeq),
        kind: "regen",
        flowKey: "",
        term: cleanZws(term),
        sentence: cleanZws(sentence),
        langId: parseInt(langId, 10) || getBookLangId(),
        langName: String(langName || getBookLangName() || "English"),
        owner: owner === "parent" ? "parent" : "child",
        senseId: null,
        sense: null,
        status: "error",
        error: "Invalid sense id",
        errorCode: "PARAM_ERROR",
        listeners: []
      };
    }
    const sidKey = String(sidNum);
    if (inFlightOpsBySenseId[sidKey] && inFlightOpsBySenseId[sidKey].status === "pending") {
      return inFlightOpsBySenseId[sidKey];
    }
    const lid = parseInt(langId, 10) || getBookLangId();
    const lname = String(langName || getBookLangName() || "English");
    const termText = cleanZws(term);
    const sentText = cleanZws(sentence);
    const op = {
      opId: "sop:" + String(++senseFlightSeq),
      kind: "regen",
      flowKey: "",
      term: termText,
      sentence: sentText,
      langId: lid,
      langName: lname,
      owner: owner === "parent" ? "parent" : "child",
      senseId: sidNum,
      sense: null,
      status: "pending",
      error: "",
      errorCode: null,
      listeners: []
    };
    inFlightSenseOps[op.opId] = op;
    inFlightOpsBySenseId[sidKey] = op;

    regenTermSenseDetailed(sidNum, termText, sentText, lname)
      .then(function (rres) {
        if (op.status !== "pending") return;
        if (rres && rres.sense) {
          settleSenseOp(op, "resolved", rres.sense, "", null);
        } else {
          settleSenseOp(
            op,
            "error",
            null,
            (rres && rres.error) || "Couldn't load AI definition",
            (rres && rres.errorCode) || "ERROR"
          );
        }
      })
      .catch(function (err) {
        if (op.status !== "pending") return;
        const msg = isAbortError(err) ? formatAiErrorMessage("timeout") : "Couldn't load AI definition";
        settleSenseOp(op, "error", null, msg, isAbortError(err) ? "timeout" : "network");
      });

    return op;
  }

  function fetchTermSensesCoordinated(term, sentence, langId, senseOpts) {
    const flowKey = senseFlightKey(langId, term, sentence);
    let basePromise = inFlightFetchSensesByKey[flowKey];
    if (!basePromise) {
      basePromise = fetchTermSenses(term, sentence, langId, senseOpts)
        .then(function (res) {
          delete inFlightFetchSensesByKey[flowKey];
          return res;
        }, function () {
          delete inFlightFetchSensesByKey[flowKey];
          return { senses: [], match_index: -1, error: "Couldn't load AI definition" };
        });
      inFlightFetchSensesByKey[flowKey] = basePromise;
    }
    return basePromise.then(function (rawRes) {
      const sensesRaw = (rawRes && Array.isArray(rawRes.senses)) ? rawRes.senses : [];
      const senses = sensesRaw.map(function (s) {
        const copy = cloneSenseObj(s);
        if (copy && copy.id != null) {
          const sid = String(copy.id);
          const activeOp = inFlightOpsBySenseId[sid];
          const settledOp = settledOpsBySenseId[sid];
          if (activeOp && activeOp.status === "pending" && !hasMeaningfulAi(copy.ai)) {
            copy.loading = true;
            copy._flightOpId = activeOp.opId;
          } else if (
            settledOp &&
            settledOp.status === "resolved" &&
            settledOp.sense &&
            hasMeaningfulAi(settledOp.sense.ai) &&
            !hasMeaningfulAi(copy.ai)
          ) {
            copy.ai = cloneSenseObj(settledOp.sense).ai;
            copy.context_hash = settledOp.sense.context_hash || copy.context_hash;
            copy.context_sentence = settledOp.sense.context_sentence || copy.context_sentence;
            copy.loading = false;
            copy.error = "";
          }
        }
        return copy;
      }).filter(Boolean);
      const pendingInitialOp = (senses.length === 0 && inFlightOpsByFlowKey[flowKey] && inFlightOpsByFlowKey[flowKey].status === "pending")
        ? inFlightOpsByFlowKey[flowKey]
        : null;
      return {
        senses: senses,
        match_index: rawRes && typeof rawRes.match_index === "number" ? rawRes.match_index : -1,
        error: rawRes ? (rawRes.error || null) : null,
        pendingInitialOp: pendingInitialOp
      };
    });
  }

  function patchSenseApi(senseId, fields) {
    if (!senseId || !fields || typeof fields !== "object") return Promise.resolve(null);
    const body = {};
    if (Object.prototype.hasOwnProperty.call(fields, "user_translation")) {
      body.user_translation = cleanZws(fields.user_translation);
    }
    if (Object.prototype.hasOwnProperty.call(fields, "image")) {
      body.image = cleanZws(fields.image);
    }
    if (Object.keys(body).length === 0) return Promise.resolve(null);
    return fetch("/ai/api/senses/" + encodeURIComponent(String(senseId)), {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function patchSenseTranslationApi(senseId, translation) {
    return patchSenseApi(senseId, { user_translation: translation });
  }

  function moveSenseToTermApi(senseId, targetTerm, langId) {
    if (!senseId || !targetTerm) return Promise.resolve(null);
    return fetch("/ai/api/senses/" + encodeURIComponent(String(senseId)) + "/move", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target_term: cleanZws(targetTerm),
        lang_id: parseInt(langId, 10) || getBookLangId()
      })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.error || !d.sense) return null;
        return normalizeSenseItem(d.sense);
      })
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

  function saveTermSensePref(term, langId, senseId) {
    const cleanTerm = cleanZws(term);
    const sid = parseInt(senseId, 10) || 0;
    if (!cleanTerm || sid <= 0) return;
    const lid = parseInt(langId, 10) || getBookLangId();
    try {
      fetch("/ai/api/senses/pref", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ term: cleanTerm, lang_id: lid, sense_id: sid }),
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }

  function sortPagesHybrid(list) {
    if (!Array.isArray(list)) return [];
    const parents = [];
    const children = [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p) continue;
      if (p.owner === "parent") parents.push(p);
      else children.push(p);
    }
    const cmpId = function (a, b) {
      const ai = a && a.id != null ? Number(a.id) : Infinity;
      const bi = b && b.id != null ? Number(b.id) : Infinity;
      return ai - bi;
    };
    parents.sort(cmpId);
    children.sort(cmpId);
    return parents.concat(children);
  }

  function buildMirroredOwnerData(list, owner, fallbackTranslation, fallbackImage) {
    const targetOwner = owner === "parent" ? "parent" : "child";
    if (!Array.isArray(list) || list.length === 0) {
      return {
        translation: targetOwner === "child" ? cleanZws(fallbackTranslation || "") : "",
        image: targetOwner === "child" ? cleanZws(fallbackImage || "") : ""
      };
    }
    const owned = list.filter(function (p) { return p && (p.owner || "child") === targetOwner; });
    const translation = owned
      .map(function (p) { return cleanZws(p.translation); })
      .filter(Boolean)
      .join("\n");
    let image = "";
    for (let i = 0; i < owned.length; i++) {
      const img = cleanZws(owned[i].image || "");
      if (img) {
        image = img;
        break;
      }
    }
    return { translation: translation, image: image };
  }

  function buildMirroredTranslation(list, fallbackTranslation) {
    return buildMirroredOwnerData(list, "child", fallbackTranslation, "").translation;
  }

  function applyLegacyFallbackToPages(list, childLegacyTrans, parentLegacyTrans) {
    if (!Array.isArray(list) || list.length === 0) return;
    const applyFor = function (owner, rawLegacy) {
      const legacy = cleanZws(rawLegacy || "");
      if (!legacy) return;
      const owned = list.filter(function (p) { return p && (p.owner || "child") === owner; });
      if (owned.length === 0) return;
      const anyHas = owned.some(function (p) { return Boolean(cleanZws(p.translation)); });
      if (!anyHas) {
        owned[0].translation = legacy;
        owned[0].legacySeeded = true;
      }
    };
    applyFor("child", childLegacyTrans);
    applyFor("parent", parentLegacyTrans);
  }

  function buildVirtualLegacyPage(owner, ownerTerm, langId, sentence, translation, image, imageUrl) {
    const cleanOwnerTerm = cleanZws(ownerTerm || "");
    const cleanTrans = cleanZws(translation || "");
    const cleanImg = cleanZws(image || "");
    const lid = parseInt(langId, 10) || getBookLangId();
    const cleanImgUrl = imageUrl || (cleanImg && lid > 0 ? ("/userimages/" + lid + "/" + cleanImg) : null);
    return {
      id: null,
      term: cleanOwnerTerm,
      context_hash: "",
      lang_id: lid,
      ai: null,
      translation: cleanTrans,
      context_sentence: cleanZws(sentence || ""),
      image: cleanImg,
      image_url: cleanImgUrl,
      owner: owner === "parent" ? "parent" : "child",
      owner_term: cleanOwnerTerm,
      loading: false,
      error: "",
      isVirtual: true,
      legacySeeded: Boolean(cleanTrans)
    };
  }

  function ensurePagePersisted(page, fallbackSentence, langName) {
    if (!page) return Promise.resolve(null);
    const targetTerm = cleanZws(page.owner_term || page.term || "");
    const trans = cleanZws(page.translation || "");
    const img = cleanZws(page.image || "");
    if (!page.id) {
      return createTermSenseDetailed(
        targetTerm,
        page.context_sentence || fallbackSentence || "",
        page.lang_id,
        langName,
        { skipAi: true, userTranslation: trans, image: img }
      ).then(function (cres) {
        if (cres && cres.sense && cres.sense.id) {
          page.id = cres.sense.id;
          page.context_hash = cres.sense.context_hash;
          page.context_sentence = cres.sense.context_sentence;
          page.isVirtual = false;
          page.legacySeeded = false;
          return page;
        }
        return null;
      });
    }
    if (page.legacySeeded) {
      return patchSenseApi(page.id, { user_translation: trans, image: img }).then(function () {
        page.legacySeeded = false;
        return page;
      });
    }
    return Promise.resolve(page);
  }

  function persistUnpersistedPriorPages(pageList, excludePage, fallbackSentence, langName) {
    if (!Array.isArray(pageList) || pageList.length === 0) return Promise.resolve();
    const toPersist = pageList.filter(function (p) {
      if (!p || p === excludePage) return false;
      if (!p.id) return Boolean(cleanZws(p.translation) || cleanZws(p.image));
      return Boolean(p.legacySeeded && cleanZws(p.translation));
    });
    if (toPersist.length === 0) return Promise.resolve();
    return toPersist.reduce(function (chain, p) {
      return chain.then(function () {
        return ensurePagePersisted(p, fallbackSentence, langName);
      });
    }, Promise.resolve());
  }

  function syncSwipeViewportHeight(viewportEl, activeIdx, animate) {
    if (!viewportEl) return;
    if (viewportEl.offsetWidth === 0) {
      viewportEl.style.transition = "";
      viewportEl.style.height = "";
      return;
    }
    const slides = viewportEl.querySelectorAll(".lqt-sense-slide, .lmc-sense-slide");
    if (!slides || slides.length <= 1) {
      viewportEl.style.transition = "";
      viewportEl.style.height = "";
      return;
    }
    const idx = Math.max(0, Math.min(slides.length - 1, Number(activeIdx) || 0));
    const slide = slides[idx];
    const h = slide ? Math.ceil(slide.offsetHeight) : 0;
    if (h < 0) return;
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

  function renderMagneticEdgeHtml(extraClass) {
    return (
      '<div class="lute-mag-edge' + (extraClass ? " " + extraClass : "") + '" aria-hidden="true">' +
      '  <div class="lute-mag-glow"></div>' +
      '  <div class="lute-mag-pill">' +
      '    <span class="lute-mag-icon">' + ICONS.plus + "</span>" +
      "  </div>" +
      "</div>"
    );
  }

  function updateMagneticEdge(edgeEl, progress, armed) {
    if (!edgeEl) return;
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    const glow = edgeEl.querySelector(".lute-mag-glow");
    const pill = edgeEl.querySelector(".lute-mag-pill");
    edgeEl.classList.toggle("is-visible", p > 0.02);
    edgeEl.classList.toggle("is-armed", Boolean(armed));
    if (glow) {
      glow.style.opacity = String(Math.min(1, p * 1.15).toFixed(2));
      glow.style.transform = "scaleX(" + (0.45 + p * 0.78).toFixed(2) + ") scaleY(" + (0.85 + p * 0.18).toFixed(2) + ")";
    }
    if (pill) {
      if (armed) {
        pill.style.opacity = "1";
        pill.style.transform = "translate3d(-12px, -50%, 0) scale(1)";
      } else {
        const shiftX = 8 - p * 14;
        const scaleX = 0.85 + p * 0.65;
        const scaleY = 0.62 + p * 0.62;
        pill.style.opacity = String(Math.min(1, Math.max(0.22, p * 1.25)).toFixed(2));
        pill.style.transform =
          "translate3d(" + shiftX.toFixed(1) + "px, -50%, 0) scaleX(" + scaleX.toFixed(2) + ") scaleY(" + scaleY.toFixed(2) + ")";
      }
    }
  }

  function resetMagneticEdge(edgeEl) {
    if (!edgeEl) return;
    edgeEl.classList.remove("is-visible", "is-armed");
    const glow = edgeEl.querySelector(".lute-mag-glow");
    const pill = edgeEl.querySelector(".lute-mag-pill");
    if (glow) {
      glow.style.opacity = "";
      glow.style.transform = "";
    }
    if (pill) {
      pill.style.opacity = "";
      pill.style.transform = "";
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
    let activeStrip = null;
    let startedOnField = null;

    function canStripScroll(stripEl, dx) {
      if (!stripEl) return false;
      const maxScroll = stripEl.scrollWidth - stripEl.clientWidth;
      if (maxScroll <= 2) return false;
      if (dx < 0) return stripEl.scrollLeft < maxScroll - 2;
      if (dx > 0) return stripEl.scrollLeft > 2;
      return false;
    }

    function onTouchMove(ev) {
      if (!dragging || !ev.touches || ev.touches.length !== 1) return;
      const dx = ev.touches[0].clientX - startX;
      const dy = ev.touches[0].clientY - startY;
      if (locked === "h") {
        if (ev.cancelable) ev.preventDefault();
        return;
      }
      if (locked === null && (Math.abs(dx) >= 5 || Math.abs(dy) >= 5)) {
        if (Math.abs(dx) > Math.abs(dy) * 1.1) {
          if (canStripScroll(activeStrip, dx)) {
            locked = "v";
            cleanup(false);
            return;
          }
          locked = "h";
          if (ev.cancelable) ev.preventDefault();
        } else if (Math.abs(dy) >= 7) {
          locked = "v";
          cleanup(false);
          return;
        }
      }
    }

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
        if (ind.classList && ind.classList.contains("lute-mag-edge")) {
          resetMagneticEdge(ind);
        } else {
          ind.classList.remove("is-visible", "is-armed");
          ind.style.opacity = "";
          ind.style.transform = "";
        }
      }
      if (typeof opts.onOverscrollReset === "function") {
        opts.onOverscrollReset();
      }
    }

    function onMove(ev) {
      if (!dragging || ev.pointerId !== activePointerId) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (locked === null) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.1) {
          if (canStripScroll(activeStrip, dx)) {
            locked = "v";
            cleanup(false);
            return;
          }
          locked = "h";
        } else if (Math.abs(dy) >= 7) {
          locked = "v";
          cleanup(false);
          return;
        } else {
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
        // Elastic resistance while pulling left at the last sense to reveal magnetic edge '+'
        const pull = Math.abs(dx);
        const damped = Math.min(80, pull * 0.44);
        effDx = -damped;
        const armThreshold = 46;
        const progress = Math.min(1, damped / armThreshold);
        const armed = damped >= armThreshold;
        const ind = getIndicator();
        if (ind) {
          if (ind.classList && ind.classList.contains("lute-mag-edge")) {
            updateMagneticEdge(ind, progress, armed);
          } else {
            ind.classList.add("is-visible");
            ind.style.opacity = String(Math.min(1, Math.max(0.15, progress * 1.15)).toFixed(2));
            const shiftX = Math.max(0, 18 - progress * 18);
            const scale = armed ? 1.12 : (0.72 + progress * 0.28);
            ind.style.transform = "translate3d(" + shiftX.toFixed(1) + "px, -50%, 0) scale(" + scale.toFixed(2) + ")";
            if (armed !== overscrollArmed) {
              ind.classList.toggle("is-armed", armed);
            }
          }
        }
        if (typeof opts.onOverscrollProgress === "function") {
          opts.onOverscrollProgress(progress, armed, idx);
        }
        if (armed && !overscrollArmed) haptic(8);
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
          const step = (containerEl.offsetWidth || 280) + SLIDE_GAP_PX;
          const basePx = -idx * step;
          track.style.transition = "none";
          track.style.transform = "translate3d(" + (basePx + effDx).toFixed(1) + "px, 0, 0)";
        }
      }
    }

    function cleanup(commit) {
      const wasArmed = overscrollArmed;
      const wasField = startedOnField;
      dragging = false;
      activePointerId = null;
      activeStrip = null;
      startedOnField = null;
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onCancel, true);
      window.removeEventListener("touchmove", onTouchMove, true);
      if (locked === "h" && Math.abs(lastDx) > 8 && wasField && document.activeElement === wasField) {
        try { wasField.blur(); } catch (e) {}
      }
      resetIndicator();

      const track = getTrack();
      const count = typeof opts.getCount === "function" ? opts.getCount() : 0;
      const idx = typeof opts.getIndex === "function" ? opts.getIndex() : 0;

      if (commit && locked === "h" && wasArmed && typeof opts.onOverscrollCreate === "function") {
        suppressClickUntil = Date.now() + 180;
        if (track && !fullPage) {
          track.style.transition = "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)";
          track.style.transform = "translate3d(" + slideOffsetCss(idx) + ", 0, 0)";
        }
        haptic(14);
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
            track.style.transform = "translate3d(" + slideOffsetCss(idx) + ", 0, 0)";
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
        track.style.transform = "translate3d(" + slideOffsetCss(nextIdx) + ", 0, 0)";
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
      let field = null;
      let strip = null;
      if (tgt && tgt.closest) {
        field = tgt.closest("input, textarea, select");
        if (field) {
          if (field.tagName === "SELECT" || document.activeElement === field) return;
        }
        strip = tgt.closest(".lqt-suggest-line, .lqt-trans-row, .lqt-title-scroll, .lmc-title-btn, .lmc-meanings-grid, .lmc-synonyms-line, .lmc-meta-scroll-row, .lmc-drawer-chips") || null;
      }
      dragging = true;
      locked = null;
      overscrollArmed = false;
      activeStrip = strip;
      startedOnField = field || null;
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
      window.addEventListener("touchmove", onTouchMove, { capture: true, passive: false });
    }, { passive: true });

    containerEl.addEventListener("click", function (e) {
      if (Date.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  function updateDomWordsAfterSave(termId, status, forceRefreshPage, affectedTermIds) {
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
    const idSet = [];
    if (Array.isArray(affectedTermIds)) {
      for (let k = 0; k < affectedTermIds.length; k++) {
        const aid = Number(affectedTermIds[k]);
        if (aid > 0 && idSet.indexOf(aid) === -1) idSet.push(aid);
      }
    }
    if (termId && Number(termId) > 0 && idSet.indexOf(Number(termId)) === -1) {
      idSet.push(Number(termId));
    }
    if (idSet.length > 0 && status !== undefined && status !== null) {
      const cls = "status" + String(status);
      const showHl = typeof window._show_highlights === "function" ? window._show_highlights() : true;
      for (let j = 0; j < idSet.length; j++) {
        const nodes = document.querySelectorAll('#thetext span.word[data-wid="' + idSet[j] + '"]');
        for (let i = 0; i < nodes.length; i++) {
          const el = nodes[i];
          const prev = el.getAttribute("data-status-class");
          if (prev) el.classList.remove(prev);
          el.classList.remove("status0", "status1", "status2", "status3", "status4", "status5", "status98", "status99");
          el.setAttribute("data-status-class", cls);
          if (showHl) el.classList.add(cls);
        }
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
  let lightboxCloseTimer = null;

  function ensureLightbox() {
    if (lightboxEl) return lightboxEl;
    lightboxEl = document.createElement("div");
    lightboxEl.id = "lute-mobile-lightbox";
    lightboxEl.className = "lute-mobile-lightbox";
    lightboxEl.style.display = "none";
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
    if (lightboxCloseTimer) {
      clearTimeout(lightboxCloseTimer);
      lightboxCloseTimer = null;
    }
    const el = ensureLightbox();
    syncCardFullscreenMount(el);
    const img = el.querySelector("img");
    if (img) img.src = src;
    el.classList.remove("is-closing");
    el.classList.remove("is-open");
    el.style.display = "flex";
    void el.offsetWidth;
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
    if (lightboxCloseTimer) {
      clearTimeout(lightboxCloseTimer);
      lightboxCloseTimer = null;
    }
    lightboxOpen = false;
    if (lightboxBackPushed && window.LuteMobileBackNav) {
      lightboxBackPushed = false;
      window.LuteMobileBackNav.popManual("mobile-lightbox");
    }
    const el = lightboxEl;
    el.classList.remove("is-open");
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      el.classList.remove("is-closing");
      el.style.display = "none";
      if (el.parentNode !== document.body) {
        document.body.appendChild(el);
      }
      return;
    }
    el.classList.add("is-closing");
    lightboxCloseTimer = setTimeout(function () {
      lightboxCloseTimer = null;
      if (lightboxOpen) return;
      el.classList.remove("is-closing");
      el.style.display = "none";
      if (el.parentNode !== document.body) {
        document.body.appendChild(el);
      }
    }, 160);
  }

  // =========================================================================
  // EXPANDED FLOATING CARD (window.LuteMobileTermCard)
  // =========================================================================
  window.LuteMobileTermCard = (function () {
    const FS_WIDTH_KEY = "lute_mob_card_fs_width";
    const STD_MODELS = ["gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"];
    const STD_TRANS_LANGS = ["Spanish", "English", "French", "Portuguese", "German", "Italian", "Japanese", "Chinese", "Korean", "Russian", "Arabic"];
    const TABS = ["term", "images", "sentences"];

    let backdropEl = null;
    let cardEl = null;
    let isOpen = false;
    let backPushed = false;
    let parentBackStack = [];
    let popoverOpen = false;
    let popoverBackPushed = false;
    let aiSettingsOpen = false;
    let aiSettingsBackPushed = false;
    let promptEditorOpen = false;
    let promptBackPushed = false;
    let deleteBarOpen = false;
    let deleteBackPushed = false;
    let pendingConfirm = null;
    let activeTab = "term"; // 'term' | 'images' | 'sentences'
    let activeDrawer = null; // 'tags' | 'parent' | 'pron' | null
    let drawerBackPushed = false;
    let showingIpa = false;
    let showingParent = false;
    let showingParentIdx = 0;
    let editingTitle = false;
    const DIRTY_FIELD_KEYS = ["status", "translation", "romanization", "tags", "parents", "sync_status", "text", "image"];
    let dirtyFields = Object.create(null);
    let isSaving = false;
    let aiLoading = false;
    let reqSeq = 0;
    let toastTimer = null;
    let parentSearchTimer = null;
    let defaultSystemPrompt = "";

    let state = null;
    let openCallbacks = null;
    let aiData = null;
    let pages = [];
    let activePageIdx = 0;
    let undoSenseData = null;
    let undoTimer = null;
    let pendingSenseCreate = null;
    let pendingParentHydration = null;
    let pendingStubRestore = null;
    let parentHydrationSeq = 0;
    let openedAsUnknown = false;
    let preLinkSnapshot = null;
    let sensePillPulseTimer = null;
    let senseFeedbackTimer = null;
    let panelNudgeTimer = null;
    let standaloneSettingsMode = false;
    let sentencesData = [];
    let sentencesCount = null;
    let bingImages = [];
    let bingLoading = false;
    let bingQuery = "";
    let aiSettings = {
      api_key: "",
      model_name: "gemini-3.5-flash-lite",
      native_language: "Spanish",
      translation_language: "Spanish",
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
      const dur = durationMs || (actionOpts && actionOpts.label ? 4000 : 1800);
      t.classList.remove("is-visible", "has-action");
      if (actionOpts && actionOpts.label && typeof actionOpts.onAction === "function") {
        t.style.setProperty("--toast-duration", dur + "ms");
        t.classList.add("has-action");
        t.innerHTML =
          '<span class="lmc-toast-msg">' + escapeHtml(msg) + "</span>" +
          '<button type="button" class="lmc-toast-action-btn">' + escapeHtml(actionOpts.label) + "</button>" +
          '<span class="lute-toast-progress" aria-hidden="true"></span>';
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
        t.style.removeProperty("--toast-duration");
        t.innerHTML = '<span class="lmc-toast-msg">' + escapeHtml(msg) + "</span>";
      }
      void t.offsetWidth;
      t.classList.add("is-visible");
      toastTimer = setTimeout(function () {
        t.classList.remove("is-visible", "has-action");
        toastTimer = null;
      }, dur);
    }

    function getActivePage() {
      if (!Array.isArray(pages) || pages.length === 0) return null;
      if (activePageIdx < 0) activePageIdx = 0;
      if (activePageIdx >= pages.length) activePageIdx = pages.length - 1;
      return pages[activePageIdx];
    }

    function persistActiveSensePref() {
      if (!state || !state.text) return;
      const p = getActivePage();
      if (p && p.id) saveTermSensePref(state.text, state.lang_id, p.id);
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
        const parentTags = (state.parent_data && Array.isArray(state.parent_data.tags)) ? state.parent_data.tags : [];
        if (
          aiData &&
          aiData.part_of_speech &&
          !hasTagCI(state.tags, aiData.part_of_speech) &&
          !hasTagCI(parentTags, aiData.part_of_speech)
        ) {
          state.pendingPosTag = String(aiData.part_of_speech).trim().slice(0, 20);
        } else if (state.pendingPosTag && (hasTagCI(state.tags, state.pendingPosTag) || hasTagCI(parentTags, state.pendingPosTag))) {
          state.pendingPosTag = "";
        }
        if (aiData) applyAiAutoFill(aiData);
      }
    }

    function syncSenseSlideStates(rootEl, idx) {
      if (!rootEl) return;
      const slides = rootEl.querySelectorAll(".lmc-sense-slide");
      for (let i = 0; i < slides.length; i++) {
        const s = slides[i];
        const isAct = i === idx;
        s.classList.toggle("is-active-slide", isAct);
        if (isAct) {
          s.removeAttribute("inert");
          s.setAttribute("aria-hidden", "false");
        } else {
          s.setAttribute("inert", "");
          s.setAttribute("aria-hidden", "true");
        }
        s.style.opacity = "";
      }
    }

    function isEditorTranslationFocused() {
      if (!cardEl || !document.activeElement) return false;
      return Boolean(
        document.activeElement.classList &&
        document.activeElement.classList.contains("lmc-translation-input") &&
        cardEl.contains(document.activeElement)
      );
    }

    function syncLmcSenseTracks(animate) {
      if (!cardEl) return;
      const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const doAnim = Boolean(animate && !reduceMotion);
      const safeIdx = Math.max(0, Math.min(Math.max(0, pages.length - 1), activePageIdx));
      const vps = cardEl.querySelectorAll(".lmc-editor-sense-viewport, .lmc-dict-sense-viewport, .lmc-sentences-sense-viewport");
      for (let i = 0; i < vps.length; i++) {
        const vp = vps[i];
        const track = vp.querySelector(".lmc-sense-track");
        if (track) {
          track.style.transition = doAnim ? "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)" : "none";
          track.style.transform = "translate3d(" + slideOffsetCss(safeIdx) + ", 0, 0)";
        }
        syncSenseSlideStates(vp, safeIdx);
        syncSwipeViewportHeight(vp, safeIdx, doAnim);
      }
    }

    function syncHeaderSensePill(shouldPulse) {
      if (!cardEl) return;
      const pill = cardEl.querySelector(".lmc-sense-pill");
      if (!pill) return;
      const total = Array.isArray(pages) ? pages.length : 0;
      if (total <= 1) {
        if (sensePillPulseTimer) { clearTimeout(sensePillPulseTimer); sensePillPulseTimer = null; }
        pill.classList.add("is-hidden");
        pill.classList.remove("is-pulsing");
        pill.style.display = "";
        pill.textContent = "";
        return;
      }
      const safeIdx = Math.max(0, Math.min(total - 1, activePageIdx));
      pill.classList.remove("is-hidden");
      pill.style.display = "";
      pill.textContent = (safeIdx + 1) + "/" + total;
      pill.setAttribute("aria-label", "Sense " + (safeIdx + 1) + " of " + total + ". Tap for next.");
      if (shouldPulse) {
        if (sensePillPulseTimer) { clearTimeout(sensePillPulseTimer); sensePillPulseTimer = null; }
        pill.classList.remove("is-pulsing");
        void pill.offsetWidth;
        pill.classList.add("is-pulsing");
        sensePillPulseTimer = setTimeout(function () {
          sensePillPulseTimer = null;
          pill.classList.remove("is-pulsing");
        }, 240);
      }
    }

    function clearNonTermSenseFeedback() {
      if (senseFeedbackTimer) { clearTimeout(senseFeedbackTimer); senseFeedbackTimer = null; }
      if (panelNudgeTimer) { clearTimeout(panelNudgeTimer); panelNudgeTimer = null; }
      if (!cardEl) return;
      const pill = cardEl.querySelector(".lmc-sense-feedback-pill");
      if (pill) pill.classList.remove("is-visible");
      const nudged = cardEl.querySelectorAll(".lmc-panel-nudge-left, .lmc-panel-nudge-right");
      for (let i = 0; i < nudged.length; i++) {
        nudged[i].classList.remove("lmc-panel-nudge-left", "lmc-panel-nudge-right");
      }
    }

    function triggerNonTermSenseFeedback(label, dirHint) {
      if (!cardEl || isSplitMode() || activeTab === "term") return;
      const pill = cardEl.querySelector(".lmc-sense-feedback-pill");
      if (pill) {
        if (senseFeedbackTimer) { clearTimeout(senseFeedbackTimer); senseFeedbackTimer = null; }
        pill.textContent = String(label || "");
        pill.classList.remove("is-visible");
        void pill.offsetWidth;
        pill.classList.add("is-visible");
        senseFeedbackTimer = setTimeout(function () {
          senseFeedbackTimer = null;
          pill.classList.remove("is-visible");
        }, 1400);
      }
      const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduceMotion && dirHint !== 0) {
        const panel = cardEl.querySelector('.lmc-tab-panel[data-panel="' + activeTab + '"]');
        if (panel) {
          if (panelNudgeTimer) { clearTimeout(panelNudgeTimer); panelNudgeTimer = null; }
          const cls = (dirHint && dirHint < 0) ? "lmc-panel-nudge-right" : "lmc-panel-nudge-left";
          panel.classList.remove("lmc-panel-nudge-left", "lmc-panel-nudge-right");
          void panel.offsetWidth;
          panel.classList.add(cls);
          panelNudgeTimer = setTimeout(function () {
            panelNudgeTimer = null;
            panel.classList.remove("lmc-panel-nudge-left", "lmc-panel-nudge-right");
          }, 240);
        }
      }
      const termBtn = cardEl.querySelector('.lmc-nav-circle[data-tab="term"]');
      if (termBtn && !reduceMotion) {
        termBtn.classList.remove("is-sense-ping");
        void termBtn.offsetWidth;
        termBtn.classList.add("is-sense-ping");
        setTimeout(function () { termBtn.classList.remove("is-sense-ping"); }, 260);
      }
    }

    function goToPage(idx, dirHint, fromDrag) {
      if (!Array.isArray(pages) || pages.length === 0) return;
      const clamped = Math.max(0, Math.min(pages.length - 1, Number(idx) || 0));
      if (clamped === activePageIdx) return;
      const inferredDir = dirHint != null ? dirHint : (clamped > activePageIdx ? 1 : -1);
      haptic(8);
      activePageIdx = clamped;
      persistActiveSensePref();
      showingIpa = false;
      showingParent = false;
      showingParentIdx = 0;
      syncActivePageToState();
      renderHeader();
      const sentVp = cardEl ? cardEl.querySelector(".lmc-sentences-sense-viewport") : null;
      const sentSlides = sentVp ? sentVp.querySelectorAll(".lmc-sense-slide") : null;
      if (!sentVp || !sentSlides || sentSlides.length !== pages.length) {
        renderSentencesPanel();
      }
      syncLmcSenseTracks(true);
      syncHeaderSensePill(true);
      renderNavTabs(false);
      if (cardEl) {
        const curSlot = cardEl.querySelector(".lmc-img-current-slot");
        if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
      }
      animateSenseDots(cardEl ? cardEl.querySelector(".lute-mob-status-capsule .lmc-sense-dots") : null, activePageIdx, true);
      if (activeTab === "images" && !fromDrag) {
        triggerNonTermSenseFeedback("Sense " + (activePageIdx + 1) + "/" + pages.length, inferredDir);
      } else if (activeTab === "images" && fromDrag) {
        triggerNonTermSenseFeedback("Sense " + (activePageIdx + 1) + "/" + pages.length, 0);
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

    function syncEditorColMount() {
      if (!cardEl) return;
      const editorCol = cardEl.querySelector(".lmc-editor-col");
      if (!editorCol) return;
      const target = isSplitMode()
        ? cardEl.querySelector(".lmc-left-pane")
        : cardEl.querySelector(".lmc-term-editor-slot");
      if (target && editorCol.parentNode !== target) {
        target.appendChild(editorCol);
      }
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
      const natCapW = circlesEl ? Math.max(298, Math.ceil(circlesEl.scrollWidth + 16)) : 298;
      const minSplitW = (natCapW + 22) * 2;
      const prevSplit = cardEl.classList.contains("is-fs-split");
      const nextSplit = Boolean(inFs && actualW >= minSplitW);
      cardEl.classList.toggle("is-fs-split", nextSplit);
      syncEditorColMount();
      if (prevSplit !== nextSplit && state) {
        renderEditorCol();
        renderDictCol();
      }
      syncCapsuleUnifiedShape();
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
      const pane = targetEl.closest(".lmc-tab-panel, .lmc-left-pane, .lmc-right-pane, .lmc-settings-body, .lmc-body");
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
        '<div class="lmc-grab-handle" aria-hidden="true"><span class="lmc-grab-pill"></span></div>',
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
        '    <button type="button" class="lmc-back-child-btn is-hidden" data-lmc-action="back-to-child" aria-label="Return to previous term"></button>',
        '    <button type="button" class="lmc-title-btn" data-lmc-action="toggle-parent"></button>',
        '    <input type="text" class="lmc-term-edit-input" style="display:none;" enterkeyhint="done" aria-label="Edit term text">',
        '    <button type="button" class="lmc-circle-btn is-sm lmc-audio-btn" data-lmc-action="audio" aria-label="Play audio">' + ICONS.speakerSmClean + "</button>",
        '    <button type="button" class="lmc-ipa-btn is-hidden" data-lmc-action="toggle-ipa" aria-label="Toggle IPA pronunciation">IPA</button>',
        "  </div>",
        '  <button type="button" class="lmc-sense-pill is-hidden" data-lmc-action="next-page" aria-label="Next sense"></button>',
        "</div>",
        "</div>",

        '<div class="lmc-content-wrap">',
        '  <div class="lmc-sense-feedback-pill" aria-live="polite"></div>',
        '  <div class="lmc-body">',
        '    <div class="lmc-left-pane"></div>',
        '    <div class="lmc-right-pane">',
        '      <div class="lmc-tabs-viewport">',
        '        <div class="lmc-tabs-track">',
        '          <div class="lmc-tab-panel is-active" data-panel="term">',
        '            <div class="lmc-term-editor-slot"><div class="lmc-editor-col"></div></div>',
        '            <div class="lmc-dict-col"></div>',
        '          </div>',
        '          <div class="lmc-tab-panel" data-panel="images" aria-hidden="true" inert>',
        '            <div class="lmc-images-panel"></div>',
        '          </div>',
        '          <div class="lmc-tab-panel" data-panel="sentences" aria-hidden="true" inert>',
        '            <div class="lmc-sentences-panel"></div>',
        '          </div>',
        '        </div>',
        '      </div>',
        '    </div>',
        '  </div>',
        '  ' + renderMagneticEdgeHtml("lmc-mag-edge"),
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
        '          <span class="lmc-rm-field-title">Translation language (<span data-role="trans-lang-label">English</span>)</span>',
        '          <select class="lmc-rm-select" data-ai-field="translation_language">',
        '            <option value="Spanish">Spanish</option>',
        '            <option value="English">English</option>',
        '            <option value="French">French</option>',
        '            <option value="Portuguese">Portuguese</option>',
        '            <option value="German">German</option>',
        '            <option value="Italian">Italian</option>',
        '            <option value="Japanese">Japanese</option>',
        '            <option value="Chinese">Chinese</option>',
        '            <option value="Korean">Korean</option>',
        '            <option value="Russian">Russian</option>',
        '            <option value="Arabic">Arabic</option>',
        '            <option value="custom">Custom language...</option>',
        "          </select>",
        '          <input type="text" class="lmc-rm-input" data-ai-field="custom_translation_language" placeholder="e.g. Dutch, Polish, Turkish" style="display:none;">',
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

      const titleBtnEl = cardEl.querySelector(".lmc-title-btn");
      if (titleBtnEl) {
        titleBtnEl.addEventListener("scroll", syncLmcTitleIpaFade, { passive: true });
      }

      attachResizeHandles();
      attachCardDismissDrag();
      const tabsVp = cardEl.querySelector(".lmc-tabs-viewport");
      if (tabsVp) {
        attachHorizontalSwipe(tabsVp, {
          getTrack: function () { return tabsVp.querySelector(".lmc-tabs-track"); },
          canSwipe: function () {
            return isOpen && !popoverOpen && !deleteBarOpen && !aiSettingsOpen && !promptEditorOpen && !editingTitle;
          },
          getCount: function () { return TABS.length; },
          getIndex: function () {
            const idx = TABS.indexOf(activeTab);
            return idx >= 0 ? idx : 0;
          },
          onChange: function (nextIdx) {
            const nextTab = TABS[nextIdx];
            if (nextTab) switchTab(nextTab, { animate: true });
          }
        });
      }
      attachCapsuleSenseSwipe();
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
        const capEl = cardEl.querySelector(".lute-mob-status-capsule");
        if (capEl) {
          new ResizeObserver(function () { syncCapsuleUnifiedShape(); }).observe(capEl);
        }
      }
    }

    function markDirty(field) {
      if (Array.isArray(field)) {
        for (let i = 0; i < field.length; i++) {
          if (field[i]) dirtyFields[field[i]] = true;
        }
      } else if (typeof field === "string" && field) {
        dirtyFields[field] = true;
      } else {
        dirtyFields._any = true;
      }
      if (cardEl) {
        cardEl.classList.add("is-dirty");
        const fab = cardEl.querySelector(".lmc-save-fab");
        const body = cardEl.querySelector(".lmc-body");
        if (fab) fab.classList.add("is-visible");
        if (body) body.classList.add("has-fab");
        requestAnimationFrame(syncCapsuleUnifiedShape);
      }
    }

    function clearDirty() {
      dirtyFields = Object.create(null);
      if (cardEl) {
        cardEl.classList.remove("is-dirty");
        const fab = cardEl.querySelector(".lmc-save-fab");
        const body = cardEl.querySelector(".lmc-body");
        if (fab) fab.classList.remove("is-visible");
        if (body) body.classList.remove("has-fab");
        requestAnimationFrame(syncCapsuleUnifiedShape);
      }
    }

    function attachCardDismissDrag() {
      if (!cardEl) return;
      const topChrome = cardEl.querySelector(".lmc-top-chrome");
      if (!topChrome || topChrome.dataset.luteDismissBound === "1") return;
      topChrome.dataset.luteDismissBound = "1";

      let dragging = false;
      let locked = null;
      let startX = 0;
      let startY = 0;
      let moveSamples = [];
      let lastDy = 0;
      let activePointerId = null;
      let suppressClickUntil = 0;
      let snapTimer = null;
      let dismissThresholdCrossed = false;
      let activeTitleScroll = null;

      function resetCardDrag(animate) {
        if (snapTimer) { clearTimeout(snapTimer); snapTimer = null; }
        const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!animate || reduceMotion) {
          if (cardEl) {
            cardEl.style.transition = "";
            cardEl.style.transform = "";
          }
          if (backdropEl) {
            backdropEl.style.transition = "";
            backdropEl.style.opacity = "";
          }
          return;
        }
        if (cardEl) {
          cardEl.style.transition = "transform var(--lute-motion-enter, 215ms) var(--lute-ease-spring, cubic-bezier(0.32, 1.30, 0.56, 1))";
          cardEl.style.transform = "translate3d(0, 0, 0)";
        }
        if (backdropEl) {
          backdropEl.style.transition = "opacity 180ms ease";
          backdropEl.style.opacity = "1";
        }
        snapTimer = setTimeout(function () {
          snapTimer = null;
          if (cardEl) {
            cardEl.style.transition = "";
            cardEl.style.transform = "";
          }
          if (backdropEl) {
            backdropEl.style.transition = "";
            backdropEl.style.opacity = "";
          }
        }, 230);
      }

      function onMove(ev) {
        if (!dragging || ev.pointerId !== activePointerId) return;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (locked === null) {
          if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
          if (activeTitleScroll) {
            if (!activeTitleScroll.classList.contains("is-showing-ipa") && activeTitleScroll.scrollHeight > activeTitleScroll.clientHeight + 2) {
              if (dy < 0 || activeTitleScroll.scrollTop > 1) {
                locked = "other";
                finish(false);
                return;
              }
            } else if (activeTitleScroll.classList.contains("is-showing-ipa") && activeTitleScroll.scrollWidth > activeTitleScroll.clientWidth + 2) {
              if (Math.abs(dx) >= Math.abs(dy)) {
                locked = "other";
                finish(false);
                return;
              }
            }
          }
          if (dy > 0 && dy > Math.abs(dx) * 1.2) {
            locked = "dismiss";
            if (snapTimer) { clearTimeout(snapTimer); snapTimer = null; }
            if (cardEl) cardEl.style.transition = "none";
            if (backdropEl) backdropEl.style.transition = "none";
          } else {
            locked = "other";
            finish(false);
            return;
          }
        }
        if (locked !== "dismiss") return;
        pushMoveSample(moveSamples, ev.clientY, Date.now());

        const effDy = dy < 0 ? Math.max(-14, dy * 0.18) : dy;
        lastDy = effDy;
        const cardH = cardEl ? (cardEl.offsetHeight || 520) : 520;
        const closeDistThreshold = Math.min(60, cardH * 0.12);
        const armed = effDy >= closeDistThreshold;
        if (armed && !dismissThresholdCrossed) haptic(8);
        dismissThresholdCrossed = armed;
        if (cardEl) {
          cardEl.style.transform = "translate3d(0, " + effDy.toFixed(1) + "px, 0)";
        }
        if (backdropEl) {
          const op = Math.max(0, 1 - Math.max(0, effDy) / Math.max(240, cardH * 0.65));
          backdropEl.style.opacity = String(op.toFixed(3));
        }
      }

      function finish(commit) {
        const wasDismiss = locked === "dismiss";
        dragging = false;
        activePointerId = null;
        activeTitleScroll = null;
        window.removeEventListener("pointermove", onMove, true);
        window.removeEventListener("pointerup", onUp, true);
        window.removeEventListener("pointercancel", onCancel, true);
        if (!wasDismiss) return;

        suppressClickUntil = Date.now() + 200;
        const cardH = cardEl ? (cardEl.offsetHeight || 520) : 520;
        const closeDist = Math.min(60, cardH * 0.12);
        const kin = computeVerticalRelease(moveSamples, Date.now());
        const cancelFlingUp = kin.vy < -0.32 || kin.upwardLiftFromPeak >= 18;
        const flingDown = kin.vy > 0.45 && lastDy > 24;
        const shouldClose = commit && !cancelFlingUp && (flingDown || lastDy >= closeDist);
        if (shouldClose) {
          haptic(14);
          const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          if (reduceMotion) {
            close({ resume: true });
            return;
          }
          if (cardEl) {
            cardEl.style.transition = "transform var(--lute-motion-exit, 145ms) var(--lute-ease-exit, cubic-bezier(0.4, 0, 1, 1))";
            cardEl.style.transform = "translate3d(0, 100%, 0)";
          }
          if (backdropEl) {
            backdropEl.style.transition = "opacity 145ms ease";
            backdropEl.style.opacity = "0";
          }
          snapTimer = setTimeout(function () {
            snapTimer = null;
            close({ resume: true });
          }, 150);
        } else {
          resetCardDrag(true);
        }
      }

      function onUp(ev) {
        if (!dragging || ev.pointerId !== activePointerId) return;
        if (locked === "dismiss") {
          pushMoveSample(moveSamples, ev.clientY, Date.now());
        }
        finish(true);
      }

      function onCancel(ev) {
        if (!dragging || ev.pointerId !== activePointerId) return;
        finish(false);
      }

      topChrome.addEventListener("pointerdown", function (e) {
        if (e.button && e.button !== 0) return;
        if (!isOpen || document.body.classList.contains("media-fullscreen-active")) return;
        if (popoverOpen || deleteBarOpen || aiSettingsOpen || promptEditorOpen || editingTitle) return;
        const tgt = e.target;
        if (tgt && tgt.closest && tgt.closest("input, textarea, select")) return;
        const titleEl = tgt && tgt.closest ? tgt.closest(".lmc-title-btn") : null;
        if (titleEl && !titleEl.classList.contains("is-showing-ipa") && titleEl.scrollHeight > titleEl.clientHeight + 2 && titleEl.scrollTop > 1) {
          return;
        }
        activeTitleScroll = titleEl || null;
        dragging = true;
        locked = null;
        dismissThresholdCrossed = false;
        startX = e.clientX;
        startY = e.clientY;
        moveSamples = [{ y: e.clientY, t: Date.now() }];
        lastDy = 0;
        activePointerId = e.pointerId;
        window.addEventListener("pointermove", onMove, { capture: true, passive: true });
        window.addEventListener("pointerup", onUp, { capture: true, passive: true });
        window.addEventListener("pointercancel", onCancel, { capture: true, passive: true });
      }, { passive: true });

      topChrome.addEventListener("click", function (e) {
        if (Date.now() < suppressClickUntil) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
    }

    function attachCapsuleSenseSwipe() {
      if (!cardEl) return;
      const cap = cardEl.querySelector(".lute-mob-status-capsule");
      if (!cap || cap.dataset.luteCapSwipeBound === "1") return;
      cap.dataset.luteCapSwipeBound = "1";

      let dragging = false;
      let locked = null;
      let startX = 0;
      let startY = 0;
      let lastMoveX = 0;
      let lastMoveTime = 0;
      let velocityX = 0;
      let lastDx = 0;
      let activePointerId = null;
      let suppressClickUntil = 0;
      let overscrollArmed = false;

      function onTouchMove(ev) {
        if (!dragging || !ev.touches || ev.touches.length !== 1) return;
        const dx = ev.touches[0].clientX - startX;
        const dy = ev.touches[0].clientY - startY;
        if (locked === "h") {
          if (ev.cancelable) ev.preventDefault();
          return;
        }
        if (locked === null && (Math.abs(dx) >= 6 || Math.abs(dy) >= 6)) {
          if (Math.abs(dx) > Math.abs(dy) * 1.15) {
            locked = "h";
            suppressClickUntil = Date.now() + 260;
            if (ev.cancelable) ev.preventDefault();
          } else if (Math.abs(dy) >= 8) {
            locked = "v";
            finish(false);
          }
        }
      }

      function getEdgeEl() {
        return cardEl ? cardEl.querySelector(".lmc-mag-edge") : null;
      }

      function getSenseTracks() {
        if (!cardEl) return [];
        return cardEl.querySelectorAll(".lmc-editor-sense-viewport, .lmc-dict-sense-viewport, .lmc-sentences-sense-viewport");
      }

      function restoreActiveSlideOpacity() {
        if (!cardEl) return;
        const slides = cardEl.querySelectorAll(".lmc-sense-slide");
        for (let i = 0; i < slides.length; i++) {
          slides[i].style.opacity = "";
        }
      }

      function getNonTermActiveInner() {
        if (!cardEl || isSplitMode() || activeTab === "term") return null;
        return cardEl.querySelector(activeTab === "images" ? ".lmc-images-panel" : ".lmc-sentences-panel");
      }

      function applyNonTermDrag(effDx, dimOp) {
        const el = getNonTermActiveInner();
        if (!el) return;
        const clamped = Math.max(-56, Math.min(56, effDx * 0.48));
        el.style.transition = "none";
        el.style.transform = "translate3d(" + clamped.toFixed(1) + "px, 0, 0)";
        el.style.opacity = dimOp < 0.99 ? dimOp.toFixed(2) : "";
      }

      function resetNonTermDrag(animate) {
        if (!cardEl) return;
        const els = cardEl.querySelectorAll(".lmc-images-panel, .lmc-sentences-panel");
        const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        for (let i = 0; i < els.length; i++) {
          const el = els[i];
          el.style.opacity = "";
          if (!animate || reduceMotion) {
            el.style.transition = "";
            el.style.transform = "";
          } else if (el.style.transform) {
            el.style.transition = "transform var(--lute-motion-enter, 215ms) var(--lute-ease-spring, cubic-bezier(0.32, 1.30, 0.56, 1))";
            el.style.transform = "translate3d(0, 0, 0)";
            (function (target) {
              setTimeout(function () {
                if (target && !dragging) {
                  target.style.transition = "";
                  target.style.transform = "";
                }
              }, 230);
            })(el);
          }
        }
      }

      function applyTrackDrag(effDx, baseIdx) {
        const vps = getSenseTracks();
        for (let i = 0; i < vps.length; i++) {
          const vp = vps[i];
          const track = vp.querySelector(".lmc-sense-track");
          if (!track) continue;
          const step = (vp.offsetWidth || 280) + SLIDE_GAP_PX;
          const basePx = -baseIdx * step;
          track.style.transition = "none";
          track.style.transform = "translate3d(" + (basePx + effDx).toFixed(1) + "px, 0, 0)";
        }
      }

      function onMove(ev) {
        if (!dragging || ev.pointerId !== activePointerId) return;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (locked === null) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          if (Math.abs(dx) > Math.abs(dy) * 1.15) {
            locked = "h";
            suppressClickUntil = Date.now() + 260;
          } else {
            locked = "v";
            finish(false);
            return;
          }
        }
        if (locked !== "h") return;
        suppressClickUntil = Date.now() + 260;

        const count = Math.max(1, Array.isArray(pages) ? pages.length : 1);
        const idx = Math.max(0, Math.min(count - 1, activePageIdx));
        const allowCreate = Boolean(state && !pages.some(function (p) { return p && p.loading; }));

        const now = Date.now();
        const dt = Math.max(1, now - lastMoveTime);
        velocityX = (ev.clientX - lastMoveX) / dt;
        lastMoveX = ev.clientX;
        lastMoveTime = now;

        let effDx = dx;
        let dimOp = 1;
        const atLeftEdge = idx === 0 && dx > 0;
        const atRightEdge = idx >= count - 1 && dx < 0;
        const edgeEl = getEdgeEl();

        if (atRightEdge && allowCreate) {
          const pull = Math.abs(dx);
          const damped = Math.min(82, pull * 0.45);
          effDx = -damped;
          const armThreshold = 48;
          const progress = Math.min(1, damped / armThreshold);
          const armed = damped >= armThreshold;
          updateMagneticEdge(edgeEl, progress, armed);
          if (armed && !overscrollArmed) haptic(8);
          overscrollArmed = armed;

          // Subtle active slide dim only when pull is pronounced
          dimOp = progress > 0.45 ? Math.max(0.72, 1 - (progress - 0.45) * 0.50) : 1;
          const activeSlides = cardEl.querySelectorAll(".lmc-sense-slide.is-active-slide");
          for (let s = 0; s < activeSlides.length; s++) {
            activeSlides[s].style.opacity = dimOp < 0.99 ? dimOp.toFixed(2) : "";
          }
        } else {
          overscrollArmed = false;
          resetMagneticEdge(edgeEl);
          restoreActiveSlideOpacity();
          if (atLeftEdge || atRightEdge) {
            effDx = count <= 1 ? 0 : dx * 0.24;
          }
        }

        lastDx = effDx;
        if (isSplitMode() || activeTab === "term" || activeTab === "sentences") {
          applyTrackDrag(effDx, idx);
        } else {
          applyNonTermDrag(effDx, dimOp);
        }
      }

      function finish(commit) {
        const wasLockedH = locked === "h";
        const wasArmed = overscrollArmed;
        const releaseDx = lastDx;
        dragging = false;
        activePointerId = null;
        overscrollArmed = false;
        window.removeEventListener("pointermove", onMove, true);
        window.removeEventListener("pointerup", onUp, true);
        window.removeEventListener("pointercancel", onCancel, true);
        window.removeEventListener("touchmove", onTouchMove, true);
        resetMagneticEdge(getEdgeEl());
        restoreActiveSlideOpacity();
        if (!wasLockedH) {
          resetNonTermDrag(false);
          return;
        }

        suppressClickUntil = Date.now() + 220;
        const count = Math.max(1, Array.isArray(pages) ? pages.length : 1);
        const idx = Math.max(0, Math.min(count - 1, activePageIdx));

        if (commit && wasArmed) {
          haptic(14);
          resetNonTermDrag(true);
          addNewSensePage({ fromSwipe: true, fromDragDx: releaseDx });
          return;
        }

        if (!commit) {
          syncLmcSenseTracks(true);
          resetNonTermDrag(true);
          return;
        }

        const threshold = 38;
        const isQuickFlick = Math.abs(velocityX) > 0.30 && Math.abs(lastDx) > 16;
        let nextIdx = idx;
        if (count > 1 && (Math.abs(lastDx) > threshold || isQuickFlick)) {
          if (lastDx < 0 && idx < count - 1) nextIdx = idx + 1;
          else if (lastDx > 0 && idx > 0) nextIdx = idx - 1;
        }

        if (nextIdx !== idx) {
          resetNonTermDrag(true);
          goToPage(nextIdx, nextIdx > idx ? 1 : -1, true);
        } else {
          syncLmcSenseTracks(true);
          resetNonTermDrag(true);
        }
      }

      function onUp(ev) {
        if (!dragging || ev.pointerId !== activePointerId) return;
        finish(true);
      }

      function onCancel(ev) {
        if (!dragging || ev.pointerId !== activePointerId) return;
        finish(false);
      }

      cap.addEventListener("pointerdown", function (e) {
        if (e.button && e.button !== 0) return;
        if (!isOpen || popoverOpen || deleteBarOpen || aiSettingsOpen || promptEditorOpen || editingTitle) return;
        const canDrag = (Array.isArray(pages) && pages.length > 1) ||
          Boolean(state && !pages.some(function (p) { return p && p.loading; }));
        if (!canDrag) return;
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
        window.addEventListener("touchmove", onTouchMove, { capture: true, passive: false });
      }, { passive: true });

      cap.addEventListener("click", function (e) {
        if (Date.now() < suppressClickUntil) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
    }

    function renderNavTabs(animate) {
      if (!cardEl) return;
      cardEl.setAttribute("data-active-tab", activeTab);
      const tabIdx = Math.max(0, TABS.indexOf(activeTab));
      const btns = cardEl.querySelectorAll(".lmc-nav-circle");
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        const t = b.getAttribute("data-tab");
        const active = t === activeTab;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
        if (t === "images") {
          const ap = getActivePage();
          const hasImg = Boolean(ap ? ap.image_url : (state && state.image_url));
          b.classList.toggle("has-dot", hasImg);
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

      const track = cardEl.querySelector(".lmc-tabs-track");
      if (track) {
        const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const doAnim = Boolean(animate && !reduceMotion);
        track.style.transition = doAnim ? "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)" : "none";
        track.style.transform = "translate3d(" + slideOffsetCss(tabIdx) + ", 0, 0)";
      }

      const panels = cardEl.querySelectorAll(".lmc-tab-panel");
      for (let j = 0; j < panels.length; j++) {
        const isAct = panels[j].getAttribute("data-panel") === activeTab;
        panels[j].classList.toggle("is-active", isAct);
        if (isAct) {
          panels[j].removeAttribute("inert");
          panels[j].setAttribute("aria-hidden", "false");
        } else {
          panels[j].setAttribute("inert", "");
          panels[j].setAttribute("aria-hidden", "true");
        }
      }

      const termBar = cardEl.querySelector(".lmc-term-bar");
      if (termBar) termBar.classList.toggle("is-hidden", activeTab !== "term" && !isSplitMode());
    }

    function switchTab(tabName, opts) {
      if (!tabName || activeTab === tabName) return;
      const o = opts || {};
      activeTab = tabName;
      clearNonTermSenseFeedback();
      setPopoverOpen(false);
      renderNavTabs(o.animate !== false);
      const activePanel = cardEl ? cardEl.querySelector('.lmc-tab-panel[data-panel="' + activeTab + '"]') : null;
      if (activePanel) activePanel.scrollTop = 0;
      if (activeTab === "images") {
        renderImagesPanel();
        if (bingImages.length === 0 && !bingLoading) {
          runBingSearch();
        }
      } else if (activeTab === "sentences") {
        renderSentencesPanel();
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { syncLmcSenseTracks(false); });
        });
      } else if (activeTab === "term") {
        requestAnimationFrame(function () { syncLmcSenseTracks(false); });
      }
    }

    function getEffectiveIpa() {
      if (!state || !isShortForIpa(state.text)) return "";
      return cleanZws((aiData && aiData.ipa) || getEffectiveRomanization());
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
      if (!cleanZws(state.romanization) && !state.ipaDismissed && ipa && isShortForIpa(state.text)) {
        state.pendingIpa = ipa;
      }
    }

    function statusRank(s) {
      const n = Number(s) || 0;
      if (n === 99) return 6;
      if (n === 98) return 0.5;
      return (n >= 1 && n <= 5) ? n : 0;
    }

    function adoptParentStatusIfSafe(ps) {
      const n = parseInt(ps, 10);
      if (!state || isNaN(n) || n <= 0 || state.statusUserChanged) return;
      if (!state.id || statusRank(n) >= statusRank(state.status)) {
        state.status = n;
        renderStatusCapsule();
      }
    }

    function clonePageForSnapshot(p) {
      if (!p || typeof p !== "object") return null;
      return Object.assign({}, p, {
        ai: p.ai ? JSON.parse(JSON.stringify(p.ai)) : null,
        _discardedByParent: false,
        _deletedInDb: false
      });
    }

    function capturePreLinkSnapshot() {
      if (!openedAsUnknown || !state || preLinkSnapshot) return preLinkSnapshot;
      const localPages = Array.isArray(pages)
        ? pages.filter(function (p) { return p && (p.owner || "child") !== "parent"; }).map(clonePageForSnapshot).filter(Boolean)
        : [];
      const activeP = getActivePage();
      let localActiveIdx = 0;
      if (activeP && (activeP.owner || "child") !== "parent") {
        const origIdx = pages.indexOf(activeP);
        let count = 0;
        for (let i = 0; i < origIdx; i++) {
          if (pages[i] && (pages[i].owner || "child") !== "parent") count++;
        }
        localActiveIdx = Math.max(0, Math.min(localPages.length - 1, count));
      }
      preLinkSnapshot = {
        pages: localPages,
        activePageIdx: localActiveIdx,
        hadLocalStub: localPages.length > 0,
        aiData: aiData ? JSON.parse(JSON.stringify(aiData)) : null,
        aiLoading: Boolean(aiLoading),
        translation: state.translation || "",
        legacyTranslation: state.legacyTranslation || "",
        romanization: state.romanization || "",
        pendingIpa: state.pendingIpa || "",
        ipaDismissed: Boolean(state.ipaDismissed),
        status: state.status,
        statusUserChanged: Boolean(state.statusUserChanged),
        image: state.image || "",
        image_url: state.image_url || null,
        pendingPosTag: state.pendingPosTag || "",
        childStubEdited: Boolean(state.childStubEdited),
        childTranslationDirty: Boolean(state.childTranslationDirty),
        childImageDirty: Boolean(state.childImageDirty),
        parentSenseDirty: Boolean(state.parentSenseDirty),
        deletedStubs: []
      };
      return preLinkSnapshot;
    }

    function revertPreLinkSnapshot() {
      if (!openedAsUnknown || !preLinkSnapshot || !state) return false;
      const snap = preLinkSnapshot;
      preLinkSnapshot = null;
      parentHydrationSeq += 1;
      pendingParentHydration = null;

      const mySeq = reqSeq;
      const deletedById = Object.create(null);
      if (Array.isArray(snap.deletedStubs)) {
        for (let d = 0; d < snap.deletedStubs.length; d++) {
          const entry = snap.deletedStubs[d];
          if (entry && entry.origId != null) {
            deletedById[String(entry.origId)] = entry;
          }
        }
      }

      const restorePromises = [];
      const restoredPages = Array.isArray(snap.pages)
        ? snap.pages.map(function (p) {
            const cp = clonePageForSnapshot(p);
            if (!cp) return null;
            if (cp.loading && !cp.ai) {
              cp.loading = false;
            }
            if (cp.id != null && Object.prototype.hasOwnProperty.call(deletedById, String(cp.id))) {
              const delEntry = deletedById[String(cp.id)];
              cp.id = null;
              const rp = Promise.resolve(delEntry.promise)
                .catch(function () { return null; })
                .then(function () {
                  if (!delEntry.snapshot) return null;
                  if (!isOpen || mySeq !== reqSeq || !state || state.sync_status || pages.indexOf(cp) === -1) {
                    return null;
                  }
                  return restoreTermSenseApi(delEntry.snapshot).then(function (restored) {
                    if (!restored || !restored.id) return null;
                    if (!isOpen || mySeq !== reqSeq || !state || state.sync_status || pages.indexOf(cp) === -1) {
                      deleteTermSenseApi(restored.id);
                      return null;
                    }
                    cp.id = restored.id;
                    if (restored.context_hash) cp.context_hash = restored.context_hash;
                    if (restored.context_sentence && !cp.context_sentence) cp.context_sentence = restored.context_sentence;
                    return cp;
                  });
                })
                .catch(function () { return null; });
              restorePromises.push(rp);
            }
            return cp;
          }).filter(Boolean)
        : [];

      if (restorePromises.length > 0) {
        const allRestore = Promise.all(restorePromises).then(function () {
          if (pendingStubRestore === allRestore) pendingStubRestore = null;
        });
        pendingStubRestore = allRestore;
      }

      state.sync_status = false;
      state.parent_data = null;
      showingParent = false;
      showingParentIdx = 0;
      state.status = snap.status;
      state.statusUserChanged = Boolean(snap.statusUserChanged);
      state.translation = snap.translation || "";
      state.legacyTranslation = snap.legacyTranslation || "";
      state.romanization = snap.romanization || "";
      state.pendingIpa = snap.pendingIpa || "";
      state.ipaDismissed = Boolean(snap.ipaDismissed);
      state.image = snap.image || "";
      state.image_url = snap.image_url || null;
      state.pendingPosTag = snap.pendingPosTag || "";
      state.childStubEdited = Boolean(snap.childStubEdited);
      state.childTranslationDirty = Boolean(snap.childTranslationDirty);
      state.childImageDirty = Boolean(snap.childImageDirty);
      state.parentSenseDirty = Boolean(snap.parentSenseDirty);

      pages = restoredPages;
      activePageIdx = restoredPages.length > 0
        ? Math.max(0, Math.min(restoredPages.length - 1, Number(snap.activePageIdx) || 0))
        : 0;
      if (restoredPages.length > 0) {
        syncActivePageToState();
        state.translation = snap.translation || (restoredPages[activePageIdx] && restoredPages[activePageIdx].translation) || "";
      } else {
        aiData = snap.aiData ? JSON.parse(JSON.stringify(snap.aiData)) : null;
        aiLoading = false;
      }

      renderNavTabs(false);
      renderHeader();
      renderEditorCol();
      renderDictCol();
      renderStatusCapsule();
      if (cardEl) {
        const curSlot = cardEl.querySelector(".lmc-img-current-slot");
        if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
      }
      if (activeTab === "sentences") renderSentencesPanel();
      return true;
    }

    function hydrateSingleParentInheritance(parentText, opts) {
      const cleanParent = cleanZws(parentText);
      if (!state || !cleanParent) return Promise.resolve();
      const o = opts || {};
      if (o.pstatus != null) adoptParentStatusIfSafe(o.pstatus);
      const mySeq = reqSeq;
      const myHydrationSeq = ++parentHydrationSeq;
      const childText = state.text;
      const childSent = state.sentence;
      const lid = state.lang_id;
      const p = fetchTermLookupJson({ langId: lid, text: cleanParent, force: true }).then(function (pd) {
        if (!isOpen || mySeq !== reqSeq || myHydrationSeq !== parentHydrationSeq || !state || !state.sync_status || !pd || !pd.id) return;
        if (
          !Array.isArray(state.parents) ||
          state.parents.length !== 1 ||
          cleanZws(state.parents[0]).toLowerCase() !== cleanParent.toLowerCase()
        ) {
          return;
        }
        state.parent_data = {
          id: pd.id,
          text: pd.text,
          status: pd.status,
          translation: pd.translation,
          romanization: pd.romanization,
          tags: Array.isArray(pd.tags) ? pd.tags.slice() : [],
          image: pd.image || "",
          image_url: pd.image_url || null
        };
        adoptParentStatusIfSafe(pd.status);
        return fetchTermSenses(childText, childSent, lid, {
          parentTerm: pd.text,
          childLegacyImage: state.image || "",
          parentLegacyImage: pd.image || ""
        }).then(function (sres) {
          if (!isOpen || mySeq !== reqSeq || myHydrationSeq !== parentHydrationSeq || !state || !state.sync_status) return;
          if (
            !Array.isArray(state.parents) ||
            state.parents.length !== 1 ||
            cleanZws(state.parents[0]).toLowerCase() !== cleanParent.toLowerCase()
          ) {
            return;
          }
          const combined = (sres && Array.isArray(sres.senses)) ? sres.senses : [];
          let parentSenses = combined.filter(function (s) { return s && s.owner === "parent"; });
          if (parentSenses.length === 0 && (cleanZws(pd.translation) || cleanZws(pd.image))) {
            parentSenses = [buildVirtualLegacyPage("parent", pd.text, lid, childSent, pd.translation, pd.image, pd.image_url)];
          }
          if (parentSenses.length > 0) {
            const isSingleEmptyStub =
              pages.length === 1 &&
              pages[0] &&
              pages[0].owner !== "parent" &&
              !cleanZws(pages[0].translation) &&
              !cleanZws(pages[0].image) &&
              !state.childStubEdited &&
              !state.childTranslationDirty &&
              !state.childImageDirty;
            if (isSingleEmptyStub) {
              const stub = pages[0];
              stub._discardedByParent = true;
              if (stub.id && !stub._deletedInDb) {
                stub._deletedInDb = true;
                const deletedId = stub.id;
                const snapRef = preLinkSnapshot;
                const delEntry = { origId: deletedId, snapshot: null, promise: null };
                delEntry.promise = deleteTermSenseApi(deletedId).then(function (dres) {
                  if (dres && dres.deleted) delEntry.snapshot = dres.deleted;
                  return dres;
                });
                if (snapRef && Array.isArray(snapRef.deletedStubs)) {
                  snapRef.deletedStubs.push(delEntry);
                }
              }
              pages = sortPagesHybrid(parentSenses);
            } else {
              const ownExisting = pages.filter(function (s) { return s && s.owner !== "parent"; });
              pages = sortPagesHybrid(parentSenses.concat(ownExisting));
            }
            activePageIdx = 0;
            applyLegacyFallbackToPages(pages, state.legacyTranslation, state.parent_data.translation);
            syncActivePageToState();
          }
          renderNavTabs(false);
          renderHeader();
          if (!isEditorTranslationFocused()) renderEditorCol();
          renderDictCol();
          renderStatusCapsule();
          if (cardEl) {
            const curSlot = cardEl.querySelector(".lmc-img-current-slot");
            if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
          }
          if (activeTab === "sentences") renderSentencesPanel();
          if (o.toast !== false) showToast('Inherited from "' + pd.text + '"');
        });
      }).catch(function () {}).then(function () {
        if (pendingParentHydration === p) pendingParentHydration = null;
      });
      pendingParentHydration = p;
      return p;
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
      const chips = cardEl.querySelectorAll('.lmc-sense-slide.is-active-slide [data-lmc-action="toggle-meaning"]');
      for (let i = 0; i < chips.length; i++) {
        const chip = chips[i];
        const added = hasTranslationToken(chip.getAttribute("data-val"));
        chip.classList.toggle("is-added", added);
        const badge = chip.querySelector(".lmc-tc-badge");
        if (badge) badge.textContent = added ? "✓" : "+";
      }
    }

    function autoGrowTranslationInput(ta, skipViewportSync) {
      if (!ta) return;
      ta.style.height = "auto";
      const nextH = Math.min(Math.max(ta.scrollHeight || 44, 44), 160);
      ta.style.height = nextH + "px";
      if (!skipViewportSync) {
        const vp = cardEl ? cardEl.querySelector(".lmc-editor-sense-viewport") : null;
        if (vp) syncSwipeViewportHeight(vp, activePageIdx, false);
      }
    }

    function toggleTranslationToken(rawVal) {
      if (!state) return;
      const val = cleanZws(rawVal);
      if (!val) return;
      const lower = val.toLowerCase();
      const rawLines = String(state.translation || "").split("\n");
      const nextLines = [];
      let removed = false;
      for (let li = 0; li < rawLines.length; li++) {
        const lineTokens = rawLines[li]
          .split(";")
          .map(function (s) { return cleanZws(s); })
          .filter(Boolean);
        const kept = [];
        for (let ti = 0; ti < lineTokens.length; ti++) {
          if (lineTokens[ti].toLowerCase() === lower) {
            removed = true;
          } else {
            kept.push(lineTokens[ti]);
          }
        }
        if (kept.length > 0) {
          nextLines.push(kept.join("; "));
        }
      }
      if (!removed) {
        if (nextLines.length === 0) {
          nextLines.push(val);
        } else {
          nextLines[nextLines.length - 1] = nextLines[nextLines.length - 1] + "; " + val;
        }
      }
      state.translation = nextLines.join("\n");
      const activeP = getActivePage();
      if (activeP) {
        activeP.translation = state.translation;
        if (activeP.owner === "parent") {
          state.parentSenseDirty = true;
        } else {
          state.childStubEdited = true;
          state.childTranslationDirty = true;
        }
      } else {
        state.childTranslationDirty = true;
      }
      markDirty("translation");
      const ta = cardEl ? cardEl.querySelector(".lmc-sense-slide.is-active-slide .lmc-translation-input") : null;
      if (ta) {
        ta.value = state.translation;
        autoGrowTranslationInput(ta);
      }
      syncToggleChipStates();
    }

    function syncLmcTitleIpaFade() {
      if (!cardEl) return;
      const titleBtn = cardEl.querySelector(".lmc-title-btn");
      if (!titleBtn) return;
      if (!titleBtn.classList.contains("is-showing-ipa")) {
        titleBtn.classList.remove("has-fade-right");
        return;
      }
      const hasOverflow = titleBtn.scrollWidth > titleBtn.clientWidth + 2;
      const atEnd = titleBtn.scrollLeft + titleBtn.clientWidth >= titleBtn.scrollWidth - 2;
      titleBtn.classList.toggle("has-fade-right", hasOverflow && !atEnd);
    }

    function renderHeader() {
      if (!cardEl || !state) return;
      const titleBtn = cardEl.querySelector(".lmc-title-btn");
      const titleInput = cardEl.querySelector(".lmc-term-edit-input");
      const backChildBtn = cardEl.querySelector(".lmc-back-child-btn");
      const ipaBtn = cardEl.querySelector(".lmc-ipa-btn");
      const delBtn = cardEl.querySelector("#exp-delete-btn");
      const effParents = getEffectiveParents();
      const effIpa = getEffectiveIpa();

      if (backChildBtn) {
        if (parentBackStack.length > 0 && !editingTitle) {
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

      if (ipaBtn) {
        ipaBtn.classList.toggle("is-hidden", !effIpa || editingTitle);
        ipaBtn.classList.toggle("is-active", Boolean(showingIpa && effIpa));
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
        titleBtn.style.display = "";
        titleBtn.scrollLeft = 0;
        titleBtn.scrollTop = 0;
        if (showingIpa && effIpa) {
          titleBtn.textContent = effIpa;
          titleBtn.classList.add("is-showing-ipa");
          titleBtn.classList.remove("is-showing-parent", "has-parent");
        } else if (showingParent && effParents.length > 0) {
          const pText = effParents[showingParentIdx % effParents.length];
          titleBtn.textContent = pText;
          titleBtn.classList.add("is-showing-parent", "has-parent");
          titleBtn.classList.remove("is-showing-ipa");
        } else {
          titleBtn.textContent = state.text || "";
          titleBtn.classList.remove("is-showing-ipa", "is-showing-parent");
          titleBtn.classList.toggle("has-parent", effParents.length > 0);
        }
      }

      if (delBtn) {
        const isPageDel = Array.isArray(pages) && pages.length >= 2;
        const canDel = isPageDel || Boolean(state.id && Number(state.id) > 0);
        delBtn.classList.toggle("is-hidden", !canDel);
        delBtn.classList.toggle("is-page-delete", isPageDel);
        delBtn.setAttribute("aria-label", isPageDel ? "Delete this sense" : "Delete term");
      }
      syncHeaderSensePill(false);
      syncLmcTitleIpaFade();
      requestAnimationFrame(syncLmcTitleIpaFade);
    }

    function syncCapsuleUnifiedShape() {
      if (!cardEl) return;
      const cap = cardEl.querySelector(".lute-mob-status-capsule");
      if (!cap || !cap.classList.contains("has-sense-dots")) return;
      const tabGlass = cap.querySelector(".lmc-capsule-glass-tab");
      const svgEl = cap.querySelector(".lmc-capsule-border-svg");
      const pathEl = cap.querySelector(".lmc-capsule-border-path");
      const filletL = cap.querySelector(".lmc-capsule-fillet-l");
      const filletR = cap.querySelector(".lmc-capsule-fillet-r");
      const dotsEl = cap.querySelector(".lmc-sense-dots");
      if (!tabGlass || !svgEl || !pathEl) return;

      const W = Math.round(cap.offsetWidth || 0);
      if (W < 100) return;
      const H = isSplitMode() ? 52 : 54;
      const Th = 18;
      const totalH = H + Th;
      const R = H / 2;
      const dotsW = Math.ceil((dotsEl && dotsEl.scrollWidth) || 46);
      const f = 6;
      const rB = 10;
      const maxTabW = Math.max(40, W - 2 * R - 2 * f - 4);
      const tabW = Math.min(maxTabW, Math.max(46, dotsW));
      const cx = W / 2;
      const xL = cx - tabW / 2;
      const xR = cx + tabW / 2;

      tabGlass.style.left = xL.toFixed(1) + "px";
      tabGlass.style.width = tabW.toFixed(1) + "px";
      tabGlass.style.top = H + "px";
      tabGlass.style.height = Th + "px";

      function buildPath(o) {
        const r = R - o;
        const yTop = o;
        const yMid = H - o;
        const yBot = totalH - o;
        const xl = xL + o;
        const xr = xR - o;
        return [
          "M", R.toFixed(2), yTop.toFixed(2),
          "L", (W - R).toFixed(2), yTop.toFixed(2),
          "A", r.toFixed(2), r.toFixed(2), "0 0 1", (W - R).toFixed(2), yMid.toFixed(2),
          "L", (xr + f).toFixed(2), yMid.toFixed(2),
          "A", f.toFixed(2), f.toFixed(2), "0 0 0", xr.toFixed(2), (yMid + f).toFixed(2),
          "L", xr.toFixed(2), (yBot - rB).toFixed(2),
          "A", rB.toFixed(2), rB.toFixed(2), "0 0 1", (xr - rB).toFixed(2), yBot.toFixed(2),
          "L", (xl + rB).toFixed(2), yBot.toFixed(2),
          "A", rB.toFixed(2), rB.toFixed(2), "0 0 1", xl.toFixed(2), (yBot - rB).toFixed(2),
          "L", xl.toFixed(2), (yMid + f).toFixed(2),
          "A", f.toFixed(2), f.toFixed(2), "0 0 0", (xl - f).toFixed(2), yMid.toFixed(2),
          "L", R.toFixed(2), yMid.toFixed(2),
          "A", r.toFixed(2), r.toFixed(2), "0 0 1", R.toFixed(2), yTop.toFixed(2),
          "Z"
        ].join(" ");
      }

      svgEl.setAttribute("viewBox", "0 0 " + W + " " + totalH);
      pathEl.setAttribute("d", buildPath(0.5));
      if (filletL) {
        filletL.setAttribute("d", [
          "M", (xL - f).toFixed(2), H.toFixed(2),
          "L", xL.toFixed(2), H.toFixed(2),
          "L", xL.toFixed(2), (H + f).toFixed(2),
          "A", f.toFixed(2), f.toFixed(2), "0 0 0", (xL - f).toFixed(2), H.toFixed(2),
          "Z"
        ].join(" "));
      }
      if (filletR) {
        filletR.setAttribute("d", [
          "M", (xR + f).toFixed(2), H.toFixed(2),
          "L", xR.toFixed(2), H.toFixed(2),
          "L", xR.toFixed(2), (H + f).toFixed(2),
          "A", f.toFixed(2), f.toFixed(2), "0 0 1", (xR + f).toFixed(2), H.toFixed(2),
          "Z"
        ].join(" "));
      }
    }

    function renderStatusCapsule() {
      if (!cardEl || !state) return;
      const cap = cardEl.querySelector(".lute-mob-status-capsule");
      if (!cap) return;
      const hasMulti = Array.isArray(pages) && pages.length > 1;
      const safeIdx = hasMulti ? Math.max(0, Math.min(pages.length - 1, activePageIdx)) : 0;
      cap.classList.toggle("has-sense-dots", hasMulti);
      cardEl.classList.toggle("has-sense-dots", hasMulti);
      let html = "";
      if (hasMulti) {
        html +=
          '<div class="lmc-capsule-glass-top" aria-hidden="true"></div>' +
          '<div class="lmc-capsule-glass-tab" aria-hidden="true"></div>' +
          '<svg class="lmc-capsule-border-svg" aria-hidden="true">' +
          '  <path class="lmc-capsule-fillet-l" stroke="none"></path>' +
          '  <path class="lmc-capsule-fillet-r" stroke="none"></path>' +
          '  <path class="lmc-capsule-border-path" fill="none" stroke-width="1"></path>' +
          "</svg>";
      }
      html +=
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
      cap.style.clipPath = "";
      cap.style.webkitClipPath = "";
      if (hasMulti) {
        syncCapsuleUnifiedShape();
        requestAnimationFrame(syncCapsuleUnifiedShape);
      }
      syncHeaderSensePill(false);
    }

    function getInheritedTags() {
      if (!state || !state.parent_data || !Array.isArray(state.parent_data.tags)) return [];
      return state.parent_data.tags.slice();
    }

    function getEffectiveTags() {
      const list = Array.isArray(state.tags) ? state.tags.slice() : [];
      const inherited = getInheritedTags();
      if (state.pendingPosTag && !hasTagCI(list, state.pendingPosTag) && !hasTagCI(inherited, state.pendingPosTag)) {
        list.push(state.pendingPosTag);
      }
      return list;
    }

    function renderMetaBlockHtml() {
      if (!state) return "";
      const inheritedTags = getInheritedTags();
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
      for (let it = 0; it < inheritedTags.length; it++) {
        const itag = inheritedTags[it];
        html += '    <span class="lmc-tag-pill is-inherited" title="Inherited from parent"><span class="lmc-tag-origin-arrow">↳</span><span>' + escapeHtml(itag) + '</span><button type="button" class="lmc-tag-rm" data-lmc-action="remove-inherited-tag" data-tag="' + escapeHtml(itag) + '" aria-label="Remove parent tag">×</button></span>';
      }
      for (let i = 0; i < tags.length; i++) {
        if (hasTagCI(inheritedTags, tags[i])) continue;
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
              if (hasTagCI(tags, tg) || hasTagCI(inheritedTags, tg)) continue;
              html += '      <button type="button" class="lmc-quick-chip" data-lmc-action="quick-add-tag" data-tag="' + escapeHtml(tg) + '">+ ' + escapeHtml(tg) + "</button>";
            }
            html += "    </div>";
          }
        } else if (activeDrawer === "parent") {
          if (parentCount > 0) {
            html += '    <div class="lmc-drawer-chips">';
            for (let p = 0; p < effParents.length; p++) {
              html += '      <span class="lmc-tag-pill"><button type="button" class="lmc-tag-link" data-lmc-action="open-parent-term" data-parent="' + escapeHtml(effParents[p]) + '" title="Open parent term">' + escapeHtml(effParents[p]) + '</button><button type="button" class="lmc-tag-rm" data-lmc-action="remove-parent" data-parent="' + escapeHtml(effParents[p]) + '">×</button></span>';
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
      syncEditorColMount();
      const col = cardEl.querySelector(".lmc-editor-col");
      if (!col) return;

      const slideList = (Array.isArray(pages) && pages.length > 0)
        ? pages
        : [{ ai: aiData, translation: state.translation || "", loading: aiLoading }];
      const safeIdx = Math.max(0, Math.min(slideList.length - 1, activePageIdx));

      let html = '<div class="lmc-sense-viewport lmc-editor-sense-viewport">';
      html += '  <div class="lmc-sense-track lmc-editor-sense-track" style="transform: translate3d(' + slideOffsetCss(safeIdx) + ', 0, 0);">';
      for (let pi = 0; pi < slideList.length; pi++) {
        const sp = slideList[pi] || {};
        const spAi = sp.ai || null;
        const spLoading = Boolean(sp.loading);
        const spTrans = (pi === safeIdx && state.translation !== undefined && !sp.id)
          ? state.translation
          : cleanZws(sp.translation !== undefined ? sp.translation : (pi === safeIdx ? state.translation : ""));
        const aiTranslations = (spAi && Array.isArray(spAi.translations)) ? spAi.translations.slice(0, 6) : [];
        const isAct = pi === safeIdx;
        const slideTokens = String(spTrans || "").split(/[;\n]+/).map(function (s) { return cleanZws(s).toLowerCase(); }).filter(Boolean);

        html += '    <div class="lmc-sense-slide' + (isAct ? " is-active-slide" : "") + '"' + (isAct ? ' aria-hidden="false"' : ' aria-hidden="true" inert') + ">";
        html += '      <div class="lmc-editor-card">';
        html += '        <div class="lmc-trans-row">';
        html += '          <textarea class="lmc-translation-input" rows="2" placeholder="Translation..."' + (isAct ? "" : ' tabindex="-1"') + ">" + escapeHtml(spTrans || "") + "</textarea>";
        const spImgUrl = sp.image_url || (pages.length === 0 ? state.image_url : null);
        if (spImgUrl) {
          html += '        <img class="lmc-thumb" src="' + escapeHtml(spImgUrl) + '" data-lmc-action="zoom-image" data-img-url="' + escapeHtml(spImgUrl) + '" alt="Term image">';
        }
        html += "        </div>";
        if (aiTranslations.length > 0) {
          html += '        <div class="lmc-meanings-section">';
          html += '          <div class="lmc-meanings-grid">';
          for (let i = 0; i < aiTranslations.length; i++) {
            const m = String(aiTranslations[i] || "").trim();
            if (!m) continue;
            const added = slideTokens.indexOf(cleanZws(m).toLowerCase()) !== -1;
            html += '            <button type="button" class="lmc-toggle-chip' + (added ? " is-added" : "") + '" data-lmc-action="toggle-meaning" data-val="' + escapeHtml(m) + '">';
            html += '              <span>' + escapeHtml(m) + '</span><span class="lmc-tc-badge">' + (added ? "✓" : "+") + "</span>";
            html += "            </button>";
          }
          html += "          </div>";
          html += "        </div>";
        } else if (spLoading) {
          html += '        <div class="lmc-shimmer-wrap"><div class="lqt-shimmer lqt-shimmer-line"></div></div>';
        }
        html += "      </div>";
        html += "    </div>";
      }
      html += "  </div>";
      html += "</div>";

      html += renderMetaBlockHtml();

      col.innerHTML = html;
      const tas = col.querySelectorAll(".lmc-translation-input");
      for (let ti = 0; ti < tas.length; ti++) {
        autoGrowTranslationInput(tas[ti], true);
      }
      const vp = col.querySelector(".lmc-editor-sense-viewport");
      if (vp) syncSwipeViewportHeight(vp, safeIdx, false);
    }

    function renderDictCol() {
      if (!cardEl || !state) return;
      const col = cardEl.querySelector(".lmc-dict-col");
      if (!col) return;

      const studyLang = cleanZws((state && state.language_name) || getBookLangName() || "English") || "English";
      const transLang = cleanZws(aiSettings.translation_language || aiSettings.native_language || "");

      const slideList = (Array.isArray(pages) && pages.length > 0)
        ? pages
        : [{ ai: aiData, translation: state.translation || "", loading: aiLoading }];
      const safeIdx = Math.max(0, Math.min(slideList.length - 1, activePageIdx));

      const anyLoading = slideList.some(function (p) { return p && p.loading; });
      let html = '<div class="lmc-sense-viewport lmc-dict-sense-viewport">';
      html += '  <div class="lmc-sense-track lmc-dict-sense-track" style="transform: translate3d(' + slideOffsetCss(safeIdx) + ', 0, 0);">';
      for (let pi = 0; pi < slideList.length; pi++) {
        const sp = slideList[pi] || {};
        const ai = sp.ai || null;
        const spLoading = Boolean(sp.loading);
        const spTrans = cleanZws(sp.translation !== undefined ? sp.translation : (pi === safeIdx ? state.translation : ""));
        const slideTokens = String(spTrans || "").split(/[;\n]+/).map(function (s) { return cleanZws(s).toLowerCase(); }).filter(Boolean);
        const isAct = pi === safeIdx;

        const isInherited = sp.owner === "parent";
        const originLabel = isInherited ? cleanZws(sp.owner_term || (state.parent_data && state.parent_data.text) || "") : "";
        const canMoveToParent = !isInherited && Boolean(sp.id) && Boolean(state.parent_data && state.parent_data.text);
        const moveTargetText = canMoveToParent ? cleanZws(state.parent_data.text) : "";
        const moveShortLabel = moveTargetText.length > 16 ? moveTargetText.slice(0, 16) + "…" : moveTargetText;

        html += '    <div class="lmc-sense-slide' + (isAct ? " is-active-slide" : "") + '"' + (isAct ? ' aria-hidden="false"' : ' aria-hidden="true" inert') + ">";
        html += '      <div class="lmc-dict-card">';
        html += '        <div class="lmc-dict-hdr">';
        html += '          <span class="lmc-dict-title-wrap">';
        html += '            <span class="lmc-dict-title">Definition</span>';
        if (isInherited && originLabel) {
          html += '            <button type="button" class="lmc-parent-origin-badge is-clickable" data-lmc-action="open-parent-term" data-parent="' + escapeHtml(originLabel) + '" title="Open parent term">↳ ' + escapeHtml(originLabel) + "</button>";
        }
        html += "          </span>";
        html += '          <span class="lmc-dict-hdr-actions">';
        if (canMoveToParent) {
          html += '            <button type="button" class="lmc-move-parent-btn" data-lmc-action="move-sense-to-parent" data-page-idx="' + pi + '" title="Move this sense to ' + escapeHtml(moveTargetText) + '">' + ICONS.moveToParent + "<span>Move to " + escapeHtml(moveShortLabel) + "</span></button>";
        }
        html += '            <button type="button" class="lmc-add-sense-btn" data-lmc-action="add-sense" aria-label="Add new sense" title="Add new sense"' + (anyLoading ? " disabled" : "") + ">" + ICONS.plus + "</button>";
        html += "          </span>";
        html += "        </div>";
        if (spLoading) {
          html += '        <div class="lqt-shimmer lqt-shimmer-def"></div>';
          html += '        <div class="lqt-shimmer lqt-shimmer-def short"></div>';
        } else if (ai && ai.contextual_meaning) {
          html += '        <div class="lmc-def-text">' + escapeHtml(ai.contextual_meaning) + "</div>";
        } else {
          const spErr = cleanZws(sp.error || "");
          html += '        <div class="lmc-error-box">';
          html += '          <span class="lmc-error-msg">' + escapeHtml(spErr || "No AI definition loaded yet.") + "</span>";
          html += '          <button type="button" class="lmc-retry-btn" data-lmc-action="retry-sense-ai" data-page-idx="' + pi + '">' + ICONS.refresh + "<span>" + (spErr ? "Retry AI" : "Generate AI") + "</span></button>";
          html += "        </div>";
        }
        if (!spLoading && ai && Array.isArray(ai.synonyms) && ai.synonyms.length > 0) {
          html += '        <div class="lmc-synonyms-line">';
          for (let s = 0; s < ai.synonyms.length; s++) {
            const sy = String(ai.synonyms[s] || "").trim();
            if (!sy) continue;
            const added = slideTokens.indexOf(cleanZws(sy).toLowerCase()) !== -1;
            html += '          <button type="button" class="lmc-toggle-chip' + (added ? " is-added" : "") + '" data-lmc-action="toggle-meaning" data-val="' + escapeHtml(sy) + '">';
            html += '            <span>' + escapeHtml(sy) + '</span><span class="lmc-tc-badge">' + (added ? "✓" : "+") + "</span>";
            html += "          </button>";
          }
          html += "        </div>";
        }
        html += "      </div>";

        if (!spLoading && ai && cleanZws(ai.notes)) {
          html += '      <div class="lmc-dict-card lmc-context-notes-card">';
          html += '        <div class="lmc-dict-title">Context &amp; Notes</div>';
          html += '        <div class="lmc-context-notes-text">' + escapeHtml(cleanZws(ai.notes)) + "</div>";
          html += "      </div>";
        }
        if (!isSplitMode() && !spLoading && ai) {
          const spExamples = Array.isArray(ai.examples) ? ai.examples : [];
          const spExItems = (Array.isArray(ai.example_items) && ai.example_items.length > 0)
            ? ai.example_items
            : spExamples;
          const inlineEx = [];
          for (let ei = 0; ei < spExItems.length && inlineEx.length < 2; ei++) {
            const parsedEx = parseAiExampleItem(spExItems[ei], studyLang, transLang);
            if (parsedEx && parsedEx.sentence) inlineEx.push(parsedEx);
          }
          if (inlineEx.length > 0) {
            const moreLabel = (sentencesCount && sentencesCount > 0)
              ? ("All sentences (" + sentencesCount + ") ›")
              : "All examples ›";
            html += '      <div class="lmc-dict-card lmc-inline-ai-examples">';
            html += '        <div class="lmc-inline-ex-hdr">';
            html += '          <span class="lmc-dict-title">AI Examples</span>';
            html += '          <button type="button" class="lmc-inline-ex-more" data-lmc-action="switch-tab" data-tab="sentences">' + escapeHtml(moreLabel) + "</button>";
            html += "        </div>";
            for (let ie = 0; ie < inlineEx.length; ie++) {
              const exObj = inlineEx[ie];
              html += '        <div class="lmc-inline-ex-row">';
              html += '          <div class="lmc-ai-ex-body">';
              html += '            <div class="lmc-sent-item-text">' + highlightTermInSentence(exObj.sentence, state.text) + "</div>";
              if (exObj.translation) {
                html += '            <div class="lmc-ex-tr">' + escapeHtml(exObj.translation) + "</div>";
              }
              html += "          </div>";
              html += '          <button type="button" class="lmc-circle-btn is-sm lmc-sent-audio-btn" data-lmc-action="play-saved-sentence" data-is-ai-example="1" data-sent-lang="' + escapeHtml(studyLang) + '" data-sent-text="' + escapeHtml(exObj.sentence) + '" aria-label="Play example audio">' + ICONS.speakerSmClean + "</button>";
              html += "        </div>";
            }
            html += "      </div>";
          }
        }
        html += "    </div>";
      }
      html += "  </div>";
      html += "</div>";

      col.innerHTML = html;
      const vp = col.querySelector(".lmc-dict-sense-viewport");
      if (vp) syncSwipeViewportHeight(vp, safeIdx, false);
    }

    function renderCurrentImageSlotHtml() {
      if (!state) return "";
      const ap = getActivePage();
      const curImgUrl = ap ? ap.image_url : state.image_url;
      const isParent = Boolean(ap && ap.owner === "parent");
      const pLabel = isParent ? cleanZws(ap.owner_term || (state.parent_data && state.parent_data.text) || "") : "";
      let html = "";
      if (curImgUrl) {
        html += '<div class="lmc-img-current-card">';
        html += '  <div class="lmc-img-current-left">';
        html += '    <img src="' + escapeHtml(curImgUrl) + '" class="lmc-img-curr-thumb" data-lmc-action="zoom-image" data-img-url="' + escapeHtml(curImgUrl) + '" alt="Current image">';
        html += '    <div class="lmc-img-curr-meta">';
        html += '      <span class="lmc-img-curr-label">Current Image</span>';
        if (isParent && pLabel) {
          html += '      <button type="button" class="lmc-parent-origin-badge is-clickable" data-lmc-action="open-parent-term" data-parent="' + escapeHtml(pLabel) + '" title="Open parent term">↳ ' + escapeHtml(pLabel) + "</button>";
        }
        html += "    </div>";
        html += "  </div>";
        html += '  <button type="button" class="lmc-circle-btn is-danger is-sm" data-lmc-action="remove-image" aria-label="Remove image">' + ICONS.trashSm + "</button>";
        html += "</div>";
      } else if (isParent && pLabel) {
        html += '<div class="lmc-img-parent-banner"><button type="button" class="lmc-parent-origin-badge is-clickable" data-lmc-action="open-parent-term" data-parent="' + escapeHtml(pLabel) + '" title="Open parent term">↳ ' + escapeHtml(pLabel) + '</button><span>Images picked here will update the parent sense.</span></div>';
      }
      return html;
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
      html += '  <button type="button" class="lmc-circle-btn lmc-img-upload-btn" data-lmc-action="trigger-upload-image" aria-label="Upload from gallery" title="Upload from gallery">' + ICONS.upload + "</button>";
      html += '  <input type="file" accept="image/*" class="lmc-img-upload-input" data-role="manual-image-upload" style="display:none;">';
      html += '  <button type="submit" class="lmc-circle-btn is-contrast lmc-img-search-btn" data-lmc-action="search-images" aria-label="Search images">' + ICONS.search + "</button>";
      html += "</form>";

      html += '<div class="lmc-img-current-slot">' + renderCurrentImageSlotHtml() + "</div>";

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

    function normCompareText(str) {
      return cleanZws(String(str || ""))
        .replace(/[^\p{L}\p{N}\s]/gu, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
    }

    function splitLegacyExampleString(raw) {
      const s = cleanZws(stripHtmlText(String(raw || "")));
      if (!s) return { sentence: "", translation: "" };

      // 1. Scan backwards for a balanced trailing (...) group (ignoring trailing punctuation/quotes)
      let end = s.length;
      while (end > 0 && " \t\r\n.!?;:\"'»”’".indexOf(s[end - 1]) !== -1) {
        end -= 1;
      }
      if (end > 0 && s[end - 1] === ")") {
        let depth = 0;
        let openIdx = -1;
        for (let i = end - 1; i >= 0; i--) {
          const ch = s[i];
          if (ch === ")") depth += 1;
          else if (ch === "(") {
            depth -= 1;
            if (depth === 0) {
              openIdx = i;
              break;
            }
          }
        }
        if (openIdx > 0) {
          const left = s.slice(0, openIdx).trim();
          const inner = s.slice(openIdx + 1, end - 1).trim();
          if (left && inner) {
            return { sentence: left, translation: inner };
          }
        }
      }

      // 2. Newline split
      if (s.indexOf("\n") !== -1) {
        const parts = s.split(/\n+/).map(function (p) { return p.trim(); }).filter(Boolean);
        if (parts.length >= 2) {
          return { sentence: parts[0], translation: parts.slice(1).join(" ") };
        }
      }

      // 3. Separator split
      const seps = [" — ", " – ", " → ", " | "];
      for (let i = 0; i < seps.length; i++) {
        const idx = s.indexOf(seps[i]);
        if (idx > 0) {
          const left = s.slice(0, idx).trim();
          const right = s.slice(idx + seps[i].length).trim();
          if (left && right) {
            return { sentence: left, translation: right };
          }
        }
      }

      return { sentence: s, translation: "" };
    }

    function extractPureExampleSentence(raw) {
      return splitLegacyExampleString(raw).sentence;
    }

    function parseAiExampleItem(item, studyLang, transLang) {
      let sent = "";
      let tr = "";
      if (item && typeof item === "object") {
        sent = cleanZws(stripHtmlText(String(item.sentence || item.text || "")));
        tr = cleanZws(stripHtmlText(String(item.translation || item.meaning || "")));
        if (sent) {
          const splitObj = splitLegacyExampleString(sent);
          if (splitObj.translation) {
            if (!tr) {
              sent = splitObj.sentence;
              tr = splitObj.translation;
            } else if (
              normCompareText(splitObj.translation) === normCompareText(tr) ||
              normCompareText(splitObj.translation) === normCompareText(splitObj.sentence)
            ) {
              sent = splitObj.sentence;
            }
          }
        }
      } else {
        const parsed = splitLegacyExampleString(item);
        sent = parsed.sentence;
        tr = parsed.translation;
      }

      sent = cleanZws(sent);
      tr = cleanZws(tr);
      const sameLang = Boolean(
        studyLang &&
        transLang &&
        cleanZws(studyLang).toLowerCase() === cleanZws(transLang).toLowerCase()
      );
      if (tr && (sameLang || (sent && normCompareText(tr) === normCompareText(sent)))) {
        tr = "";
      }
      return { sentence: sent, translation: tr };
    }

    function renderSentencesPanel() {
      if (!cardEl || !state) return;
      const panel = cardEl.querySelector(".lmc-sentences-panel");
      if (!panel) return;

      const studyLang = cleanZws((state && state.language_name) || getBookLangName() || "English") || "English";
      const transLang = cleanZws(aiSettings.translation_language || aiSettings.native_language || "");

      const slideList = (Array.isArray(pages) && pages.length > 0)
        ? pages
        : [{ ai: aiData, translation: state.translation || "", loading: aiLoading, error: "" }];
      const safeIdx = Math.max(0, Math.min(slideList.length - 1, activePageIdx));
      let html = "";

      html += '<div class="lmc-sense-viewport lmc-sentences-sense-viewport">';
      html += '  <div class="lmc-sense-track lmc-sentences-sense-track" style="transform: translate3d(' + slideOffsetCss(safeIdx) + ', 0, 0);">';
      for (let pi = 0; pi < slideList.length; pi++) {
        const sp = slideList[pi] || {};
        const spAi = sp.ai || null;
        const spLoading = Boolean(sp.loading);
        const spErr = cleanZws(sp.error || "");
        const spExamples = (spAi && Array.isArray(spAi.examples)) ? spAi.examples : [];
        const spExItems = (spAi && Array.isArray(spAi.example_items) && spAi.example_items.length > 0)
          ? spAi.example_items
          : spExamples;
        const isAct = pi === safeIdx;

        html += '    <div class="lmc-sense-slide' + (isAct ? " is-active-slide" : "") + '"' + (isAct ? ' aria-hidden="false"' : ' aria-hidden="true" inert') + ">";
        if (spLoading) {
          html += '      <div class="lmc-rm-label lmc-sent-list-label">AI Examples</div>';
          html += '      <div class="lmc-sent-item"><div class="lqt-shimmer lqt-shimmer-def"></div><div class="lqt-shimmer lqt-shimmer-def short"></div></div>';
        } else if (spExItems.length > 0) {
          html += '      <div class="lmc-rm-label lmc-sent-list-label">AI Examples</div>';
          for (let e = 0; e < spExItems.length; e++) {
            const parsedEx = parseAiExampleItem(spExItems[e], studyLang, transLang);
            if (!parsedEx.sentence) continue;
            html += '      <div class="lmc-sent-item lmc-ai-ex-row">';
            html += '        <div class="lmc-ai-ex-body">';
            html += '          <div class="lmc-sent-item-text">' + highlightTermInSentence(parsedEx.sentence, state.text) + "</div>";
            if (parsedEx.translation) {
              html += '        <div class="lmc-ex-tr">' + escapeHtml(parsedEx.translation) + "</div>";
            }
            html += "        </div>";
            html += '        <button type="button" class="lmc-circle-btn is-sm lmc-sent-audio-btn" data-lmc-action="play-saved-sentence" data-is-ai-example="1" data-sent-lang="' + escapeHtml(studyLang) + '" data-sent-text="' + escapeHtml(parsedEx.sentence) + '" aria-label="Play example audio">' + ICONS.speakerSmClean + "</button>";
            html += "      </div>";
          }
        } else if (spErr) {
          html += '      <div class="lmc-rm-label lmc-sent-list-label">AI Examples</div>';
          html += '      <div class="lmc-error-box">';
          html += '        <span class="lmc-error-msg">' + escapeHtml(spErr) + "</span>";
          html += '        <button type="button" class="lmc-retry-btn" data-lmc-action="retry-sense-ai" data-page-idx="' + pi + '">' + ICONS.refresh + "<span>Retry AI</span></button>";
          html += "      </div>";
        }
        html += "    </div>";
      }
      html += "  </div>";
      html += "</div>";

      html += '<div class="lmc-rm-label lmc-sent-list-label">Saved Sentences (' + sentencesData.length + ")</div>";

      if (!sentencesData.length) {
        html += '<div class="lmc-empty-text">No saved sentences found for this term.</div>';
      } else {
        for (let i = 0; i < sentencesData.length; i++) {
          const s = sentencesData[i];
          const plain = cleanZws(stripHtmlText(s.sentence_html));
          html += '<div class="lmc-sent-item">';
          html += '  <div class="lmc-sent-item-text">' + s.sentence_html + "</div>";
          html += '  <div class="lmc-sent-item-footer">';
          html += '    <span class="lmc-sent-item-meta">' + escapeHtml(s.title || "") + "</span>";
          html += '    <button type="button" class="lmc-circle-btn is-sm lmc-sent-audio-btn" data-lmc-action="play-saved-sentence" data-sent-lang="' + escapeHtml(studyLang) + '" data-sent-text="' + escapeHtml(plain) + '" aria-label="Play sentence audio">' + ICONS.speakerSmClean + "</button>";
          html += "  </div>";
          html += "</div>";
        }
      }

      panel.innerHTML = html;
      const vp = panel.querySelector(".lmc-sentences-sense-viewport");
      if (vp && vp.offsetWidth > 0) {
        syncSwipeViewportHeight(vp, safeIdx, false);
      }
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

      const langLabels = sub.querySelectorAll('[data-role="settings-lang-label"], [data-role="autoplay-lang-label"], [data-role="voice-lang-label"], [data-role="trans-lang-label"]');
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

      const transSel = sub.querySelector('[data-ai-field="translation_language"]');
      const customTransInp = sub.querySelector('[data-ai-field="custom_translation_language"]');
      if (transSel && customTransInp) {
        const curTrans = cleanZws(aiSettings.translation_language || aiSettings.native_language || "Spanish");
        const matchedStd = STD_TRANS_LANGS.find(function (l) {
          return l.toLowerCase() === curTrans.toLowerCase();
        });
        if (matchedStd) {
          transSel.value = matchedStd;
          customTransInp.style.display = "none";
          customTransInp.value = "";
        } else {
          transSel.value = "custom";
          customTransInp.style.display = "block";
          customTransInp.value = curTrans;
        }
      }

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
          aiSettings.translation_language = d.translation_language_current || d.native_language || "Spanish";
          aiSettings.system_prompt = d.system_prompt || defaultSystemPrompt;
          aiSettings.default_system_prompt = defaultSystemPrompt;
          aiSettings.audio_provider = d.audio_provider || "edge-tts";
          aiSettings.audio_rate = d.audio_rate || "-10%";
          aiSettings.audio_autoplay = Boolean(d.audio_autoplay_current);
          setCachedAutoplay(langName, aiSettings.audio_autoplay);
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

    function syncSubviewStateClasses() {
      if (!cardEl) return;
      cardEl.classList.toggle("has-subview-open", Boolean(aiSettingsOpen || promptEditorOpen));
      cardEl.classList.toggle("has-prompt-subview-open", Boolean(promptEditorOpen));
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
      syncSubviewStateClasses();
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
        if (standaloneSettingsMode) {
          standaloneSettingsMode = false;
          close({ resume: true });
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
      syncSubviewStateClasses();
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
      const transSelVal = sub.querySelector('[data-ai-field="translation_language"]')?.value || "Spanish";
      const customTransVal = (sub.querySelector('[data-ai-field="custom_translation_language"]')?.value || "").trim();
      const chosenTransLang = transSelVal === "custom"
        ? (customTransVal || aiSettings.native_language || "Spanish")
        : transSelVal;
      const autoplay = Boolean(sub.querySelector('[data-ai-field="audio_autoplay"]')?.checked);
      const provider = sub.querySelector('[data-ai-field="audio_provider"]')?.value || "edge-tts";
      const rate = sub.querySelector('[data-ai-field="audio_rate"]')?.value || "-10%";
      const voice = (sub.querySelector('[data-ai-field="audio_voice"]')?.value || "").trim();
      const elevenKey = (sub.querySelector('[data-ai-field="elevenlabs_api_key"]')?.value || "").trim();
      const promptVal = (aiSettings.system_prompt || "").trim();

      const payload = {
        gemini_api_key: keyVal,
        model_name: modelName,
        study_language: langName,
        translation_language: chosenTransLang,
        system_prompt: promptVal,
        audio_provider: provider,
        audio_rate: rate,
        elevenlabs_api_key: elevenKey
      };
      payload["translation_lang_" + langName] = chosenTransLang;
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
          aiSettings.translation_language = chosenTransLang;
          aiSettings.audio_autoplay = autoplay;
          setCachedAutoplay(langName, autoplay);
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

    function setDeleteBarOpen(flag, opts) {
      if (!cardEl) return;
      const o = opts || {};
      deleteBarOpen = Boolean(flag);
      const pop = cardEl.querySelector("#exp-delete-popover");
      if (pop) {
        const msgEl = pop.querySelector(".lmc-delete-msg");
        const okEl = pop.querySelector(".lmc-del-confirm");
        if (deleteBarOpen) {
          if (o.message && msgEl) msgEl.textContent = o.message;
          else if (msgEl) msgEl.textContent = "Delete term?";
          if (o.confirmLabel && okEl) okEl.textContent = o.confirmLabel;
          else if (okEl) okEl.textContent = "Delete";
        } else {
          pendingConfirm = null;
        }
        pop.classList.toggle("is-open", deleteBarOpen);
      }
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

    function openConfirmPopover(message, confirmLabel, onConfirm) {
      pendingConfirm = { onConfirm: onConfirm };
      setDeleteBarOpen(true, { message: message, confirmLabel: confirmLabel || "Delete" });
    }

    function scrollDrawerIntoView() {
      if (!cardEl || !activeDrawer) return;
      const scroller = isSplitMode()
        ? cardEl.querySelector(".lmc-left-pane")
        : cardEl.querySelector('.lmc-tab-panel[data-panel="term"]');
      const drawerEl = cardEl.querySelector(".lmc-drawer-slot");
      if (!scroller || !drawerEl) return;
      const sRect = scroller.getBoundingClientRect();
      const dRect = drawerEl.getBoundingClientRect();
      if (sRect.height <= 0 || dRect.height <= 0) return;
      const cap = cardEl.querySelector(".lute-mob-status-capsule");
      const capRect = (cap && cap.offsetParent !== null) ? cap.getBoundingClientRect() : null;
      const safeBottom = (capRect && capRect.height > 0)
        ? Math.min(sRect.bottom - 12, capRect.top - 12)
        : (sRect.bottom - 12);
      const padTop = 10;
      if (dRect.bottom > safeBottom) {
        let delta = dRect.bottom - safeBottom;
        const maxDelta = Math.max(0, dRect.top - (sRect.top + padTop));
        delta = Math.min(delta, maxDelta);
        if (delta > 1) {
          scroller.scrollTo({ top: scroller.scrollTop + delta, behavior: "smooth" });
        }
      } else if (dRect.top < sRect.top + padTop) {
        const deltaUp = (sRect.top + padTop) - dRect.top;
        scroller.scrollTo({ top: Math.max(0, scroller.scrollTop - deltaUp), behavior: "smooth" });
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
        requestAnimationFrame(scrollDrawerIntoView);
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
      if (activeP) {
        activeP.translation = state.translation;
        if (activeP.owner === "parent") {
          state.parentSenseDirty = true;
        } else {
          state.childStubEdited = true;
          state.childTranslationDirty = true;
        }
      } else {
        state.childTranslationDirty = true;
      }
      markDirty("translation");
      renderEditorCol();
      showToast("Added");
    }

    function addNewSensePage(opts) {
      const o = opts || {};
      if (!state) return;
      if (pages.some(function (p) { return p && p.loading; })) return;
      const prevIdx = activePageIdx;
      const placeholder = {
        id: null,
        term: state.text,
        context_hash: "",
        lang_id: state.lang_id,
        ai: null,
        translation: "",
        context_sentence: state.sentence || "",
        image: "",
        image_url: null,
        owner: "child",
        owner_term: state.text,
        loading: true,
        error: ""
      };
      const createToken = {
        placeholder: placeholder,
        createdSense: null,
        cancelled: false
      };
      pendingSenseCreate = createToken;

      pages.push(placeholder);
      const newIdx = pages.length - 1;
      activePageIdx = prevIdx;
      showingIpa = false;
      renderEditorCol();
      renderDictCol();
      renderSentencesPanel();
      renderStatusCapsule();
      if (typeof o.fromDragDx === "number" && cardEl) {
        const vps = cardEl.querySelectorAll(".lmc-editor-sense-viewport, .lmc-dict-sense-viewport, .lmc-sentences-sense-viewport");
        for (let vi = 0; vi < vps.length; vi++) {
          const vp = vps[vi];
          const tr = vp.querySelector(".lmc-sense-track");
          if (!tr) continue;
          const step = (vp.offsetWidth || 280) + SLIDE_GAP_PX;
          const startPx = -prevIdx * step + o.fromDragDx;
          tr.style.transition = "none";
          tr.style.transform = "translate3d(" + startPx.toFixed(1) + "px, 0, 0)";
        }
      }
      activePageIdx = newIdx;
      showingIpa = false;
      showingParent = false;
      showingParentIdx = 0;
      syncActivePageToState();
      renderHeader();
      requestAnimationFrame(function () {
        if (!isOpen) return;
        syncLmcSenseTracks(true);
        syncHeaderSensePill(true);
        animateSenseDots(cardEl ? cardEl.querySelector(".lute-mob-status-capsule .lmc-sense-dots") : null, activePageIdx, true);
      });
      if (activeTab === "images") {
        triggerNonTermSenseFeedback("New sense " + (activePageIdx + 1) + "/" + pages.length, 0);
      }

      if (o.fromSwipe || o.showUndo) {
        showToast("New sense", 4000, {
          label: "Undo",
          onAction: function () {
            createToken.cancelled = true;
            const targetObj = createToken.createdSense || createToken.placeholder;
            const rmIdx = pages.indexOf(targetObj);
            if (rmIdx !== -1) pages.splice(rmIdx, 1);
            if (placeholder.id) {
              deleteTermSenseApi(placeholder.id);
              if (state && state.id) invalidateTermCaches(state.id, state.lang_id, state.text);
            } else if (createToken.createdSense && createToken.createdSense.id) {
              deleteTermSenseApi(createToken.createdSense.id);
              if (state && state.id) invalidateTermCaches(state.id, state.lang_id, state.text);
            }
            if (isOpen) {
              activePageIdx = Math.max(0, Math.min(prevIdx, pages.length - 1));
              syncActivePageToState();
              renderHeader();
              renderEditorCol();
              renderDictCol();
              renderSentencesPanel();
              renderStatusCapsule();
            }
            const fbIdx = Math.max(0, Math.min(prevIdx, pages.length - 1));
            const fbPage = pages[fbIdx];
            if (fbPage && fbPage.id) {
              saveTermSensePref(termText, langId, fbPage.id);
            }
          }
        });
      }

      const mySeq = reqSeq;
      const termText = state.text;
      const sentText = state.sentence;
      const langId = state.lang_id;
      const langName = state.language_name;

      // Step 1: Ensure any prior unpersisted legacy pages are saved first (preserves ID order),
      // then persist & regenerate via the shared coordinator (survives close/switch safely).
      const beforeCreate = persistUnpersistedPriorPages(pages, placeholder, sentText, langName);
      const op = runSharedSenseCreateAndRegen({
        term: termText,
        sentence: sentText,
        langId: langId,
        langName: langName,
        image: "",
        owner: "child",
        beforeCreatePromise: beforeCreate,
        createToken: createToken
      });
      attachCardOp(mySeq, placeholder, op, function (pageObj) {
        createToken.createdSense = pageObj;
        if (isOpen && mySeq === reqSeq && pages[activePageIdx] === pageObj && pageObj.id) {
          saveTermSensePref(termText, langId, pageObj.id);
        }
      });
    }

    function syncOwnerMirrorToLuteDb(owner) {
      if (!state) return Promise.resolve(null);
      const targetOwner = owner === "parent" ? "parent" : "child";
      const isParent = targetOwner === "parent";
      const targetId = isParent ? (state.parent_data && state.parent_data.id) : state.id;
      const mirror = buildMirroredOwnerData(
        pages,
        targetOwner,
        isParent ? "" : state.translation,
        isParent ? "" : state.image
      );
      if (!isParent) {
        state.image = mirror.image;
        state.image_url = mirror.image ? ("/userimages/" + state.lang_id + "/" + mirror.image) : null;
      } else if (state.parent_data) {
        state.parent_data.translation = mirror.translation;
        state.parent_data.image = mirror.image;
        state.parent_data.image_url = mirror.image ? ("/userimages/" + state.lang_id + "/" + mirror.image) : null;
      }
      if (!targetId) return Promise.resolve(null);
      const payload = {
        term_id: targetId,
        translation: mirror.translation,
        image: mirror.image
      };
      if (!isParent) {
        payload.lang_id = state.lang_id;
        payload.text = state.text;
      }
      return fetch("/read/quick_term_update", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(parseFetchResponse)
        .then(function (resp) {
          if (resp.ok && resp.data && resp.data.ok) {
            invalidateTermCaches();
          }
          return resp;
        })
        .catch(function () { return null; });
    }

    function syncMirrorToLuteDb() {
      return syncOwnerMirrorToLuteDb("child");
    }

    function applyImageToActiveSense(filename, url) {
      if (!state) return Promise.resolve();
      const cleanFile = cleanZws(filename || "");
      const cleanUrl = cleanFile ? (url || ("/userimages/" + state.lang_id + "/" + cleanFile)) : null;
      let targetPage = getActivePage();
      const ensurePromise = (!targetPage && cleanFile)
        ? createTermSenseDetailed(state.text, state.sentence, state.lang_id, state.language_name, {
            skipAi: true,
            userTranslation: cleanZws(state.translation || ""),
            image: cleanFile
          }).then(function (cres) {
            if (cres && cres.sense) {
              targetPage = cres.sense;
              pages.push(targetPage);
              activePageIdx = pages.length - 1;
            }
          })
        : (targetPage && !targetPage.id)
          ? createTermSenseDetailed(
              targetPage.owner === "parent"
                ? cleanZws(targetPage.owner_term || (state.parent_data && state.parent_data.text) || targetPage.term)
                : state.text,
              targetPage.context_sentence || state.sentence,
              state.lang_id,
              state.language_name,
              {
                skipAi: true,
                userTranslation: cleanZws(targetPage.translation || ""),
                image: cleanFile
              }
            ).then(function (cres) {
              if (cres && cres.sense && cres.sense.id) {
                targetPage.id = cres.sense.id;
                targetPage.context_hash = cres.sense.context_hash;
                targetPage.context_sentence = cres.sense.context_sentence;
                targetPage.isVirtual = false;
                targetPage.legacySeeded = false;
              }
            })
          : Promise.resolve();

      return ensurePromise.then(function () {
        if (!state) return;
        const ap = targetPage || getActivePage();
        const owner = ap && ap.owner === "parent" ? "parent" : "child";
        if (ap) {
          ap.image = cleanFile;
          ap.image_url = cleanUrl;
          if (owner === "child") {
            state.childStubEdited = true;
            state.childImageDirty = true;
          } else {
            state.parentSenseDirty = true;
          }
        } else {
          state.image = cleanFile;
          state.image_url = cleanUrl;
          state.childImageDirty = true;
        }
        const patchP = (ap && ap.id) ? patchSenseApi(ap.id, { image: cleanFile }) : Promise.resolve(null);
        return patchP.then(function () {
          return syncOwnerMirrorToLuteDb(owner);
        }).then(function () {
          invalidateTermCaches();
          if (!state.id && owner === "child") markDirty("image");
          renderNavTabs(false);
          renderEditorCol();
          if (cardEl) {
            const curSlot = cardEl.querySelector(".lmc-img-current-slot");
            if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
          }
          if (owner === "parent" && state.parent_data && state.parent_data.text) {
            showToast((cleanFile ? "Updated image on \"" : "Removed image from \"") + state.parent_data.text + "\"");
          } else {
            showToast(cleanFile ? "Image ready" : "Image removed");
          }
        });
      });
    }

    function deleteCurrentSensePage(opts) {
      if (!state || !Array.isArray(pages) || pages.length < 2) return;
      const o = opts || {};
      const delIdx = activePageIdx;
      const targetPage = pages[delIdx];
      if (!targetPage) return;
      const targetOwner = targetPage.owner === "parent" ? "parent" : "child";
      const parentLabel = targetOwner === "parent"
        ? cleanZws(targetPage.owner_term || (state.parent_data && state.parent_data.text) || "parent")
        : "";

      if (targetOwner === "parent" && !o.confirmed) {
        openConfirmPopover('Delete sense from "' + parentLabel + '"?', "Delete", function () {
          deleteCurrentSensePage({ confirmed: true });
        });
        return;
      }

      pages.splice(delIdx, 1);
      activePageIdx = Math.max(0, Math.min(delIdx, pages.length - 1));
      persistActiveSensePref();
      showingIpa = false;
      showingParent = false;
      showingParentIdx = 0;
      syncActivePageToState();
      renderNavTabs(false);
      renderHeader();
      renderEditorCol();
      renderDictCol();
      renderStatusCapsule();
      if (cardEl) {
        const curSlot = cardEl.querySelector(".lmc-img-current-slot");
        if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
      }
      if (activeTab === "sentences") renderSentencesPanel();

      if (undoTimer) { clearTimeout(undoTimer); undoTimer = null; }
      undoSenseData = null;

      const doSync = function (snapshot) {
        undoSenseData = snapshot ? { snapshot: snapshot, prevIdx: delIdx, owner: targetOwner, ownerTerm: targetPage.owner_term } : null;
        invalidateTermCaches();
        syncOwnerMirrorToLuteDb(targetOwner);
        const delMsg = targetOwner === "parent"
          ? ('Deleted sense from "' + parentLabel + '"')
          : "Sense deleted";
        showToast(delMsg, 4000, snapshot ? {
          label: "Undo",
          onAction: function () {
            if (!undoSenseData || !undoSenseData.snapshot) return;
            const ud = undoSenseData;
            undoSenseData = null;
            restoreTermSenseApi(ud.snapshot).then(function (restored) {
              if (!restored || !isOpen) return;
              restored.owner = ud.owner || "child";
              restored.owner_term = ud.ownerTerm || restored.term;
              pages.push(restored);
              pages = sortPagesHybrid(pages);
              const insertAt = pages.indexOf(restored);
              activePageIdx = insertAt >= 0 ? insertAt : 0;
              persistActiveSensePref();
              syncActivePageToState();
              renderNavTabs(false);
              renderHeader();
              renderEditorCol();
              renderDictCol();
              renderStatusCapsule();
              if (cardEl) {
                const curSlot = cardEl.querySelector(".lmc-img-current-slot");
                if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
              }
              if (activeTab === "sentences") renderSentencesPanel();
              invalidateTermCaches();
              syncOwnerMirrorToLuteDb(restored.owner);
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

    function attachCardOp(mySeq, pageObj, op, onCreated) {
      if (!pageObj || !op) return;
      pageObj._flightOpId = op.opId;
      subscribeSenseOp(op, function (phase, settledOp) {
        if (!isOpen || mySeq !== reqSeq) return;
        if (pageObj._discardedByParent || pages.indexOf(pageObj) === -1) {
          if (pageObj._discardedByParent && settledOp.senseId && !pageObj._deletedInDb) {
            pageObj._deletedInDb = true;
            deleteTermSenseApi(settledOp.senseId);
          }
          return;
        }
        if (phase === "created") {
          if (settledOp.sense && settledOp.sense.id) {
            pageObj.id = settledOp.sense.id;
            pageObj.context_hash = settledOp.sense.context_hash;
            pageObj.context_sentence = settledOp.sense.context_sentence;
            pageObj.isVirtual = false;
            pageObj.legacySeeded = false;
          }
          if (typeof onCreated === "function") {
            onCreated(pageObj, settledOp);
          }
          return;
        }
        pageObj.loading = false;
        delete pageObj._flightOpId;
        if (settledOp.status === "resolved" && settledOp.sense) {
          pageObj.id = settledOp.sense.id || pageObj.id;
          pageObj.ai = settledOp.sense.ai;
          pageObj.context_hash = settledOp.sense.context_hash;
          pageObj.context_sentence = settledOp.sense.context_sentence;
          pageObj.isVirtual = false;
          pageObj.legacySeeded = false;
          pageObj.error = "";
        } else if (settledOp.status === "error") {
          if (settledOp.sense && settledOp.sense.id) {
            pageObj.id = settledOp.sense.id;
          }
          pageObj.error = settledOp.error || "Couldn't load AI definition";
        }
        const focused = isEditorTranslationFocused();
        const savedTransVal = focused && document.activeElement ? document.activeElement.value : null;
        if (focused && savedTransVal !== null && pages[activePageIdx] === pageObj) {
          pageObj.translation = savedTransVal;
        }
        syncActivePageToState();
        if (focused && savedTransVal !== null && state) {
          state.translation = savedTransVal;
        }
        renderNavTabs(false);
        renderHeader();
        if (!focused) renderEditorCol();
        renderDictCol();
        renderSentencesPanel();
        renderStatusCapsule();
        if (cardEl) {
          const curSlot = cardEl.querySelector(".lmc-img-current-slot");
          if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
        }
      });
    }

    function reconcileInFlightCardPages(mySeq, flowKey) {
      if (!Array.isArray(pages) || pages.length === 0 || !state) return;
      for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        if (!p) continue;
        const hasPendingById = Boolean(p.id && !hasMeaningfulAi(p.ai) && inFlightOpsBySenseId[String(p.id)]);
        const needsCheck = Boolean(p._flightOpId || p.loading || hasPendingById);
        if (!needsCheck) continue;
        const existingOp = getSenseOp(p._flightOpId, p.id, (!p.id && pages.length === 1) ? flowKey : "");
        if (existingOp) {
          p.loading = (existingOp.status === "pending");
          attachCardOp(mySeq, p, existingOp);
        } else if (p.loading) {
          // Never leave an orphaned loading spinner with no active in-flight op
          if (p.id) {
            const regenTerm = p.owner === "parent" ? cleanZws(p.owner_term || p.term || state.text) : state.text;
            const regenOp = runSharedSenseRegen(p.id, regenTerm, state.sentence || p.context_sentence || "", p.lang_id || state.lang_id, state.language_name, p.owner);
            attachCardOp(mySeq, p, regenOp);
          } else {
            const createTerm = p.owner === "parent" ? cleanZws(p.owner_term || p.term || state.text) : state.text;
            const createOp = runSharedSenseCreateAndRegen({
              term: createTerm,
              sentence: state.sentence || p.context_sentence || "",
              langId: p.lang_id || state.lang_id,
              langName: state.language_name,
              userTranslation: cleanZws(p.translation || ""),
              image: cleanZws(p.image || ""),
              owner: p.owner,
              flowKey: p.owner === "parent" ? "" : flowKey
            });
            attachCardOp(mySeq, p, createOp);
          }
        }
      }
    }

    function regenerateAi(targetIdx) {
      if (!state) return;
      const idx = (typeof targetIdx === "number" && !isNaN(targetIdx) && pages[targetIdx]) ? targetIdx : activePageIdx;
      const curPage = pages[idx] || getActivePage();
      const mySeq = reqSeq;
      const isParentSense = Boolean(curPage && curPage.owner === "parent");
      const termText = isParentSense ? cleanZws(curPage.owner_term || curPage.term || state.text) : state.text;
      const sentText = state.sentence || (curPage && curPage.context_sentence) || "";
      const langId = state.lang_id;
      const langName = state.language_name;

      if (curPage && curPage.id) {
        curPage.loading = true;
        curPage.error = "";
        aiLoading = true;
        renderDictCol();
        renderSentencesPanel();
        const op = runSharedSenseRegen(curPage.id, termText, sentText, langId, langName, curPage.owner);
        attachCardOp(mySeq, curPage, op);
        subscribeSenseOp(op, function (phase, settledOp) {
          if (phase === "settled" && settledOp.status === "resolved" && isOpen && mySeq === reqSeq && isParentSense) {
            showToast('Updated sense on "' + termText + '"');
          }
        });
        return;
      }

      const targetPage = curPage || {
        id: null,
        term: termText,
        context_hash: "",
        lang_id: langId,
        ai: null,
        translation: state.translation || "",
        context_sentence: sentText,
        image: state.image || "",
        image_url: state.image_url || null,
        owner: "child",
        owner_term: state.text,
        loading: true,
        error: ""
      };
      if (!curPage) {
        pages = [targetPage];
        activePageIdx = 0;
      } else {
        targetPage.loading = true;
        targetPage.error = "";
      }
      aiLoading = true;
      renderDictCol();
      renderSentencesPanel();
      const op = runSharedSenseCreateAndRegen({
        term: termText,
        sentence: sentText,
        langId: langId,
        langName: langName,
        userTranslation: cleanZws(targetPage.translation || ""),
        image: cleanZws(targetPage.image || ""),
        owner: targetPage.owner,
        flowKey: isParentSense ? "" : senseFlightKey(langId, termText, sentText)
      });
      attachCardOp(mySeq, targetPage, op);
      if (isParentSense) {
        subscribeSenseOp(op, function (phase, settledOp) {
          if (phase === "settled" && settledOp.status === "resolved" && isOpen && mySeq === reqSeq) {
            showToast('Updated sense on "' + termText + '"');
          }
        });
      }
    }

    function performSave() {
      if (!state || isSaving) return;
      isSaving = true;
      const fab = cardEl ? cardEl.querySelector(".lmc-save-fab") : null;
      const capSave = cardEl ? cardEl.querySelector(".lmc-capsule-save-btn") : null;
      if (fab) fab.classList.add("is-saving");
      if (capSave) capSave.classList.add("is-saving");

      const finishSave = function () {
        if (!state) {
          isSaving = false;
          if (fab) fab.classList.remove("is-saving");
          if (capSave) capSave.classList.remove("is-saving");
          return;
        }
        const activeP = getActivePage();
        if (activeP && dirtyFields.translation) activeP.translation = cleanZws(state.translation);

        const patchPromises = [];
        for (let i = 0; i < pages.length; i++) {
          const p = pages[i];
          if (!p) continue;
          if (p.owner === "parent" && state.parentSenseDirty) {
            if (p.id) {
              patchPromises.push(patchSenseApi(p.id, { user_translation: p.translation }));
              p.legacySeeded = false;
            } else {
              patchPromises.push(ensurePagePersisted(p, state.sentence, state.language_name));
            }
          } else if ((p.owner || "child") === "child") {
            if (p.id && state.childTranslationDirty) {
              patchPromises.push(patchSenseApi(p.id, { user_translation: p.translation }));
              p.legacySeeded = false;
            } else if (!p.id && (state.childTranslationDirty || state.childImageDirty)) {
              patchPromises.push(ensurePagePersisted(p, state.sentence, state.language_name));
            }
          }
        }
        if (state.parent_data && state.parent_data.id && state.parentSenseDirty) {
          const parentMirror = buildMirroredOwnerData(pages, "parent", "", "");
          state.parent_data.translation = parentMirror.translation;
          state.parent_data.image = parentMirror.image;
          state.parent_data.image_url = parentMirror.image ? ("/userimages/" + state.lang_id + "/" + parentMirror.image) : null;
          patchPromises.push(
            fetch("/read/quick_term_update", {
              method: "POST",
              credentials: "same-origin",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                term_id: state.parent_data.id,
                translation: parentMirror.translation,
                image: parentMirror.image
              })
            }).catch(function () { return null; })
          );
        }

        const finalTags = getEffectiveTags();
        const finalParents = getEffectiveParents();
        const childMirror = buildMirroredOwnerData(pages, "child", state.translation, state.image);
        const hasChildPages = Array.isArray(pages) && pages.some(function (p) { return p && (p.owner || "child") === "child"; });
        const canMirrorChild = hasChildPages || pages.length === 0;
        const shouldSendChildTranslation = Boolean((state.childTranslationDirty || (!state.id && cleanZws(state.translation))) && canMirrorChild);
        const shouldSendChildImage = Boolean((state.childImageDirty || (!state.id && cleanZws(state.image))) && canMirrorChild);
        const payload = {
          term_id: state.id || undefined,
          lang_id: state.lang_id,
          text: state.text,
          status: state.status || 1,
          status_user_changed: Boolean(state.statusUserChanged),
          romanization: getEffectiveRomanization(),
          tags: finalTags,
          parents: finalParents,
          sync_status: Boolean(state.sync_status && finalParents.length === 1)
        };
        if (shouldSendChildTranslation) {
          payload.translation = childMirror.translation;
        }
        if (shouldSendChildImage) {
          payload.image = childMirror.image;
        }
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
            openedAsUnknown = false;
            preLinkSnapshot = null;
            clearDirty();
            if (state && Array.isArray(state.tags) && state.tags.length) {
              mergeCachedAllTags(state.tags);
            }
            invalidateTermCaches();
            updateDomWordsAfterSave(res.term_id, res.status, wasNewMulti, res.affected_term_ids);
            const cbSave = openCallbacks && openCallbacks.onSave;
            close({ resume: true, reason: "save" });
            if (cbSave) {
              try { cbSave(res); } catch (e) {}
            }
          })
          .catch(function (err) {
            isSaving = false;
            if (fab) fab.classList.remove("is-saving");
            if (capSave) capSave.classList.remove("is-saving");
            showToast("Network error: " + (err && err.message ? err.message : "request failed"), 2800);
          });
      };

      Promise.all([
        Promise.resolve(pendingParentHydration).catch(function () {}),
        Promise.resolve(pendingStubRestore).catch(function () {})
      ]).then(finishSave);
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
          pages = [];
          aiData = null;
          const aiFrame = document.getElementById("ai-dict-frame");
          if (aiFrame && aiFrame.contentWindow) {
            try {
              aiFrame.contentWindow.postMessage({ type: "ai_cache_cleared" }, "*");
            } catch (e) {}
          }
          // Synchronously scrub DOM nodes to unknown (status0) before refresh_page returns
          const showHl = typeof window._show_highlights === "function" ? window._show_highlights() : true;
          const nodes = document.querySelectorAll('#thetext span.word[data-wid="' + tid + '"]');
          for (let i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            const prev = el.getAttribute("data-status-class");
            if (prev) el.classList.remove(prev);
            el.classList.remove("status0", "status1", "status2", "status3", "status4", "status5", "status98", "status99");
            el.removeAttribute("data-wid");
            el.setAttribute("data-status-class", "status0");
            if (showHl) el.classList.add("status0");
          }
          if (window.LuteMediaSync && typeof window.LuteMediaSync.renderFsSubtitle === "function") {
            window.LuteMediaSync.renderFsSubtitle();
          }
          updateDomWordsAfterSave(tid, 0, true);
          const cbDelete = openCallbacks && openCallbacks.onDelete;
          close({ resume: true, reason: "delete" });
          if (cbDelete) {
            try { cbDelete(tid); } catch (e) {}
          }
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
        if (activeP) {
          activeP.translation = tgt.value;
          if (activeP.owner === "parent") {
            state.parentSenseDirty = true;
          } else {
            state.childStubEdited = true;
            state.childTranslationDirty = true;
          }
        } else {
          state.childTranslationDirty = true;
        }
        autoGrowTranslationInput(tgt);
        syncToggleChipStates();
        markDirty("translation");
      } else if (tgt.matches('[data-role="romanization"]')) {
        state.romanization = tgt.value;
        state.pendingIpa = "";
        state.ipaDismissed = !cleanZws(tgt.value);
        markDirty("romanization");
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
        markDirty("text");
      }
    }

    function handleCardChange(e) {
      if (!state) return;
      const tgt = e.target;
      if (tgt.matches('[data-role="sync-status"]')) {
        state.sync_status = tgt.checked;
        markDirty("sync_status");
        if (tgt.checked) {
          if (openedAsUnknown && !preLinkSnapshot) {
            capturePreLinkSnapshot();
          }
          if (state.pendingParent && (!Array.isArray(state.parents) || state.parents.length === 0)) {
            state.parents = [state.pendingParent];
            state.pendingParent = "";
            state.parentDismissed = false;
            markDirty("parents");
          }
          if (Array.isArray(state.parents) && state.parents.length === 1) {
            const singleP = cleanZws(state.parents[0]);
            const alreadyLoaded = Boolean(
              state.parent_data &&
              state.parent_data.id &&
              cleanZws(state.parent_data.text).toLowerCase() === singleP.toLowerCase()
            );
            if (singleP && !alreadyLoaded) {
              hydrateSingleParentInheritance(singleP);
            }
          }
          renderHeader();
          renderEditorCol();
        } else if (openedAsUnknown && preLinkSnapshot) {
          revertPreLinkSnapshot();
        }
      } else if (tgt.matches('[data-role="manual-image-upload"]')) {
        const file = tgt.files && tgt.files[0];
        if (!file) return;
        const ap = getActivePage();
        const targetText = (ap && ap.owner === "parent") ? (ap.owner_term || ap.term || state.text) : (state.text || "term");
        const fd = new FormData();
        fd.append("manual_image_file", file);
        fd.append("text", targetText);
        fd.append("langid", String(state.lang_id));
        tgt.value = "";
        showToast("Uploading image…", 1800);
        fetch("/bing/manual_image_post", { method: "POST", credentials: "same-origin", body: fd })
          .then(parseFetchResponse)
          .then(function (resp) {
            const res = resp.data;
            if (!resp.ok || !res || !res.filename) {
              showToast("Upload failed (" + resp.status + "): " + (resp.errorText || "No filename"), 2800);
              return;
            }
            applyImageToActiveSense(res.filename, res.url);
          })
          .catch(function (err) {
            showToast("Upload error: " + (err && err.message ? err.message : "request failed"), 2800);
          });
      } else if (tgt.matches('[data-ai-field="model_select"]')) {
        const customInp = cardEl && cardEl.querySelector('[data-ai-field="custom_model"]');
        if (customInp) customInp.style.display = tgt.value === "custom" ? "block" : "none";
      } else if (tgt.matches('[data-ai-field="translation_language"]')) {
        const customTransInp = cardEl && cardEl.querySelector('[data-ai-field="custom_translation_language"]');
        if (customTransInp) customTransInp.style.display = tgt.value === "custom" ? "block" : "none";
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
        markDirty("text");
        renderHeader();
      } else if (e.key === "Enter" && e.target.matches('[data-role="new-tag"]')) {
        e.preventDefault();
        e.stopPropagation();
        const v = cleanZws(e.target.value).slice(0, 20);
        if (v && !hasTagCI(state.tags, v)) {
          state.tags.push(v);
          mergeCachedAllTags([v]);
          state.all_tags = cachedAllTags.slice();
          markDirty("tags");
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
      if (action === "confirm-delete") {
        if (pendingConfirm && typeof pendingConfirm.onConfirm === "function") {
          const fn = pendingConfirm.onConfirm;
          setDeleteBarOpen(false);
          fn();
        } else {
          performDelete();
        }
        return;
      }
      if (action === "go-page") { goToPage(parseInt(btn.getAttribute("data-page-idx"), 10)); return; }
      if (action === "next-page") {
        if (Array.isArray(pages) && pages.length > 1) {
          goToPage((activePageIdx + 1) % pages.length, 1);
        }
        return;
      }
      if (action === "add-sense") { haptic(10); addNewSensePage({ showUndo: true }); return; }
      if (action === "toggle-parent") {
        const effParents = getEffectiveParents();
        if (showingIpa) {
          showingIpa = false;
          renderHeader();
          return;
        }
        if (effParents.length === 0) return;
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
        const effIpa = getEffectiveIpa();
        if (!effIpa) return;
        showingParent = false;
        showingParentIdx = 0;
        showingIpa = !showingIpa;
        renderHeader();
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
      if (action === "retry-sense-ai") {
        const pi = parseInt(btn.getAttribute("data-page-idx"), 10);
        haptic(8);
        regenerateAi(isNaN(pi) ? activePageIdx : pi);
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
        const rawSent = btn.getAttribute("data-sent-text") || "";
        const isAiEx = btn.getAttribute("data-is-ai-example") === "1";
        const cleanSent = isAiEx
          ? extractPureExampleSentence(rawSent)
          : cleanZws(stripHtmlText(rawSent));
        const ttsLang = cleanZws(btn.getAttribute("data-sent-lang") || (state && state.language_name) || getBookLangName() || "English") || "English";
        playTtsAudio(cleanSent, ttsLang, btn);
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
        const ap = getActivePage();
        openLightbox(btn.getAttribute("data-img-url") || (ap && ap.image_url) || state.image_url);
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
      if (action === "remove-inherited-tag") {
        const rawTag = cleanZws(btn.getAttribute("data-tag") || "");
        if (!rawTag || !state.parent_data || !state.parent_data.id) return;
        const pId = state.parent_data.id;
        const pName = cleanZws(state.parent_data.text || "parent");
        openConfirmPopover('Remove tag "' + rawTag + '" from "' + pName + '"?', "Remove", function () {
          fetch("/read/quick_term_update", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ term_id: pId, remove_tags: [rawTag] })
          })
            .then(parseFetchResponse)
            .then(function (resp) {
              if (!resp.ok || !resp.data || !resp.data.ok) {
                showToast("Failed to remove parent tag", 2400);
                return;
              }
              if (state && state.parent_data && state.parent_data.id === pId) {
                state.parent_data.tags = Array.isArray(resp.data.tags) ? resp.data.tags : [];
              }
              invalidateTermCaches();
              renderEditorCol();
              renderDictCol();
              showToast('Removed tag from "' + pName + '"');
            })
            .catch(function () { showToast("Network error", 2400); });
        });
        return;
      }
      if (action === "move-sense-to-parent") {
        const pi = parseInt(btn.getAttribute("data-page-idx"), 10);
        const pageObj = pages[isNaN(pi) ? activePageIdx : pi];
        if (!pageObj || !pageObj.id || pageObj.owner === "parent" || !state.parent_data || !state.parent_data.text) return;
        const targetParent = cleanZws(state.parent_data.text);
        btn.disabled = true;
        moveSenseToTermApi(pageObj.id, targetParent, state.lang_id).then(function (moved) {
          if (!moved || !isOpen) {
            btn.disabled = false;
            showToast("Couldn't move sense", 2400);
            return;
          }
          pageObj.owner = "parent";
          pageObj.owner_term = targetParent;
          pageObj.term = moved.term || targetParent;
          pages = sortPagesHybrid(pages);
          activePageIdx = Math.max(0, pages.indexOf(pageObj));
          persistActiveSensePref();
          syncActivePageToState();
          Promise.all([
            syncOwnerMirrorToLuteDb("child"),
            syncOwnerMirrorToLuteDb("parent")
          ]).then(function () {
            invalidateTermCaches();
          });
          renderNavTabs(false);
          renderHeader();
          renderEditorCol();
          renderDictCol();
          renderStatusCapsule();
          if (cardEl) {
            const curSlot = cardEl.querySelector(".lmc-img-current-slot");
            if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
          }
          if (activeTab === "sentences") renderSentencesPanel();
          showToast('Moved to "' + targetParent + '"');
        });
        return;
      }
      if (action === "remove-tag") {
        const rm = (btn.getAttribute("data-tag") || "").toLowerCase();
        state.tags = state.tags.filter(function (t) { return t.toLowerCase() !== rm; });
        if (state.pendingPosTag && state.pendingPosTag.toLowerCase() === rm) {
          state.pendingPosTag = "";
        }
        markDirty("tags");
        renderEditorCol();
        renderDictCol();
        return;
      }
      if (action === "add-new-tag") {
        const inp = cardEl.querySelector('[data-role="new-tag"]');
        const v = inp ? cleanZws(inp.value).slice(0, 20) : "";
        if (v && !hasTagCI(state.tags, v)) {
          state.tags.push(v);
          mergeCachedAllTags([v]);
          state.all_tags = cachedAllTags.slice();
          markDirty("tags");
          renderEditorCol();
          renderDictCol();
        }
        return;
      }
      if (action === "quick-add-tag") {
        const v = cleanZws(btn.getAttribute("data-tag")).slice(0, 20);
        if (v && !hasTagCI(state.tags, v)) {
          state.tags.push(v);
          markDirty("tags");
          renderEditorCol();
          renderDictCol();
        }
        return;
      }
      if (action === "add-parent" || action === "add-lemma-parent") {
        const p = cleanZws(btn.getAttribute("data-parent") || btn.getAttribute("data-lemma"));
        if (!p) return;
        const sameAsPending = Boolean(state.pendingParent && state.pendingParent.toLowerCase() === p.toLowerCase());
        if (state.pendingParent && !state.parents.length && !sameAsPending) {
          state.parents.push(state.pendingParent);
        }
        state.pendingParent = "";
        state.parentDismissed = false;
        if (!hasTagCI(state.parents, p)) {
          state.parents.push(p);
          if (state.parents.length === 1) {
            if (openedAsUnknown && !preLinkSnapshot) {
              capturePreLinkSnapshot();
            }
            state.sync_status = true;
            hydrateSingleParentInheritance(p, { pstatus: btn.getAttribute("data-pstatus") });
          } else {
            state.parent_data = null;
          }
          markDirty("parents");
          renderHeader();
          renderEditorCol();
          renderDictCol();
          if (state.parents.length !== 1) showToast("Parent added");
        }
        return;
      }
      if (action === "open-parent-term") {
        const pTerm = cleanZws(btn.getAttribute("data-parent") || "");
        openParentTerm(pTerm);
        return;
      }
      if (action === "back-to-child") {
        backToChildTerm(false);
        return;
      }
      if (action === "remove-parent") {
        const rm = cleanZws(btn.getAttribute("data-parent")).toLowerCase();
        state.parents = state.parents.filter(function (p) { return p.toLowerCase() !== rm; });
        if (state.pendingParent && state.pendingParent.toLowerCase() === rm) {
          state.pendingParent = "";
          state.parentDismissed = true;
        }
        if (getEffectiveParents().length !== 1) {
          state.sync_status = false;
          state.parent_data = null;
          pages = pages.filter(function (s) { return s && s.owner !== "parent"; });
          if (activePageIdx >= pages.length) activePageIdx = Math.max(0, pages.length - 1);
          syncActivePageToState();
        }
        showingParent = false;
        showingParentIdx = 0;
        markDirty("parents");
        renderNavTabs(false);
        renderHeader();
        renderEditorCol();
        renderDictCol();
        renderStatusCapsule();
        if (cardEl) {
          const curSlot = cardEl.querySelector(".lmc-img-current-slot");
          if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
        }
        return;
      }
      if (action === "trigger-upload-image") {
        const fileInp = cardEl && cardEl.querySelector('[data-role="manual-image-upload"]');
        if (fileInp) fileInp.click();
        return;
      }
      if (action === "remove-image") {
        applyImageToActiveSense("", null);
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
        const ap = getActivePage();
        const targetText = (ap && ap.owner === "parent") ? (ap.owner_term || ap.term || state.text) : (state.text || "term");
        btn.classList.add("is-loading");
        const fd = new FormData();
        fd.append("src", src);
        if (thumb) fd.append("fallback_src", thumb);
        fd.append("text", targetText);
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
            applyImageToActiveSense(res.filename, res.url);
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
        state.statusUserChanged = true;
        markDirty("status");
        renderStatusCapsule();
        return;
      }
      if (action === "save") {
        performSave();
      }
    }

    function buildParentNavSnapshot() {
      return {
        termId: state && state.id ? Number(state.id) : 0,
        langId: state && state.lang_id ? Number(state.lang_id) : 0,
        text: cleanZws((state && state.text) || ""),
        sentence: cleanZws((state && state.sentence) || ""),
        status: state && state.status != null ? Number(state.status) : 0
      };
    }

    function openParentTerm(parentText) {
      if (!state) return;
      const cleanParent = cleanZws(parentText || "");
      if (!cleanParent || cleanParent.toLowerCase() === cleanZws(state.text || "").toLowerCase()) return;
      const snap = buildParentNavSnapshot();
      const matchedParentId = (state.parent_data && cleanZws(state.parent_data.text || "").toLowerCase() === cleanParent.toLowerCase() && state.parent_data.id)
        ? Number(state.parent_data.id)
        : 0;
      const savedCallbacks = openCallbacks || {};
      if (drawerBackPushed && window.LuteMobileBackNav) {
        drawerBackPushed = false;
        window.LuteMobileBackNav.popManual("mobile-card-drawer");
      }
      parentBackStack.push(snap);
      const navId = "mobile-card-parent-" + parentBackStack.length;
      if (window.LuteMobileBackNav) {
        window.LuteMobileBackNav.push(navId, function () {
          backToChildTerm(true);
        });
      }
      open({
        termId: matchedParentId,
        langId: state.lang_id,
        text: cleanParent,
        sentence: state.sentence || "",
        status: 0
      }, {
        preserveParentStack: true,
        skipAutoplay: false,
        onSave: savedCallbacks.onSave,
        onDelete: savedCallbacks.onDelete,
        onClose: savedCallbacks.onClose
      });
    }

    function backToChildTerm(fromBack) {
      if (parentBackStack.length === 0) return;
      const prevDepth = parentBackStack.length;
      const snap = parentBackStack.pop();
      const savedCallbacks = openCallbacks || {};
      if (drawerBackPushed && window.LuteMobileBackNav) {
        drawerBackPushed = false;
        window.LuteMobileBackNav.popManual("mobile-card-drawer");
      }
      if (!fromBack && window.LuteMobileBackNav) {
        window.LuteMobileBackNav.popManual("mobile-card-parent-" + prevDepth);
      }
      open(snap, {
        preserveParentStack: true,
        skipAutoplay: true,
        onSave: savedCallbacks.onSave,
        onDelete: savedCallbacks.onDelete,
        onClose: savedCallbacks.onClose
      });
    }

    function open(payload, opts) {
      ensureCardDom();
      const o = opts || {};
      if (!o.preserveParentStack && parentBackStack.length > 0) {
        parentBackStack = [];
        if (window.LuteMobileBackNav) {
          window.LuteMobileBackNav.popManual("mobile-card-parent-1");
        }
      }
      openCallbacks = {
        onSave: typeof o.onSave === "function" ? o.onSave : null,
        onDelete: typeof o.onDelete === "function" ? o.onDelete : null,
        onClose: typeof o.onClose === "function" ? o.onClose : null
      };
      const mySeq = ++reqSeq;
      pendingParentHydration = null;
      pendingStubRestore = null;
      parentHydrationSeq += 1;
      preLinkSnapshot = null;
      const rawInitId = payload.termData?.id || payload.termId || null;
      const rawInitStatus = Number(payload.termData?.status ?? payload.status ?? 0) || 0;
      const rawInitParents = Array.isArray(payload.termData?.parents) ? payload.termData.parents : [];
      const rawInitSync = Boolean(payload.termData?.sync_status);
      openedAsUnknown = Boolean(
        (!rawInitId || rawInitStatus === 0) &&
        !rawInitSync &&
        rawInitParents.length === 0
      );
      if (!(o && o.skipAutoplay)) stopAudio();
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
        all_tags: Array.isArray(payload.termData?.all_tags)
          ? payload.termData.all_tags.slice()
          : (cachedAllTags !== null ? cachedAllTags.slice() : []),
        parents: Array.isArray(payload.termData?.parents) ? payload.termData.parents.slice() : [],
        parent_data: payload.termData?.parent_data || null,
        sync_status: Boolean(payload.termData?.sync_status),
        image: payload.termData?.image || "",
        image_url: payload.termData?.image_url || null,
        sentence: cleanZws(payload.sentence || ""),
        anchorEl: payload.anchorEl || null,
        pendingPosTag: "",
        pendingParent: "",
        parentDismissed: false,
        pendingIpa: "",
        ipaDismissed: false,
        statusUserChanged: false,
        parentSenseDirty: false,
        childStubEdited: false,
        childTranslationDirty: false,
        childImageDirty: false
      };

      const hasPassedPages = Array.isArray(payload.pages) && payload.pages.length > 0;
      const openFlowKey = payload.flightKey || senseFlightKey(state.lang_id, state.text, state.sentence);
      if (hasPassedPages) {
        pages = payload.pages.map(function (p) { return Object.assign({}, p); });
        activePageIdx = Math.max(0, Math.min(pages.length - 1, Number(payload.activePageIdx) || 0));
        applyLegacyFallbackToPages(pages, state.legacyTranslation, state.parent_data ? state.parent_data.translation : "");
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
      cardEl.style.transition = "";
      cardEl.style.transform = "";
      const hasInitialScrim = typeof o.initialScrimOpacity === "number" && o.initialScrimOpacity >= 0 && o.initialScrimOpacity < 1;
      if (hasInitialScrim) {
        backdropEl.style.transition = "none";
        backdropEl.style.opacity = String(o.initialScrimOpacity.toFixed(2));
      } else {
        backdropEl.style.transition = "";
        backdropEl.style.opacity = "";
      }
      backdropEl.style.display = "block";
      cardEl.style.display = "flex";
      cardEl.classList.remove("is-closing");
      updateFsSplitMode(true);
      void cardEl.offsetWidth;
      if (hasInitialScrim) {
        backdropEl.style.transition = "opacity 160ms ease";
        backdropEl.style.opacity = "1";
      }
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
      if (hasPassedPages) {
        reconcileInFlightCardPages(mySeq, openFlowKey);
      }
      if (state && state.language_name) {
        preloadAutoplaySetting(state.language_name);
      }
      if (!(o && o.skipAutoplay) && state && state.language_name && getCachedAutoplay(state.language_name)) {
        playTtsAudio(state.text, state.language_name, cardEl.querySelector(".lmc-audio-btn"));
      }
      const body = cardEl.querySelector(".lmc-body");
      if (body) body.scrollTop = 0;
      const leftPane = cardEl.querySelector(".lmc-left-pane");
      if (leftPane) leftPane.scrollTop = 0;
      const tabPanels = cardEl.querySelectorAll(".lmc-tab-panel");
      for (let tp = 0; tp < tabPanels.length; tp++) {
        tabPanels[tp].scrollTop = 0;
      }

      if (activeTab === "images") {
        runBingSearch();
      }

      if (!backPushed && window.LuteMobileBackNav) {
        backPushed = true;
        window.LuteMobileBackNav.push("mobile-term-card", function () {
          backPushed = false;
          close({ resume: true, reason: "back" });
        });
      }
      if (activeDrawer) {
        requestAnimationFrame(scrollDrawerIntoView);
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

      // Refresh full lookup JSON if needed (guarantees all_tags, image_url, sync_status, parent_data)
      fetchTermLookupJson({ termId: state.id, langId: state.lang_id, text: state.text, force: !payload.termData }).then(function (d) {
        if (!isOpen || mySeq !== reqSeq || !d) return;
        const dbIsUnknown = Boolean(
          (!d.id || Number(d.status || 0) === 0) &&
          !d.sync_status &&
          (!Array.isArray(d.parents) || d.parents.length === 0)
        );
        if (!dbIsUnknown) {
          openedAsUnknown = false;
          preLinkSnapshot = null;
        }
        state.id = d.id;
        if (!dirtyFields.text) state.text = d.text || state.text;
        state.lang_id = d.lang_id || state.lang_id;
        if (d.language_name && d.language_name !== state.language_name) {
          state.language_name = d.language_name;
          preloadAutoplaySetting(d.language_name);
        } else {
          state.language_name = d.language_name || state.language_name;
        }
        if (d.status > 0 && !dirtyFields.status && !state.statusUserChanged) state.status = d.status;
        if (!dirtyFields.parents) {
          state.parents = Array.isArray(d.parents) ? d.parents.slice() : [];
          state.parent_data = d.parent_data || null;
        }
        if (!dirtyFields.sync_status) state.sync_status = Boolean(d.sync_status);
        if (!dirtyFields.tags) state.tags = Array.isArray(d.tags) ? d.tags.slice() : [];
        if (!dirtyFields.romanization) state.romanization = d.romanization || "";
        if (!dirtyFields.image) {
          state.image = d.image || "";
          state.image_url = d.image_url || null;
        }
        state.legacyTranslation = cleanZws(d.translation || "");
        if (!dirtyFields.translation) {
          if (pages.length > 0) {
            applyLegacyFallbackToPages(pages, state.legacyTranslation, state.parent_data ? state.parent_data.translation : "");
            syncActivePageToState();
          } else {
            state.translation = d.translation || "";
          }
        }
        if (Array.isArray(d.parents) && d.parents.length > 0) state.pendingParent = "";
        if (cleanZws(d.romanization)) state.pendingIpa = "";
        if (aiData) applyAiAutoFill(aiData);
        state.show_romanization = d.show_romanization !== false;
        state.all_tags = Array.isArray(d.all_tags) ? d.all_tags.slice() : [];
        renderNavTabs();
        renderHeader();
        if (!isEditorTranslationFocused()) renderEditorCol();
        renderDictCol();
        renderImagesPanel();
        renderStatusCapsule();

        if (!hasPassedPages) {
          fetchTermSensesCoordinated(state.text, state.sentence, state.lang_id, {
            parentTerm: (d.parent_data && d.parent_data.text) || "",
            childLegacyImage: d.image || "",
            parentLegacyImage: (d.parent_data && d.parent_data.image) || ""
          }).then(function (res) {
            if (!isOpen || mySeq !== reqSeq) return;
            if (res && Array.isArray(res.senses) && res.senses.length > 0) {
              pages = res.senses;
              activePageIdx = res.match_index >= 0 ? res.match_index : 0;
              applyLegacyFallbackToPages(pages, state.legacyTranslation, state.parent_data ? state.parent_data.translation : "");
              syncActivePageToState();
              renderNavTabs(false);
              renderHeader();
              if (!isEditorTranslationFocused()) renderEditorCol();
              renderDictCol();
              renderStatusCapsule();
              if (cardEl) {
                const curSlot = cardEl.querySelector(".lmc-img-current-slot");
                if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
              }
              if (activeTab === "sentences") renderSentencesPanel();
              reconcileInFlightCardPages(mySeq, openFlowKey);
              return;
            }
            if (res && res.pendingInitialOp) {
              const placeholder = {
                id: res.pendingInitialOp.senseId || null,
                term: state.text,
                context_hash: "",
                lang_id: state.lang_id,
                ai: null,
                translation: state.legacyTranslation || "",
                context_sentence: state.sentence || "",
                image: state.image || "",
                image_url: state.image_url || null,
                owner: "child",
                owner_term: state.text,
                loading: true,
                error: ""
              };
              pages = [placeholder];
              activePageIdx = 0;
              syncActivePageToState();
              renderDictCol();
              renderSentencesPanel();
              attachCardOp(mySeq, placeholder, res.pendingInitialOp);
              return;
            }
            if (res && res.error) {
              pages = [{
                id: null,
                term: state.text,
                context_hash: "",
                lang_id: state.lang_id,
                ai: null,
                translation: state.legacyTranslation || "",
                context_sentence: state.sentence || "",
                image: state.image || "",
                image_url: state.image_url || null,
                owner: "child",
                owner_term: state.text,
                loading: false,
                error: res.error
              }];
              activePageIdx = 0;
              aiLoading = false;
              syncActivePageToState();
              renderHeader();
              if (!isEditorTranslationFocused()) renderEditorCol();
              renderDictCol();
              renderSentencesPanel();
              renderStatusCapsule();
              return;
            }
            const realStatus = Number(d.status || 0);
            const pData = state.parent_data;
            const hasParentLegacy = Boolean(pData && (cleanZws(pData.translation) || cleanZws(pData.image)));
            if (hasParentLegacy) {
              const vPages = [
                buildVirtualLegacyPage("parent", pData.text, state.lang_id, state.sentence, pData.translation, pData.image, pData.image_url)
              ];
              if (realStatus > 0 && (cleanZws(state.legacyTranslation) || cleanZws(state.image))) {
                vPages.push(
                  buildVirtualLegacyPage("child", state.text, state.lang_id, state.sentence, state.legacyTranslation, state.image, state.image_url)
                );
              }
              pages = vPages;
              activePageIdx = 0;
              aiLoading = false;
              syncActivePageToState();
              renderNavTabs(false);
              renderHeader();
              if (!isEditorTranslationFocused()) renderEditorCol();
              renderDictCol();
              renderStatusCapsule();
              if (cardEl) {
                const curSlot = cardEl.querySelector(".lmc-img-current-slot");
                if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
              }
              if (activeTab === "sentences") renderSentencesPanel();
              return;
            }
            if (realStatus > 0 && cleanZws(state.legacyTranslation)) {
              pages = [
                buildVirtualLegacyPage("child", state.text, state.lang_id, state.sentence, state.legacyTranslation, state.image, state.image_url)
              ];
              activePageIdx = 0;
              aiLoading = false;
              syncActivePageToState();
              renderNavTabs(false);
              renderHeader();
              if (!isEditorTranslationFocused()) renderEditorCol();
              renderDictCol();
              renderStatusCapsule();
              if (cardEl) {
                const curSlot = cardEl.querySelector(".lmc-img-current-slot");
                if (curSlot) curSlot.innerHTML = renderCurrentImageSlotHtml();
              }
              if (activeTab === "sentences") renderSentencesPanel();
              return;
            }
            const placeholder = {
              id: null,
              term: state.text,
              context_hash: "",
              lang_id: state.lang_id,
              ai: null,
              translation: state.legacyTranslation || "",
              context_sentence: state.sentence || "",
              image: state.image || "",
              image_url: state.image_url || null,
              owner: "child",
              owner_term: state.text,
              loading: true,
              error: ""
            };
            pages = [placeholder];
            activePageIdx = 0;
            syncActivePageToState();
            renderDictCol();
            renderSentencesPanel();
            const initOp = runSharedSenseCreateAndRegen({
              term: state.text,
              sentence: state.sentence,
              langId: state.lang_id,
              langName: state.language_name,
              userTranslation: placeholder.translation,
              image: placeholder.image,
              owner: "child",
              flowKey: openFlowKey
            });
            attachCardOp(mySeq, placeholder, initOp);
          });
        }
      });

      // Preload sentences count
      fetch("/read/term_sentences_json?lang_id=" + encodeURIComponent(String(state.lang_id)) + "&text=" + encodeURIComponent(state.text), { credentials: "same-origin" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!isOpen || mySeq !== reqSeq || !d) return;
          sentencesData = Array.isArray(d.sentences) ? d.sentences : [];
          sentencesCount = sentencesData.length;
          renderNavTabs();
          if (cardEl && !isSplitMode() && sentencesCount > 0) {
            const moreBtns = cardEl.querySelectorAll(".lmc-inline-ex-more");
            const moreTxt = "All sentences (" + sentencesCount + ") ›";
            for (let mb = 0; mb < moreBtns.length; mb++) {
              moreBtns[mb].textContent = moreTxt;
            }
          }
          if (activeTab === "sentences") renderSentencesPanel();
        })
        .catch(function () {});
    }

    function openAiSettings() {
      ensureCardDom();
      if (isOpen && !standaloneSettingsMode) {
        setAiSettingsOpen(true);
        return;
      }
      if (isOpen && standaloneSettingsMode) return;
      standaloneSettingsMode = true;
      isOpen = true;
      state = null;
      applySavedFsWidth();
      playback.pause();
      syncCardFullscreenMount(backdropEl);
      syncCardFullscreenMount(cardEl);
      clearFsKeyboardViewport();
      cardEl.style.transition = "";
      cardEl.style.transform = "";
      cardEl.classList.add("is-standalone-settings");
      backdropEl.style.transition = "";
      backdropEl.style.opacity = "";
      backdropEl.style.display = "block";
      cardEl.style.display = "flex";
      cardEl.classList.remove("is-closing");
      updateFsSplitMode(true);
      void cardEl.offsetWidth;
      cardEl.classList.add("is-open");
      document.body.classList.add("lute-mob-card-open");
      setPopoverOpen(false);
      setDeleteBarOpen(false);
      setPromptEditorOpen(false);
      setAiSettingsOpen(true);
    }

    function close(opts) {
      const o = opts || {};
      if (!isOpen) return;
      isOpen = false;
      const wasStandalone = standaloneSettingsMode;
      standaloneSettingsMode = false;
      undoSenseData = null;
      pendingSenseCreate = null;
      pendingParentHydration = null;
      pendingStubRestore = null;
      parentHydrationSeq += 1;
      openedAsUnknown = false;
      preLinkSnapshot = null;
      if (undoTimer) { clearTimeout(undoTimer); undoTimer = null; }
      if (sensePillPulseTimer) { clearTimeout(sensePillPulseTimer); sensePillPulseTimer = null; }
      clearNonTermSenseFeedback();
      resetMagneticEdge(cardEl ? cardEl.querySelector(".lmc-mag-edge") : null);
      if (!wasStandalone) stopAudio();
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
      if (parentBackStack.length > 0) {
        parentBackStack = [];
        if (window.LuteMobileBackNav) {
          window.LuteMobileBackNav.popManual("mobile-card-parent-1");
        }
      }
      if (backPushed && window.LuteMobileBackNav) {
        backPushed = false;
        window.LuteMobileBackNav.popManual("mobile-term-card");
      }
      clearFsKeyboardViewport();
      document.body.classList.remove("lute-mob-card-open");
      if (cardEl) {
        cardEl.classList.remove("is-open", "is-standalone-settings", "has-subview-open", "has-prompt-subview-open");
        cardEl.style.transition = "";
        cardEl.style.transform = "";
        cardEl.style.display = "none";
        const pill = cardEl.querySelector(".lmc-sense-pill");
        if (pill) {
          pill.classList.add("is-hidden");
          pill.classList.remove("is-pulsing");
          pill.textContent = "";
        }
        if (cardEl.parentNode !== document.body) document.body.appendChild(cardEl);
      }
      if (backdropEl) {
        backdropEl.style.transition = "";
        backdropEl.style.opacity = "";
        backdropEl.style.display = "none";
        if (backdropEl.parentNode !== document.body) document.body.appendChild(backdropEl);
      }
      if (o.resume !== false) {
        playback.resume();
      }
      clearSelectionBorder();
      const cbClose = openCallbacks && openCallbacks.onClose;
      openCallbacks = null;
      if (cbClose) {
        try { cbClose(o.reason || "close"); } catch (e) {}
      }
    }

    function preloadCurrentLang() {
      if (isOpen && state && state.language_name) {
        preloadAutoplaySetting(state.language_name);
      }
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
      openAiSettings: openAiSettings,
      close: close,
      syncMount: syncMount,
      preloadCurrentLang: preloadCurrentLang
    };
  })();

  // =========================================================================
  // UNIFIED QUICK TOOLTIP (PC Hover preserved + Mobile Interactive Maqueta v4)
  // =========================================================================
  window.LuteQuickTooltip = (function () {
    const tipEl = document.getElementById("lute-quick-tooltip");
    const OPEN_GHOST_GUARD_MS = 320;
    let isOpen = false;
    let mode = null; // 'hover' | 'touch' | null
    let activeKey = null;
    let activeEl = null;
    let openedAt = 0;
    let openTapCoords = null;
    let hasFreshPointerDown = false;
    let hoverTimer = null;

    function nowMs() {
      return (typeof performance !== "undefined" && typeof performance.now === "function")
        ? performance.now()
        : Date.now();
    }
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
    let showingParent = false;
    let showingParentIdx = 0;
    let activeSentence = "";

    function getTipEffectiveParents(termObj, aiObj) {
      if (!termObj) return [];
      if (Array.isArray(termObj.parents) && termObj.parents.length > 0) {
        return termObj.parents.slice();
      }
      const lemma = aiObj ? cleanZws(aiObj.lemma || "") : "";
      if (lemma && lemma.toLowerCase() !== cleanZws(termObj.text).toLowerCase()) {
        return [lemma];
      }
      return [];
    }

    function getTipEffectiveIpa(termObj, aiObj) {
      if (!termObj || !isShortForIpa(termObj.text)) return "";
      return cleanZws((aiObj && aiObj.ipa) || (termObj && termObj.romanization) || "");
    }

    function syncLqtTitleOverflow() {
      if (!tipEl) return;
      const wrap = tipEl.querySelector(".lqt-title-wrap");
      const scroller = tipEl.querySelector(".lqt-title-scroll");
      if (!wrap || !scroller) return;
      const hasOverflow = scroller.scrollWidth > scroller.clientWidth + 2;
      const atEnd = scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 2;
      wrap.classList.toggle("has-fade-right", hasOverflow && !atEnd);
    }
    let pendingPosTag = "";
    let swipeUndoEl = null;
    let swipeUndoTimer = null;
    let pendingSwipeCreate = null;
    let dragScrimEl = null;
    let dragScrimTimer = null;
    let pillPulseTimer = null;

    function ensureDragScrim() {
      if (!dragScrimEl) {
        dragScrimEl = document.createElement("div");
        dragScrimEl.id = "lute-lqt-drag-scrim";
        dragScrimEl.className = "lqt-drag-scrim";
        dragScrimEl.style.display = "none";
        dragScrimEl.setAttribute("aria-hidden", "true");
        document.body.appendChild(dragScrimEl);
      }
      syncFullscreenMount(dragScrimEl);
      return dragScrimEl;
    }

    function hideDragScrim(fade) {
      if (dragScrimTimer) { clearTimeout(dragScrimTimer); dragScrimTimer = null; }
      if (!dragScrimEl) return;
      if (fade) {
        dragScrimEl.style.transition = "opacity 160ms ease";
        dragScrimEl.style.opacity = "0";
        dragScrimTimer = setTimeout(function () {
          dragScrimTimer = null;
          if (dragScrimEl) {
            dragScrimEl.style.display = "none";
            dragScrimEl.style.transition = "";
            if (dragScrimEl.parentNode !== document.body) document.body.appendChild(dragScrimEl);
          }
        }, 170);
      } else {
        dragScrimEl.style.transition = "";
        dragScrimEl.style.opacity = "0";
        dragScrimEl.style.display = "none";
        if (dragScrimEl.parentNode !== document.body) document.body.appendChild(dragScrimEl);
      }
    }

    function syncHeaderSensePill(shouldPulse) {
      if (!tipEl) return;
      const pill = tipEl.querySelector(".lqt-sense-pill");
      if (!pill) return;
      const total = Array.isArray(pages) ? pages.length : 0;
      if (total <= 1) {
        pill.style.display = "none";
        return;
      }
      const safeIdx = Math.max(0, Math.min(total - 1, activePageIdx));
      pill.style.display = "";
      pill.textContent = (safeIdx + 1) + "/" + total;
      pill.setAttribute("aria-label", "Sense " + (safeIdx + 1) + " of " + total + ". Tap for next.");
      if (shouldPulse) {
        if (pillPulseTimer) { clearTimeout(pillPulseTimer); pillPulseTimer = null; }
        pill.classList.remove("is-pulsing");
        void pill.offsetWidth;
        pill.classList.add("is-pulsing");
        pillPulseTimer = setTimeout(function () {
          pillPulseTimer = null;
          pill.classList.remove("is-pulsing");
        }, 240);
      }
    }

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
          '<button type="button" class="lqt-undo-btn">Undo</button>' +
          '<span class="lute-toast-progress" aria-hidden="true"></span>';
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
      swipeUndoEl.style.setProperty("--toast-duration", "4000ms");
      swipeUndoEl.classList.remove("is-visible");
      swipeUndoEl.style.display = "inline-flex";
      void swipeUndoEl.offsetWidth;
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

    function persistActiveSensePref() {
      if (!currentTerm || !currentTerm.text) return;
      const p = getActivePage();
      if (p && p.id) saveTermSensePref(currentTerm.text, currentTerm.lang_id, p.id);
    }

    function goToPage(idx) {
      if (!Array.isArray(pages) || pages.length === 0) return;
      const clamped = Math.max(0, Math.min(pages.length - 1, Number(idx) || 0));
      if (clamped === activePageIdx) return;
      haptic(8);
      activePageIdx = clamped;
      persistActiveSensePref();
      showingIpa = false;
      showingParent = false;
      showingParentIdx = 0;
      const p = getActivePage();
      currentAi = p ? p.ai : null;
      aiLoading = Boolean(p && p.loading);

      // Update mini tooltip carousel smoothly in-place without rebuilding DOM
      const swipeVp = tipEl ? tipEl.querySelector(".lqt-swipe-viewport") : null;
      const track = swipeVp ? swipeVp.querySelector(".lqt-swipe-track") : null;
      const slides = track ? track.querySelectorAll(".lqt-sense-slide") : null;
      if (tipEl && swipeVp && track && slides && slides.length === pages.length) {
        track.style.transition = "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)";
        track.style.transform = "translate3d(" + slideOffsetCss(activePageIdx) + ", 0, 0)";
        syncSwipeViewportHeight(swipeVp, activePageIdx, true);
        syncHeaderSensePill(true);

        const termBtn = tipEl.querySelector(".lqt-term-toggle");
        if (termBtn && currentTerm) {
          const termText = cleanZws(currentTerm.text);
          const effParents = getTipEffectiveParents(currentTerm, currentAi);
          termBtn.textContent = termText;
          termBtn.classList.remove("is-showing-ipa", "is-showing-parent");
          termBtn.classList.toggle("has-parent", effParents.length > 0);
          const sc = tipEl.querySelector(".lqt-title-scroll");
          if (sc) sc.scrollLeft = 0;
          syncLqtTitleOverflow();
        }
        const actionsEl = tipEl.querySelector(".lqt-header-actions");
        if (actionsEl && currentTerm) {
          const effIpa = getTipEffectiveIpa(currentTerm, currentAi);
          let ipaBtn = actionsEl.querySelector(".lqt-ipa-btn");
          if (effIpa) {
            if (!ipaBtn) {
              ipaBtn = document.createElement("button");
              ipaBtn.type = "button";
              ipaBtn.className = "lqt-ipa-btn";
              ipaBtn.setAttribute("data-lqt-action", "toggle-ipa");
              ipaBtn.setAttribute("aria-label", "Toggle IPA pronunciation");
              ipaBtn.textContent = "IPA";
              const audioBtn = actionsEl.querySelector(".lqt-audio-btn");
              actionsEl.insertBefore(ipaBtn, audioBtn || null);
            }
            ipaBtn.classList.remove("is-active");
          } else if (ipaBtn) {
            ipaBtn.remove();
          }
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
      const termText = currentTerm.text;
      const sentText = activeSentence || "";
      const langId = currentTerm.lang_id;
      const langName = currentTerm.language_name;
      const placeholder = {
        id: null,
        term: termText,
        context_hash: "",
        lang_id: langId,
        ai: null,
        translation: "",
        context_sentence: sentText,
        image: "",
        image_url: null,
        owner: "child",
        owner_term: termText,
        loading: true,
        error: ""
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
          if (placeholder.id) {
            deleteTermSenseApi(placeholder.id);
            if (currentTerm && currentTerm.id) invalidateTermCaches(currentTerm.id, langId, termText);
          } else if (createToken.createdSense && createToken.createdSense.id) {
            deleteTermSenseApi(createToken.createdSense.id);
            if (currentTerm && currentTerm.id) invalidateTermCaches(currentTerm.id, langId, termText);
          }
          if (isOpen && mode === "touch" && myReq === activeRequestId) {
            activePageIdx = Math.max(0, Math.min(prevIdx, pages.length - 1));
            const p = getActivePage();
            currentAi = p ? p.ai : null;
            aiLoading = Boolean(p && p.loading);
            renderInteractive(false);
          }
          const fbIdx = Math.max(0, Math.min(prevIdx, pages.length - 1));
          const fbPage = pages[fbIdx];
          if (fbPage && fbPage.id) {
            saveTermSensePref(termText, langId, fbPage.id);
          }
        });
      }

      // Step 1: Ensure any prior unpersisted legacy pages are saved first (preserves ID order),
      // then persist & regenerate via the shared coordinator (never dropped on expandToCard/hide).
      const beforeCreate = persistUnpersistedPriorPages(pages, placeholder, sentText, langName);
      const op = runSharedSenseCreateAndRegen({
        term: termText,
        sentence: sentText,
        langId: langId,
        langName: langName,
        image: "",
        owner: "child",
        beforeCreatePromise: beforeCreate,
        createToken: createToken
      });
      attachTooltipOp(myReq, placeholder, op, function (pageObj) {
        createToken.createdSense = pageObj;
        if (isOpen && mode === "touch" && myReq === activeRequestId && pages[activePageIdx] === pageObj && pageObj.id) {
          saveTermSensePref(termText, langId, pageObj.id);
        }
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
      if (lightboxEl && lightboxOpen) syncCardFullscreenMount(lightboxEl);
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

    function getVisibleVideoBottom(vh) {
      if (!document.body.classList.contains("has-media-book")) return 0;
      if (document.body.classList.contains("media-podcast-mode")) return 0;
      const candidates = [
        document.getElementById("media-player-viewport"),
        document.getElementById("media-player-box"),
        document.getElementById("media-sync-dock")
      ];
      for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (!el) continue;
        let cs = null;
        try { cs = window.getComputedStyle(el); } catch (e) {}
        if (cs && (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0)) continue;
        const r = el.getBoundingClientRect();
        if (r && r.height > 40 && r.bottom > 0 && r.top < vh * 0.75) {
          return Math.ceil(r.bottom);
        }
      }
      return 0;
    }

    function getSafeBounds(vh, pad) {
      let safeTop = pad;
      const viewportBottom = vh - 10;
      let dockTop = viewportBottom;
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
      const bottomDocks = [
        document.getElementById("media-mobile-dock"),
        document.getElementById("audio-player-container")
      ];
      for (let i = 0; i < bottomDocks.length; i++) {
        const d = bottomDocks[i];
        if (!d) continue;
        try {
          const cs = window.getComputedStyle(d);
          if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) continue;
          const dr = d.getBoundingClientRect();
          if (dr.height > 20 && dr.top > vh * 0.5 && dr.top < vh) {
            dockTop = Math.min(dockTop, Math.floor(dr.top) - 8);
          }
        } catch (e) {}
      }
      return {
        safeTop: safeTop,
        dockTop: dockTop,
        viewportBottom: viewportBottom,
        safeBottom: dockTop
      };
    }

    function positionNear(anchorEl) {
      if (!tipEl || !anchorEl) return;
      const rect = anchorEl.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) return;
      const vw = window.innerWidth || document.documentElement.clientWidth || 360;
      const vh = window.innerHeight || document.documentElement.clientHeight || 640;

      tipEl.style.visibility = "hidden";
      tipEl.style.display = (mode === "touch") ? "flex" : "block";
      tipEl.style.left = "0px";
      tipEl.style.top = "0px";

      const tipW = tipEl.offsetWidth || 320;
      const tipH = tipEl.offsetHeight || 200;
      const inFs = document.body.classList.contains("media-fullscreen-active");
      const pad = (mode === "touch") ? (inFs ? 10 : 16) : 12;

      let left = rect.left + (rect.width / 2) - (tipW / 2);
      left = Math.max(pad, Math.min(vw - tipW - pad, left));

      let placedAbove = true;
      let top = 0;
      if (mode === "touch") {
        const gap = 10;
        const belowTop = rect.bottom + gap;
        const aboveTop = rect.top - tipH - gap;
        if (!inFs) {
          const bounds = getSafeBounds(vh, pad);
          const videoBottom = getVisibleVideoBottom(vh);
          const minTop = videoBottom > 0 ? Math.max(bounds.safeTop, videoBottom + 8) : bounds.safeTop;
          const viewportBottom = bounds.viewportBottom;
          const maxTop = Math.max(minTop, viewportBottom - tipH);
          const desiredBelow = Math.max(belowTop, minTop);
          const wordCenterY = rect.top + (rect.height / 2);
          const isMidUpper = wordCenterY <= vh * 0.58;
          const fitsInViewportBelow = (desiredBelow + tipH <= viewportBottom);
          const roomBelow = viewportBottom - Math.max(rect.bottom + gap, minTop);
          const roomAbove = Math.min(rect.top - gap, viewportBottom) - minTop;

          if (fitsInViewportBelow) {
            top = desiredBelow;
            placedAbove = false;
          } else if (isMidUpper && roomBelow >= roomAbove) {
            top = Math.max(minTop, Math.min(maxTop, desiredBelow));
            placedAbove = false;
          } else if (aboveTop >= minTop && roomAbove > roomBelow) {
            top = aboveTop;
            placedAbove = true;
          } else if (roomAbove > roomBelow) {
            placedAbove = true;
            top = Math.max(bounds.safeTop, Math.min(maxTop, aboveTop));
          } else {
            placedAbove = false;
            top = Math.max(minTop, Math.min(maxTop, desiredBelow));
          }
          if (top < bounds.safeTop) {
            top = bounds.safeTop;
          }
        } else {
          if (belowTop + tipH <= vh - pad) {
            top = belowTop;
            placedAbove = false;
          } else {
            top = aboveTop;
            placedAbove = true;
          }
          top = Math.max(pad, Math.min(vh - tipH - pad, top));
        }
      } else {
        top = rect.top - tipH - 10;
        if (top < pad) {
          top = rect.bottom + 10;
          placedAbove = false;
        }
        if (top + tipH > vh - pad) {
          top = Math.max(pad, vh - tipH - pad);
        }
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
      if (!o.keepScrim) hideDragScrim(false);
      if (pillPulseTimer) { clearTimeout(pillPulseTimer); pillPulseTimer = null; }
      pendingSwipeCreate = null;
      if (!o.keepAudio) stopAudio();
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
      showingParent = false;
      showingParentIdx = 0;
      pendingPosTag = "";
      openedAt = 0;
      openTapCoords = null;
      hasFreshPointerDown = false;

      if (wasTouch && backPushed && window.LuteMobileBackNav) {
        backPushed = false;
        window.LuteMobileBackNav.popManual("mobile-quick-tooltip");
      } else if (!wasTouch) {
        backPushed = false;
      }

      if (tipEl) {
        tipEl.style.display = "none";
        tipEl.style.transition = "";
        tipEl.style.transform = "";
        tipEl.style.opacity = "";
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
      openedAt = nowMs();
      openTapCoords = null;
      hasFreshPointerDown = false;
      positionNear(anchorEl);
    }

    function renderInteractive(animate) {
      if (!tipEl || !currentTerm) return;
      const t = currentTerm;
      const page = getActivePage();
      const ai = page ? page.ai : currentAi;
      const pageLoading = page ? Boolean(page.loading) : Boolean(aiLoading);
      const termText = cleanZws(t.text);
      const effParents = getTipEffectiveParents(t, ai);
      const effIpa = getTipEffectiveIpa(t, ai);
      const savedTrans = page ? cleanZws(page.translation) : cleanZws(t.translation);
      const aiTranslations = (ai && Array.isArray(ai.translations)) ? ai.translations.slice(0, 3) : [];
      const briefDef = (ai && ai.contextual_meaning) ? cleanZws(ai.contextual_meaning) : "";
      const inheritedTags = (t.parent_data && Array.isArray(t.parent_data.tags)) ? t.parent_data.tags : [];
      const tags = Array.isArray(t.tags) ? t.tags.slice() : [];
      if (pendingPosTag && !hasTagCI(tags, pendingPosTag) && !hasTagCI(inheritedTags, pendingPosTag)) {
        tags.push(pendingPosTag);
      }

      let displayTitle = termText;
      let titleCls = "lqt-term-toggle";
      if (showingIpa && effIpa) {
        displayTitle = effIpa;
        titleCls += " is-showing-ipa";
      } else if (showingParent && effParents.length > 0) {
        displayTitle = effParents[showingParentIdx % effParents.length];
        titleCls += " is-showing-parent has-parent";
      } else if (effParents.length > 0) {
        titleCls += " has-parent";
      }

      let html = "";
      // Top Grab Handle (window & Fullscreen)
      html += '<div class="lqt-grab-handle" aria-hidden="true"><span class="lqt-grab-pill"></span></div>';

      // Header
      html += '<div class="lqt-header">';
      html += '  <div class="lqt-title-wrap"><div class="lqt-title-scroll">';
      html += '    <button type="button" class="' + titleCls + '" data-lqt-action="toggle-parent">' + escapeHtml(displayTitle) + "</button>";
      html += "  </div></div>";
      html += '  <div class="lqt-header-actions">';
      if (pages.length > 1) {
        const hdrSafeIdx = Math.max(0, Math.min(pages.length - 1, activePageIdx));
        html += '    <button type="button" class="lqt-sense-pill" data-lqt-action="next-page" aria-label="Sense ' + (hdrSafeIdx + 1) + ' of ' + pages.length + '. Tap for next.">' + (hdrSafeIdx + 1) + "/" + pages.length + "</button>";
      }
      if (effIpa) {
        html += '    <button type="button" class="lqt-ipa-btn' + (showingIpa ? " is-active" : "") + '" data-lqt-action="toggle-ipa" aria-label="Toggle IPA pronunciation">IPA</button>';
      }
      const audioPlayingCls = isAudioActivelyPlaying(showingParent && effParents.length > 0 ? effParents[showingParentIdx % effParents.length] : termText) ? " is-playing" : "";
      html += '    <button type="button" class="lqt-bare-btn lqt-audio-btn' + audioPlayingCls + '" data-lqt-action="audio" aria-label="Play audio">' + ICONS.speaker + "</button>";
      html += '    <button type="button" class="lqt-bare-btn lqt-close-btn" data-lqt-action="close" aria-label="Close">' + ICONS.close + "</button>";
      html += "  </div>";
      html += "</div>";

      let tagsInlineHtml = "";
      for (let it = 0; it < inheritedTags.length; it++) {
        tagsInlineHtml += '<span class="lqt-tag-pill is-inherited">↳ ' + escapeHtml(inheritedTags[it]) + "</span>";
      }
      for (let j = 0; j < tags.length; j++) {
        if (hasTagCI(inheritedTags, tags[j])) continue;
        tagsInlineHtml += '<span class="lqt-tag-pill">' + escapeHtml(tags[j]) + "</span>";
      }

      // Swipeable Body (multi-sense side-by-side carousel: translation + tags + definition)
      const slideList = (Array.isArray(pages) && pages.length > 0)
        ? pages
        : [{ ai: ai, translation: savedTrans, loading: pageLoading, error: "" }];
      const safeIdx = Math.max(0, Math.min(slideList.length - 1, activePageIdx));

      html += '<div class="lqt-swipe-viewport">';
      html += renderMagneticEdgeHtml("lqt-mag-edge");
      html += '<div class="lqt-body lqt-swipe-track" style="transform: translate3d(' + slideOffsetCss(safeIdx) + ', 0, 0);">';
      for (let pi = 0; pi < slideList.length; pi++) {
        const sp = slideList[pi] || {};
        const spAi = sp.ai || null;
        const spLoading = Boolean(sp.loading);
        const spError = cleanZws(sp.error || "");
        const spTrans = cleanZws(sp.translation);
        const spAiTrans = (spAi && Array.isArray(spAi.translations)) ? spAi.translations.slice(0, 3) : [];
        const spBriefDef = (spAi && spAi.contextual_meaning) ? cleanZws(spAi.contextual_meaning) : "";
        const spImgUrl = sp.image_url || (pages.length === 0 ? t.image_url : null);
        const spInherited = sp.owner === "parent";
        const spOrigin = spInherited ? cleanZws(sp.owner_term || (t.parent_data && t.parent_data.text) || "") : "";
        const parentBadgeHtml = (spInherited && spOrigin)
          ? ('<span class="lqt-parent-origin-badge">↳ ' + escapeHtml(spOrigin) + "</span>")
          : "";
        const metaBadgesHtml = parentBadgeHtml + tagsInlineHtml;

        html += '  <div class="lqt-sense-slide">';
        if (spTrans) {
          const isMultilineTrans = spTrans.indexOf("\n") !== -1 || spTrans.length > 42;
          if (isMultilineTrans) {
            if (metaBadgesHtml) {
              html += '    <div class="lqt-meta-row">' + metaBadgesHtml + "</div>";
            }
            html += '    <div class="lqt-translation is-multiline">' + escapeHtml(spTrans) + "</div>";
          } else {
            html += '    <div class="lqt-trans-row">';
            html += '      <div class="lqt-translation">' + escapeHtml(spTrans) + "</div>";
            if (metaBadgesHtml) html += metaBadgesHtml;
            html += "    </div>";
          }
        } else if (spAiTrans.length > 0 && !spLoading) {
          html += '    <div class="lqt-suggest-line">';
          for (let i = 0; i < spAiTrans.length; i++) {
            const sug = cleanZws(spAiTrans[i]);
            if (!sug) continue;
            html += '      <button type="button" class="lqt-toggle-chip" data-lqt-action="add-trans" data-trans="' + escapeHtml(sug) + '" aria-label="Save translation">';
            html += '        <span>' + escapeHtml(sug) + '</span><span class="lqt-tc-badge">+</span>';
            html += "      </button>";
          }
          if (metaBadgesHtml) html += metaBadgesHtml;
          html += "    </div>";
        } else if (spLoading) {
          html += '    <div class="lqt-shimmer lqt-shimmer-line"></div>';
        } else if (metaBadgesHtml) {
          html += '    <div class="lqt-trans-row">' + metaBadgesHtml + "</div>";
        }

        // Brief definition + Thumbnail (or clear Error + Retry / on-demand Generate AI state)
        if (!spLoading && !spBriefDef && spAiTrans.length === 0 && spError) {
          html += '    <div class="lqt-def-row">';
          html += '      <div class="lqt-def-col">';
          html += '        <div class="lqt-error-box">';
          html += '          <span class="lqt-error-msg">' + escapeHtml(spError) + "</span>";
          html += '          <button type="button" class="lqt-retry-btn" data-lqt-action="retry-ai">' + ICONS.refresh + "<span>Retry</span></button>";
          html += "        </div>";
          html += "      </div>";
          if (spImgUrl) {
            html += '      <img class="lqt-thumb" src="' + escapeHtml(spImgUrl) + '" data-lqt-action="zoom-image" data-img-url="' + escapeHtml(spImgUrl) + '" alt="Term image">';
          }
          html += "    </div>";
        } else if (!spLoading && !spAi && !spError) {
          html += '    <div class="lqt-def-row">';
          html += '      <div class="lqt-def-col">';
          html += '        <button type="button" class="lqt-gen-ai-btn" data-lqt-action="retry-ai">Generate AI</button>';
          html += "      </div>";
          if (spImgUrl) {
            html += '      <img class="lqt-thumb" src="' + escapeHtml(spImgUrl) + '" data-lqt-action="zoom-image" data-img-url="' + escapeHtml(spImgUrl) + '" alt="Term image">';
          }
          html += "    </div>";
        } else if (spBriefDef || spImgUrl || spLoading) {
          html += '    <div class="lqt-def-row">';
          html += '      <div class="lqt-def-col">';
          if (spBriefDef && !spLoading) {
            html += '        <div class="lqt-definition">' + escapeHtml(spBriefDef) + "</div>";
          } else if (spLoading) {
            html += '        <div class="lqt-shimmer lqt-shimmer-def"></div>';
            html += '        <div class="lqt-shimmer lqt-shimmer-def short"></div>';
          }
          html += "      </div>";
          if (spImgUrl) {
            html += '      <img class="lqt-thumb" src="' + escapeHtml(spImgUrl) + '" data-lqt-action="zoom-image" data-img-url="' + escapeHtml(spImgUrl) + '" alt="Term image">';
          }
          html += "    </div>";
        }
        html += "  </div>";
      }
      html += "</div>";
      html += "</div>";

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
          tipEl.style.display = "flex";
        }
        syncSwipeViewportHeight(swipeVp, safeIdx, false);
      }

      if (activeEl && activeEl.isConnected) positionNear(activeEl);
      const titleScroller = tipEl.querySelector(".lqt-title-scroll");
      if (titleScroller) {
        titleScroller.addEventListener("scroll", syncLqtTitleOverflow, { passive: true });
      }
      syncLqtTitleOverflow();
      requestAnimationFrame(syncLqtTitleOverflow);
      if (animate) {
        tipEl.classList.remove("lqt-snap-in");
        void tipEl.offsetWidth;
        tipEl.classList.add("lqt-snap-in");
      }
    }

    function attachTooltipOp(myReq, pageObj, op, onCreated) {
      if (!pageObj || !op) return;
      pageObj._flightOpId = op.opId;
      subscribeSenseOp(op, function (phase, settledOp) {
        if (myReq !== activeRequestId || !isOpen || mode !== "touch") return;
        if (pages.indexOf(pageObj) === -1) return;
        if (phase === "created") {
          if (settledOp.sense && settledOp.sense.id) {
            pageObj.id = settledOp.sense.id;
            pageObj.context_hash = settledOp.sense.context_hash;
            pageObj.context_sentence = settledOp.sense.context_sentence;
            pageObj.isVirtual = false;
            pageObj.legacySeeded = false;
          }
          if (typeof onCreated === "function") {
            onCreated(pageObj, settledOp);
          }
          return;
        }
        pageObj.loading = false;
        delete pageObj._flightOpId;
        aiLoading = pages.some(function (p) { return p && p.loading; });
        if (settledOp.status === "resolved" && settledOp.sense) {
          pageObj.id = settledOp.sense.id || pageObj.id;
          pageObj.ai = settledOp.sense.ai;
          pageObj.context_hash = settledOp.sense.context_hash;
          pageObj.context_sentence = settledOp.sense.context_sentence;
          pageObj.isVirtual = false;
          pageObj.legacySeeded = false;
          pageObj.error = "";
          if (pages[activePageIdx] === pageObj) {
            currentAi = pageObj.ai || null;
            const pTags = (currentTerm && currentTerm.parent_data && Array.isArray(currentTerm.parent_data.tags)) ? currentTerm.parent_data.tags : [];
            if (currentAi && currentAi.part_of_speech && currentTerm && !hasTagCI(currentTerm.tags, currentAi.part_of_speech) && !hasTagCI(pTags, currentAi.part_of_speech)) {
              pendingPosTag = String(currentAi.part_of_speech).trim().slice(0, 20);
            }
          }
        } else if (settledOp.status === "error") {
          if (settledOp.sense && settledOp.sense.id) {
            pageObj.id = settledOp.sense.id;
          }
          pageObj.error = settledOp.error || "Couldn't load AI definition";
          if (pages[activePageIdx] === pageObj) currentAi = null;
        }
        renderInteractive(false);
      });
    }

    function loadInteractiveSenses(myReq, cleanText, sentence, lid, lname, termSnapshot) {
      const tSnap = termSnapshot || currentTerm || {};
      const parentData = tSnap.parent_data || null;
      const senseOpts = {
        parentTerm: (parentData && parentData.text) || "",
        childLegacyImage: tSnap.image || "",
        parentLegacyImage: (parentData && parentData.image) || ""
      };
      const flowKey = senseFlightKey(lid, cleanText, sentence);
      fetchTermSensesCoordinated(cleanText, sentence, lid, senseOpts).then(function (res) {
        if (myReq !== activeRequestId || !isOpen || mode !== "touch") return;
        if (res && Array.isArray(res.senses) && res.senses.length > 0) {
          pages = res.senses;
          activePageIdx = res.match_index >= 0 ? res.match_index : 0;
          applyLegacyFallbackToPages(
            pages,
            currentTerm ? currentTerm.translation : "",
            (currentTerm && currentTerm.parent_data) ? currentTerm.parent_data.translation : ""
          );
          sensesLoaded = true;
          aiLoading = pages.some(function (p) { return p && p.loading; });
          const activeP = getActivePage();
          currentAi = activeP ? activeP.ai : null;
          const pTags = (currentTerm && currentTerm.parent_data && Array.isArray(currentTerm.parent_data.tags)) ? currentTerm.parent_data.tags : [];
          if (
            currentAi &&
            currentAi.part_of_speech &&
            currentTerm &&
            !hasTagCI(currentTerm.tags, currentAi.part_of_speech) &&
            !hasTagCI(pTags, currentAi.part_of_speech)
          ) {
            pendingPosTag = String(currentAi.part_of_speech).trim().slice(0, 20);
          }
          renderInteractive(false);
          for (let i = 0; i < pages.length; i++) {
            const p = pages[i];
            if (p && p._flightOpId) {
              const op = getSenseOp(p._flightOpId, p.id, "");
              if (op) attachTooltipOp(myReq, p, op);
            }
          }
          return;
        }
        const childTrans = cleanZws(currentTerm ? currentTerm.translation : (tSnap.translation || ""));
        const childImg = cleanZws(tSnap.image || (currentTerm && currentTerm.image) || "");
        const childImgUrl = tSnap.image_url || (currentTerm && currentTerm.image_url) || (childImg && lid > 0 ? ("/userimages/" + lid + "/" + childImg) : null);
        const termStatus = Number(tSnap.status != null ? tSnap.status : (currentTerm && currentTerm.status != null ? currentTerm.status : 0));
        if (res && res.pendingInitialOp) {
          const placeholder = {
            id: res.pendingInitialOp.senseId || null,
            term: cleanText,
            context_hash: "",
            lang_id: lid,
            ai: null,
            translation: childTrans,
            context_sentence: sentence,
            image: childImg,
            image_url: childImgUrl,
            owner: "child",
            owner_term: cleanText,
            loading: true,
            error: ""
          };
          pages = [placeholder];
          activePageIdx = 0;
          sensesLoaded = true;
          aiLoading = true;
          renderInteractive(false);
          attachTooltipOp(myReq, placeholder, res.pendingInitialOp);
          return;
        }
        if (res && res.error) {
          aiLoading = false;
          pages = [{
            id: null,
            term: cleanText,
            context_hash: "",
            lang_id: lid,
            ai: null,
            translation: childTrans,
            context_sentence: sentence,
            image: childImg,
            image_url: childImgUrl,
            owner: "child",
            owner_term: cleanText,
            loading: false,
            error: res.error
          }];
          activePageIdx = 0;
          sensesLoaded = true;
          currentAi = null;
          renderInteractive(false);
          return;
        }
        const hasParentLegacy = Boolean(parentData && (cleanZws(parentData.translation) || cleanZws(parentData.image)));
        if (hasParentLegacy) {
          const vPages = [
            buildVirtualLegacyPage("parent", parentData.text, lid, sentence, parentData.translation, parentData.image, parentData.image_url)
          ];
          if (termStatus > 0 && (childTrans || childImg)) {
            vPages.push(buildVirtualLegacyPage("child", cleanText, lid, sentence, childTrans, childImg, childImgUrl));
          }
          pages = vPages;
          activePageIdx = 0;
          sensesLoaded = true;
          aiLoading = false;
          currentAi = null;
          renderInteractive(false);
          return;
        }
        if (termStatus > 0 && childTrans) {
          pages = [buildVirtualLegacyPage("child", cleanText, lid, sentence, childTrans, childImg, childImgUrl)];
          activePageIdx = 0;
          sensesLoaded = true;
          aiLoading = false;
          currentAi = null;
          renderInteractive(false);
          return;
        }
        // No cached sense yet -> persist & regenerate via shared coordinator (survives expandToCard/hide)
        const placeholder = {
          id: null,
          term: cleanText,
          context_hash: "",
          lang_id: lid,
          ai: null,
          translation: childTrans,
          context_sentence: sentence,
          image: childImg,
          image_url: childImgUrl,
          owner: "child",
          owner_term: cleanText,
          loading: true,
          error: ""
        };
        pages = [placeholder];
        activePageIdx = 0;
        sensesLoaded = true;
        aiLoading = true;
        renderInteractive(false);
        const initOp = runSharedSenseCreateAndRegen({
          term: cleanText,
          sentence: sentence,
          langId: lid,
          langName: lname,
          userTranslation: placeholder.translation,
          image: childImg,
          owner: "child",
          flowKey: flowKey
        });
        attachTooltipOp(myReq, placeholder, initOp);
      });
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
      openedAt = nowMs();
      hasFreshPointerDown = false;
      if (opts.tapCoords && typeof opts.tapCoords.x === "number" && typeof opts.tapCoords.y === "number") {
        openTapCoords = { x: opts.tapCoords.x, y: opts.tapCoords.y };
      } else if (activeEl && activeEl.getBoundingClientRect) {
        const ar = activeEl.getBoundingClientRect();
        openTapCoords = { x: ar.left + ar.width / 2, y: ar.top + ar.height / 2 };
      } else {
        openTapCoords = null;
      }
      showingIpa = false;
      showingParent = false;
      showingParentIdx = 0;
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
      if (getCachedAutoplay(lname)) {
        playTtsAudio(cleanText, lname, tipEl.querySelector(".lqt-audio-btn"));
      }

      // Fetch term_lookup_json first so parent_data is known before querying senses (avoids calling Gemini when parent has senses)
      fetchTermLookupJson({ termId: opts.termId, langId: lid, text: cleanText, force: !cachedTerm }).then(function (d) {
        if (myReq !== activeRequestId || !isOpen || mode !== "touch") return;
        if (d) {
          currentTerm = Object.assign({}, d);
          if (pages.length > 0) {
            applyLegacyFallbackToPages(
              pages,
              currentTerm.translation,
              currentTerm.parent_data ? currentTerm.parent_data.translation : ""
            );
          }
          const pTags = (currentTerm.parent_data && Array.isArray(currentTerm.parent_data.tags)) ? currentTerm.parent_data.tags : [];
          if (currentAi && currentAi.part_of_speech && !hasTagCI(currentTerm.tags, currentAi.part_of_speech) && !hasTagCI(pTags, currentAi.part_of_speech)) {
            pendingPosTag = String(currentAi.part_of_speech).trim().slice(0, 20);
          } else if (hasTagCI(currentTerm.tags, pendingPosTag) || hasTagCI(pTags, pendingPosTag)) {
            pendingPosTag = "";
          }
          renderInteractive(false);
        }
        loadInteractiveSenses(myReq, cleanText, activeSentence, lid, lname, currentTerm);
      });
    }

    function handleMobileWordTap(wordEl, tapCoords) {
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
        anchorKey: ord || wordEl.id || "",
        tapCoords: tapCoords || null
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

    function expandToCard(initialDrawer, opts) {
      if (!currentTerm) return;
      const o = opts || {};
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
        flightKey: senseFlightKey(currentTerm.lang_id, currentTerm.text, activeSentence),
        anchorEl: activeEl
      };
      // Keep video paused, selection border visible, and any playing audio alive when expanding
      hide({ resume: false, keepSelection: true, keepScrim: Boolean(o.keepScrim), keepAudio: true });
      window.LuteMobileTermCard.open(payload, {
        initialDrawer: initialDrawer || null,
        initialScrimOpacity: typeof o.scrimOpacity === "number" ? o.scrimOpacity : undefined,
        skipAutoplay: true
      });
      if (o.keepScrim) hideDragScrim(false);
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
      const markFreshDown = function (e) {
        e.stopPropagation();
        if (
          isOpen &&
          mode === "touch" &&
          (e.type === "touchstart" || e.pointerType === "touch" || (openedAt > 0 && (nowMs() - openedAt) >= 40))
        ) {
          hasFreshPointerDown = true;
        }
      };
      tipEl.addEventListener("mousedown", stop);
      tipEl.addEventListener("touchstart", markFreshDown, { passive: true });
      tipEl.addEventListener("wheel", stop, { passive: true });
      tipEl.addEventListener("pointerdown", markFreshDown);
      tipEl.addEventListener("pointerup", function (e) {
        e.stopPropagation();
        if (
          isOpen &&
          mode === "touch" &&
          openedAt > 0 &&
          (nowMs() - openedAt) < OPEN_GHOST_GUARD_MS &&
          e.target &&
          e.target.closest &&
          e.target.closest("[data-lqt-action]")
        ) {
          if (e.cancelable) e.preventDefault();
          return;
        }
      });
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
        const sinceOpen = openedAt > 0 ? (nowMs() - openedAt) : Infinity;
        if (sinceOpen < OPEN_GHOST_GUARD_MS) {
          if (e.cancelable) e.preventDefault();
          return;
        }
        if (
          sinceOpen < 600 &&
          !hasFreshPointerDown &&
          openTapCoords &&
          typeof e.clientX === "number" &&
          typeof e.clientY === "number" &&
          Math.hypot(e.clientX - openTapCoords.x, e.clientY - openTapCoords.y) <= 24
        ) {
          if (e.cancelable) e.preventDefault();
          return;
        }
        const btn = e.target && e.target.closest ? e.target.closest("[data-lqt-action]") : null;
        if (!btn) return;
        e.preventDefault();
        const action = btn.getAttribute("data-lqt-action");

        if (action === "toggle-parent") {
          if (!currentTerm) return;
          const activeP = getActivePage();
          const pageAi = activeP ? activeP.ai : currentAi;
          const effParents = getTipEffectiveParents(currentTerm, pageAi);
          if (showingIpa) {
            showingIpa = false;
            renderInteractive(false);
            return;
          }
          if (effParents.length === 0) return;
          if (!showingParent) {
            showingParent = true;
            showingParentIdx = 0;
          } else if (showingParentIdx + 1 < effParents.length) {
            showingParentIdx += 1;
          } else {
            showingParent = false;
            showingParentIdx = 0;
          }
          renderInteractive(false);
          return;
        }
        if (action === "toggle-ipa") {
          if (!currentTerm) return;
          const activeP = getActivePage();
          const pageAi = activeP ? activeP.ai : currentAi;
          const effIpa = getTipEffectiveIpa(currentTerm, pageAi);
          if (!effIpa) return;
          showingParent = false;
          showingParentIdx = 0;
          showingIpa = !showingIpa;
          renderInteractive(false);
          return;
        }
        if (action === "audio") {
          if (!currentTerm) return;
          const activeP = getActivePage();
          const pageAi = activeP ? activeP.ai : currentAi;
          const effParents = getTipEffectiveParents(currentTerm, pageAi);
          const spoken = (showingParent && effParents.length > 0)
            ? effParents[showingParentIdx % effParents.length]
            : currentTerm.text;
          playTtsAudio(spoken, currentTerm.language_name, btn);
          return;
        }
        if (action === "expand") { expandToCard(null); return; }
        if (action === "close") { hide({ resume: true }); return; }
        if (action === "open-tags") { expandToCard("tags"); return; }
        if (action === "go-page") { goToPage(parseInt(btn.getAttribute("data-page-idx"), 10)); return; }
        if (action === "next-page") {
          if (Array.isArray(pages) && pages.length > 1) {
            goToPage((activePageIdx + 1) % pages.length);
          }
          return;
        }
        if (action === "add-sense") { addNewSensePage(); return; }
        if (action === "retry-ai" && currentTerm) {
          haptic(8);
          const myReq = activeRequestId;
          const curPage = getActivePage();
          if (curPage && curPage.id) {
            const targetTerm = curPage.owner === "parent" ? cleanZws(curPage.owner_term || curPage.term || currentTerm.text) : cleanZws(currentTerm.text);
            const targetSent = activeSentence || curPage.context_sentence;
            const targetLid = curPage.lang_id || currentTerm.lang_id || getBookLangId();
            const targetLname = currentTerm.language_name || getBookLangName();
            curPage.loading = true;
            curPage.error = "";
            aiLoading = true;
            renderInteractive(false);
            const op = runSharedSenseRegen(curPage.id, targetTerm, targetSent, targetLid, targetLname, curPage.owner);
            attachTooltipOp(myReq, curPage, op);
            return;
          }
          if (curPage && !curPage.id) {
            const isParentSense = curPage.owner === "parent";
            const targetTerm = isParentSense
              ? cleanZws(curPage.owner_term || curPage.term || currentTerm.text)
              : cleanZws(currentTerm.text);
            const targetSent = activeSentence || curPage.context_sentence || "";
            const targetLid = curPage.lang_id || currentTerm.lang_id || getBookLangId();
            const targetLname = currentTerm.language_name || getBookLangName();
            curPage.loading = true;
            curPage.error = "";
            aiLoading = true;
            renderInteractive(false);
            const op = runSharedSenseCreateAndRegen({
              term: targetTerm,
              sentence: targetSent,
              langId: targetLid,
              langName: targetLname,
              userTranslation: cleanZws(curPage.translation || ""),
              image: cleanZws(curPage.image || ""),
              owner: curPage.owner,
              flowKey: isParentSense ? "" : senseFlightKey(targetLid, targetTerm, targetSent)
            });
            attachTooltipOp(myReq, curPage, op);
            return;
          }
          const newReq = ++fetchSeq;
          activeRequestId = newReq;
          aiLoading = true;
          currentAi = null;
          pages = [{
            id: null,
            term: cleanZws(currentTerm.text),
            context_hash: "",
            lang_id: currentTerm.lang_id || getBookLangId(),
            ai: null,
            translation: cleanZws(currentTerm.translation),
            context_sentence: activeSentence,
            loading: true,
            error: ""
          }];
          activePageIdx = 0;
          sensesLoaded = false;
          renderInteractive(false);
          loadInteractiveSenses(newReq, cleanZws(currentTerm.text), activeSentence, currentTerm.lang_id || getBookLangId(), currentTerm.language_name || getBookLangName());
          return;
        }
        if (action === "zoom-image") {
          const ap = getActivePage();
          const src = btn.getAttribute("data-img-url") || (ap && ap.image_url) || (currentTerm && currentTerm.image_url);
          if (src) openLightbox(src);
          return;
        }
        if (action === "add-trans" && currentTerm) {
          const trans = btn.getAttribute("data-trans") || "";
          if (!trans) return;
          btn.disabled = true;
          const activeP = getActivePage();
          const langName = currentTerm.language_name || getBookLangName();
          const priorPersist = persistUnpersistedPriorPages(pages, activeP, activeSentence, langName);
          if (activeP) {
            activeP.translation = trans;
            priorPersist.then(function () {
              if (activeP.id) {
                activeP.legacySeeded = false;
                return patchSenseTranslationApi(activeP.id, trans);
              }
              const activeOwnerTerm = activeP.owner === "parent"
                ? cleanZws(activeP.owner_term || activeP.term || (currentTerm && currentTerm.text))
                : cleanZws(currentTerm && currentTerm.text);
              return createTermSenseDetailed(
                activeOwnerTerm,
                activeSentence || activeP.context_sentence || "",
                activeP.lang_id || (currentTerm && currentTerm.lang_id) || getBookLangId(),
                langName,
                { skipAi: true, userTranslation: trans, image: cleanZws(activeP.image || "") }
              ).then(function (cres) {
                if (cres && cres.sense && cres.sense.id) {
                  activeP.id = cres.sense.id;
                  activeP.context_hash = cres.sense.context_hash;
                  activeP.context_sentence = cres.sense.context_sentence;
                  activeP.isVirtual = false;
                  activeP.legacySeeded = false;
                }
              });
            });
          }
          const isParentSense = Boolean(activeP && activeP.owner === "parent");
          if (isParentSense && currentTerm.parent_data && currentTerm.parent_data.id) {
            const pMirror = buildMirroredOwnerData(pages, "parent", "", "");
            sendQuickUpdate({
              term_id: currentTerm.parent_data.id,
              translation: pMirror.translation,
              image: pMirror.image
            }).then(function () {
              invalidateTermCaches();
              renderInteractive(false);
            });
            return;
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
            invalidateTermCaches();
            updateDomWordsAfterSave(res.term_id, res.status, Boolean(res.created), res.affected_term_ids);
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
          const pTags = (currentTerm.parent_data && Array.isArray(currentTerm.parent_data.tags)) ? currentTerm.parent_data.tags : [];
          if (pendingPosTag && !hasTagCI(currentTerm.tags, pendingPosTag) && !hasTagCI(pTags, pendingPosTag)) {
            payload.add_tags = [pendingPosTag];
          }
          const activeP = getActivePage();
          const pageAi = activeP ? activeP.ai : currentAi;
          const pageTrans = activeP ? cleanZws(activeP.translation) : cleanZws(currentTerm.translation);
          if (ns >= 1 && ns <= 5 && !pageTrans && pageAi && Array.isArray(pageAi.translations) && pageAi.translations[0]) {
            const autoTrans = cleanZws(pageAi.translations[0]);
            const langName = currentTerm.language_name || getBookLangName();
            const priorPersist = persistUnpersistedPriorPages(pages, activeP, activeSentence, langName);
            if (activeP) {
              activeP.translation = autoTrans;
              priorPersist.then(function () {
                if (activeP.id) {
                  activeP.legacySeeded = false;
                  return patchSenseTranslationApi(activeP.id, autoTrans);
                }
                const activeOwnerTerm = activeP.owner === "parent"
                  ? cleanZws(activeP.owner_term || activeP.term || (currentTerm && currentTerm.text))
                  : cleanZws(currentTerm && currentTerm.text);
                return createTermSenseDetailed(
                  activeOwnerTerm,
                  activeSentence || activeP.context_sentence || "",
                  activeP.lang_id || (currentTerm && currentTerm.lang_id) || getBookLangId(),
                  langName,
                  { skipAi: true, userTranslation: autoTrans, image: cleanZws(activeP.image || "") }
                ).then(function (cres) {
                  if (cres && cres.sense && cres.sense.id) {
                    activeP.id = cres.sense.id;
                    activeP.context_hash = cres.sense.context_hash;
                    activeP.context_sentence = cres.sense.context_sentence;
                    activeP.isVirtual = false;
                    activeP.legacySeeded = false;
                  }
                });
              });
            }
            if (activeP && activeP.owner === "parent" && currentTerm.parent_data && currentTerm.parent_data.id) {
              const pMirror = buildMirroredOwnerData(pages, "parent", "", "");
              sendQuickUpdate({
                term_id: currentTerm.parent_data.id,
                translation: pMirror.translation,
                image: pMirror.image
              });
            } else {
              payload.translation = buildMirroredTranslation(pages, autoTrans);
            }
          }
          sendQuickUpdate(payload).then(function (res) {
            const finalId = (res && res.ok) ? res.term_id : currentTerm.id;
            const finalSt = (res && res.ok) ? res.status : ns;
            const created = Boolean(res && res.created);
            invalidateTermCaches();
            updateDomWordsAfterSave(finalId, finalSt, created, res && res.affected_term_ids);
            hide({ resume: true });
          });
        }
      });
      // Horizontal sense swipe & magnetic overscroll '+' strictly on mini-tooltip status bar (.lqt-footer)
      (function bindTipFooterSenseSwipe() {
        let dragging = false;
        let locked = null;
        let startX = 0;
        let startY = 0;
        let lastMoveX = 0;
        let lastMoveTime = 0;
        let velocityX = 0;
        let lastDx = 0;
        let activePointerId = null;
        let suppressClickUntil = 0;
        let overscrollArmed = false;

        function getSwipeVp() {
          return tipEl ? tipEl.querySelector(".lqt-swipe-viewport") : null;
        }

        function getTrack() {
          const vp = getSwipeVp();
          return vp ? vp.querySelector(".lqt-swipe-track") : null;
        }

        function getEdgeEl() {
          const vp = getSwipeVp();
          return vp ? vp.querySelector(".lqt-mag-edge") : null;
        }

        function restoreSlideOpacity() {
          const vp = getSwipeVp();
          if (!vp) return;
          const slides = vp.querySelectorAll(".lqt-sense-slide");
          for (let i = 0; i < slides.length; i++) slides[i].style.opacity = "";
        }

        function canCreateSense() {
          return Boolean(
            currentTerm &&
            (sensesLoaded || pages.length > 0) &&
            !pages.some(function (p) { return p && p.loading; })
          );
        }

        function onTouchMove(ev) {
          if (!dragging || !ev.touches || ev.touches.length !== 1) return;
          const dx = ev.touches[0].clientX - startX;
          const dy = ev.touches[0].clientY - startY;
          if (locked === "h") {
            if (ev.cancelable) ev.preventDefault();
            return;
          }
          if (locked === null && (Math.abs(dx) >= 6 || Math.abs(dy) >= 6)) {
            if (Math.abs(dx) > Math.abs(dy) * 1.15) {
              locked = "h";
              suppressClickUntil = Date.now() + 260;
              if (ev.cancelable) ev.preventDefault();
            } else if (Math.abs(dy) >= 8) {
              locked = "v";
              finish(false);
            }
          }
        }

        function onMove(ev) {
          if (!dragging || ev.pointerId !== activePointerId) return;
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (locked === null) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            if (Math.abs(dx) > Math.abs(dy) * 1.15) {
              locked = "h";
              suppressClickUntil = Date.now() + 260;
            } else {
              locked = "v";
              finish(false);
              return;
            }
          }
          if (locked !== "h") return;
          suppressClickUntil = Date.now() + 260;

          const count = Math.max(1, Array.isArray(pages) ? pages.length : 1);
          const idx = Math.max(0, Math.min(count - 1, activePageIdx));
          const allowCreate = canCreateSense();

          const now = Date.now();
          const dt = Math.max(1, now - lastMoveTime);
          velocityX = (ev.clientX - lastMoveX) / dt;
          lastMoveX = ev.clientX;
          lastMoveTime = now;

          let effDx = dx;
          const atLeftEdge = idx === 0 && dx > 0;
          const atRightEdge = idx >= count - 1 && dx < 0;
          const vp = getSwipeVp();
          const edgeEl = getEdgeEl();

          if (atRightEdge && allowCreate) {
            const pull = Math.abs(dx);
            const damped = Math.min(80, pull * 0.44);
            effDx = -damped;
            const armThreshold = 46;
            const progress = Math.min(1, damped / armThreshold);
            const armed = damped >= armThreshold;
            updateMagneticEdge(edgeEl, progress, armed);
            if (armed && !overscrollArmed) haptic(8);
            overscrollArmed = armed;
            if (vp) {
              const slides = vp.querySelectorAll(".lqt-sense-slide");
              const activeSlide = slides && slides[idx] ? slides[idx] : null;
              if (activeSlide) {
                const dimOp = progress > 0.45 ? Math.max(0.72, 1 - (progress - 0.45) * 0.50) : 1;
                activeSlide.style.opacity = dimOp < 0.99 ? dimOp.toFixed(2) : "";
              }
            }
          } else {
            overscrollArmed = false;
            resetMagneticEdge(edgeEl);
            restoreSlideOpacity();
            if (atLeftEdge || atRightEdge) {
              effDx = count <= 1 ? 0 : dx * 0.24;
            }
          }

          lastDx = effDx;
          const track = getTrack();
          if (track) {
            const step = ((vp && vp.offsetWidth) || 260) + SLIDE_GAP_PX;
            const basePx = -idx * step;
            track.style.transition = "none";
            track.style.transform = "translate3d(" + (basePx + effDx).toFixed(1) + "px, 0, 0)";
          }
        }

        function finish(commit) {
          const wasLockedH = locked === "h";
          const wasArmed = overscrollArmed;
          dragging = false;
          activePointerId = null;
          overscrollArmed = false;
          window.removeEventListener("pointermove", onMove, true);
          window.removeEventListener("pointerup", onUp, true);
          window.removeEventListener("pointercancel", onCancel, true);
          window.removeEventListener("touchmove", onTouchMove, true);
          resetMagneticEdge(getEdgeEl());
          restoreSlideOpacity();
          if (!wasLockedH) return;

          suppressClickUntil = Date.now() + 220;
          const count = Math.max(1, Array.isArray(pages) ? pages.length : 1);
          const idx = Math.max(0, Math.min(count - 1, activePageIdx));
          const track = getTrack();

          if (commit && wasArmed) {
            if (track) {
              track.style.transition = "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)";
              track.style.transform = "translate3d(" + slideOffsetCss(idx) + ", 0, 0)";
            }
            haptic(14);
            addNewSensePage({ fromSwipe: true });
            return;
          }

          if (!commit) {
            if (track) {
              track.style.transition = "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)";
              track.style.transform = "translate3d(" + slideOffsetCss(idx) + ", 0, 0)";
            }
            return;
          }

          const threshold = 36;
          const isQuickFlick = Math.abs(velocityX) > 0.30 && Math.abs(lastDx) > 16;
          let nextIdx = idx;
          if (count > 1 && (Math.abs(lastDx) > threshold || isQuickFlick)) {
            if (lastDx < 0 && idx < count - 1) nextIdx = idx + 1;
            else if (lastDx > 0 && idx > 0) nextIdx = idx - 1;
          }

          if (nextIdx !== idx) {
            goToPage(nextIdx);
          } else if (track) {
            track.style.transition = "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)";
            track.style.transform = "translate3d(" + slideOffsetCss(idx) + ", 0, 0)";
          }
        }

        function onUp(ev) {
          if (!dragging || ev.pointerId !== activePointerId) return;
          finish(true);
        }

        function onCancel(ev) {
          if (!dragging || ev.pointerId !== activePointerId) return;
          finish(false);
        }

        tipEl.addEventListener("pointerdown", function (e) {
          if (e.button && e.button !== 0) return;
          if (!isOpen || mode !== "touch") return;
          const tgt = e.target;
          if (!tgt || !tgt.closest || !tgt.closest(".lqt-footer")) return;
          const canDrag = (Array.isArray(pages) && pages.length > 1) || canCreateSense();
          if (!canDrag) return;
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
          window.addEventListener("touchmove", onTouchMove, { capture: true, passive: false });
        }, { passive: true });

        tipEl.addEventListener("click", function (e) {
          if (Date.now() < suppressClickUntil && e.target && e.target.closest && e.target.closest(".lqt-footer")) {
            e.preventDefault();
            e.stopPropagation();
          }
        }, true);
      })();

      // Free 2D drag on mini-tooltip anywhere except status bar (.lqt-footer), in window & Fullscreen modes
      (function bindTipVerticalDrag() {
        let dragging = false;
        let moved = false;
        let startX = 0;
        let startY = 0;
        let moveSamples = [];
        let lastDx = 0;
        let lastDy = 0;
        let thresholdHapticState = "none";
        let lastScrimOpacity = 0;
        let activePointerId = null;
        let snapTimer = null;
        let suppressClickUntil = 0;
        let suggestStrip = null;

        function resetTipTransform(animate) {
          if (snapTimer) { clearTimeout(snapTimer); snapTimer = null; }
          lastScrimOpacity = 0;
          hideDragScrim(animate);
          const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          if (!animate || reduceMotion) {
            tipEl.style.transition = "";
            tipEl.style.transform = "";
            tipEl.style.opacity = "";
            return;
          }
          tipEl.style.transition = "transform var(--lute-motion-enter, 215ms) var(--lute-ease-spring, cubic-bezier(0.32, 1.30, 0.56, 1)), opacity 160ms ease";
          tipEl.style.transform = "translate3d(0, 0, 0)";
          tipEl.style.opacity = "1";
          snapTimer = setTimeout(function () {
            snapTimer = null;
            tipEl.style.transition = "";
            tipEl.style.transform = "";
            tipEl.style.opacity = "";
          }, 230);
        }

        function onTouchMove(ev) {
          if (!dragging || !ev.touches || ev.touches.length !== 1) return;
          if (moved) {
            if (ev.cancelable) ev.preventDefault();
            return;
          }
          const dx = ev.touches[0].clientX - startX;
          const dy = ev.touches[0].clientY - startY;
          if (Math.hypot(dx, dy) < 8) return;
          if (suggestStrip && suggestStrip.scrollWidth > suggestStrip.clientWidth + 2 && Math.abs(dx) > Math.abs(dy) * 1.1) {
            finish(false);
            return;
          }
          if (ev.cancelable) ev.preventDefault();
        }

        function onMove(ev) {
          if (!dragging || ev.pointerId !== activePointerId) return;
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (!moved) {
            if (Math.hypot(dx, dy) < 8) return;
            if (suggestStrip && suggestStrip.scrollWidth > suggestStrip.clientWidth + 2 && Math.abs(dx) > Math.abs(dy) * 1.1) {
              finish(false);
              return;
            }
            moved = true;
            if (snapTimer) { clearTimeout(snapTimer); snapTimer = null; }
            tipEl.classList.remove("lqt-snap-in");
            tipEl.style.transition = "none";
          }
          pushMoveSample(moveSamples, ev.clientY, Date.now());
          lastDx = dx;
          lastDy = dy;

          const nextState = dy <= -48 ? "expand" : (dy >= 48 ? "close" : "none");
          if (nextState !== "none" && nextState !== thresholdHapticState) {
            haptic(4);
          }
          thresholdHapticState = nextState;

          if (dy < 0) {
            // Upward drag: free 2D follow + subtle scale at threshold + progressive scrim
            const scaleStr = dy <= -48 ? " scale(1.02)" : "";
            tipEl.style.transform = "translate3d(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px, 0)" + scaleStr;
            tipEl.style.opacity = "";
            const scrim = ensureDragScrim();
            scrim.style.display = "block";
            scrim.style.transition = "none";
            lastScrimOpacity = Math.min(1, Math.abs(dy) / 110);
            scrim.style.opacity = String(lastScrimOpacity.toFixed(2));
          } else {
            // Downward drag: free 2D follow at full opacity -> Close tooltip on release
            tipEl.style.transform = "translate3d(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px, 0)";
            tipEl.style.opacity = "";
            lastScrimOpacity = 0;
            hideDragScrim(false);
          }
        }

        function finish(commit) {
          const wasMoved = moved;
          const prevThresholdState = thresholdHapticState;
          dragging = false;
          moved = false;
          activePointerId = null;
          suggestStrip = null;
          window.removeEventListener("pointermove", onMove, true);
          window.removeEventListener("pointerup", onUp, true);
          window.removeEventListener("pointercancel", onCancel, true);
          window.removeEventListener("touchmove", onTouchMove, true);
          if (!wasMoved) return;

          suppressClickUntil = Date.now() + 220;
          if (!commit) {
            resetTipTransform(true);
            return;
          }

          const kin = computeVerticalRelease(moveSamples, Date.now());
          const cancelFlingUp = kin.vy < -0.32 || kin.upwardLiftFromPeak >= 18;
          const cancelFlingDown = kin.vy > 0.45 || kin.downwardDropFromMin >= 18;

          if (lastDy > 0) {
            if (cancelFlingUp) {
              resetTipTransform(true);
              return;
            }
            if ((kin.vy > 0.45 && lastDy > 24) || lastDy >= 48) {
              if (prevThresholdState !== "close") haptic(4);
              lastScrimOpacity = 0;
              hideDragScrim(false);
              const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              if (reduceMotion) {
                hide({ resume: true });
                return;
              }
              tipEl.style.transition = "transform 135ms var(--lute-ease-exit, cubic-bezier(0.4, 0, 1, 1)), opacity 80ms ease 55ms";
              tipEl.style.transform = "translate3d(" + lastDx.toFixed(1) + "px, " + (lastDy + 40).toFixed(1) + "px, 0) scale(0.96)";
              tipEl.style.opacity = "0";
              snapTimer = setTimeout(function () {
                snapTimer = null;
                hide({ resume: true });
              }, 140);
              return;
            }
            resetTipTransform(true);
            return;
          }

          if (!cancelFlingDown && (lastDy <= -48 || (kin.vy < -0.32 && lastDy <= -18))) {
            if (prevThresholdState !== "expand") haptic(4);
            const scrimOp = lastScrimOpacity;
            lastScrimOpacity = 0;
            tipEl.style.transition = "";
            tipEl.style.transform = "";
            tipEl.style.opacity = "";
            expandToCard(null, { keepScrim: scrimOp > 0, scrimOpacity: scrimOp > 0 ? scrimOp : undefined });
            return;
          }

          resetTipTransform(true);
        }

        function onUp(ev) {
          if (!dragging || ev.pointerId !== activePointerId) return;
          if (moved) {
            pushMoveSample(moveSamples, ev.clientY, Date.now());
          }
          finish(true);
        }

        function onCancel(ev) {
          if (!dragging || ev.pointerId !== activePointerId) return;
          finish(false);
        }

        tipEl.addEventListener("pointerdown", function (e) {
          if (e.button && e.button !== 0) return;
          if (!isOpen || mode !== "touch") return;
          const tgt = e.target;
          if (!tgt || !tgt.closest) return;
          if (tgt.closest(".lqt-footer")) return;
          suggestStrip = tgt.closest(".lqt-suggest-line, .lqt-trans-row, .lqt-title-scroll") || null;
          dragging = true;
          moved = false;
          startX = e.clientX;
          startY = e.clientY;
          moveSamples = [{ y: e.clientY, t: Date.now() }];
          lastDx = 0;
          lastDy = 0;
          thresholdHapticState = "none";
          lastScrimOpacity = 0;
          activePointerId = e.pointerId;
          window.addEventListener("pointermove", onMove, { capture: true, passive: true });
          window.addEventListener("pointerup", onUp, { capture: true, passive: true });
          window.addEventListener("pointercancel", onCancel, { capture: true, passive: true });
          window.addEventListener("touchmove", onTouchMove, { capture: true, passive: false });
        }, { passive: true });

        tipEl.addEventListener("click", function (e) {
          if (Date.now() < suppressClickUntil) {
            e.preventDefault();
            e.stopPropagation();
          }
        }, true);
      })();
    }

    document.addEventListener("pointerdown", function (e) {
      if (!isOpen || mode !== "touch") return;
      if (lightboxOpen) return;
      if (openedAt > 0 && (nowMs() - openedAt) < 260) return;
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
