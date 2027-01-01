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
const pcSettingsBtn = document.querySelector("#audio-pc-settings-btn");
const pcSettingsPopover = document.querySelector("#audio-pc-settings-popover");
const pcExpandBtn = document.querySelector("#audio-pc-expand-btn");
const pcPosBtn = document.querySelector("#audio-pc-pos-btn");
const pcAutohideBtn = document.querySelector("#audio-pc-autohide-btn");
const pcDockHotzone = document.querySelector("#audio-pc-dock-hotzone");
const pcScrubTooltip = document.querySelector("#audio-pc-scrub-tooltip");
const pcVolWrap = document.querySelector("#audio-pc-vol-wrap");
const pcMuteBtn = document.querySelector("#audio-pc-mute-btn");
const pcVolSlider = document.querySelector("#audio-pc-vol-slider");
const mobileAudioMQ = window.matchMedia("(max-width: 980px)");
const PC_AUDIO_AUTOHIDE_KEY = "lute_pc_audio_autohide";

let pcAutohideHideTimer = null;
let pcHotzoneHover = false;
let pcPlayerHover = false;
let pcTimelineDragging = false;
let pcVolDragging = false;

var bookmarksArray = [];
let lastPlayTime = null;
let lastNonZeroVolume = 100;
let pcRestartArmed = false;
let pcRestartArmTimer = null;
let pcPopEls = null;
let pendingClassicFlipRect = null;
let playerSticky = localStorage.getItem("player-sticky") ?? 0;
// make player sticky on the bottom if option is set OR window width is tablet width
if (playerSticky != 0 || mediaTablet.matches) readPaneContainer.classList.add("sticky-player");

const AUDIO_MOB_SPEEDS = [0.75, 1, 1.25, 1.5, 2];

