"use strict";

/* NOTE: this code uses some globals from resize.js */
// TODO refactor: remove js global state!

const PC_COLS_TEXT_KEY = "lute_pc_cols_text";
const PC_COLS_MEDIA_KEY = "lute_pc_cols_media";
const PC_TEXT_ALIGN_KEY = "lute_pc_text_align";

const domObserver = new MutationObserver((mutationList, observer) => {
  incrementFontSize(0);
  incrementLineHeight(0);
  setColumnCount(null);
});

domObserver.observe(theText, {childList: true, subtree: true});

// Helper function to add event listeners
function addClickHandler(selector, callback, value) {
  const button = document.querySelector(selector);
  if (button) {
    button.addEventListener("click", () => callback(value));
  }
}

// Add button handlers.
addClickHandler(".font-plus", incrementFontSize, 1);
addClickHandler(".font-minus", incrementFontSize, -1);
addClickHandler(".lh-plus", incrementLineHeight, 0.1);
addClickHandler(".lh-minus", incrementLineHeight, -0.1);
addClickHandler(".width-plus", setTextWidth, 1.05);
addClickHandler(".width-minus", setTextWidth, 0.95);
addClickHandler(".column-one", setColumnCount, 1);
addClickHandler(".column-two", setColumnCount, 2);


function incrementFontSize(delta) {
  if (window.innerWidth <= 980 && window.LuteMobileProfiles) {
    const prof = window.LuteMobileProfiles.get();
    const curSize = Number(prof.fontSize) || 20;
    const newSize = clamp(Math.round(curSize + delta), 12, 40);
    if (delta !== 0) {
      window.LuteMobileProfiles.set("fontSize", newSize);
    }
    const nextFontVar = `${newSize}px`;
    if (document.documentElement.style.getPropertyValue("--mob-font-size") !== nextFontVar) {
      document.documentElement.style.setProperty("--mob-font-size", nextFontVar);
    }
    const styledItems = document.querySelectorAll('#thetext span.textitem[style*="font-size"]');
    for (let i = 0; i < styledItems.length; i++) {
      styledItems[i].style.fontSize = "";
    }
    const pcFontVal = document.getElementById("rm-pc-fontsize-val");
    if (pcFontVal) {
      const nextFontLabel = `${Math.round(newSize)}px`;
      if (pcFontVal.textContent !== nextFontLabel) pcFontVal.textContent = nextFontLabel;
    }
    return;
  }
  const textItems = document.querySelectorAll("span.textitem");
  if (!textItems.length) return;
  const s = window.getComputedStyle(textItems[0]);
  const fontDefault = parseFloat(s.fontSize);
  const STORAGE_KEY = "fontSize";
  const fontSize = getFromLocalStorage(STORAGE_KEY, fontDefault);

  const newSize = clamp(fontSize + delta, 1, 50);

  const sizeRem = `${convertPixelsToRem(newSize)}rem`;
  textItems.forEach((item) => {
    if (item.style.fontSize !== sizeRem) {
      item.style.fontSize = sizeRem;
    }
  });

  if (window.innerWidth > 980) {
    const nextFontVar = `${newSize}px`;
    if (document.documentElement.style.getPropertyValue("--pc-font-size") !== nextFontVar) {
      document.documentElement.style.setProperty("--pc-font-size", nextFontVar);
    }
  }
  const pcFontVal = document.getElementById("rm-pc-fontsize-val");
  if (pcFontVal) {
    const nextFontLabel = `${Math.round(newSize)}px`;
    if (pcFontVal.textContent !== nextFontLabel) {
      pcFontVal.textContent = nextFontLabel;
    }
  }
  localStorage.setItem(STORAGE_KEY, newSize);
  if (delta !== 0 && window.LutePagedReader && typeof window.LutePagedReader.scheduleRelayout === "function") {
    window.LutePagedReader.scheduleRelayout();
  }
}

function convertPixelsToRem(sizePx) {
  const bodyFontSize =  window.getComputedStyle(document.querySelector("body")).fontSize;
  const sizeRem = sizePx / parseFloat(bodyFontSize);
  return sizeRem;
}

