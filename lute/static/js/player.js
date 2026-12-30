const readPaneContainer = document.querySelector("#read_pane_container");
const readPaneLeft = document.querySelector("#read_pane_left");
const player = document.querySelector("#player");
const timeline = document.querySelector(".timeline");
const volumeLine = document.querySelector(".volume");
const playBtn = document.querySelector("#play-btn");
const durationElement = document.querySelector(".duration-container .duration");
const currentTimeElement = document.querySelector(
  ".duration-container .current-time"
);
const playbackRateIncButton = document.getElementById("playback-rate-increase");
const playbackRateDecButton = document.getElementById("playback-rate-decrease");
const playbackRateIndicator = document.getElementById("playback-rate-indicator");
const playbackRateContainer = document.getElementById("playback-rate-container");
const mobileSpeedBtn = document.getElementById("audio-mob-speed-btn");
const rewindButton = document.querySelector("#rewind-btn");
const ffButton = document.querySelector("#ff-btn");
const rewindAmountOption = document.querySelector("#rewind-option");
const skipbackButton = document.querySelector("#skip-back-btn");

const pinButton = document.querySelector("#pin");

const playerContainer = document.querySelector(".audio-player-container");
const bookmarkContainer = document.querySelector(".bookmark-markers-container");
const bookmarkSaveDeleteBtn = document.querySelector("#bkm-save-btn");
const bookmarkPrevBtn = document.querySelector("#bkm-prev-btn");
const bookmarkNextBtn = document.querySelector("#bkm-next-btn");
const mobileMenuBtn = document.querySelector("#audio-mob-menu-btn");
const menuSeekSelect = document.querySelector("#rm-audio-seek-select");

var bookmarksArray = [];
let lastPlayTime = null;
let playerSticky = localStorage.getItem("player-sticky") ?? 0;
// make player sticky on the bottom if option is set OR window width is tablet width
if (playerSticky != 0 || mediaTablet.matches) readPaneContainer.classList.add("sticky-player");

const AUDIO_MOB_SPEEDS = [0.75, 1, 1.25, 1.5, 2];

const AUDIO_MOB_ICONS = {
  play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="6,4 20,12 6,20"/></svg>',
  pause: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
  rewind: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  bookmarkOff: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
  bookmarkOn: '<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
  prevBkm: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
  nextBkm: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
  moreVert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>'
};

function setMobSvg(btn, svgMarkup) {
  if (!btn) return;
  let span = btn.querySelector(".audio-mob-svg");
  if (!span) {
    span = document.createElement("span");
    span.className = "audio-mob-svg";
    span.setAttribute("aria-hidden", "true");
    btn.appendChild(span);
  }
  span.innerHTML = svgMarkup;
}

function triggerAudioPop(el) {
  if (!el) return;
  el.classList.remove("is-popping");
  void el.offsetWidth;
  el.classList.add("is-popping");
  if (el._audioPopTimer) clearTimeout(el._audioPopTimer);
  el._audioPopTimer = setTimeout(function () {
    el.classList.remove("is-popping");
    el._audioPopTimer = null;
  }, 240);
}

function syncPlayVisual(isPlaying) {
  if (!playBtn) return;
  playBtn.style.backgroundImage = isPlaying
    ? 'url("/static/icn/pause.svg")'
    : 'url("/static/icn/play.svg")';
  playBtn.classList.toggle("is-playing", Boolean(isPlaying));
  playBtn.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
  setMobSvg(playBtn, isPlaying ? AUDIO_MOB_ICONS.pause : AUDIO_MOB_ICONS.play);
}

if (playBtn) {
  setMobSvg(playBtn, AUDIO_MOB_ICONS.play);
  playBtn.setAttribute("aria-label", "Play");
}
if (rewindButton) {
  setMobSvg(rewindButton, AUDIO_MOB_ICONS.rewind);
  rewindButton.setAttribute("aria-label", "Rewind (hold to restart)");
}
if (bookmarkSaveDeleteBtn) {
  setMobSvg(bookmarkSaveDeleteBtn, AUDIO_MOB_ICONS.bookmarkOff);
  bookmarkSaveDeleteBtn.setAttribute("aria-label", "Toggle bookmark");
}
if (bookmarkPrevBtn) {
  setMobSvg(bookmarkPrevBtn, AUDIO_MOB_ICONS.prevBkm);
  bookmarkPrevBtn.setAttribute("aria-label", "Previous bookmark");
}
if (bookmarkNextBtn) {
  setMobSvg(bookmarkNextBtn, AUDIO_MOB_ICONS.nextBkm);
  bookmarkNextBtn.setAttribute("aria-label", "Next bookmark");
}
if (mobileMenuBtn) {
  setMobSvg(mobileMenuBtn, AUDIO_MOB_ICONS.moreVert);
  mobileMenuBtn.setAttribute("aria-label", "Book menu");
  mobileMenuBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    triggerAudioPop(mobileMenuBtn);
    if (typeof window.toggleMenu === "function") window.toggleMenu();
  });
}