const AUDIO_MOB_ICONS = {
  play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="6,4 20,12 6,20"/></svg>',
  pause: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
  rewind: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  ff: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
  bookmarkOff: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
  bookmarkOn: '<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
  prevBkm: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
  nextBkm: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
  gear: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  expandPanels: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/><path d="M12 9l-3 3 3 3"/></svg>',
  volOn: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
  volMute: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
  restart: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/></svg>',
  dockLeft: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="5" x2="4" y2="19"/><polyline points="14 7 9 12 14 17"/><line x1="9" y1="12" x2="20" y2="12"/></svg>',
  dockRight: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="20" y1="5" x2="20" y2="19"/><polyline points="10 7 15 12 10 17"/><line x1="4" y1="12" x2="15" y2="12"/></svg>',
  dockHide: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="7 10 12 15 17 10"/><line x1="5" y1="19" x2="19" y2="19"/></svg>',
  dockPin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="7 14 12 9 17 14"/><line x1="5" y1="19" x2="19" y2="19"/></svg>',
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
if (ffButton) {
  setMobSvg(ffButton, AUDIO_MOB_ICONS.ff);
  ffButton.setAttribute("aria-label", "Forward");
}
if (bookmarkSaveDeleteBtn) {
  setMobSvg(bookmarkSaveDeleteBtn, AUDIO_MOB_ICONS.bookmarkOff);
  bookmarkSaveDeleteBtn.setAttribute("aria-label", "Toggle bookmark");
}
if (bookmarkPrevBtn) {
  setMobSvg(bookmarkPrevBtn, AUDIO_MOB_ICONS.prevBkm);
  bookmarkPrevBtn.setAttribute("aria-label", "Previous bookmark");
  if (!mobileAudioMQ.matches) bookmarkPrevBtn.title = "Previous bookmark ([)";
}
if (bookmarkNextBtn) {
  setMobSvg(bookmarkNextBtn, AUDIO_MOB_ICONS.nextBkm);
  bookmarkNextBtn.setAttribute("aria-label", "Next bookmark");
  if (!mobileAudioMQ.matches) bookmarkNextBtn.title = "Next bookmark (])";
}
if (!mobileAudioMQ.matches) {
  if (pcSettingsBtn) {
    setMobSvg(pcSettingsBtn, AUDIO_MOB_ICONS.gear);
    pcSettingsBtn.setAttribute("aria-label", "Audio settings");
  }
  if (pcExpandBtn) {
    setMobSvg(pcExpandBtn, AUDIO_MOB_ICONS.expandPanels);
    pcExpandBtn.setAttribute("aria-label", "Show side panels");
  }
  if (pcMuteBtn) {
    setMobSvg(pcMuteBtn, AUDIO_MOB_ICONS.volOn);
    pcMuteBtn.setAttribute("aria-label", "Mute");
  }
  syncPcMiniPosBtnUI();
  syncPcAutohideUI();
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
let audioMetadataLoaded = false;
let playerPostLoopStarted = false;

player.onloadedmetadata = function () {
  audioMetadataLoaded = true;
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
  syncBookmarkNavState();
  refreshPcPopoverTime();
};

function togglePlayPause() {
  if (player.paused)
    player.play();
  else
    player.pause();
}

function formatPcTime(secs) {
  const s = Math.max(0, Math.floor(Number(secs) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${m < 10 ? "0" : ""}${m}:${r < 10 ? "0" : ""}${r}`;
  }
  return `${m < 10 ? "0" : ""}${m}:${r < 10 ? "0" : ""}${r}`;
}

function timeToDisplayString(secs) {
  if (!mobileAudioMQ.matches) {
    return formatPcTime(secs);
  }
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
  post_if_changed();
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

  syncBookmarkNavState();
  refreshPcPopoverTime();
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
  if (playerPostLoopStarted) return;
  playerPostLoopStarted = true;
  setInterval(post_if_changed, 2000);
}

function flush_player_data_keepalive() {
  if (!playerPostLoopStarted) return;
  if (!document.body || !document.body.classList.contains("has-classic-audio")) return;
  if (!player || !player.src) return;

  const bookid = $('#book_id').val();
  if (!bookid) return;

  const currentPosition = Number(player.currentTime);
  if (!isFinite(currentPosition) || currentPosition < 0) return;

  // Never clobber an existing server position with 0 before metadata has loaded.
  const initialPos = parseFloat($('#book_audio_current_pos').val() || "0") || 0;
  if (!audioMetadataLoaded && currentPosition === 0 && initialPos > 0) return;

  if (last_sent_pos != null && Math.abs(Number(last_sent_pos) - currentPosition) < 0.05) {
    return;
  }

  const bookmarks = $('#book_audio_bookmarks').val() || "";
  const payloadStr = JSON.stringify({
    bookid: bookid,
    position: currentPosition,
    bookmarks: bookmarks,
  });

  let sent = false;
  try {
    if (navigator && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payloadStr], { type: "application/json; charset=utf-8" });
      sent = navigator.sendBeacon('/read/save_player_data', blob);
    }
  } catch (e) {
    sent = false;
  }

  if (!sent && typeof fetch === "function") {
    try {
      fetch('/read/save_player_data', {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: true,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: payloadStr
      }).catch(function () {});
      sent = true;
    } catch (e) {}
  }

  if (sent) {
    last_sent_pos = currentPosition;
  }
}

window.addEventListener("pagehide", flush_player_data_keepalive);
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "hidden") {
    flush_player_data_keepalive();
  }
});

/* ****************************
 * Volume.
 */

function changeVolume() {
  const val = Number(volumeLine.value) || 0;
  player.volume = val / 100;
  volumeLine.style.backgroundSize = `${val}% 100%`;
  if (val > 0) lastNonZeroVolume = val;
  syncPcVolumeUI(val);
}

volumeLine.addEventListener("input", changeVolume);


/* ****************************
 * Rewind, ff.
 */

function syncPcSeekTitles() {
  if (mobileAudioMQ.matches) return;
  if (rewindButton) rewindButton.title = `Rewind ${jumpTimeBy}s (J)`;
  if (ffButton) ffButton.title = `Forward ${jumpTimeBy}s (L)`;
}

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
  syncPcSeekTitles();
  syncPcStepPills();
}

syncPcSeekTitles();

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
  if (pcPopEls && pcPopEls.rateReset) {
    pcPopEls.rateReset.textContent = label + "x";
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
  syncBookmarkNavState();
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
  syncBookmarkNavState();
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
  toggleBookmarkIcon("on");
  syncBookmarkNavState();
  post_player_data();
}

function syncBookmarkNavState() {
  if (mobileAudioMQ.matches) return;
  const cur = Number(lastPlayTime != null ? lastPlayTime : timeline ? timeline.value : 0);
  const hasPrev = bookmarksArray.some((d) => Number(d) < cur - 0.05);
  const hasNext = bookmarksArray.some((d) => Number(d) > cur + 0.05);
  if (bookmarkPrevBtn) bookmarkPrevBtn.classList.toggle("is-muted-disabled", !hasPrev);
  if (bookmarkNextBtn) bookmarkNextBtn.classList.toggle("is-muted-disabled", !hasNext);
  if (pcSettingsPopover && pcSettingsPopover.classList.contains("is-open")) {
    renderPcPopoverBookmarks();
  }
}

/* ****************************
 * PC Classic Audio Settings Popover & Helpers (> 980px)
 */

function syncPcVolumeUI(val) {
  if (mobileAudioMQ.matches) return;
  const v = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
  if (pcVolSlider) {
    if (document.activeElement !== pcVolSlider) {
      pcVolSlider.value = String(v);
    }
    pcVolSlider.style.setProperty("--pc-vol-pct", v + "%");
    pcVolSlider.title = "Volume " + v + "%";
  }
  if (pcMuteBtn) {
    setMobSvg(pcMuteBtn, v <= 0 ? AUDIO_MOB_ICONS.volMute : AUDIO_MOB_ICONS.volOn);
    pcMuteBtn.setAttribute("aria-label", v <= 0 ? "Unmute" : "Mute");
    pcMuteBtn.title = v <= 0 ? "Unmute" : "Mute (" + v + "%)";
  }
}

function isPcAudioFloatingLeft() {
  if (mobileAudioMQ.matches || !document.body) return false;
  if (!document.body.classList.contains("has-classic-audio")) return false;
  if (document.body.classList.contains("has-media-book")) return false;
  if (document.body.classList.contains("media-fullscreen-active")) return false;
  const html = document.documentElement;
  return html.getAttribute("data-pc-panels-hidden") === "1" || html.getAttribute("data-pc-mini-pos") === "left";
}

function isPcAudioAutohideEnabled() {
  try {
    return localStorage.getItem(PC_AUDIO_AUTOHIDE_KEY) === "1";
  } catch (e) {
    return false;
  }
}

function isPcClassicAudioAutoHiddenClosed() {
  return Boolean(
    isPcAudioFloatingLeft() &&
    isPcAudioAutohideEnabled() &&
    playerContainer &&
    !playerContainer.classList.contains("is-pc-autohide-open")
  );
}

function isPcAutohidePointerInside() {
  if (playerContainer && typeof playerContainer.matches === "function" && playerContainer.matches(":hover")) {
    return true;
  }
  if (pcDockHotzone && typeof pcDockHotzone.matches === "function" && pcDockHotzone.matches(":hover")) {
    return true;
  }
  return false;
}

function canClosePcAutohide() {
  if (pcHotzoneHover || pcPlayerHover || isPcAutohidePointerInside() || pcTimelineDragging || pcVolDragging) return false;
  if (pcSettingsPopover && pcSettingsPopover.classList.contains("is-open")) return false;
  if (pcVolWrap && pcVolWrap.classList.contains("is-dragging")) return false;
  if (playerContainer && document.activeElement && playerContainer.contains(document.activeElement)) return false;
  return true;
}

function clearPcAutohideTimer() {
  if (pcAutohideHideTimer) {
    clearTimeout(pcAutohideHideTimer);
    pcAutohideHideTimer = null;
  }
}

function openPcAutohideDock() {
  if (!isPcAudioFloatingLeft() || !isPcAudioAutohideEnabled()) return;
  clearPcAutohideTimer();
  if (playerContainer) playerContainer.classList.add("is-pc-autohide-open");
  if (pcDockHotzone) pcDockHotzone.classList.add("is-dock-open");
}

function scheduleClosePcAutohideDock(delayMs) {
  clearPcAutohideTimer();
  if (!isPcAudioFloatingLeft() || !isPcAudioAutohideEnabled()) return;
  if (!canClosePcAutohide()) return;
  const ms = typeof delayMs === "number" ? delayMs : 320;
  pcAutohideHideTimer = setTimeout(function () {
    pcAutohideHideTimer = null;
    if (!isPcAudioFloatingLeft() || !isPcAudioAutohideEnabled()) return;
    if (!canClosePcAutohide()) return;
    if (playerContainer) playerContainer.classList.remove("is-pc-autohide-open");
    if (pcDockHotzone) pcDockHotzone.classList.remove("is-dock-open");
  }, ms);
}

function syncPcAutohideUI() {
  const enabled = isPcAudioAutohideEnabled();
  if (!mobileAudioMQ.matches && enabled) {
    document.documentElement.setAttribute("data-pc-audio-autohide", "1");
  } else {
    document.documentElement.removeAttribute("data-pc-audio-autohide");
  }
  if (pcAutohideBtn) {
    setMobSvg(pcAutohideBtn, enabled ? AUDIO_MOB_ICONS.dockPin : AUDIO_MOB_ICONS.dockHide);
    pcAutohideBtn.classList.toggle("is-active", enabled);
    pcAutohideBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
    const label = enabled ? "Pin audio bar (always visible)" : "Auto-hide audio bar (dock)";
    pcAutohideBtn.title = label;
    pcAutohideBtn.setAttribute("aria-label", label);
  }
  if (!isPcAudioFloatingLeft() || !enabled) {
    clearPcAutohideTimer();
    if (playerContainer) playerContainer.classList.remove("is-pc-autohide-open");
    if (pcDockHotzone) pcDockHotzone.classList.remove("is-dock-open");
  }
}

function isClassicAudioVisibleForFlip() {
  if (mobileAudioMQ.matches || !playerContainer) return null;
  if (!document.body.classList.contains("has-classic-audio")) return null;
  if (isPcClassicAudioAutoHiddenClosed()) return null;
  const cs = window.getComputedStyle(playerContainer);
  if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return null;
  const r = playerContainer.getBoundingClientRect();
  return (r.width > 40 && r.height > 20) ? r : null;
}

let syncPcClassicAudioDockHeight = null;
let pendingClassicFooterWasVisible = false;

function isPcReadingFooterVisible() {
  if (mobileAudioMQ.matches || window.innerWidth <= 980) return false;
  const footer = document.getElementById("reading-footer");
  if (!footer) return false;
  const r = footer.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight || 0;
  return r.height > 0 && r.top < vh && r.bottom > 0;
}

function ensurePcFooterClearsClassicPlayer(wasVisible) {
  if (!wasVisible || mobileAudioMQ.matches || window.innerWidth <= 980 || !playerContainer) return;
  if (isPcAudioAutohideEnabled()) return;
  const footer = document.getElementById("reading-footer");
  if (!footer) return;
  const vh = window.innerHeight || document.documentElement.clientHeight || 0;
  const barH = Math.ceil(playerContainer.offsetHeight || 86);
  const safeBottom = vh - (barH + 18 + 16);
  const fr = footer.getBoundingClientRect();
  const overlap = Math.ceil(fr.bottom - safeBottom);
  if (overlap > 2) {
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({ top: overlap, behavior: reduced ? "auto" : "smooth" });
  }
}

function runClassicAudioFlip(fromRect) {
  if (!playerContainer) return;
  const cleanup = function () {
    playerContainer.classList.remove("is-pc-flipping");
    playerContainer._pcFlipAnim = null;
  };
  if (mobileAudioMQ.matches || !fromRect || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) || typeof playerContainer.animate !== "function") {
    cleanup();
    return;
  }
  if (playerContainer._pcFlipAnim) {
    try { playerContainer._pcFlipAnim.cancel(); } catch (err) {}
    playerContainer._pcFlipAnim = null;
  }
  playerContainer.classList.add("is-pc-flipping");
  void playerContainer.offsetWidth;
  const toRect = playerContainer.getBoundingClientRect();
  if (toRect.width <= 40 || toRect.height <= 20) {
    cleanup();
    return;
  }
  const dx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
  const dy = (fromRect.top + fromRect.height / 2) - (toRect.top + toRect.height / 2);
  if (Math.hypot(dx, dy) < 4) {
    cleanup();
    return;
  }
  const baseT = window.getComputedStyle(playerContainer).transform;
  const hasBase = baseT && baseT !== "none";
  const startT = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) ${hasBase ? baseT + " " : ""}scale(0.96)`;
  const endT = `${hasBase ? baseT : "translate3d(0, 0, 0)"} scale(1)`;
  try {
    const anim = playerContainer.animate(
      [{ transform: startT }, { transform: endT }],
      { duration: 310, easing: "cubic-bezier(0.22, 1.04, 0.36, 1)" }
    );
    playerContainer._pcFlipAnim = anim;
    anim.onfinish = cleanup;
    anim.oncancel = cleanup;
  } catch (err) {
    cleanup();
  }
}

window.LuteClassicAudioBeforePanelsChange = function () {
  pendingClassicFlipRect = isClassicAudioVisibleForFlip();
  pendingClassicFooterWasVisible = isPcReadingFooterVisible();
  if (pendingClassicFlipRect && playerContainer && !mobileAudioMQ.matches) {
    playerContainer.classList.add("is-pc-flipping");
  }
};

window.LuteClassicAudioAfterPanelsChange = function () {
  const fromRect = pendingClassicFlipRect;
  const footerWasVisible = pendingClassicFooterWasVisible;
  pendingClassicFlipRect = null;
  pendingClassicFooterWasVisible = false;
  if (mobileAudioMQ.matches) {
    if (playerContainer) playerContainer.classList.remove("is-pc-flipping");
    return;
  }
  closePcSettingsPopover();
  syncPcMiniPosBtnUI();
  syncPcAutohideUI();
  if (typeof syncPcClassicAudioDockHeight === "function") syncPcClassicAudioDockHeight();
  if (fromRect) {
    runClassicAudioFlip(fromRect);
  } else if (playerContainer) {
    playerContainer.classList.remove("is-pc-flipping");
  }
  if (document.documentElement.getAttribute("data-pc-panels-hidden") === "1") {
    ensurePcFooterClearsClassicPlayer(footerWasVisible);
  }
};

function syncPcMiniPosBtnUI() {
  if (mobileAudioMQ.matches || !pcPosBtn) return;
  const isLeft = document.documentElement.getAttribute("data-pc-mini-pos") === "left";
  const label = isLeft ? "Move mini-player right" : "Move mini-player left";
  setMobSvg(pcPosBtn, isLeft ? AUDIO_MOB_ICONS.dockRight : AUDIO_MOB_ICONS.dockLeft);
  pcPosBtn.classList.toggle("is-active", isLeft);
  pcPosBtn.title = label;
  pcPosBtn.setAttribute("aria-label", label);
}

function positionPcSettingsPopover() {
  if (!pcSettingsPopover || !pcSettingsBtn) return;
  const btnRect = pcSettingsBtn.getBoundingClientRect();
  if (!btnRect.width && !btnRect.height) return;
  const bottom = Math.max(12, Math.round(window.innerHeight - btnRect.top + 10));
  const right = Math.max(12, Math.min(window.innerWidth - 304, Math.round(window.innerWidth - btnRect.right)));
  pcSettingsPopover.style.bottom = bottom + "px";
  pcSettingsPopover.style.right = right + "px";
}

function syncPcStepPills() {
  if (!pcPopEls || !pcPopEls.stepBtns) return;
  const cur = String(jumpTimeBy || 5);
  pcPopEls.stepBtns.forEach((btn) => {
    btn.classList.toggle("is-active", btn.getAttribute("data-pc-step") === cur);
  });
}

function refreshPcPopoverTime() {
  if (!pcPopEls || !pcPopEls.timeEl) return;
  pcPopEls.timeEl.textContent = formatPcTime(timeline ? timeline.value : 0);
}

function disarmPcRestart() {
  pcRestartArmed = false;
  if (pcRestartArmTimer) {
    clearTimeout(pcRestartArmTimer);
    pcRestartArmTimer = null;
  }
  if (pcPopEls && pcPopEls.restartBtn && pcPopEls.restartLabel) {
    pcPopEls.restartBtn.classList.remove("is-armed");
    pcPopEls.restartLabel.textContent = "Restart to 0:00";
  }
}

function renderPcPopoverBookmarks() {
  if (!pcPopEls || !pcPopEls.bkmList || !pcPopEls.bkmCount) return;
  const sorted = bookmarksArray.slice().map(Number).filter(isFinite).sort((a, b) => a - b);
  pcPopEls.bkmCount.textContent = String(sorted.length);
  const cur = Number(timeline ? timeline.value : 0);
  pcPopEls.bkmList.innerHTML = "";
  if (sorted.length === 0) {
    const empty = document.createElement("div");
    empty.className = "audio-pc-pop-empty";
    empty.textContent = "No saved bookmarks yet.";
    pcPopEls.bkmList.appendChild(empty);
    return;
  }
  sorted.forEach((t) => {
    const row = document.createElement("div");
    row.className = "audio-pc-bkm-row" + (Math.abs(t - cur) <= 0.6 ? " is-current" : "");
    const left = document.createElement("button");
    left.type = "button";
    left.className = "audio-pc-bkm-jump";
    left.innerHTML = '<span class="audio-pc-bkm-dot" aria-hidden="true"></span><span>' + formatPcTime(t) + "</span>";
    left.addEventListener("click", function (e) {
      e.stopPropagation();
      timeline.value = t;
      lastPlayTime = t;
      updateCurrentTime();
      toggleBookmarkIcon("on");
      syncBookmarkNavState();
      refreshPcPopoverTime();
      post_player_data();
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "audio-pc-bkm-del";
    del.setAttribute("aria-label", "Delete bookmark " + formatPcTime(t));
    del.title = "Delete bookmark";
    del.textContent = "×";
    del.addEventListener("click", function (e) {
      e.stopPropagation();
      deleteBookmark(t);
      _update_bookmarks_control();
      post_player_data();
    });

    row.appendChild(left);
    row.appendChild(del);
    pcPopEls.bkmList.appendChild(row);
  });
}

function closePcSettingsPopover() {
  if (!pcSettingsPopover) return;
  pcSettingsPopover.classList.remove("is-open");
  pcSettingsPopover.setAttribute("aria-hidden", "true");
  if (pcSettingsBtn) {
    pcSettingsBtn.classList.remove("is-active");
    pcSettingsBtn.setAttribute("aria-expanded", "false");
  }
  disarmPcRestart();
  scheduleClosePcAutohideDock(320);
}

function buildPcSettingsPopoverOnce() {
  if (!pcSettingsPopover || pcPopEls) return;
  // Portal to document.body so Chromium never traps backdrop-filter inside a parent backdrop root
  if (pcSettingsPopover.parentElement !== document.body) {
    document.body.appendChild(pcSettingsPopover);
  }
  const steps = [3, 5, 10, 30, 60];
  pcSettingsPopover.innerHTML =
    '<div class="audio-pc-pop-hdr">' +
      '<span class="audio-pc-pop-title">Audio settings</span>' +
      '<span class="audio-pc-pop-time" id="audio-pc-pop-time">00:00</span>' +
    "</div>" +
    '<div class="audio-pc-pop-sec">' +
      '<div class="audio-pc-pop-label">Seek step</div>' +
      '<div class="audio-pc-seg-row">' +
        steps.map((s) => `<button type="button" class="audio-pc-seg-btn" data-pc-step="${s}">${s}s</button>`).join("") +
      "</div>" +
    "</div>" +
    '<div class="audio-pc-pop-row-between">' +
      '<span class="audio-pc-pop-label">Fine speed</span>' +
      '<div class="audio-pc-rate-row">' +
        '<button type="button" class="audio-pc-mini-btn" id="audio-pc-rate-dec" aria-label="Decrease speed">−</button>' +
        '<button type="button" class="audio-pc-rate-reset" id="audio-pc-rate-reset" title="Reset speed to 1.0x">1.0x</button>' +
        '<button type="button" class="audio-pc-mini-btn" id="audio-pc-rate-inc" aria-label="Increase speed">+</button>' +
      "</div>" +
    "</div>" +
    '<button type="button" class="audio-pc-restart-btn" id="audio-pc-restart-btn">' +
      AUDIO_MOB_ICONS.restart +
      '<span id="audio-pc-restart-label">Restart to 0:00</span>' +
    "</button>" +
    '<div class="audio-pc-pop-sec audio-pc-pop-bkm-sec">' +
      '<div class="audio-pc-pop-row-between">' +
        '<span class="audio-pc-pop-label">Saved bookmarks (<span id="audio-pc-bkm-count">0</span>)</span>' +
      "</div>" +
      '<div class="audio-pc-pop-bkm-list" id="audio-pc-pop-bkm-list"></div>' +
    "</div>";

  pcPopEls = {
    timeEl: pcSettingsPopover.querySelector("#audio-pc-pop-time"),
    stepBtns: Array.from(pcSettingsPopover.querySelectorAll("[data-pc-step]")),
    rateDec: pcSettingsPopover.querySelector("#audio-pc-rate-dec"),
    rateReset: pcSettingsPopover.querySelector("#audio-pc-rate-reset"),
    rateInc: pcSettingsPopover.querySelector("#audio-pc-rate-inc"),
    restartBtn: pcSettingsPopover.querySelector("#audio-pc-restart-btn"),
    restartLabel: pcSettingsPopover.querySelector("#audio-pc-restart-label"),
    bkmCount: pcSettingsPopover.querySelector("#audio-pc-bkm-count"),
    bkmList: pcSettingsPopover.querySelector("#audio-pc-pop-bkm-list")
  };

  pcSettingsPopover.addEventListener("click", function (e) {
    e.stopPropagation();
  });

  pcPopEls.stepBtns.forEach((btn) => {
    btn.addEventListener("click", function () {
      const val = btn.getAttribute("data-pc-step");
      syncSeekStepValue(val, null);
      triggerAudioPop(btn);
    });
  });

  if (pcPopEls.rateDec) {
    pcPopEls.rateDec.addEventListener("click", function () {
      setPlaybackRateDelta(-0.1);
      triggerAudioPop(pcPopEls.rateDec);
    });
  }
  if (pcPopEls.rateInc) {
    pcPopEls.rateInc.addEventListener("click", function () {
      setPlaybackRateDelta(0.1);
      triggerAudioPop(pcPopEls.rateInc);
    });
  }
  if (pcPopEls.rateReset) {
    pcPopEls.rateReset.addEventListener("click", function () {
      resetPlaybackRate();
      triggerAudioPop(pcPopEls.rateReset);
    });
  }

  if (pcPopEls.restartBtn) {
    pcPopEls.restartBtn.addEventListener("click", function () {
      if (!pcRestartArmed) {
        pcRestartArmed = true;
        pcPopEls.restartBtn.classList.add("is-armed");
        if (pcPopEls.restartLabel) pcPopEls.restartLabel.textContent = "Click again to confirm 0:00";
        if (pcRestartArmTimer) clearTimeout(pcRestartArmTimer);
        pcRestartArmTimer = setTimeout(disarmPcRestart, 3000);
        return;
      }
      disarmPcRestart();
      player.currentTime = 0;
      timeline.value = 0;
      lastPlayTime = 0;
      updateCurrentTime();
      refreshPcPopoverTime();
      syncBookmarkNavState();
      post_player_data();
      triggerAudioPop(pcPopEls.restartBtn);
    });
  }

  syncPcStepPills();
  syncPcVolumeUI(volumeLine ? volumeLine.value : 100);
  syncPlaybackRateUI(player.playbackRate || 1.0);
  refreshPcPopoverTime();
  renderPcPopoverBookmarks();
}

if (pcSettingsBtn && pcSettingsPopover) {
  if (!mobileAudioMQ.matches) {
    buildPcSettingsPopoverOnce();
  }
  pcSettingsBtn.addEventListener("click", function (e) {
    if (mobileAudioMQ.matches) return;
    e.preventDefault();
    e.stopPropagation();
    const opening = !pcSettingsPopover.classList.contains("is-open");
    triggerAudioPop(pcSettingsBtn);
    if (opening) {
      buildPcSettingsPopoverOnce();
      disarmPcRestart();
      syncPcStepPills();
      syncPcVolumeUI(volumeLine ? volumeLine.value : 100);
      syncPlaybackRateUI(player.playbackRate || 1.0);
      refreshPcPopoverTime();
      renderPcPopoverBookmarks();
      positionPcSettingsPopover();
      pcSettingsPopover.classList.add("is-open");
      pcSettingsPopover.setAttribute("aria-hidden", "false");
      pcSettingsBtn.classList.add("is-active");
      pcSettingsBtn.setAttribute("aria-expanded", "true");
    } else {
      closePcSettingsPopover();
    }
  });

  window.addEventListener("resize", function () {
    if (pcSettingsPopover.classList.contains("is-open")) {
      positionPcSettingsPopover();
    }
  }, { passive: true });

  document.addEventListener("click", function (e) {
    if (!pcSettingsPopover.classList.contains("is-open")) return;
    if (pcSettingsPopover.contains(e.target) || pcSettingsBtn.contains(e.target)) return;
    closePcSettingsPopover();
  });

  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (pcSettingsPopover.classList.contains("is-open")) {
        closePcSettingsPopover();
      }
      syncPcMiniPosBtnUI();
      syncPcAutohideUI();
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-pc-panels-hidden", "data-pc-mini-pos"]
    });
  }
}

if (pcPosBtn) {
  pcPosBtn.addEventListener("click", function (e) {
    if (mobileAudioMQ.matches) return;
    e.preventDefault();
    e.stopPropagation();
    const fromRect = isClassicAudioVisibleForFlip();
    const footerWasVisible = isPcReadingFooterVisible();
    if (fromRect && playerContainer) playerContainer.classList.add("is-pc-flipping");
    const next = document.documentElement.getAttribute("data-pc-mini-pos") === "left" ? "right" : "left";
    if (next === "left") {
      document.documentElement.setAttribute("data-pc-mini-pos", "left");
    } else {
      document.documentElement.removeAttribute("data-pc-mini-pos");
    }
    try { localStorage.setItem("lute_pc_mini_pos", next); } catch (err) {}
    closePcSettingsPopover();
    syncPcMiniPosBtnUI();
    syncPcAutohideUI();
    if (typeof syncPcClassicAudioDockHeight === "function") syncPcClassicAudioDockHeight();
    triggerAudioPop(pcPosBtn);
    runClassicAudioFlip(fromRect);
    if (next === "left") {
      ensurePcFooterClearsClassicPlayer(footerWasVisible);
    }
    window.dispatchEvent(new CustomEvent("lute:pc-mini-pos-changed", { detail: { pos: next } }));
  });
}

window.addEventListener("lute:pc-mini-pos-changed", syncPcMiniPosBtnUI);

if (pcExpandBtn) {
  pcExpandBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    triggerAudioPop(pcExpandBtn);
    if (window.LutePcTermCard && typeof window.LutePcTermCard.togglePanelsHidden === "function") {
      window.LutePcTermCard.togglePanelsHidden();
    } else {
      const hdrToggle = document.getElementById("pc-hdr-panels-toggle-btn");
      if (hdrToggle) hdrToggle.click();
    }
  });
}

if (pcAutohideBtn) {
  pcAutohideBtn.addEventListener("click", function (e) {
    if (mobileAudioMQ.matches) return;
    e.preventDefault();
    e.stopPropagation();
    const next = isPcAudioAutohideEnabled() ? "0" : "1";
    try { localStorage.setItem(PC_AUDIO_AUTOHIDE_KEY, next); } catch (err) {}
    closePcSettingsPopover();
    clearPcAutohideTimer();
    if (next === "1") {
      pcPlayerHover = false;
      pcHotzoneHover = false;
      if (playerContainer) playerContainer.classList.remove("is-pc-autohide-open");
      if (pcDockHotzone) pcDockHotzone.classList.remove("is-dock-open");
    }
    triggerAudioPop(pcAutohideBtn);
    syncPcAutohideUI();
    if (typeof pcAutohideBtn.blur === "function") {
      setTimeout(function () { try { pcAutohideBtn.blur(); } catch (err) {} }, 0);
    }
  });
}

if (pcDockHotzone) {
  pcDockHotzone.addEventListener("pointerenter", function (e) {
    if (mobileAudioMQ.matches || e.pointerType !== "mouse") return;
    pcHotzoneHover = true;
    openPcAutohideDock();
  });
  pcDockHotzone.addEventListener("pointerleave", function (e) {
    pcHotzoneHover = false;
    if (e.relatedTarget && playerContainer && playerContainer.contains(e.relatedTarget)) {
      pcPlayerHover = true;
      clearPcAutohideTimer();
      return;
    }
    scheduleClosePcAutohideDock(320);
  });
}

if (playerContainer) {
  playerContainer.addEventListener("pointerenter", function (e) {
    if (mobileAudioMQ.matches || e.pointerType !== "mouse") return;
    pcPlayerHover = true;
    openPcAutohideDock();
  });
  playerContainer.addEventListener("pointerleave", function (e) {
    pcPlayerHover = false;
    if (e.relatedTarget && pcDockHotzone && pcDockHotzone.contains(e.relatedTarget)) {
      pcHotzoneHover = true;
      clearPcAutohideTimer();
      return;
    }
    pcHotzoneHover = false;
    scheduleClosePcAutohideDock(320);
  });
  playerContainer.addEventListener("focusin", function () {
    if (mobileAudioMQ.matches) return;
    openPcAutohideDock();
  });
  playerContainer.addEventListener("focusout", function () {
    if (mobileAudioMQ.matches) return;
    setTimeout(function () {
      scheduleClosePcAutohideDock(320);
    }, 0);
  });
}

if (pcVolSlider) {
  pcVolSlider.addEventListener("input", function () {
    const v = Number(pcVolSlider.value) || 0;
    if (volumeLine) volumeLine.value = String(v);
    changeVolume();
  });
  pcVolSlider.addEventListener("pointerdown", function () {
    pcVolDragging = true;
    clearPcAutohideTimer();
    if (pcVolWrap) pcVolWrap.classList.add("is-dragging");
  });
  const endVolDrag = function () {
    const wasDragging = pcVolDragging;
    pcVolDragging = false;
    if (pcVolWrap) pcVolWrap.classList.remove("is-dragging");
    if (wasDragging) {
      if (document.activeElement === pcVolSlider && typeof pcVolSlider.blur === "function") {
        pcVolSlider.blur();
      }
      scheduleClosePcAutohideDock(320);
    }
  };
  window.addEventListener("pointerup", endVolDrag, { passive: true });
  window.addEventListener("pointercancel", endVolDrag, { passive: true });
}

if (pcMuteBtn) {
  pcMuteBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    const cur = Number(volumeLine ? volumeLine.value : 100) || 0;
    const next = cur > 0 ? 0 : (lastNonZeroVolume > 0 ? lastNonZeroVolume : 100);
    if (volumeLine) volumeLine.value = String(next);
    changeVolume();
    triggerAudioPop(pcMuteBtn);
    if (e.detail > 0 && document.activeElement === pcMuteBtn && typeof pcMuteBtn.blur === "function") {
      pcMuteBtn.blur();
    }
  });
}