function incrementLineHeight(delta) {
  if (window.innerWidth <= 980 && window.LuteMobileProfiles) {
    const prof = window.LuteMobileProfiles.get();
    const curLh = Number(prof.lineHeight) || 1.8;
    const newLh = clamp(Math.round((curLh + delta) * 10) / 10, 1.3, 3.5);
    if (delta !== 0) {
      window.LuteMobileProfiles.set("lineHeight", newLh);
    }
    const nextLhStr = String(newLh);
    if (document.documentElement.style.getPropertyValue("--mob-line-height") !== nextLhStr) {
      document.documentElement.style.setProperty("--mob-line-height", nextLhStr);
    }
    const styledParas = document.querySelectorAll('#thetext p[style*="line-height"]');
    for (let i = 0; i < styledParas.length; i++) {
      styledParas[i].style.lineHeight = "";
    }
    const pcLhVal = document.getElementById("rm-pc-lh-val");
    if (pcLhVal) {
      const nextLhLabel = newLh.toFixed(1);
      if (pcLhVal.textContent !== nextLhLabel) pcLhVal.textContent = nextLhLabel;
    }
    return;
  }
  const paras = document.querySelectorAll("#thetext p");
  if (!paras.length) return;
  const s = window.getComputedStyle(paras[0]);
  const lhDefault = parseFloat(s.getPropertyValue('line-height'));

  const STORAGE_KEY = "paraLineHeight";
  let current_h = getFromLocalStorage(STORAGE_KEY, lhDefault);
  current_h = Number(current_h.toPrecision(2));
  let new_h = clamp(current_h + delta, 1.3, 5);

  const newLhStr = String(new_h);
  paras.forEach((p) => {
    if (p.style.lineHeight !== newLhStr) {
      p.style.lineHeight = newLhStr;
    }
  });
  if (window.innerWidth > 980) {
    if (document.documentElement.style.getPropertyValue("--pc-line-height") !== newLhStr) {
      document.documentElement.style.setProperty("--pc-line-height", newLhStr);
    }
  }
  const pcLhVal = document.getElementById("rm-pc-lh-val");
  if (pcLhVal) {
    const nextLhLabel = new_h.toFixed(1);
    if (pcLhVal.textContent !== nextLhLabel) {
      pcLhVal.textContent = nextLhLabel;
    }
  }
  localStorage.setItem(STORAGE_KEY, new_h);
  if (delta !== 0 && window.LutePagedReader && typeof window.LutePagedReader.scheduleRelayout === "function") {
    window.LutePagedReader.scheduleRelayout();
  }
}

function setTextWidth(factor) {
  const STORAGE_KEY = "textWidth";
  const currentWidth = getFromLocalStorage(STORAGE_KEY, widthDefault);
  const newWidth = clamp(currentWidth * factor, 25, 95);

  readPaneLeft.style.width = `${newWidth}%`;
  readPaneRight.style.width = `${(100 - newWidth) * getReadPaneWidthRatio()}%`;

  localStorage.setItem(STORAGE_KEY, newWidth);
}

function _isPcColsViewport() {
  return window.innerWidth > 980;
}

function _isMediaBookContext() {
  return Boolean(document.body && document.body.classList.contains("has-media-book"));
}

function _isPcRightPaneHidden() {
  if (document.documentElement.getAttribute("data-pc-panels-hidden") === "1") return true;
  if (document.body && document.body.classList.contains("pc-panels-hidden")) return true;
  const container = document.getElementById("read_pane_container");
  if (container && container.classList.contains("focus-mode-active")) return true;
  return false;
}

function _getPcColsPref() {
  const isMedia = _isMediaBookContext();
  const key = isMedia ? PC_COLS_MEDIA_KEY : PC_COLS_TEXT_KEY;
  const fallback = isMedia ? "1" : "auto";
  let raw = null;
  try {
    raw = localStorage.getItem(key);
  } catch (e) {}
  if (raw === "1" || raw === "auto" || raw === "2") return raw;
  return fallback;
}