let jumpTimeBy = Number(rewindAmountOption.value);

player.onloadedmetadata = function () {
  durationElement.textContent = timeToDisplayString(player.duration);
  timeline.max = player.duration;
  if (player.duration > 0) {
    timeline.style.backgroundSize = `${timeToPercent(timeline.value)}% 100%`;
  }
  for (let b of bookmarksArray) {
    addBookmarkMarker(b);
  }
  syncPlayVisual(false);
  changeVolume();
  resetPlaybackRate();
};

function togglePlayPause() {
  if (player.paused)
    player.play();
  else
    player.pause();
}

function timeToDisplayString(secs) {
  const minutes = Math.floor(secs / 60);
  const seconds = (secs % 60).toFixed(1);
  const m = minutes < 10 ? `0${minutes}` : `${minutes}`;
  const s = (secs % 60) < 10 ? `0${seconds}` : `${seconds}`;
  return `${m}:${s}`;
}

function updateCurrentTime() {
  if ((player.duration ?? 0) == 0)
    return;
  player.currentTime = timeline.value;
  // console.log(`currTime = ${player.currentTime}`);
}

function timeToPercent(t) {
  // console.log(`time %, t = ${t}, max = ${timeline.max}`);
  return (t * 100 / timeline.max);
}

playBtn.addEventListener("click", function () {
  if ((player.duration ?? 0) == 0 || isNaN(player.duration))
    return;
  triggerAudioPop(playBtn);
  togglePlayPause();
});

player.addEventListener("pause", function () {
  syncPlayVisual(false);
});

// Listening for form opened event created by lute/templates/term/_form.html.
window.addEventListener("message", function(event) {
  if (event.data.event === "LuteTermFormOpened" && LUTE_USER_SETTINGS.stop_audio_on_term_form_open) {
    player.pause();
  }
});

player.addEventListener("play", function () {
  syncPlayVisual(true);
});

player.addEventListener("timeupdate", function () {
  // const timelinePosition = (player.currentTime / player.duration) * 100;
  timeline.value = player.currentTime;

  const t = timeline.value;  // quantized value.
  timeline.style.backgroundSize = `${timeToPercent(t)}% 100%`;
  currentTimeElement.textContent = timeToDisplayString(timeline.value);
  lastPlayTime = timeline.value;

  if (bookmarksArray.includes(Number(timeline.value))) toggleBookmarkIcon("on");
  else toggleBookmarkIcon("off");
});

timeline.addEventListener("input", updateCurrentTime);


/* ****************************
 * Ajax post player data updates every 2 seconds.
 */

var last_sent_pos = null;

function post_player_data() {
  const bookid = $('#book_id').val();
  const bookmarks = $('#book_audio_bookmarks').val();
  var currentPosition = player.currentTime;
  // console.log(`posting curr pos = ${currentPosition}`);
  const data = {
    bookid: bookid,
    position: currentPosition,
    bookmarks: bookmarks,
  };
  $.ajax({
    url: '/read/save_player_data',
    method: 'POST',
    data: JSON.stringify(data),
    contentType: "application/json; charset=utf-8"
  }).done(function(d) {
    last_sent_pos = currentPosition;
  });
}

let post_if_changed = function() {
  // console.log(`called post_if_changed, with currTime = ${player.currentTime}`);
  var currentPosition = player.currentTime;
  if (last_sent_pos == currentPosition) {
    // console.log("Same pos, skipping");
    return;
  }
  post_player_data();
};

// Post every 2 seconds, good enough.
function start_player_post_loop() {
  setInterval(post_if_changed, 2000);
}

/* ****************************
 * Volume.
 */

function changeVolume() {
  player.volume = volumeLine.value / 100;
  volumeLine.style.backgroundSize = `${volumeLine.value}% 100%`;
}

volumeLine.addEventListener("input", changeVolume);


/* ****************************
 * Rewind, ff.
 */

const mobileAudioMQ = window.matchMedia("(max-width: 980px)");