if (timeline && pcScrubTooltip) {
  if (!mobileAudioMQ.matches && pcScrubTooltip.parentElement !== document.body) {
    document.body.appendChild(pcScrubTooltip);
  }
  timeline.addEventListener("pointermove", function (e) {
    if (mobileAudioMQ.matches || e.pointerType !== "mouse") return;
    if (pcScrubTooltip.parentElement !== document.body) {
      document.body.appendChild(pcScrubTooltip);
    }
    const dur = Number(player.duration) || 0;
    if (dur <= 0 || !isFinite(dur)) return;
    const rect = timeline.getBoundingClientRect();
    if (rect.width <= 12) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left - 6) / (rect.width - 12)));
    pcScrubTooltip.textContent = formatPcTime(ratio * dur);
    pcScrubTooltip.style.left = Math.max(28, Math.min(window.innerWidth - 28, Math.round(rect.left + 6 + ratio * (rect.width - 12)))) + "px";
    pcScrubTooltip.style.bottom = Math.max(12, Math.round(window.innerHeight - rect.top + 10)) + "px";
    pcScrubTooltip.classList.add("is-visible");
  });
  timeline.addEventListener("pointerleave", function () {
    pcScrubTooltip.classList.remove("is-visible");
  });
  timeline.addEventListener("pointerdown", function () {
    pcTimelineDragging = true;
    clearPcAutohideTimer();
    pcScrubTooltip.classList.remove("is-visible");
  });
  const endTimelineDrag = function () {
    if (!pcTimelineDragging) return;
    pcTimelineDragging = false;
    scheduleClosePcAutohideDock(320);
  };
  window.addEventListener("pointerup", endTimelineDrag, { passive: true });
  window.addEventListener("pointercancel", endTimelineDrag, { passive: true });
}

