/*
 * Page Editor Overhaul — Focused section editing, live stats, shortcuts, discard guard.
 */
(function () {
  "use strict";

  const CTX_KEY = "lute_edit_page_ctx";
  const POS_KEY = "lute_pc_paged_pos";
  const CTX_TTL_MS = 10 * 60 * 1000;
  const BACK_NAV_ID = "ep-discard";

  const shell = document.getElementById("ep-shell");
  const form = document.getElementById("ep-form");
  const fullTextarea = document.getElementById("text");
  const sectionTextarea = document.getElementById("ep-section-text");
  const toolbar = document.getElementById("ep-toolbar");
  const scopeGroup = document.getElementById("ep-scope-group");
  const sectionBtn = document.getElementById("ep-scope-section");
  const fullBtn = document.getElementById("ep-scope-full");
  const sliceHint = document.getElementById("ep-slice-hint");
  const sheetBadge = document.getElementById("ep-sheet-badge");
  const wordCountEl = document.getElementById("ep-word-count");
  const lineCountEl = document.getElementById("ep-line-count");
  const backBtn = document.getElementById("ep-back-btn");
  const cancelBtn = document.getElementById("ep-cancel-btn");
  const modalEl = document.getElementById("ep-discard-modal");
  const modalKeepBtn = document.getElementById("ep-modal-keep");
  const modalDiscardBtn = document.getElementById("ep-modal-discard");

  if (!shell || !form || !fullTextarea) return;

  const bookId = parseInt(shell.dataset.bookId || "", 10);
  const pageNum = parseInt(shell.dataset.pageNum || "", 10);
  const editAction = shell.dataset.editAction || "edit";
  const hasMedia = shell.dataset.hasMedia === "1";
  const cancelUrl = shell.dataset.cancelUrl || "/";
  const hasErrors = shell.dataset.hasErrors === "1";

  const initialFullValue = fullTextarea.value;
  let allowUnload = false;
  let modalOpen = false;
  let sliceEnabled = false;
  let activeScope = "full";
  let prefix = "";
  let suffix = "";
  let startChar = 0;
  let endChar = 0;
  let aboveLines = 0;
  let belowLines = 0;

  function normalizeForMatch(s) {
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

  function splitLinesWithOffsets(raw) {
    const lines = [];
    let pos = 0;
    const len = raw.length;
    while (pos <= len) {
      const nlIdx = raw.indexOf("\n", pos);
      if (nlIdx === -1) {
        const end = len > pos && raw.charCodeAt(len - 1) === 13 ? len - 1 : len;
        lines.push({ text: raw.slice(pos, end), start: pos, end: end });
        break;
      }
      const end = nlIdx > pos && raw.charCodeAt(nlIdx - 1) === 13 ? nlIdx - 1 : nlIdx;
      lines.push({ text: raw.slice(pos, end), start: pos, end: end });
      pos = nlIdx + 1;
    }
    return lines;
  }

  function countWords(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }

  function countLines(text) {
    if (!text) return 0;
    return String(text).split(/\r?\n/).length;
  }

  const initialLineCount = countLines(initialFullValue);

  function validateVisibleContext(raw, ctx) {
    if (!ctx || typeof ctx !== "object") return { ok: false };
    if (raw.indexOf("\u00B6") !== -1) return { ok: false };
    if (!Number.isInteger(ctx.paraCount) || ctx.paraCount <= 0) return { ok: false };
    if (!Number.isInteger(ctx.startParaIdx) || !Number.isInteger(ctx.endParaIdx)) return { ok: false };
    if (ctx.startParaIdx < 0 || ctx.startParaIdx > ctx.endParaIdx || ctx.endParaIdx >= ctx.paraCount) {
      return { ok: false };
    }
    if (!Array.isArray(ctx.anchors) || ctx.anchors.length === 0) return { ok: false };

    const lines = splitLinesWithOffsets(raw);
    const validLen =
      lines.length === ctx.paraCount ||
      (lines.length === ctx.paraCount + 1 && lines[lines.length - 1].text === "");
    if (!validLen) return { ok: false };

    for (let i = 0; i < ctx.anchors.length; i++) {
      const a = ctx.anchors[i];
      if (!a || !Number.isInteger(a.idx) || a.idx < 0 || a.idx >= lines.length) {
        return { ok: false };
      }
      const lineText = lines[a.idx].text;
      if (a.kind === "empty") {
        if (lineText.trim() !== "") return { ok: false };
      } else if (a.kind === "image") {
        if (!a.imageFilename || lineText.trim() !== "[[img:" + a.imageFilename + "]]") {
          return { ok: false };
        }
      } else if (a.kind === "text") {
        if (normalizeForMatch(lineText) !== a.norm) return { ok: false };
      } else {
        return { ok: false };
      }
    }

    return {
      ok: true,
      lines: lines,
      startChar: lines[ctx.startParaIdx].start,
      endChar: lines[ctx.endParaIdx].end
    };
  }

  function isDirty() {
    if (activeScope === "section" && sectionTextarea) {
      return prefix + sectionTextarea.value + suffix !== initialFullValue;
    }
    return fullTextarea.value !== initialFullValue;
  }

  function canReturnToSection() {
    if (!sliceEnabled) return false;
    const val = fullTextarea.value;
    return (
      val.length >= prefix.length + suffix.length &&
      val.startsWith(prefix) &&
      val.endsWith(suffix)
    );
  }

  function syncSectionReturnAvailability() {
    if (!sliceEnabled || !sectionBtn) return;
    const allowed = canReturnToSection();
    sectionBtn.disabled = !allowed;
    sectionBtn.title = allowed
      ? ""
      : "Disabled after editing outside the visible section";
  }

  function updateSliceHintText() {
    if (!sliceHint) return;
    if (!sliceEnabled || activeScope !== "section") {
      sliceHint.hidden = true;
      return;
    }
    const parts = [];
    if (aboveLines > 0) parts.push("\u2191 " + aboveLines + (aboveLines === 1 ? " line above" : " lines above"));
    if (belowLines > 0) parts.push("\u2193 " + belowLines + (belowLines === 1 ? " line below" : " lines below"));
    if (parts.length === 0) {
      sliceHint.textContent = "All lines visible";
    } else {
      sliceHint.textContent = parts.join(" \u00B7 ") + " untouched";
    }
    sliceHint.hidden = false;
  }

  function updateStats() {
    const val =
      activeScope === "section" && sectionTextarea
        ? prefix + sectionTextarea.value + suffix
        : fullTextarea.value;
    if (wordCountEl) {
      wordCountEl.textContent = "Words: " + countWords(val);
    }
    if (lineCountEl) {
      const curLines = countLines(val);
      if (hasMedia) {
        lineCountEl.textContent = "Lines: " + curLines + " / " + initialLineCount;
        lineCountEl.classList.toggle("is-warn", curLines !== initialLineCount);
      } else {
        lineCountEl.textContent = "Lines: " + curLines;
        lineCountEl.classList.remove("is-warn");
      }
    }
  }

  function setScope(nextScope) {
    if (!sliceEnabled || !sectionTextarea || !sectionBtn || !fullBtn) return;
    if (nextScope === "section") {
      if (!canReturnToSection()) {
        syncSectionReturnAvailability();
        return;
      }
      const val = fullTextarea.value;
      sectionTextarea.value = val.slice(prefix.length, val.length - suffix.length);
      fullTextarea.hidden = true;
      sectionTextarea.hidden = false;
      activeScope = "section";
      sectionBtn.classList.add("is-active");
      sectionBtn.setAttribute("aria-pressed", "true");
      fullBtn.classList.remove("is-active");
      fullBtn.setAttribute("aria-pressed", "false");
      updateSliceHintText();
      sectionTextarea.focus();
    } else {
      if (activeScope === "section") {
        fullTextarea.value = prefix + sectionTextarea.value + suffix;
      }
      sectionTextarea.hidden = true;
      fullTextarea.hidden = false;
      activeScope = "full";
      fullBtn.classList.add("is-active");
      fullBtn.setAttribute("aria-pressed", "true");
      sectionBtn.classList.remove("is-active");
      sectionBtn.setAttribute("aria-pressed", "false");
      updateSliceHintText();
      syncSectionReturnAvailability();
      fullTextarea.focus();
    }
    updateStats();
  }

  function loadContext() {
    if (editAction !== "edit" || window.innerWidth <= 980) return null;
    try {
      const raw = sessionStorage.getItem(CTX_KEY);
      if (!raw) return null;
      const ctx = JSON.parse(raw);
      if (!ctx || typeof ctx !== "object") return null;
      if (!ctx.ts || Date.now() - ctx.ts > CTX_TTL_MS) return null;
      if (Number(ctx.bookId) !== bookId || Number(ctx.pageNum) !== pageNum) return null;
      if (ctx.readMode !== "paged") return null;
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function clearPagedPosForBook() {
    try {
      const raw = localStorage.getItem(POS_KEY);
      if (!raw) return;
      const map = JSON.parse(raw);
      if (map && typeof map === "object" && Object.prototype.hasOwnProperty.call(map, String(bookId))) {
        delete map[String(bookId)];
        localStorage.setItem(POS_KEY, JSON.stringify(map));
      }
    } catch (e) {}
  }

  function navigateBack() {
    allowUnload = true;
    try {
      sessionStorage.removeItem(CTX_KEY);
    } catch (e) {}
    if (window.LuteMobileBackNav && typeof window.LuteMobileBackNav.clearForNavigation === "function") {
      window.LuteMobileBackNav.clearForNavigation();
    }
    try {
      if (
        !hasErrors &&
        document.referrer &&
        window.history.length > 1
      ) {
        const ref = new URL(document.referrer);
        if (ref.origin === window.location.origin && ref.pathname.indexOf("/read/") === 0) {
          window.history.back();
          return;
        }
      }
    } catch (e) {}
    window.location.href = cancelUrl;
  }

  function openDiscardModal() {
    if (!modalEl || modalOpen) return;
    modalOpen = true;
    modalEl.hidden = false;
    if (window.innerWidth <= 980 && window.LuteMobileBackNav && typeof window.LuteMobileBackNav.push === "function") {
      window.LuteMobileBackNav.push(BACK_NAV_ID, function () {
        closeDiscardModal(true);
      });
    }
    if (modalKeepBtn) modalKeepBtn.focus();
  }

  function closeDiscardModal(fromBack) {
    if (!modalEl || !modalOpen) return;
    modalOpen = false;
    modalEl.hidden = true;
    if (!fromBack && window.innerWidth <= 980 && window.LuteMobileBackNav && typeof window.LuteMobileBackNav.popManual === "function") {
      window.LuteMobileBackNav.popManual(BACK_NAV_ID);
    }
    const target = activeScope === "section" && sectionTextarea ? sectionTextarea : fullTextarea;
    if (target && !target.hidden) target.focus();
  }

  function handleCancel() {
    if (isDirty()) {
      openDiscardModal();
    } else {
      navigateBack();
    }
  }

  // Initialize context-aware editing mode
  const ctx = loadContext();
  if (ctx) {
    const check = validateVisibleContext(initialFullValue, ctx);
    if (check.ok) {
      sliceEnabled = true;
      startChar = check.startChar;
      endChar = check.endChar;
      prefix = initialFullValue.slice(0, startChar);
      suffix = initialFullValue.slice(endChar);
      aboveLines = ctx.startParaIdx;
      belowLines = Math.max(0, ctx.paraCount - 1 - ctx.endParaIdx);

      if (sheetBadge && Number.isInteger(ctx.sheetIndex) && Number.isInteger(ctx.totalSheets) && ctx.totalSheets > 0) {
        sheetBadge.textContent = "Sheet " + (ctx.sheetIndex + 1) + " / " + ctx.totalSheets;
        sheetBadge.hidden = false;
      }
      if (toolbar) toolbar.hidden = false;
      if (scopeGroup) scopeGroup.hidden = false;

      if (!hasMedia && sectionTextarea) {
        setScope("section");
      } else {
        setScope("full");
        requestAnimationFrame(function () {
          try {
            fullTextarea.setSelectionRange(startChar, startChar);
          } catch (e) {}
          const ratio = ctx.startParaIdx / Math.max(1, ctx.paraCount);
          const maxScroll = Math.max(0, fullTextarea.scrollHeight - fullTextarea.clientHeight);
          fullTextarea.scrollTop = Math.round(maxScroll * ratio);
        });
      }
    }
  }

  updateStats();

  if (sectionBtn) {
    sectionBtn.addEventListener("click", function () {
      setScope("section");
    });
  }
  if (fullBtn) {
    fullBtn.addEventListener("click", function () {
      setScope("full");
    });
  }

  if (sectionTextarea) {
    sectionTextarea.addEventListener("input", function () {
      fullTextarea.value = prefix + sectionTextarea.value + suffix;
      updateStats();
    });
  }

  fullTextarea.addEventListener("input", function () {
    if (sliceEnabled) syncSectionReturnAvailability();
    updateStats();
  });

  form.addEventListener("submit", function (e) {
    if (activeScope === "section" && sectionTextarea) {
      const merged = prefix + sectionTextarea.value + suffix;
      if (!merged.startsWith(prefix) || !merged.endsWith(suffix)) {
        e.preventDefault();
        return;
      }
      fullTextarea.value = merged;
    }
    allowUnload = true;
    try {
      sessionStorage.removeItem(CTX_KEY);
    } catch (err) {}
    if (editAction !== "edit") {
      clearPagedPosForBook();
    }
    if (window.LuteMobileBackNav && typeof window.LuteMobileBackNav.clearForNavigation === "function") {
      window.LuteMobileBackNav.clearForNavigation();
    }
  });

  if (backBtn) backBtn.addEventListener("click", handleCancel);
  if (cancelBtn) cancelBtn.addEventListener("click", handleCancel);
  if (modalKeepBtn) {
    modalKeepBtn.addEventListener("click", function () {
      closeDiscardModal(false);
    });
  }
  if (modalDiscardBtn) {
    modalDiscardBtn.addEventListener("click", function () {
      if (modalOpen && window.innerWidth <= 980 && window.LuteMobileBackNav && typeof window.LuteMobileBackNav.popManual === "function") {
        window.LuteMobileBackNav.popManual(BACK_NAV_ID);
      }
      modalOpen = false;
      if (modalEl) modalEl.hidden = true;
      navigateBack();
    });
  }
  if (modalEl) {
    modalEl.addEventListener("click", function (e) {
      if (e.target === modalEl) closeDiscardModal(false);
    });
  }

  window.addEventListener("keydown", function (e) {
    const key = e.key ? e.key.toLowerCase() : "";
    if ((e.ctrlKey || e.metaKey) && (key === "s" || key === "enter")) {
      e.preventDefault();
      if (typeof form.requestSubmit === "function") {
        form.requestSubmit();
      } else {
        form.submit();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      if (modalOpen) {
        closeDiscardModal(false);
      } else {
        handleCancel();
      }
    }
  });

  window.addEventListener("beforeunload", function (e) {
    if (!allowUnload && isDirty()) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
})();