function syncSeekStepValue(val, sourceEl) {
  const strVal = String(val);
  if (rewindAmountOption && sourceEl !== rewindAmountOption && rewindAmountOption.value !== strVal) {
    rewindAmountOption.value = strVal;
  }
  if (menuSeekSelect && sourceEl !== menuSeekSelect && menuSeekSelect.value !== strVal) {
    menuSeekSelect.value = strVal;
  }
  if (rewindAmountOption) {
    jumpTimeBy = Number(rewindAmountOption.value) || 5;
  }
}

if (rewindAmountOption) {
  if (menuSeekSelect) menuSeekSelect.value = rewindAmountOption.value;
  rewindAmountOption.addEventListener("change", function () {
    syncSeekStepValue(rewindAmountOption.value, rewindAmountOption);
  });
}

if (menuSeekSelect) {
  menuSeekSelect.addEventListener("change", function () {
    syncSeekStepValue(menuSeekSelect.value, menuSeekSelect);
  });
}

if (ffButton) {
  ffButton.addEventListener("click", function () {
    triggerAudioPop(ffButton);
    player.currentTime = player.currentTime + jumpTimeBy;
  });
}

if (rewindButton) {
  let rewindHoldTimer = null;
  let rewindHoldFired = false;
  let rewindDownX = 0;
  let rewindDownY = 0;
  const cancelRewindHold = function () {
    if (rewindHoldTimer) {
      clearTimeout(rewindHoldTimer);
      rewindHoldTimer = null;
    }
  };
  rewindButton.addEventListener("pointerdown", function (e) {
    if (!mobileAudioMQ.matches) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    rewindHoldFired = false;
    rewindDownX = e.clientX;
    rewindDownY = e.clientY;
    cancelRewindHold();
    rewindHoldTimer = setTimeout(function () {
      rewindHoldTimer = null;
      rewindHoldFired = true;
      player.currentTime = 0;
      triggerAudioPop(rewindButton);
      try {
        if (navigator && typeof navigator.vibrate === "function") navigator.vibrate(14);
      } catch (err) {}
    }, 520);
  }, { passive: true });
  rewindButton.addEventListener("pointermove", function (e) {
    if (!rewindHoldTimer) return;
    if (Math.hypot(e.clientX - rewindDownX, e.clientY - rewindDownY) > 12) {
      cancelRewindHold();
    }
  }, { passive: true });
  rewindButton.addEventListener("pointerup", cancelRewindHold, { passive: true });
  rewindButton.addEventListener("pointercancel", cancelRewindHold, { passive: true });
  rewindButton.addEventListener("contextmenu", function (e) {
    if (mobileAudioMQ.matches) e.preventDefault();
  });
  rewindButton.addEventListener("click", function () {
    if (rewindHoldFired) {
      rewindHoldFired = false;
      return;
    }
    triggerAudioPop(rewindButton);
    player.currentTime = Math.max(0, player.currentTime - jumpTimeBy);
  });
}

if (skipbackButton) {
  skipbackButton.addEventListener("click", function () {
    triggerAudioPop(skipbackButton);
    player.currentTime = 0;
  });
}

/* ****************************
 Playback rate.
 */
function formatPlaybackRate(r) {
  const rounded = Math.round(r * 100) / 100;
  if (Math.abs(rounded * 10 - Math.round(rounded * 10)) < 0.001) {
    return rounded.toFixed(1);
  }
  return rounded.toFixed(2);
}

function syncPlaybackRateUI(rate) {
  const label = formatPlaybackRate(rate);
  if (playbackRateIndicator) playbackRateIndicator.textContent = label;
  if (mobileSpeedBtn) {
    mobileSpeedBtn.textContent = label + "x";
    mobileSpeedBtn.classList.toggle("is-active", Math.abs(rate - 1.0) > 0.01);
  }
}

function setPlaybackRate(rate) {
  let r = Number(rate);
  if (!isFinite(r)) r = 1.0;
  if (r > 10) r = 10;
  if (r < 0.1) r = 0.1;
  player.playbackRate = r;
  syncPlaybackRateUI(player.playbackRate);
}

playbackRateIncButton.addEventListener("click", () => {
  setPlaybackRateDelta(0.1);
});
playbackRateDecButton.addEventListener("click", () => {
  setPlaybackRateDelta(-0.1);
});

playbackRateIndicator.addEventListener("click", resetPlaybackRate);