function handleAudioMQChange() {
  if (durationElement && isFinite(player.duration) && player.duration > 0) {
    durationElement.textContent = timeToDisplayString(player.duration);
  }
  if (currentTimeElement && timeline) {
    currentTimeElement.textContent = timeToDisplayString(timeline.value);
  }
  syncPcSeekTitles();
  if (mobileAudioMQ.matches) {
    closePcSettingsPopover();
    if (pcScrubTooltip) pcScrubTooltip.classList.remove("is-visible");
    if (bookmarkPrevBtn) bookmarkPrevBtn.classList.remove("is-muted-disabled");
    if (bookmarkNextBtn) bookmarkNextBtn.classList.remove("is-muted-disabled");
  } else {
    if (pcSettingsBtn) setMobSvg(pcSettingsBtn, AUDIO_MOB_ICONS.gear);
    if (pcExpandBtn) setMobSvg(pcExpandBtn, AUDIO_MOB_ICONS.expandPanels);
    if (pcMuteBtn) syncPcVolumeUI(volumeLine ? volumeLine.value : 100);
    syncPcMiniPosBtnUI();
    syncPcAutohideUI();
    if (bookmarkPrevBtn) bookmarkPrevBtn.title = "Previous bookmark ([)";
    if (bookmarkNextBtn) bookmarkNextBtn.title = "Next bookmark (])";
    buildPcSettingsPopoverOnce();
    if (pcScrubTooltip && pcScrubTooltip.parentElement !== document.body) {
      document.body.appendChild(pcScrubTooltip);
    }
    syncBookmarkNavState();
  }
}