function _resolveEffectivePcCols(mode) {
  if (mode === "2") return 2;
  if (mode === "1") return 1;
  return _isPcRightPaneHidden() ? 2 : 1;
}

function syncPcColumns() {
  const offsetRange = document.getElementById("media-offset-range");
  const root = document.documentElement;
  const prevColsAttr = root.getAttribute("data-pc-effective-cols");
  const prevModeAttr = root.getAttribute("data-pc-cols-mode");
  const prevColVar = root.style.getPropertyValue("--pc-col-count");

  if (!_isPcColsViewport()) {
    if (prevColsAttr !== null) root.removeAttribute("data-pc-effective-cols");
    if (prevModeAttr !== null) root.removeAttribute("data-pc-cols-mode");
    if (prevColVar !== "") root.style.removeProperty("--pc-col-count");
    if (offsetRange) {
      offsetRange.disabled = false;
      offsetRange.removeAttribute("aria-disabled");
    }
    return;
  }

  const mode = _getPcColsPref();
  const effectiveCols = _resolveEffectivePcCols(mode);
  const nextColsStr = String(effectiveCols);

  if (prevColVar !== nextColsStr) {
    root.style.setProperty("--pc-col-count", nextColsStr);
  }
  if (prevColsAttr !== nextColsStr) {
    root.setAttribute("data-pc-effective-cols", nextColsStr);
  }
  if (prevModeAttr !== mode) {
    root.setAttribute("data-pc-cols-mode", mode);
  }

  if (typeof theText !== "undefined" && theText && theText.style.columnCount) {
    theText.style.removeProperty("column-count");
  }

  const colsGroup = document.getElementById("rm-pc-cols-group");
  if (colsGroup) {
    const btns = colsGroup.querySelectorAll("[data-pc-cols-mode]");
    for (let i = 0; i < btns.length; i++) {
      const btn = btns[i];
      const active = btn.getAttribute("data-pc-cols-mode") === mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  const colOneBtn = document.querySelector(".column-one");
  const colTwoBtn = document.querySelector(".column-two");
  if (colOneBtn) colOneBtn.classList.toggle("is-active", effectiveCols !== 2);
  if (colTwoBtn) colTwoBtn.classList.toggle("is-active", effectiveCols === 2);

  if (offsetRange) {
    const disableOffset = _isMediaBookContext() && effectiveCols === 2;
    offsetRange.disabled = disableOffset;
    offsetRange.setAttribute("aria-disabled", disableOffset ? "true" : "false");
  }
  if (
    prevColsAttr !== nextColsStr &&
    window.LutePagedReader &&
    typeof window.LutePagedReader.scheduleRelayout === "function"
  ) {
    window.LutePagedReader.scheduleRelayout();
  }
}

function setPcColsMode(nextMode) {
  if (nextMode !== "1" && nextMode !== "auto" && nextMode !== "2") return;
  const key = _isMediaBookContext() ? PC_COLS_MEDIA_KEY : PC_COLS_TEXT_KEY;
  try {
    localStorage.setItem(key, nextMode);
  } catch (e) {}
  if (typeof window.LutePcPreserveScrollAround === "function") {
    window.LutePcPreserveScrollAround(syncPcColumns);
  } else {
    syncPcColumns();
  }
}

function _getPcTextAlignPref() {
  let raw = null;
  try {
    raw = localStorage.getItem(PC_TEXT_ALIGN_KEY);
  } catch (e) {}
  return raw === "justify" ? "justify" : "left";
}

function syncPcTextAlign() {
  const align = _getPcTextAlignPref();
  if (document.documentElement.getAttribute("data-pc-text-align") !== align) {
    document.documentElement.setAttribute("data-pc-text-align", align);
  }
  const group = document.getElementById("rm-pc-text-align-group");
  if (group) {
    const btns = group.querySelectorAll("[data-pc-text-align]");
    for (let i = 0; i < btns.length; i++) {
      const btn = btns[i];
      const active = btn.getAttribute("data-pc-text-align") === align;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    }
  }
}

function setPcTextAlign(nextAlign) {
  const val = nextAlign === "justify" ? "justify" : "left";
  try {
    localStorage.setItem(PC_TEXT_ALIGN_KEY, val);
  } catch (e) {}
  syncPcTextAlign();
  if (window.LutePagedReader && typeof window.LutePagedReader.scheduleRelayout === "function") {
    window.LutePagedReader.scheduleRelayout();
  }
}

function setColumnCount(num) {
  if (_isPcColsViewport()) {
    if (num === 1 || num === "1") {
      setPcColsMode("1");
    } else if (num === 2 || num === "2") {
      setPcColsMode("2");
    } else if (num === "auto") {
      setPcColsMode("auto");
    } else {
      syncPcColumns();
    }
    return;
  }

  let columnCount = num;
  if (columnCount == null) {
    const s = window.getComputedStyle(theText);
    columnCount = getFromLocalStorage("columnCount", s.columnCount);
  }
  theText.style.columnCount = columnCount;
  const colVal = String(columnCount);
  const colOneBtn = document.querySelector(".column-one");
  const colTwoBtn = document.querySelector(".column-two");
  if (colOneBtn) colOneBtn.classList.toggle("is-active", colVal !== "2");
  if (colTwoBtn) colTwoBtn.classList.toggle("is-active", colVal === "2");
  localStorage.setItem("columnCount", columnCount);
}

window.LutePcSyncColumns = syncPcColumns;
window.LutePcSetColsMode = setPcColsMode;
window.LutePcSyncTextAlign = syncPcTextAlign;
window.LutePcApplyTextOptionsSync = function () {
  if ((window.innerWidth <= 980 && window.LuteMobileProfiles) || document.querySelector("span.textitem")) incrementFontSize(0);
  if ((window.innerWidth <= 980 && window.LuteMobileProfiles) || document.querySelector("#thetext p")) incrementLineHeight(0);
  syncPcColumns();
  syncPcTextAlign();
};

function _bindPcReadingControls() {
  const colsGroup = document.getElementById("rm-pc-cols-group");
  if (colsGroup && !colsGroup.__pcColsBound) {
    colsGroup.__pcColsBound = true;
    colsGroup.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("[data-pc-cols-mode]") : null;
      if (!btn) return;
      e.preventDefault();
      setPcColsMode(btn.getAttribute("data-pc-cols-mode"));
    });
  }

  const alignGroup = document.getElementById("rm-pc-text-align-group");
  if (alignGroup && !alignGroup.__pcAlignBound) {
    alignGroup.__pcAlignBound = true;
    alignGroup.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("[data-pc-text-align]") : null;
      if (!btn) return;
      e.preventDefault();
      setPcTextAlign(btn.getAttribute("data-pc-text-align"));
    });
  }

  if (window.matchMedia) {
    const pcMQ = window.matchMedia("(min-width: 981px)");
    const onMqChange = () => {
      if (window.innerWidth <= 980 && window.LuteMobileProfiles) {
        window.LuteMobileProfiles.applyToRoot();
      }
      if ((window.innerWidth <= 980 && window.LuteMobileProfiles) || document.querySelector("span.textitem")) incrementFontSize(0);
      if ((window.innerWidth <= 980 && window.LuteMobileProfiles) || document.querySelector("#thetext p")) incrementLineHeight(0);
      syncPcColumns();
      syncPcTextAlign();
    };
    if (pcMQ.addEventListener) {
      pcMQ.addEventListener("change", onMqChange);
    } else if (pcMQ.addListener) {
      pcMQ.addListener(onMqChange);
    }
  }
}

function _syncPcTextOptionReadouts() {
  _bindPcReadingControls();
  if ((window.innerWidth <= 980 && window.LuteMobileProfiles) || document.querySelector("span.textitem")) incrementFontSize(0);
  if ((window.innerWidth <= 980 && window.LuteMobileProfiles) || document.querySelector("#thetext p")) incrementLineHeight(0);
  syncPcColumns();
  syncPcTextAlign();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", _syncPcTextOptionReadouts);
} else {
  _syncPcTextOptionReadouts();
}