if (mobileSpeedBtn) {
  mobileSpeedBtn.addEventListener("click", function () {
    const cur = player.playbackRate || 1.0;
    let idx = AUDIO_MOB_SPEEDS.findIndex((s) => s > cur + 0.01);
    if (idx === -1) idx = 0;
    setPlaybackRate(AUDIO_MOB_SPEEDS[idx]);
    triggerAudioPop(mobileSpeedBtn);
  });
}

function setPlaybackRateDelta(delta) {
  setPlaybackRate(Math.round((player.playbackRate + delta) * 100) / 100);
}

function resetPlaybackRate() {
  setPlaybackRate(1.0);
}

syncPlaybackRateUI(player.playbackRate || 1.0);

/* ****************************
 * Toggle player sticky.
 */


pinButton.addEventListener("click", function() {
  // add the class to readpaneleft and not the player itself 
  // so that we can get it's sibling (paneright) to add a bottom margin in css
  // readPaneLeft.classList.toggle("sticky-player");
  readPaneContainer.classList.toggle("sticky-player");
  // save sticky state to local storage
  localStorage.setItem("player-sticky", 1 - Number(playerSticky));
  // remove focus off the button so it doesn't accidentally get activated by spacebar
  pinButton.blur();
});

// remove the sticky if player is not used 
// (to reset added bottom margin to left and right containers)
document.addEventListener("DOMContentLoaded", () => {
  if (playerContainer.getAttribute("style") == "display: none") {
    // const mc = document.querySelector(".right-btm-margin-container");
    // mc.style.marginTop = 0;
    readPaneContainer.classList.remove("sticky-player");
    // readPaneLeft.style.gridTemplateRows = "unset";
  }
});

/* ****************************
 * Bookmark management.
 */

let addBookmarkMarker = function(currtime) {
  // console.log(`adding bookmark for currtime = ${currtime}`);
  const marker = document.createElement("div");
  marker.classList.add(marker_classname_from_time(currtime));
  bookmarkContainer.appendChild(marker);
  marker.style.cssText =
    `position: absolute;
     left: ${timeToPercent(currtime)}%;
     height: calc(var(--timeline-height) + 1px);
     top: 0;
     width: min(5px, 1%);
     transform: translate(-50%, 0);
     background-color: var(--audio-color-2);
     box-sizing: border-box;
     border-radius: 1px;
     user-select: none;
     pointer-events: none;`;
};

let _update_bookmarks_control = function() {
  const bs = bookmarksArray.map(b => `${b}`).join(';');
  $('#book_audio_bookmarks').val(bs);
};

function marker_classname_from_time(timeline_value) {
  return `marker-${timeline_value}`.replace('.', '-');
}

bookmarkSaveDeleteBtn.addEventListener("click", function () {
  // Note that for the time, we use the timeline.value, which has
  // step=0.1 and so is quantized to 0.1 of a second.  Should be good
  // enough.
  triggerAudioPop(bookmarkSaveDeleteBtn);
  const t = Number(timeline.value);

  if (bookmarksArray.includes(t)) deleteBookmark(t);
  else addBookmark(t);

  _update_bookmarks_control();
  post_player_data();
  // console.log(`added ${t} to bookmarksArray ${bookmarksArray}`);
});


function addBookmark(t) {
  if (bookmarksArray.includes(t))
    return;
  addBookmarkMarker(t);
  bookmarksArray.push(t);
  bookmarksArray.sort(function (a, b) {
    return a - b;
  });

  toggleBookmarkIcon("on");
}


function deleteBookmark(t) {
  // const t = timeline.value;
  if (t == null) {
    // console.log('null timeline value.');
    return;
  }
  // console.log(`pre-delete, have ${bookmarksArray}, t = ${t}`);
  const fixedBa = bookmarksArray.map((e) => e.toFixed(1));
  const findt = Number(t).toFixed(1);
  // console.log(`t = ${t}, type = ${typeof(t)}, findt = ${findt}`);
  const ind = fixedBa.indexOf(`${findt}`);
  if (ind == -1) {
    // console.log(`time ${t} not found.`);
    return;
  }

  const mc = marker_classname_from_time(t);
  // console.log(`with tval ${t}, deleting class ${mc}`);
  const markerDiv = document.querySelector(`.${mc}`);
  if (markerDiv) {
    markerDiv.remove();
  }

  bookmarksArray.splice(ind, 1);

  toggleBookmarkIcon("off");
  // _update_bookmarks_control();
  // post_player_data();
  // console.log(`post-delete, have ${bookmarksArray}`);
}