if (typeof mobileAudioMQ.addEventListener === "function") {
  mobileAudioMQ.addEventListener("change", handleAudioMQChange);
} else if (typeof mobileAudioMQ.addListener === "function") {
  mobileAudioMQ.addListener(handleAudioMQChange);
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
  if (e.code === "Escape" && pcSettingsPopover && pcSettingsPopover.classList.contains("is-open")) {
    e.preventDefault();
    e.stopPropagation();
    closePcSettingsPopover();
    return;
  }
  if (e.code == "Space") {
    e.preventDefault();
    togglePlayPause();
    return;
  }
  if (window.innerWidth > 980 && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
    const hk = (typeof window.LUTE_USER_HOTKEYS === "object" && window.LUTE_USER_HOTKEYS) ? window.LUTE_USER_HOTKEYS : {};
    const bound = Object.values(hk).includes(e.code);
    if (!bound) {
      if (e.code === "KeyJ") {
        e.preventDefault();
        triggerAudioPop(rewindButton);
        player.currentTime = Math.max(0, player.currentTime - jumpTimeBy);
      } else if (e.code === "KeyL") {
        e.preventDefault();
        triggerAudioPop(ffButton);
        player.currentTime = Math.min(isFinite(player.duration) && player.duration > 0 ? player.duration : Infinity, player.currentTime + jumpTimeBy);
      } else if (e.code === "BracketLeft") {
        e.preventDefault();
        triggerAudioPop(bookmarkPrevBtn);
        jumpToBookmark("prev");
      } else if (e.code === "BracketRight") {
        e.preventDefault();
        triggerAudioPop(bookmarkNextBtn);
        jumpToBookmark("next");
      }
    }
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
      document.documentElement.style.removeProperty("--pc-classic-audio-h");
    } else {
      document.documentElement.style.removeProperty("--audio-mob-dock-h");
      if (
        document.body.classList.contains("has-classic-audio") &&
        !document.body.classList.contains("has-media-book")
      ) {
        const disp = window.getComputedStyle(playerContainer).display;
        const h = disp !== "none" ? Math.ceil(playerContainer.offsetHeight || 0) : 0;
        if (h > 0) {
          document.documentElement.style.setProperty("--pc-classic-audio-h", h + "px");
        } else {
          document.documentElement.style.removeProperty("--pc-classic-audio-h");
        }
      } else {
        document.documentElement.style.removeProperty("--pc-classic-audio-h");
      }
    }
  }

  syncPcClassicAudioDockHeight = syncAudioDockHeight;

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