function toggleBookmarkIcon(state) {
  const isOn = state !== "off";
  const url = isOn
    ? 'url("/static/icn/bookmark-on.svg")'
    : 'url("/static/icn/bookmark-off.svg")';

  bookmarkSaveDeleteBtn.style.backgroundImage = url;
  bookmarkSaveDeleteBtn.classList.toggle("is-bookmarked", isOn);
  setMobSvg(
    bookmarkSaveDeleteBtn,
    isOn ? AUDIO_MOB_ICONS.bookmarkOn : AUDIO_MOB_ICONS.bookmarkOff
  );
}


/* ****************************
 * Bookmark navigation.
 */

bookmarkPrevBtn.addEventListener("click", function () {
  triggerAudioPop(bookmarkPrevBtn);
  jumpToBookmark("prev");
});

bookmarkNextBtn.addEventListener("click", function () {
  triggerAudioPop(bookmarkNextBtn);
  jumpToBookmark("next");
});

function jumpToBookmark(oper) {
  if (lastPlayTime == null)
    lastPlayTime = 0;
  // console.log(`jumpToBookmark from time ${lastPlayTime}, currently have ${bookmarksArray}`);

  let ind;

  // Note for the findIndex, we have to use Number(d), as it
  // appears that javascript can sometimes do string comparisons.
  // e.g., if I had bookmarks [ 93.4, 224, 600 ], jumping backwards
  // from 224 doesn't find 93.4, because "93.4" > "224".
  if (oper === "next") {
    ind = bookmarksArray.findIndex((d) => Number(d) > lastPlayTime);
  }
  else {
    ind = bookmarksArray.findLastIndex((d) => Number(d) < lastPlayTime);
  }
  if (ind == -1) {
    // console.log('not found');
    return;
  }
  
  const m = bookmarksArray[ind];
  // console.log(`ind is ${ind} => bookmarksArray entry ${m}`);
  timeline.value = m;
  lastPlayTime = m;
  updateCurrentTime();
  post_player_data();
}


/* ****************************
 * Keyboard shortcuts
 */

window.addEventListener("keydown", function (e) {
  if (!document.body.classList.contains("has-classic-audio")) {
    return;
  }
  const tag = (e.target?.tagName || "").toUpperCase();
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || e.target?.isContentEditable) {
    return;
  }
  const modal = document.getElementById("ai-global-settings-modal");
  if (modal && modal.classList.contains("open")) {
    return;
  }
  if (window.LutePcTermCard && typeof window.LutePcTermCard.isAnyModalOpen === "function" && window.LutePcTermCard.isAnyModalOpen()) {
    return;
  }
  if (e.code == "Space") {
    e.preventDefault();
    togglePlayPause();
  }
});

if (playerContainer) {
  playerContainer.addEventListener("click", function (e) {
    if (window.innerWidth <= 980) return;
    const btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if (btn && typeof btn.blur === "function") {
      setTimeout(function () { try { btn.blur(); } catch (err) {} }, 0);
    }
  }, true);
}

// make player sticky when container width is too small
const resizeObserver = new ResizeObserver(([change]) => {
  if ((change.contentRect.width < 530) && (playerContainer.getAttribute("style") !== "display: none")) {
    readPaneContainer.classList.add("sticky-player");
  }
});

resizeObserver.observe(readPaneLeft);

// Track floating classic audio dock height for mobile text & lookup clearance
(function wireAudioDockHeightObserver() {
  if (!playerContainer) return;

  function syncAudioDockHeight() {
    if (mobileAudioMQ.matches && !document.body.classList.contains("has-media-book")) {
      const disp = window.getComputedStyle(playerContainer).display;
      const h = disp !== "none" ? Math.ceil(playerContainer.getBoundingClientRect().height) : 0;
      if (h > 0) {
        document.documentElement.style.setProperty("--audio-mob-dock-h", h + "px");
      } else {
        document.documentElement.style.removeProperty("--audio-mob-dock-h");
      }
    } else {
      document.documentElement.style.removeProperty("--audio-mob-dock-h");
    }
  }

  syncAudioDockHeight();
  document.addEventListener("DOMContentLoaded", function () {
    syncAudioDockHeight();
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(syncAudioDockHeight);
    }
  });
  window.addEventListener("resize", syncAudioDockHeight, { passive: true });
  if (window.ResizeObserver) {
    new ResizeObserver(syncAudioDockHeight).observe(playerContainer);
  }
  if (window.MutationObserver) {
    new MutationObserver(syncAudioDockHeight).observe(playerContainer, {
      attributes: true,
      attributeFilter: ["style", "class"]
    });
  }
})();