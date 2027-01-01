/**
 * Lute Sidecar Media Sync Controller (V3 - Unified Custom Player)
 * Synchronizes YouTube / Local Video / Local Audio with Lute's rendered <p> lines
 * without touching Lute's legacy database schema or word-clicking logic.
 */
(function () {
  var bookIdEl = document.getElementById('book_id');
  var pageNumEl = document.getElementById('page_num');
  if (!bookIdEl || !pageNumEl) return;

  var bookId = bookIdEl.value;
  var pageNum = pageNumEl.value;
  if (!bookId || !pageNum) return;

  var dock = document.getElementById('media-sync-dock');
  var viewport = document.getElementById('media-player-viewport');
  var stage = document.getElementById('media-player-stage');
  var clickShield = document.getElementById('media-click-shield');
  var centerIndicator = document.getElementById('media-center-indicator');
  var centerPlayBtn = document.getElementById('media-center-play-btn');
  var seekFeedbackLeft = document.getElementById('media-seek-feedback-left');
  var seekFeedbackRight = document.getElementById('media-seek-feedback-right');
  var exitNativeYtBtn = document.getElementById('media-exit-native-yt-btn');
  var exitFsNativeBtn = document.getElementById('media-exit-fs-native-btn');
  var overlayBar = document.getElementById('media-overlay-bar');

  // Overlay bar controls
  var overlayScrubber = document.getElementById('media-overlay-scrubber');
  var overlayFill = document.getElementById('media-overlay-fill');
  var overlayThumb = document.getElementById('media-overlay-thumb');
  var playBtn = document.getElementById('media-play-btn');
  var skipBackBtn = document.getElementById('media-skip-back-btn');
  var skipFwdBtn = document.getElementById('media-skip-fwd-btn');
  var muteBtn = document.getElementById('media-mute-btn');
  var volSlider = document.getElementById('media-vol-slider');
  var timeDisplay = document.getElementById('media-time-display');
  var ccBtn = document.getElementById('media-cc-btn');
  var loopBtn = document.getElementById('media-loop-btn');
  var podcastBtn = document.getElementById('media-podcast-btn');
  var settingsBtn = document.getElementById('media-settings-btn');
  var fsBtn = document.getElementById('media-fs-btn');

  // Podcast compact bar controls
  var podcastBar = document.getElementById('media-podcast-bar');
  var podcastScrubber = document.getElementById('media-podcast-scrubber');
  var podcastFill = document.getElementById('media-podcast-fill');
  var podcastThumb = document.getElementById('media-podcast-thumb');
  var podPlayBtn = document.getElementById('media-pod-play-btn');
  var podPrevCueBtn = document.getElementById('media-pod-prev-cue-btn');
  var podSkipBackBtn = document.getElementById('media-pod-skip-back-btn');
  var podSkipFwdBtn = document.getElementById('media-pod-skip-fwd-btn');
  var podNextCueBtn = document.getElementById('media-pod-next-cue-btn');
  var podSpeedBtn = document.getElementById('media-pod-speed-btn');
  var podMuteBtn = document.getElementById('media-pod-mute-btn');
  var podVolSlider = document.getElementById('media-pod-vol-slider');
  var podTimeDisplay = document.getElementById('media-pod-time-display');
  var podLoopBtn = document.getElementById('media-pod-loop-btn');
  var podSettingsBtn = document.getElementById('media-pod-settings-btn');
  var podPosBtn = document.getElementById('media-pod-pos-btn');
  var podShowSep = document.getElementById('media-pod-show-sep');
  var podShowBtn = document.getElementById('media-pod-show-btn');
  var podSideBtn = document.getElementById('media-pod-side-btn');
  var podAutohideBtn = document.getElementById('media-pod-autohide-btn');

  // PC Text-Only Floating Mini-Player controls (> 980px when right panels are hidden)
  var pcMiniPlayer = document.getElementById('pc-mini-player');
  var pcMpScrubber = document.getElementById('pc-mp-scrubber');
  var pcMpFill = document.getElementById('pc-mp-fill');
  var pcMpThumb = document.getElementById('pc-mp-thumb');
  var pcMpTimeDisplay = document.getElementById('pc-mp-time-display');
  var pcMpPrevCueBtn = document.getElementById('pc-mp-prev-cue-btn');
  var pcMpSkipBackBtn = document.getElementById('pc-mp-skip-back-btn');
  var pcMpPlayBtn = document.getElementById('pc-mp-play-btn');
  var pcMpSkipFwdBtn = document.getElementById('pc-mp-skip-fwd-btn');
  var pcMpNextCueBtn = document.getElementById('pc-mp-next-cue-btn');
  var pcMpSpeedBtn = document.getElementById('pc-mp-speed-btn');
  var pcMpSpoilerBtn = document.getElementById('pc-mp-spoiler-btn');
  var pcMpSettingsBtn = document.getElementById('pc-mp-settings-btn');
  var pcMpAutohideBtn = document.getElementById('pc-mp-autohide-btn');
  var pcMediaHotzone = document.getElementById('media-pc-dock-hotzone');
  var pendingPcMiniFlipRect = null;
  var PC_AUDIO_AUTOHIDE_KEY = 'lute_pc_audio_autohide';
  var pcMediaAutohideTimer = null;
  var pcMediaHotzoneHover = false;
  var pcMediaBarHover = false;

  // Mobile vertical floating dock & top-right settings button
  var mobVideoSettingsBtn = document.getElementById('media-mob-video-settings-btn');
  var mobDockAnchor = document.getElementById('media-mob-dock-anchor');
  var mobileDock = document.getElementById('media-mobile-dock');
  var mobAudioStrip = document.getElementById('media-mob-audio-strip');
  var mobScrubber = document.getElementById('media-mob-scrubber');
  var mobFill = document.getElementById('media-mob-fill');
  var mobThumb = document.getElementById('media-mob-thumb');
  var mobTimeDisplay = document.getElementById('media-mob-time-display');
  var mobDockProgressFill = document.getElementById('media-mob-dock-progress-fill');
  var mobDockRow = document.getElementById('media-mob-dock-row');
  var mobEditCloseBtn = document.getElementById('media-mob-edit-close');
  var mobPlayBtn = document.getElementById('media-mob-play-btn');
  var mobPrevCueBtn = document.getElementById('media-mob-prev-cue-btn');
  var mobSpeedBtn = document.getElementById('media-mob-speed-btn');
  var mobLoopBtn = document.getElementById('media-mob-loop-btn');
  var mobSpoilerBtn = null;
  var fsSpeedBtn = null;
  var fsSpoilerBtn = null;
  var popLoopSelect = null;
  var menuLoopGroup = document.getElementById('media-menu-loop-group');
  var topbarWakeZone = null;
  var mobPodcastBtn = document.getElementById('media-mob-podcast-btn');
  var mobMenuBtn = document.getElementById('media-mob-menu-btn');

  // Quick settings popover controls
  var settingsPopover = document.getElementById('media-settings-popover');
  var popViewMain = document.getElementById('media-pop-view-main');
  var popViewSubtitles = document.getElementById('media-pop-view-subtitles');
  var popOpenSubtitlesBtn = document.getElementById('media-pop-open-subtitles');
  var popBackMainBtn = document.getElementById('media-pop-back-main');
  var popSubtitlesSummary = document.getElementById('media-pop-subtitles-summary');
  var popSpeedSelect = document.getElementById('media-pop-speed');
  var popSkipModeSelect = document.getElementById('media-pop-skip-mode');
  var popSkipRow = document.getElementById('media-pop-skip-row');
  var popSkipSelect = document.getElementById('media-pop-skip');
  var menuPlayerSettingsBtn = document.getElementById('media-menu-player-settings-btn');
  var popHideDelaySelect = document.getElementById('media-pop-hide-delay');
  var menuScrollPauseSelect = document.getElementById('media-scroll-pause-select');
  var menuAutoScrollSwitch = document.getElementById('media-autoscroll-switch');
  var popAutopause = document.getElementById('media-pop-autopause');
  var popHighlightRow = document.getElementById('media-pop-highlight-row');
  var popHighlightSelect = document.getElementById('media-pop-highlight-select');
  var popWordStyleRow = document.getElementById('media-pop-word-style-row');
  var popWordStyleSelect = document.getElementById('media-pop-word-style-select');
  var popWordColorRow = document.getElementById('media-pop-word-color-row');
  var popWordColorGroup = document.getElementById('media-pop-word-color-group');
  var popHoverAutopause = document.getElementById('media-pop-hover-autopause');
  var popTipScale = document.getElementById('media-pop-tip-scale');
  var popTipScaleVal = document.getElementById('media-pop-tip-scale-val');
  var popNativeYtRow = document.getElementById('media-pop-native-yt-row');
  var popNativeYt = document.getElementById('media-pop-native-yt');
  var popFsSize = document.getElementById('media-pop-fs-size');
  var popFsSizeVal = document.getElementById('media-pop-fs-size-val');
  var popFsPos = document.getElementById('media-pop-fs-pos');
  var popFsPosVal = document.getElementById('media-pop-fs-pos-val');
  var popFsHideColors = document.getElementById('media-pop-fs-hide-colors');
  var popFsPageModeSelect = document.getElementById('media-pop-fs-page-mode');

  // Fullscreen subtitle layer, page-end prompt & lookup overlay
  var fsSubLayer = document.getElementById('media-fs-subtitle-layer');
  var fsSubBox = document.getElementById('media-fs-subtitle-box');
  var fsLookupBackdrop = document.getElementById('media-fs-lookup-backdrop');
  var fsLookupShell = document.getElementById('media-fs-lookup-shell');
  var fsLookupHeader = document.getElementById('media-fs-lookup-header');
  var fsLookupTitle = document.getElementById('media-fs-lookup-title');
  var fsLookupCloseBtn = document.getElementById('media-fs-lookup-close');
  var fsLookupMobileCloseBtn = document.getElementById('media-fs-lookup-mobile-close');
  var fsPagePrompt = document.getElementById('media-fs-page-prompt');
  var fsPromptTitle = document.getElementById('media-fs-prompt-title');
  var fsPromptClose = document.getElementById('media-fs-prompt-close');
  var fsPromptKnownBtn = document.getElementById('media-fs-prompt-known');
  var fsPromptKnownLabel = document.getElementById('media-fs-prompt-known-label');
  var fsPromptReadBtn = document.getElementById('media-fs-prompt-read');
  var fsPromptReadLabel = document.getElementById('media-fs-prompt-read-label');
  var fsPromptHint = document.getElementById('media-fs-prompt-hint');
  var pageCountEl = document.getElementById('page_count');

  // Reader slots & menu
  var leftSlot = document.getElementById('media-left-slot');
  var rightSlot = document.getElementById('media-right-slot');
  var tabsSlot = document.getElementById('media-tabs-slot');
  var leftPane = document.getElementById('read_pane_left');
  var rightPane = document.getElementById('read_pane_right');
  var rightBody = document.getElementById('read_pane_right_body');
  var splitHandle = document.getElementById('media-split-col-handle');
  var menuSection = document.getElementById('media-menu-section');
  var menuHighlightRow = document.getElementById('media-highlight-row');
  var menuHighlightGroup = document.getElementById('media-highlight-group');
  var menuWordStyleRow = document.getElementById('media-word-style-row');
  var menuWordStyleGroup = document.getElementById('media-word-style-group');
  var menuWordColorRow = document.getElementById('media-word-color-row');
  var menuWordColorGroup = document.getElementById('media-word-color-group');
  var textScroll = document.getElementById('media-text-scroll');

  if (!dock || !stage) return;

  var mobileMQ = window.matchMedia('(max-width: 980px)');

  var ICONS = {
    play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="6,4 20,12 6,20"/></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    playLg: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="6,4 20,12 6,20"/></svg>',
    pauseLg: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    skipBack: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    skipFwd: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
    volOn: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    volMute: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    loop: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
    eyeOff: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
    eye: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    videoShow: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
    gear: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    fullscreen: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    fullscreenExit: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    dockBottom: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="4" x2="12" y2="16"/><polyline points="7 11 12 16 17 11"/><line x1="5" y1="20" x2="19" y2="20"/></svg>',
    dockTop: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="20" x2="12" y2="8"/><polyline points="7 13 12 8 17 13"/><line x1="5" y1="4" x2="19" y2="4"/></svg>',
    dockLeft: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="5" x2="4" y2="19"/><polyline points="14 7 9 12 14 17"/><line x1="9" y1="12" x2="20" y2="12"/></svg>',
    dockRight: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="20" y1="5" x2="20" y2="19"/><polyline points="10 7 15 12 10 17"/><line x1="4" y1="12" x2="15" y2="12"/></svg>',
    dockHide: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="7 10 12 15 17 10"/><line x1="5" y1="19" x2="19" y2="19"/></svg>',
    dockPin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="7 14 12 9 17 14"/><line x1="5" y1="19" x2="19" y2="19"/></svg>',
    prevCue: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="5" x2="6" y2="19"/><polygon points="19 20 9 12 19 4 19 20"/></svg>',
    nextCue: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"/><line x1="18" y1="5" x2="18" y2="19"/></svg>',
    headphones: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"/><path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>',
    moreVert: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>',
    subtitles: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="14" y1="12" x2="18" y2="12"/><line x1="6" y1="16" x2="14" y2="16"/><line x1="17" y1="16" x2="18" y2="16"/></svg>',
    spoilerOff: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    spoilerOn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>',
    close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    chevronRight: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    waveform: '<span class="media-wave-bars" aria-hidden="true"><span class="media-wave-bar b1"></span><span class="media-wave-bar b2"></span><span class="media-wave-bar b3"></span><span class="media-wave-bar b4"></span><span class="media-wave-bar b5"></span></span>'
  };

  var jumpActiveBtn = null;
  var jumpBtnRafId = null;
  var jumpBtnTimer = null;
  var jumpBtnVisible = false;
  var lastJumpAudioPage = null;

  function readPref(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writePref(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch (e) {}
  }

  var ALLOWED_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  var ALLOWED_SKIPS = [3, 5, 10];
  var ALLOWED_HIDE_DELAYS = [1000, 1500, 2500, 4000];
  var DEFAULT_MOB_DOCK_ORDER = ['prev', 'speed', 'play', 'spoiler', 'podcast', 'menu'];
  var MOB_DOCK_ORDER_KEY = 'lute_media_mob_dock_order';
  var ALLOWED_SCROLL_PAUSES = [3000, 5000, 7000, 10000, 15000];
  var ALLOWED_FS_PAGE_MODES = ['ask', 'auto_read', 'auto_known', 'auto_next'];
  var ALLOWED_HIGHLIGHT_MODES = ['line', 'word', 'both'];
  var ALLOWED_WORD_STYLES = ['underline', 'soft', 'bold'];
  var ALLOWED_WORD_COLORS = ['blue', 'violet', 'cyan', 'amber', 'pink', 'neutral'];

  var parsedSpeed = parseFloat(readPref('lute_media_speed', '1'));
  if (ALLOWED_SPEEDS.indexOf(parsedSpeed) === -1) parsedSpeed = 1;

  var parsedSkip = parseInt(readPref('lute_media_skip_sec', '5'), 10);
  if (ALLOWED_SKIPS.indexOf(parsedSkip) === -1) parsedSkip = 5;

  var parsedHideDelay = parseInt(readPref('lute_media_overlay_hide_ms', '1000'), 10);
  if (ALLOWED_HIDE_DELAYS.indexOf(parsedHideDelay) === -1) parsedHideDelay = 1000;

  var parsedScrollPause = parseInt(readPref('lute_media_autoscroll_pause_ms', '7000'), 10);
  if (ALLOWED_SCROLL_PAUSES.indexOf(parsedScrollPause) === -1) parsedScrollPause = 7000;

  var parsedVol = parseFloat(readPref('lute_media_volume', '1'));
  if (isNaN(parsedVol)) parsedVol = 1;
  parsedVol = Math.max(0, Math.min(1, parsedVol));

  function readClampedIntPref(key, fallback, minVal, maxVal) {
    var raw = readPref(key, null);
    if (raw === null || raw === '') return fallback;
    var n = parseInt(raw, 10);
    if (isNaN(n)) return fallback;
    return Math.max(minVal, Math.min(maxVal, n));
  }

  var defaultFsSubSize = mobileMQ.matches ? 20 : 26;
  var parsedFsSubSize = readClampedIntPref('lute_media_fs_sub_size', defaultFsSubSize, 16, 44);
  var parsedFsSubPos = readClampedIntPref('lute_media_fs_sub_pos', 12, 6, 45);
  var parsedTipScale = readClampedIntPref('lute_quick_tooltip_scale', 100, 100, 160);

  var parsedFsPageMode = readPref('lute_media_fs_page_mode', 'ask');
  if (ALLOWED_FS_PAGE_MODES.indexOf(parsedFsPageMode) === -1) parsedFsPageMode = 'ask';

  var parsedHighlightMode = readPref('lute_media_highlight_mode', 'both');
  if (ALLOWED_HIGHLIGHT_MODES.indexOf(parsedHighlightMode) === -1) parsedHighlightMode = 'both';

  var parsedWordStyle = readPref('lute_media_word_hl_style', 'soft');
  if (ALLOWED_WORD_STYLES.indexOf(parsedWordStyle) === -1) parsedWordStyle = 'soft';

  var parsedWordColor = readPref('lute_media_word_hl_color', 'blue');
  if (ALLOWED_WORD_COLORS.indexOf(parsedWordColor) === -1) parsedWordColor = 'blue';

  var clampedHeight = Math.max(140, Math.min(560, parseInt(readPref('lute_media_video_height_169', '560'), 10) || 560));
  var clampedSplitCol = Math.max(28, Math.min(72, parseFloat(readPref('lute_media_split_col_pct', '54')) || 54));
  var clampedGap = Math.max(2, Math.min(24, parseInt(readPref('lute_media_cue_gap', '10'), 10) || 10));
  var clampedOffset = Math.max(0, Math.min(240, parseInt(readPref('lute_media_text_offset', '0'), 10) || 0));

  var prefs = {
    videoPos: readPref('lute_media_video_pos', 'right'),
    panelMode: readPref('lute_media_panel_mode', 'split'),
    splitColPct: clampedSplitCol,
    splitSwapped: readPref('lute_media_split_swapped', '0') === '1',
    videoHeight: clampedHeight,
    tsMode: readPref('lute_media_ts_mode', 'column'),
    flowMode: readPref('lute_media_flow_mode', 'lines'),
    textWidth: readPref('lute_media_text_width', 'full'),
    textAlign: (function () {
      var rawAlign = readPref('lute_media_text_align', 'left');
      return (rawAlign === 'center' || rawAlign === 'right' || rawAlign === 'justify') ? rawAlign : 'left';
    })(),
    textOffset: clampedOffset,
    cueGap: clampedGap,
    speed: parsedSpeed,
    skipMode: readPref('lute_media_skip_mode', 'sentence') === 'seconds' ? 'seconds' : 'sentence',
    skipSec: parsedSkip,
    overlayHideMs: parsedHideDelay,
    autoScrollPauseMs: parsedScrollPause,
    autoPause: readPref('lute_media_autopause', '0') === '1',
    hoverAutoPause: readPref('lute_media_hover_autopause', '0') === '1',
    tooltipScale: parsedTipScale,
    podcastMode: readPref('lute_media_podcast_mode', '0') === '1',
    podcastPos: readPref('lute_media_podcast_pos', 'top') === 'bottom' ? 'bottom' : 'top',
    ccEnabled: readPref('lute_media_cc_enabled', '1') !== '0',
    autoScroll: readPref('lute_media_autoscroll', '1') !== '0',
    volume: parsedVol,
    muted: readPref('lute_media_muted', '0') === '1',
    fsSubSize: parsedFsSubSize,
    fsSubPos: parsedFsSubPos,
    fsHideColors: readPref('lute_media_fs_hide_colors', '0') === '1',
    fsPageMode: parsedFsPageMode,
    highlightMode: parsedHighlightMode,
    wordHighlightStyle: parsedWordStyle,
    wordHighlightColor: parsedWordColor,
    subSpoiler: readPref('lute_media_sub_spoiler', '0') === '1'
  };

  var state = {
    mediaInfo: null,
    mediaTimeReady: false,
    initialResumeSec: 0,
    initialLandingDone: false,
    lastFlushedSec: null,
    allCuesByPage: null,
    cues: [],
    loadedPageNum: String(pageNum),
    activeIdx: -1,
    hasWordTimings: false,
    alignedWordsByCueIdx: new Map(),
    fsWordElsByWidx: null,
    activeWordCueIdx: -1,
    activeWordIdx: -1,
    activeWordEl: null,
    activeFsWordEl: null,
    wordRafId: null,
    lastYtRawTime: -1,
    lastYtPerfNow: 0,
    loopMode: 'off', // 'off' | '3x' | 'inf'
    loopCue: null,
    loopPlaysDone: 0,
    lastAutoPausedCueKey: null,
    lastPrevCueTapMs: 0,
    wasPlayingForSpoiler: false,
    lastFsSubCueKey: null,
    topbarOverlayTimer: null,
    topbarLastScrollTop: 0,
    topbarScrollAccum: 0,
    topbarCollapsed: false,
    topbarOverlayHidden: false,
    mobDockEditMode: false,
    mobDockSuppressClickUntil: 0,
    settingsOpen: false,
    settingsView: 'main',
    nativeYtMode: false,
    isFullscreen: false,
    fsNativeActive: false,
    fsLookupOpen: false,
    fsLookupOpenedAt: 0,
    fsLookupCloseHandler: null,
    wasPlayingBeforeLookup: false,
    fsLookupRect: null,
    activeMobileResizeCleanup: null,
    theTextRefreshing: false,
    theTextRefreshTimer: null,
    pendingFsLookup: null,
    fsGlassDictObsWired: false,
    pageEndPromptShownForPage: null,
    pageEndDismissedForPage: null,
    resumeAfterPageLoad: false,
    scrubberDragging: false,
    pendingSeek: null,
    lockedCueSeek: null,
    overlayHideTimer: null,
    overlayManuallyHidden: false,
    overlayBarHovered: false,
    fsResizeBalanceTimer: null,
    centerFlashTimer: null,
    lastTouchTs: 0,
    touchTap: {
      singleTimer: null,
      lastTapSide: null,
      lastTapTime: 0,
      chainSide: null,
      chainDeltaSec: 0,
      chainCueIdx: null,
      chainSteps: 0,
      chainResetTimer: null
    },
    programmaticScrollUntil: 0,
    manualScrollPauseUntil: 0,
    manualPageBrowse: false,
    mediaInitiatedPageJump: false,
    pendingPagedRevealParaIdx: -1,
    isSwitchingPage: false,
    switchUnlockTimer: null,
    pendingJumpSec: null,
    pendingJumpManual: false,
    scrollToCueAfterPageLoad: false,
    fullscreenHandler: null,
    ytPlayer: null,
    htmlMedia: null,
    pollTimer: null,
    lastLocalSaveMs: 0,
    lastBackendSaveMs: 0,
    lastSavedSec: -1,
    uiPlaying: false,
    pendingPlayUntil: 0,
    scrubberCache: {
      mode: null,
      label: '',
      pctStr: '',
      maxStr: '',
      valStr: ''
    },
    lastTickCache: {
      t: NaN,
      dur: NaN,
      playing: null,
      activeIdx: -999,
      pageNum: null
    },
    mounted: false
  };

  function isMobileViewport() {
    return mobileMQ.matches;
  }

  function isAudioOnly() {
    return Boolean(state.mediaInfo && state.mediaInfo.media_type === 'local_audio');
  }

  function formatSec(sec) {
    var s = Math.max(0, Math.floor(sec || 0));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    if (h > 0) {
      return h + ':' + (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
    }
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function getCurrentTime() {
    if (state.htmlMedia) return state.htmlMedia.currentTime || 0;
    if (state.ytPlayer && typeof state.ytPlayer.getCurrentTime === 'function') {
      try {
        return state.ytPlayer.getCurrentTime() || 0;
      } catch (e) {}
    }
    return 0;
  }

  function getEffectiveTime() {
    var actual = getCurrentTime();
    if (actual === 0 && !state.mediaTimeReady && state.initialResumeSec > 0 && !state.pendingSeek) {
      return state.initialResumeSec;
    }
    if (state.pendingSeek) {
      if (
        (actual >= state.pendingSeek.targetSec - 0.12 && actual <= state.pendingSeek.targetSec + 1.5) ||
        Date.now() >= state.pendingSeek.expiresAt
      ) {
        state.pendingSeek = null;
        return actual;
      }
      return state.pendingSeek.targetSec;
    }
    return actual;
  }

  function getDuration() {
    if (state.htmlMedia && isFinite(state.htmlMedia.duration) && state.htmlMedia.duration > 0) {
      return state.htmlMedia.duration;
    }
    if (state.ytPlayer && typeof state.ytPlayer.getDuration === 'function') {
      try {
        var ytDur = state.ytPlayer.getDuration();
        if (ytDur && isFinite(ytDur) && ytDur > 0) return ytDur;
      } catch (e) {}
    }
    if (state.mediaInfo && state.mediaInfo.duration_sec > 0) {
      return state.mediaInfo.duration_sec;
    }
    if (state.allCuesByPage) {
      var keys = Object.keys(state.allCuesByPage);
      var maxEnd = 0;
      for (var i = 0; i < keys.length; i++) {
        var arr = state.allCuesByPage[keys[i]];
        if (arr && arr.length) {
          var lastEnd = arr[arr.length - 1].end_sec || 0;
          if (lastEnd > maxEnd) maxEnd = lastEnd;
        }
      }
      if (maxEnd > 0) return maxEnd;
    }
    return 0;
  }

  function isPlaying() {
    if (state.htmlMedia) return !state.htmlMedia.paused && !state.htmlMedia.ended;
    if (state.ytPlayer && typeof state.ytPlayer.getPlayerState === 'function') {
      try {
        var ytState = state.ytPlayer.getPlayerState();
        if (ytState === 1) return true;
        if (ytState === 3 && state.uiPlaying) return true;
        if (ytState !== 0 && state.uiPlaying && Date.now() < state.pendingPlayUntil) return true;
        return false;
      } catch (e) {}
    }
    return false;
  }

  function playMedia() {
    state.mediaTimeReady = true;
    state.pendingPlayUntil = Date.now() + 1500;
    if (state.htmlMedia) {
      state.htmlMedia.play().catch(function () {});
    } else if (state.ytPlayer && typeof state.ytPlayer.playVideo === 'function') {
      try { state.ytPlayer.playVideo(); } catch (e) {}
    }
    state.uiPlaying = true;
    updatePlayPauseUI();
    showOverlayBar(true);
    startWordSyncLoop();
  }

  function pauseMedia() {
    state.pendingPlayUntil = 0;
    resetSmoothClock();
    stopWordSyncLoop();
    if (state.htmlMedia && !state.htmlMedia.paused) {
      state.htmlMedia.pause();
    } else if (state.ytPlayer && typeof state.ytPlayer.pauseVideo === 'function') {
      try { state.ytPlayer.pauseVideo(); } catch (e) {}
    }
    state.uiPlaying = false;
    updatePlayPauseUI();
    showOverlayBar(false);
  }

  function togglePlayPause(flashCenter) {
    if (isPlaying()) {
      pauseMedia();
      if (flashCenter) flashCenterIcon(false);
    } else {
      playMedia();
      if (flashCenter) flashCenterIcon(true);
    }
  }

  function flashCenterIcon(nowPlaying) {
    if (!centerIndicator) return;
    if (state.centerFlashTimer) {
      clearTimeout(state.centerFlashTimer);
      state.centerFlashTimer = null;
    }
    centerIndicator.innerHTML = nowPlaying ? ICONS.playLg : ICONS.pauseLg;
    centerIndicator.classList.remove('is-visible');
    void centerIndicator.offsetWidth;
    centerIndicator.classList.add('is-visible');
    state.centerFlashTimer = setTimeout(function () {
      centerIndicator.classList.remove('is-visible');
    }, 450);
  }

  function applySpeedToPlayer() {
    resetSmoothClock();
    if (state.htmlMedia) {
      state.htmlMedia.playbackRate = prefs.speed;
    } else if (state.ytPlayer && typeof state.ytPlayer.setPlaybackRate === 'function') {
      try { state.ytPlayer.setPlaybackRate(prefs.speed); } catch (e) {}
    }
  }

  function applyVolumeToPlayer() {
    if (state.htmlMedia) {
      state.htmlMedia.volume = prefs.volume;
      state.htmlMedia.muted = prefs.muted;
    } else if (state.ytPlayer) {
      try {
        if (typeof state.ytPlayer.setVolume === 'function') {
          state.ytPlayer.setVolume(Math.round(prefs.volume * 100));
        }
        if (prefs.muted && typeof state.ytPlayer.mute === 'function') {
          state.ytPlayer.mute();
        } else if (!prefs.muted && typeof state.ytPlayer.unMute === 'function') {
          state.ytPlayer.unMute();
        }
      } catch (e) {}
    }
  }

  function seekTo(sec, playOpt, opts) {
    var options = opts || {};
    var dur = getDuration();
    var target = Math.max(0, typeof sec === 'number' && !isNaN(sec) ? sec : 0);
    if (dur > 0 && target > dur) target = dur;

    if (!options.keepLoop) {
      state.lastAutoPausedCueKey = null;
      if (state.loopMode !== 'off' && options.isManualSeek) {
        state.loopCue = null;
        state.loopPlaysDone = 0;
      }
    }

    state.mediaTimeReady = true;
    state.pendingSeek = {
      targetSec: target,
      expiresAt: Date.now() + 2800
    };
    if (options.targetCue) {
      state.lockedCueSeek = {
        paraIndex: options.targetCue.para_index,
        targetSec: target,
        endSec: options.targetCue.end_sec,
        expiresAt: Date.now() + 3200
      };
    } else {
      state.lockedCueSeek = null;
    }
    if (playOpt === true) {
      state.pendingPlayUntil = Math.max(state.pendingPlayUntil || 0, Date.now() + 1800);
    }
    resetSmoothClock();

    if (state.htmlMedia) {
      state.htmlMedia.currentTime = target;
      if (playOpt === true) {
        state.htmlMedia.play().catch(function () {});
        state.uiPlaying = true;
        startWordSyncLoop();
      }
    } else if (state.ytPlayer && typeof state.ytPlayer.seekTo === 'function') {
      try {
        state.ytPlayer.seekTo(target, true);
        if (playOpt === true && typeof state.ytPlayer.playVideo === 'function') {
          state.ytPlayer.playVideo();
          state.uiPlaying = true;
          startWordSyncLoop();
        }
      } catch (e) {}
    }

    updatePlayPauseUI();
    updateScrubberUI(target, dur);
    updateActiveWord(target);
    persistProgress(true, target);

    if (options.isManualSeek) {
      state.manualPageBrowse = false;
      if (state.isFullscreen) {
        hideFsPagePrompt();
        var lastCueOnCur = state.cues.length ? state.cues[state.cues.length - 1] : null;
        if (!lastCueOnCur || target < lastCueOnCur.end_sec - 0.5) {
          state.pageEndPromptShownForPage = null;
          state.pageEndDismissedForPage = null;
        }
      }
      jumpToPageForTime(target, { isManualSeek: true, force: Boolean(options.forcePageJump) });
    }
  }

  function adjustVolume(delta) {
    var base = prefs.muted ? 0 : prefs.volume;
    var next = Math.max(0, Math.min(1, Math.round((base + delta) * 100) / 100));
    prefs.volume = next;
    prefs.muted = next <= 0.001;
    writePref('lute_media_volume', prefs.volume.toFixed(2));
    writePref('lute_media_muted', prefs.muted ? '1' : '0');
    applyVolumeToPlayer();
    updateVolumeUI();
  }

  function notifyPagedRelayout(force) {
    if (
      window.LutePagedReader &&
      typeof window.LutePagedReader.isActive === 'function' &&
      window.LutePagedReader.isActive() &&
      typeof window.LutePagedReader.scheduleRelayout === 'function'
    ) {
      window.LutePagedReader.scheduleRelayout({ force: Boolean(force) });
    }
  }

  function readSavedProgress(info) {
    var localSec = 0;
    var localTs = 0;
    var raw = readPref('lute_media_progress_' + bookId, '');
    if (raw) {
      if (raw.charAt(0) === '{') {
        try {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            localSec = Math.max(0, parseFloat(parsed.t) || 0);
            localTs = Math.max(0, parseInt(parsed.ts, 10) || 0);
          }
        } catch (e) {}
      } else {
        localSec = Math.max(0, parseFloat(raw) || 0);
      }
    }
    var dbSec = (info && typeof info.last_position_sec === 'number') ? Math.max(0, info.last_position_sec) : 0;
    if (localTs > 0 && (Date.now() - localTs) < 15000 && Math.abs(localSec - dbSec) >= 0.3) {
      return localSec;
    }
    return dbSec > 0 ? dbSec : localSec;
  }

  function persistProgress(forceBackend, explicitSec) {
    var t = typeof explicitSec === 'number' ? explicitSec : getCurrentTime();
    if (typeof t !== 'number' || isNaN(t) || t < 0) return;
    if (!state.mediaTimeReady && t === 0 && state.initialResumeSec > 0 && typeof explicitSec !== 'number') return;
    var now = Date.now();
    var rounded = Math.round(t * 10) / 10;

    if (forceBackend || now - state.lastLocalSaveMs >= 2000) {
      state.lastLocalSaveMs = now;
      writePref('lute_media_progress_' + bookId, JSON.stringify({ t: rounded, ts: now }));
    }

    if (forceBackend || (now - state.lastBackendSaveMs >= 5000 && Math.abs(rounded - state.lastSavedSec) >= 2)) {
      state.lastBackendSaveMs = now;
      state.lastSavedSec = rounded;
      state.lastFlushedSec = rounded;
      try {
        fetch('/media/api/book/' + encodeURIComponent(bookId) + '/progress', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ time: rounded }),
          keepalive: true
        }).catch(function () {});
      } catch (e) {}
    }
  }

  function flushMediaProgressKeepalive() {
    if (!state.mounted || !state.mediaInfo) return;
    var t = getCurrentTime();
    if (typeof t !== 'number' || isNaN(t) || t < 0) return;
    if (!state.mediaTimeReady && t === 0 && state.initialResumeSec > 0) return;
    var rounded = Math.round(t * 10) / 10;
    if (state.lastFlushedSec !== null && Math.abs(rounded - state.lastFlushedSec) < 0.08) return;
    state.lastFlushedSec = rounded;
    state.lastSavedSec = rounded;
    var now = Date.now();
    state.lastLocalSaveMs = now;
    state.lastBackendSaveMs = now;
    writePref('lute_media_progress_' + bookId, JSON.stringify({ t: rounded, ts: now }));
    var url = '/media/api/book/' + encodeURIComponent(bookId) + '/progress';
    var payload = JSON.stringify({ time: rounded });
    var sent = false;
    if (navigator.sendBeacon) {
      try {
        var blob = new Blob([payload], { type: 'application/json' });
        sent = Boolean(navigator.sendBeacon(url, blob));
      } catch (e) {
        sent = false;
      }
    }
    if (!sent) {
      try {
        fetch(url, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true
        }).catch(function () {});
      } catch (e) {}
    }
  }

  function isPcMiniTooltipBlockingOverlay() {
    if (!window.LutePcTermCard || typeof window.LutePcTermCard.isActive !== 'function' || !window.LutePcTermCard.isActive()) {
      return false;
    }
    if (typeof window.LutePcTermCard.isPointerInsideTooltip === 'function' && window.LutePcTermCard.isPointerInsideTooltip()) {
      return true;
    }
    if (state.isFullscreen && typeof window.LutePcTermCard.isTooltipOpen === 'function' && window.LutePcTermCard.isTooltipOpen()) {
      return true;
    }
    return false;
  }

  function showOverlayBar(shouldAutoHide) {
    if (!viewport) return;
    state.overlayManuallyHidden = false;
    if (state.overlayHideTimer) {
      clearTimeout(state.overlayHideTimer);
      state.overlayHideTimer = null;
    }
    viewport.classList.remove('overlay-hidden');

    if (
      shouldAutoHide &&
      isPlaying() &&
      state.uiPlaying &&
      !state.settingsOpen &&
      !state.scrubberDragging &&
      !state.overlayBarHovered &&
      !state.nativeYtMode &&
      !prefs.podcastMode &&
      !isAudioOnly()
    ) {
      state.overlayHideTimer = setTimeout(function () {
        if (
          isPlaying() &&
          state.uiPlaying &&
          !state.settingsOpen &&
          !state.scrubberDragging &&
          !state.overlayBarHovered &&
          !state.nativeYtMode &&
          !isPcMiniTooltipBlockingOverlay()
        ) {
          viewport.classList.add('overlay-hidden');
        }
      }, prefs.overlayHideMs);
    }
    if (hasVisibleMobileVideo() && getMobileTopbarMode() === 'overlay') {
      pokeTopbar(shouldAutoHide);
    }
  }

  function hideOverlayBarNow(isManual) {
    if (!viewport) return;
    if (isManual) state.overlayManuallyHidden = true;
    if (state.overlayHideTimer) {
      clearTimeout(state.overlayHideTimer);
      state.overlayHideTimer = null;
    }
    viewport.classList.add('overlay-hidden');
  }

  function scheduleQuickMouseHide(delayMs) {
    if (
      !viewport ||
      state.settingsOpen ||
      state.scrubberDragging ||
      state.overlayBarHovered ||
      state.nativeYtMode ||
      state.fsLookupOpen ||
      isPcMiniTooltipBlockingOverlay() ||
      prefs.podcastMode ||
      isAudioOnly()
    ) {
      return;
    }
    if (state.overlayHideTimer) {
      clearTimeout(state.overlayHideTimer);
      state.overlayHideTimer = null;
    }
    var ms = typeof delayMs === 'number' ? delayMs : 120;
    state.overlayHideTimer = setTimeout(function () {
      state.overlayHideTimer = null;
      if (
        viewport &&
        !state.settingsOpen &&
        !state.scrubberDragging &&
        !state.overlayBarHovered &&
        !state.nativeYtMode &&
        !state.fsLookupOpen &&
        !isPcMiniTooltipBlockingOverlay() &&
        !prefs.podcastMode &&
        !isAudioOnly()
      ) {
        hideOverlayBarNow(true);
      }
    }, ms);
  }

  function toggleTouchOverlayVisibility() {
    if (!viewport || state.nativeYtMode) return;
    if (viewport.classList.contains('overlay-hidden')) {
      showOverlayBar(true);
    } else {
      hideOverlayBarNow(true);
    }
  }

  function clearSeekFeedback() {
    if (seekFeedbackLeft) seekFeedbackLeft.classList.remove('is-visible');
    if (seekFeedbackRight) seekFeedbackRight.classList.remove('is-visible');
  }

  function showSeekFeedback(side, deltaOrLabel, customIcon) {
    var targetEl = side === 'left' ? seekFeedbackLeft : seekFeedbackRight;
    var otherEl = side === 'left' ? seekFeedbackRight : seekFeedbackLeft;
    if (otherEl) otherEl.classList.remove('is-visible');
    if (!targetEl) return;
    var icon = customIcon || (side === 'left' ? ICONS.skipBack : ICONS.skipFwd);
    var label = (typeof deltaOrLabel === 'string')
      ? deltaOrLabel
      : ((deltaOrLabel > 0 ? '+' : '') + deltaOrLabel + 's');
    targetEl.innerHTML = icon + '<span>' + label + '</span>';
    targetEl.classList.remove('is-visible');
    void targetEl.offsetWidth;
    targetEl.classList.add('is-visible');
  }

  function stepCueForTouchSeek(side, isChainContinuation) {
    var flat = getOrderedAllCues();
    if (!flat.length) return null;

    var tt = state.touchTap;
    var t = getEffectiveTime();
    var curIdx = -1;

    if (isChainContinuation && typeof tt.chainCueIdx === 'number') {
      curIdx = tt.chainCueIdx;
    } else {
      for (var i = 0; i < flat.length; i++) {
        if (t >= flat[i].start_sec && t < flat[i].end_sec) {
          curIdx = i;
          break;
        }
        if (flat[i].start_sec <= t) {
          curIdx = i;
        }
      }
    }

    var targetIdx = 0;
    var label = '';
    var icon = side === 'left' ? ICONS.prevCue : ICONS.nextCue;

    if (side === 'left') {
      if (!isChainContinuation) {
        if (curIdx < 0) {
          tt.chainCueIdx = 0;
          tt.chainSteps = 0;
          seekTo(0, false, { isManualSeek: true });
          return { label: 'Restart', icon: icon };
        }
        if ((t - flat[curIdx].start_sec) <= 1.25 && curIdx > 0) {
          targetIdx = curIdx - 1;
          tt.chainSteps = -1;
          label = '-1 line';
        } else {
          targetIdx = curIdx;
          tt.chainSteps = 0;
          label = 'Restart';
        }
      } else {
        targetIdx = Math.max(0, (curIdx >= 0 ? curIdx : 0) - 1);
        tt.chainSteps = (tt.chainSteps || 0) - 1;
        label = tt.chainSteps + (tt.chainSteps === -1 ? ' line' : ' lines');
      }
    } else {
      targetIdx = Math.min(flat.length - 1, curIdx + 1);
      if (!isChainContinuation) {
        tt.chainSteps = 1;
        label = '+1 line';
      } else {
        tt.chainSteps = (tt.chainSteps || 0) + 1;
        label = '+' + tt.chainSteps + ' lines';
      }
    }

    var target = flat[targetIdx];
    tt.chainCueIdx = targetIdx;
    state.lastAutoPausedCueKey = null;
    if (state.loopMode !== 'off') {
      if (String(target.pageNum) === state.loadedPageNum) {
        state.loopCue = target.cue;
        state.loopPlaysDone = 0;
      } else {
        state.loopCue = null;
        state.loopPlaysDone = 0;
      }
    }

    seekTo(target.start_sec, false, { isManualSeek: true, forcePageJump: true, keepLoop: true });
    return { label: label, icon: icon };
  }

  function handleTouchShieldTap(clientX) {
    if (state.nativeYtMode) return;
    if (state.settingsOpen) {
      setSettingsOpen(false);
      return;
    }

    var rect = viewport ? viewport.getBoundingClientRect() : null;
    var relX = (rect && rect.width > 0) ? ((clientX - rect.left) / rect.width) : 0.5;
    var zone = relX < 0.35 ? 'left' : (relX > 0.65 ? 'right' : 'center');
    var now = Date.now();
    var tt = state.touchTap;

    var triggerLateralSeek = function (side, isChainContinuation) {
      var dir = side === 'left' ? -1 : 1;
      if (tt.singleTimer) {
        clearTimeout(tt.singleTimer);
        tt.singleTimer = null;
      }
      if (tt.chainResetTimer) {
        clearTimeout(tt.chainResetTimer);
        tt.chainResetTimer = null;
      }
      tt.chainSide = side;
      tt.lastTapSide = side;
      tt.lastTapTime = now;

      var effectiveMode = state.isFullscreen ? prefs.skipMode : 'sentence';
      var handledByCue = false;
      if (effectiveMode === 'sentence') {
        var cueRes = stepCueForTouchSeek(side, isChainContinuation);
        if (cueRes) {
          showSeekFeedback(side, cueRes.label, cueRes.icon);
          handledByCue = true;
        }
      }

      if (!handledByCue) {
        tt.chainDeltaSec = isChainContinuation ? (tt.chainDeltaSec + dir * prefs.skipSec) : (dir * prefs.skipSec);
        seekTo(getEffectiveTime() + dir * prefs.skipSec, false, { isManualSeek: true });
        showSeekFeedback(side, tt.chainDeltaSec);
      }

      tt.chainResetTimer = setTimeout(function () {
        tt.chainSide = null;
        tt.chainDeltaSec = 0;
        tt.chainCueIdx = null;
        tt.chainSteps = 0;
        tt.lastTapSide = null;
        tt.chainResetTimer = null;
        clearSeekFeedback();
      }, 620);
    };

    // Chained rapid taps (3rd, 4th...) on the same side
    if ((zone === 'left' || zone === 'right') && tt.chainSide === zone && (now - tt.lastTapTime) <= 620) {
      triggerLateralSeek(zone, true);
      return;
    }

    // Double-tap on left or right third
    if ((zone === 'left' || zone === 'right') && tt.lastTapSide === zone && (now - tt.lastTapTime) <= 280) {
      triggerLateralSeek(zone, false);
      return;
    }

    // Center tap: immediate show/hide controls with zero delay
    if (zone === 'center') {
      if (tt.singleTimer) {
        clearTimeout(tt.singleTimer);
        tt.singleTimer = null;
      }
      tt.lastTapSide = null;
      tt.chainSide = null;
      tt.chainDeltaSec = 0;
      tt.chainCueIdx = null;
      tt.chainSteps = 0;
      toggleTouchOverlayVisibility();
      return;
    }

    // First tap on left/right third: wait ~240ms to see if a double-tap follows
    if (tt.singleTimer) {
      clearTimeout(tt.singleTimer);
      tt.singleTimer = null;
    }
    tt.chainSide = null;
    tt.chainDeltaSec = 0;
    tt.chainCueIdx = null;
    tt.chainSteps = 0;
    tt.lastTapSide = zone;
    tt.lastTapTime = now;
    tt.singleTimer = setTimeout(function () {
      tt.singleTimer = null;
      tt.lastTapSide = null;
      toggleTouchOverlayVisibility();
    }, 240);
  }

  function isAnyLookupOrCardOpen() {
    if (
      document.body.classList.contains('lute-mob-card-open') ||
      document.body.classList.contains('lute-mobile-lookup-open') ||
      document.body.classList.contains('media-mobile-lookup-open') ||
      document.body.classList.contains('media-fs-lookup-open')
    ) {
      return true;
    }
    var qt = document.getElementById('lute-quick-tooltip');
    if (qt && qt.classList.contains('is-interactive')) return true;
    if (window.LuteQuickTooltip && typeof window.LuteQuickTooltip.isOpen === 'function' && window.LuteQuickTooltip.isOpen()) return true;
    if (window.LuteMobileTermCard && typeof window.LuteMobileTermCard.isOpen === 'function' && window.LuteMobileTermCard.isOpen()) return true;
    return false;
  }

  function clearSpoilerReveals() {
    var revealed = document.querySelectorAll('#thetext p.is-spoiler-revealed');
    for (var i = 0; i < revealed.length; i++) {
      revealed[i].classList.remove('is-spoiler-revealed');
    }
    if (fsSubBox) fsSubBox.classList.remove('is-spoiler-revealed');
  }

  function revealActiveSpoilerCue() {
    if (!prefs.subSpoiler || !isMobileViewport()) return;
    if (state.isFullscreen) {
      if (fsSubBox) fsSubBox.classList.add('is-spoiler-revealed');
      return;
    }
    var theText = document.getElementById('thetext');
    if (!theText) return;
    var idx = state.activeIdx >= 0 ? state.activeIdx : findCueIndexOnCurrentPage(getEffectiveTime());
    if (idx < 0) return;
    var ps = theText.querySelectorAll('p');
    if (ps[idx]) ps[idx].classList.add('is-spoiler-revealed');
  }

  function isPcPanelsHidden() {
    return !isMobileViewport() &&
      !state.isFullscreen &&
      document.documentElement.getAttribute('data-pc-panels-hidden') === '1';
  }

  function updateSpoilerUI() {
    document.body.classList.toggle('lute-sub-spoiler-active', Boolean(prefs.subSpoiler));
    var icon = prefs.subSpoiler ? ICONS.spoilerOn : ICONS.spoilerOff;
    var title = prefs.subSpoiler ? 'Reveal subtitles (Spoiler On)' : 'Blur subtitles (Spoiler)';
    var pcSpoilerBtn = document.getElementById('media-pc-spoiler-btn');
    var podSpoilerBtn = document.getElementById('media-pod-spoiler-btn');
    var rmPcSpoiler = document.getElementById('rm-pc-spoiler-switch');
    [mobSpoilerBtn, fsSpoilerBtn, pcSpoilerBtn, podSpoilerBtn, pcMpSpoilerBtn].forEach(function (b) {
      if (!b) return;
      b.innerHTML = icon;
      b.classList.toggle('is-active', Boolean(prefs.subSpoiler));
      b.setAttribute('aria-pressed', prefs.subSpoiler ? 'true' : 'false');
      b.setAttribute('title', title);
      b.setAttribute('aria-label', title);
    });
    if (rmPcSpoiler) {
      rmPcSpoiler.checked = Boolean(prefs.subSpoiler);
    }
  }

  function setSubSpoiler(enabled, persist) {
    prefs.subSpoiler = Boolean(enabled);
    if (persist !== false) {
      writePref('lute_media_sub_spoiler', prefs.subSpoiler ? '1' : '0');
    }
    clearSpoilerReveals();
    updateSpoilerUI();
  }

  function getMobileTopbarMode() {
    var mode = document.documentElement.getAttribute('data-mobile-topbar-mode');
    if (mode === 'overlay' || mode === 'collapsible') return mode;
    return 'compact';
  }

  function hasVisibleMobileVideo() {
    return Boolean(
      isMobileViewport() &&
      !state.isFullscreen &&
      state.mediaInfo &&
      state.mediaInfo.has_media &&
      !isAudioOnly() &&
      !prefs.podcastMode
    );
  }

  function clearTopbarOverlayTimer() {
    if (state.topbarOverlayTimer) {
      clearTimeout(state.topbarOverlayTimer);
      state.topbarOverlayTimer = null;
    }
  }

  function setTopbarOverlayHidden(hidden) {
    if (!hasVisibleMobileVideo() || getMobileTopbarMode() !== 'overlay') {
      state.topbarOverlayHidden = false;
      document.body.classList.remove('lute-topbar-hidden');
      return;
    }
    state.topbarOverlayHidden = Boolean(hidden);
    document.body.classList.toggle('lute-topbar-hidden', state.topbarOverlayHidden);
  }

  function scheduleTopbarOverlayAutoHide() {
    clearTopbarOverlayTimer();
    if (
      !hasVisibleMobileVideo() ||
      getMobileTopbarMode() !== 'overlay' ||
      !isPlaying() ||
      state.settingsOpen ||
      document.body.classList.contains('reading-menu-open')
    ) {
      return;
    }
    state.topbarOverlayTimer = setTimeout(function () {
      state.topbarOverlayTimer = null;
      if (
        hasVisibleMobileVideo() &&
        getMobileTopbarMode() === 'overlay' &&
        isPlaying() &&
        !state.settingsOpen &&
        !document.body.classList.contains('reading-menu-open')
      ) {
        setTopbarOverlayHidden(true);
      }
    }, 2500);
  }

  function setTopbarCollapsed(collapsed) {
    if (!hasVisibleMobileVideo() || getMobileTopbarMode() !== 'collapsible') {
      state.topbarCollapsed = false;
      document.body.classList.remove('lute-topbar-collapsed');
      return;
    }
    var next = Boolean(collapsed);
    if (state.topbarCollapsed === next && document.body.classList.contains('lute-topbar-collapsed') === next) {
      return;
    }
    state.topbarCollapsed = next;
    document.body.classList.toggle('lute-topbar-collapsed', next);
    updateMobileLayoutMetrics();
  }

  function pokeTopbar(allowAutoHide) {
    if (!hasVisibleMobileVideo()) {
      clearTopbarOverlayTimer();
      state.topbarOverlayHidden = false;
      state.topbarCollapsed = false;
      document.body.classList.remove('lute-topbar-hidden', 'lute-topbar-collapsed');
      return;
    }
    var mode = getMobileTopbarMode();
    if (mode === 'overlay') {
      setTopbarOverlayHidden(false);
      if (allowAutoHide !== false) {
        scheduleTopbarOverlayAutoHide();
      } else {
        clearTopbarOverlayTimer();
      }
    } else if (mode === 'collapsible') {
      setTopbarCollapsed(false);
    }
  }

  function syncMobileTopbarState() {
    if (!hasVisibleMobileVideo()) {
      clearTopbarOverlayTimer();
      state.topbarOverlayHidden = false;
      state.topbarCollapsed = false;
      document.body.classList.remove('lute-topbar-hidden', 'lute-topbar-collapsed');
      return;
    }
    var mode = getMobileTopbarMode();
    if (mode === 'compact') {
      clearTopbarOverlayTimer();
      state.topbarOverlayHidden = false;
      state.topbarCollapsed = false;
      document.body.classList.remove('lute-topbar-hidden', 'lute-topbar-collapsed');
    } else if (mode === 'overlay') {
      state.topbarCollapsed = false;
      document.body.classList.remove('lute-topbar-collapsed');
      if (isPlaying() && !state.settingsOpen && !document.body.classList.contains('reading-menu-open')) {
        scheduleTopbarOverlayAutoHide();
      } else {
        clearTopbarOverlayTimer();
        setTopbarOverlayHidden(false);
      }
    } else if (mode === 'collapsible') {
      clearTopbarOverlayTimer();
      state.topbarOverlayHidden = false;
      document.body.classList.remove('lute-topbar-hidden');
      if (isPlaying() && !state.settingsOpen && !document.body.classList.contains('reading-menu-open')) {
        setTopbarCollapsed(true);
      } else {
        setTopbarCollapsed(false);
      }
    }
  }

  function updatePlayPauseUI() {
    var playing = state.mounted ? isPlaying() : state.uiPlaying;
    if (viewport) {
      var isYt = Boolean(state.mediaInfo && state.mediaInfo.media_type === 'youtube');
      viewport.classList.toggle('is-yt-paused', isYt && !playing);
    }
    var icon = playing ? ICONS.pause : ICONS.play;
    var label = playing ? 'Pause' : 'Play';
    if (playBtn) {
      playBtn.innerHTML = icon;
      playBtn.title = label;
    }
    if (podPlayBtn) {
      podPlayBtn.innerHTML = icon;
      podPlayBtn.title = label;
    }
    if (pcMpPlayBtn) {
      pcMpPlayBtn.innerHTML = icon;
      pcMpPlayBtn.title = label + ' (Space)';
      pcMpPlayBtn.setAttribute('aria-label', label);
    }
    if (mobPlayBtn) {
      mobPlayBtn.innerHTML = icon;
      mobPlayBtn.title = label;
      mobPlayBtn.setAttribute('aria-label', label);
    }
    if (centerPlayBtn) {
      centerPlayBtn.innerHTML = playing ? ICONS.pauseLg : ICONS.playLg;
      centerPlayBtn.title = label;
      centerPlayBtn.setAttribute('aria-label', label);
    }
    if (state.wasPlayingForSpoiler && !playing) {
      if (isMobileViewport()) revealActiveSpoilerCue();
    } else if (!state.wasPlayingForSpoiler && playing) {
      if (state.isFullscreen && prefs.subSpoiler && fsSubBox && !isAnyLookupOrCardOpen()) {
        fsSubBox.classList.remove('is-spoiler-revealed');
      }
    }
    state.wasPlayingForSpoiler = playing;
    if (!playing) {
      setJumpActiveBtnVisible(false);
    } else {
      scheduleJumpActiveBtnUpdate();
    }
    syncMobileTopbarState();
  }

  function updateSkipUI() {
    var backTitle = 'Rewind ' + prefs.skipSec + 's';
    var fwdTitle = 'Forward ' + prefs.skipSec + 's';
    [skipBackBtn, podSkipBackBtn, pcMpSkipBackBtn].forEach(function (btn) {
      if (!btn) return;
      btn.title = backTitle;
      btn.setAttribute('aria-label', backTitle);
    });
    [skipFwdBtn, podSkipFwdBtn, pcMpSkipFwdBtn].forEach(function (btn) {
      if (!btn) return;
      btn.title = fwdTitle;
      btn.setAttribute('aria-label', fwdTitle);
    });
  }

  function formatSpeedLabel(sp) {
    return String(Number(sp)) + 'x';
  }

  function updateSpeedUI() {
    var label = formatSpeedLabel(prefs.speed);
    var isActive = Math.abs(prefs.speed - 1) > 0.01;
    if (mobSpeedBtn) {
      mobSpeedBtn.textContent = label;
      mobSpeedBtn.classList.toggle('is-active', isActive);
    }
    if (fsSpeedBtn) {
      fsSpeedBtn.textContent = label;
      fsSpeedBtn.classList.toggle('is-active', isActive);
    }
    if (podSpeedBtn) {
      podSpeedBtn.textContent = label;
      podSpeedBtn.classList.toggle('is-active', isActive);
    }
    if (pcMpSpeedBtn) {
      pcMpSpeedBtn.textContent = label;
      pcMpSpeedBtn.classList.toggle('is-active', isActive);
    }
  }

  function updateVolumeUI() {
    var isMuted = prefs.muted || prefs.volume <= 0.001;
    var icon = isMuted ? ICONS.volMute : ICONS.volOn;
    var effectiveVol = isMuted ? 0 : prefs.volume;
    var sliderVal = String(effectiveVol);
    var pctStr = Math.round(effectiveVol * 100) + '%';
    if (muteBtn) muteBtn.innerHTML = icon;
    if (podMuteBtn) podMuteBtn.innerHTML = icon;
    if (volSlider) {
      volSlider.value = sliderVal;
      volSlider.style.setProperty('--vol-pct', pctStr);
    }
    if (podVolSlider) {
      podVolSlider.value = sliderVal;
      podVolSlider.style.setProperty('--vol-pct', pctStr);
    }
  }

  function updateScrubberUI(currentSec, durationSec, forceWrite) {
    var cur = Math.max(0, currentSec || 0);
    var dur = Math.max(0, durationSec || 0);
    var pct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
    var pctStr = pct.toFixed(2) + '%';
    var label = formatSec(cur) + ' / ' + formatSec(dur);
    var maxStr = dur > 0 ? String(dur) : '100';
    var valStr = dur > 0 ? String(Math.round(cur * 5) / 5) : '0';

    var activeMode = isPcPanelsHidden()
      ? 'pc-mini'
      : ((prefs.podcastMode || isAudioOnly()) && !state.isFullscreen ? 'podcast' : 'video');
    var cache = state.scrubberCache;
    if (
      !forceWrite &&
      cache.mode === activeMode &&
      cache.label === label &&
      cache.pctStr === pctStr &&
      cache.maxStr === maxStr &&
      cache.valStr === valStr
    ) {
      return;
    }
    var modeChanged = forceWrite || cache.mode !== activeMode;

    if (activeMode === 'pc-mini') {
      if (modeChanged || cache.label !== label) {
        if (pcMpTimeDisplay) pcMpTimeDisplay.textContent = label;
      }
      if (modeChanged || cache.pctStr !== pctStr) {
        if (pcMpFill) pcMpFill.style.width = pctStr;
        if (pcMpThumb) pcMpThumb.style.left = pctStr;
      }
      if (!state.scrubberDragging && pcMpScrubber) {
        if (modeChanged || cache.maxStr !== maxStr) pcMpScrubber.max = maxStr;
        if (modeChanged || cache.valStr !== valStr) pcMpScrubber.value = valStr;
      }
    } else if (activeMode === 'podcast') {
      if (modeChanged || cache.label !== label) {
        if (podTimeDisplay) podTimeDisplay.textContent = label;
        if (mobTimeDisplay) mobTimeDisplay.textContent = label;
      }
      if (modeChanged || cache.pctStr !== pctStr) {
        if (podcastFill) podcastFill.style.width = pctStr;
        if (podcastThumb) podcastThumb.style.left = pctStr;
        if (mobFill) mobFill.style.width = pctStr;
        if (mobThumb) mobThumb.style.left = pctStr;
      }
      if (!state.scrubberDragging && podcastScrubber) {
        if (modeChanged || cache.maxStr !== maxStr) podcastScrubber.max = maxStr;
        if (modeChanged || cache.valStr !== valStr) podcastScrubber.value = valStr;
      }
      if (!state.scrubberDragging && mobScrubber) {
        if (modeChanged || cache.maxStr !== maxStr) mobScrubber.max = maxStr;
        if (modeChanged || cache.valStr !== valStr) mobScrubber.value = valStr;
      }
    } else {
      if (modeChanged || cache.label !== label) {
        if (timeDisplay) timeDisplay.textContent = label;
      }
      if (modeChanged || cache.pctStr !== pctStr) {
        if (overlayFill) overlayFill.style.width = pctStr;
        if (overlayThumb) overlayThumb.style.left = pctStr;
        if (mobDockProgressFill) mobDockProgressFill.style.width = pctStr;
      }
      if (!state.scrubberDragging && overlayScrubber) {
        if (modeChanged || cache.maxStr !== maxStr) overlayScrubber.max = maxStr;
        if (modeChanged || cache.valStr !== valStr) overlayScrubber.value = valStr;
      }
    }

    cache.mode = activeMode;
    cache.label = label;
    cache.pctStr = pctStr;
    cache.maxStr = maxStr;
    cache.valStr = valStr;
  }

  function updateLoopUI() {
    var btns = [loopBtn, podLoopBtn];
    var title = 'Loop cue: Off';
    var badgeHtml = '';
    if (state.loopMode === '3x') {
      title = 'Loop cue: 3×';
      badgeHtml = '<span class="media-loop-badge">3×</span>';
    } else if (state.loopMode === 'inf') {
      title = 'Loop cue: ∞';
      badgeHtml = '<span class="media-loop-badge">∞</span>';
    }
    btns.forEach(function (b) {
      if (!b) return;
      b.innerHTML = ICONS.loop + badgeHtml;
      b.title = title;
      b.classList.toggle('is-active', state.loopMode !== 'off');
      b.setAttribute('data-loop-mode', state.loopMode);
    });
    if (popLoopSelect) {
      popLoopSelect.value = state.loopMode;
    }
    if (menuLoopGroup) {
      var loopPills = menuLoopGroup.querySelectorAll('[data-media-loop]');
      for (var li = 0; li < loopPills.length; li++) {
        loopPills[li].classList.toggle('is-active', loopPills[li].getAttribute('data-media-loop') === state.loopMode);
      }
    }
  }

  function setLoopMode(nextMode) {
    state.loopMode = nextMode;
    state.loopPlaysDone = 0;
    if (nextMode === 'off') {
      state.loopCue = null;
    } else {
      state.loopCue = findCurrentCueObj();
    }
    updateLoopUI();
  }

  function cycleLoopMode() {
    var order = ['off', '3x', 'inf'];
    var next = order[(order.indexOf(state.loopMode) + 1) % order.length];
    setLoopMode(next);
  }

  function applyCcState() {
    if (ccBtn) {
      ccBtn.classList.toggle('is-active', prefs.ccEnabled);
      ccBtn.setAttribute('aria-pressed', prefs.ccEnabled ? 'true' : 'false');
    }
    var theText = document.getElementById('thetext');
    if (theText) {
      theText.classList.toggle('media-cc-dimmed', isMobileViewport() && !prefs.ccEnabled);
    }
    renderFsSubtitle();
    try {
      window.dispatchEvent(new CustomEvent('lute-media-cc-changed', {
        detail: { enabled: prefs.ccEnabled }
      }));
    } catch (e) {}
  }

  function refreshFsPrefsFromStorage() {
    prefs.fsSubSize = readClampedIntPref('lute_media_fs_sub_size', defaultFsSubSize, 16, 44);
    prefs.fsSubPos = readClampedIntPref('lute_media_fs_sub_pos', 12, 6, 45);
    prefs.fsHideColors = readPref('lute_media_fs_hide_colors', '0') === '1';
    var storedMode = readPref('lute_media_fs_page_mode', 'ask');
    prefs.fsPageMode = ALLOWED_FS_PAGE_MODES.indexOf(storedMode) !== -1 ? storedMode : 'ask';
  }

  function updateRangeFill(inputEl) {
    if (!inputEl) return;
    var min = parseFloat(inputEl.min);
    var max = parseFloat(inputEl.max);
    var val = parseFloat(inputEl.value);
    if (isNaN(min) || isNaN(max) || max <= min || isNaN(val)) return;
    var pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    inputEl.style.setProperty('--range-pct', pct.toFixed(1) + '%');
  }

  function applyFsSubtitleStyle() {
    var sizePx = prefs.fsSubSize + 'px';
    var posPct = prefs.fsSubPos + '%';
    if (dock) {
      dock.style.setProperty('--media-fs-sub-size', sizePx);
      dock.style.setProperty('--media-fs-sub-pos', posPct);
    }
    if (viewport) {
      viewport.style.setProperty('--media-fs-sub-size', sizePx);
      viewport.style.setProperty('--media-fs-sub-pos', posPct);
    }
    if (fsSubLayer) {
      fsSubLayer.style.setProperty('--media-fs-sub-size', sizePx);
      fsSubLayer.style.setProperty('--media-fs-sub-pos', posPct);
    }
    if (fsSubBox) {
      fsSubBox.style.setProperty('--media-fs-sub-size', sizePx);
      fsSubBox.classList.toggle('fs-hide-status-colors', prefs.fsHideColors);
      var fsWordStyle = ALLOWED_WORD_STYLES.indexOf(prefs.wordHighlightStyle) !== -1 ? prefs.wordHighlightStyle : 'soft';
      var fsWordColor = ALLOWED_WORD_COLORS.indexOf(prefs.wordHighlightColor) !== -1 ? prefs.wordHighlightColor : 'blue';
      fsSubBox.classList.remove('media-wstyle-underline', 'media-wstyle-soft', 'media-wstyle-bold');
      fsSubBox.classList.add('media-wstyle-' + fsWordStyle);
      fsSubBox.setAttribute('data-word-color', fsWordColor);
    }
  }

  var FS_CJK_CHAR_RE = /[\u3000-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uAC00-\uD7AF\uFF00-\uFFEF]/;
  var FS_STRONG_PAUSE_RE = /[.?!;:—…。？！；：]["'”’»)\]]*\s*$/;
  var FS_CLAUSE_PAUSE_RE = /[,\u3001\uFF0C]["'”’»)\]]*\s*$/;
  var FS_CJK_PUNCT_RE = /[。？！、，；：]\s*$/;
  var FS_CONNECTOR_WORDS = {
    and: 1, but: 1, or: 1, so: 1, yet: 1, because: 1, although: 1, though: 1,
    while: 1, when: 1, where: 1, if: 1, unless: 1, until: 1, since: 1, how: 1,
    that: 1, which: 1, who: 1, mais: 1, ou: 1, et: 1, donc: 1, car: 1,
    parce: 1, quand: 1, si: 1, que: 1, pero: 1, porque: 1, cuando: 1,
    aunque: 1, donde: 1
  };
  var FS_ORPHAN_WORDS = {
    a: 1, an: 1, the: 1, to: 1, of: 1, in: 1, on: 1, at: 1, by: 1, for: 1,
    with: 1, from: 1, into: 1, my: 1, your: 1, his: 1, her: 1, its: 1, our: 1,
    their: 1, le: 1, la: 1, les: 1, un: 1, une: 1, des: 1, du: 1, de: 1,
    'à': 1, au: 1, en: 1, el: 1, los: 1, las: 1, del: 1, al: 1
  };

  function calcFsVisualUnits(str) {
    var total = 0;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (ch === '\u200B') continue;
      total += FS_CJK_CHAR_RE.test(ch) ? 1.85 : 1.0;
    }
    return total;
  }

  function balanceFsSubtitleBox(boxEl) {
    if (!boxEl || !boxEl.querySelectorAll) return;

    var allItems = boxEl.querySelectorAll('span.textitem');
    var leaves = [];
    var raws = [];
    var unitArr = [];
    var isSpaceOnly = [];
    var isWord = [];
    var prefix = [0];
    var hasAnyCjk = false;

    for (var i = 0; i < allItems.length; i++) {
      var el = allItems[i];
      if (el.querySelector && el.querySelector('span.textitem')) continue;
      var raw = (el.textContent || '').replace(/\u200B/g, '');
      var u = calcFsVisualUnits(raw);
      if (!hasAnyCjk && FS_CJK_CHAR_RE.test(raw)) hasAnyCjk = true;
      leaves.push(el);
      raws.push(raw);
      unitArr.push(u);
      isSpaceOnly.push(raw.length > 0 && /^\s+$/.test(raw));
      isWord.push(el.classList.contains('word'));
      prefix.push(prefix[prefix.length - 1] + u);
    }

    var n = leaves.length;
    if (n < 2) return;

    var totalUnits = prefix[n];
    var vw = (viewport && viewport.clientWidth) ? viewport.clientWidth : (window.innerWidth || 0);
    var fontSize = prefs.fsSubSize || defaultFsSubSize || 24;
    var availPx = isMobileViewport()
      ? Math.min(vw * 0.90, fontSize * 28)
      : Math.min(vw * 0.86, fontSize * 31);
    var maxUnits = isMobileViewport()
      ? Math.max(24, Math.min(48, Math.floor(availPx / (fontSize * 0.54))))
      : Math.max(28, Math.min(54, Math.floor(availPx / (fontSize * 0.54))));

    if (totalUnits <= maxUnits) return;

    var firstNonSpace = -1;
    var lastNonSpace = -1;
    for (var f = 0; f < n; f++) {
      if (!isSpaceOnly[f] && raws[f].trim().length > 0) {
        if (firstNonSpace === -1) firstNonSpace = f;
        lastNonSpace = f;
      }
    }
    if (firstNonSpace === -1 || firstNonSpace === lastNonSpace) return;

    var hasSpaceCandidate = false;
    for (var sc = 0; sc < n - 1; sc++) {
      if (isSpaceOnly[sc] || (!isWord[sc] && /\s$/.test(raws[sc]))) {
        hasSpaceCandidate = true;
        break;
      }
    }

    var candidates = [];
    for (var c = firstNonSpace; c < lastNonSpace; c++) {
      var isSpacedBreak = isSpaceOnly[c] || (!isWord[c] && /\s$/.test(raws[c]));
      var isCjkBreak = FS_CJK_PUNCT_RE.test(raws[c]) || (
        isWord[c] && isWord[c + 1] && (
          hasAnyCjk || !hasSpaceCandidate
        )
      );
      if (isSpacedBreak || isCjkBreak) {
        candidates.push(c);
      }
    }
    if (candidates.length === 0) return;

    var idealUnits = totalUnits / 2;

    var lineUnitsFor = function (startIdx, endIdx) {
      var u = prefix[endIdx + 1] - prefix[startIdx];
      if (endIdx < n - 1 && isSpaceOnly[endIdx]) u -= unitArr[endIdx];
      if (startIdx > 0 && isSpaceOnly[startIdx]) u -= unitArr[startIdx];
      return u < 0 ? 0 : u;
    };

    var breakLinguisticCost = function (k) {
      var bonus = 0;
      var leftIdx = k;
      while (leftIdx >= 0 && (isSpaceOnly[leftIdx] || raws[leftIdx].trim().length === 0)) {
        leftIdx--;
      }
      if (leftIdx >= 0) {
        var leftText = raws[leftIdx];
        if (FS_STRONG_PAUSE_RE.test(leftText)) {
          bonus -= 22;
        } else if (FS_CLAUSE_PAUSE_RE.test(leftText)) {
          bonus -= 15;
        } else {
          var leftWord = leftText.trim().replace(/^["'“‘«(\[]+|["'”’»)\],.!?;:—…]+$/g, '').toLowerCase();
          if (leftWord && FS_ORPHAN_WORDS[leftWord]) {
            bonus += 10;
          }
        }
      }

      var rightIdx = k + 1;
      while (rightIdx < n && (isSpaceOnly[rightIdx] || raws[rightIdx].trim().length === 0)) {
        rightIdx++;
      }
      if (rightIdx < n) {
        var rightMatch = raws[rightIdx].trim().replace(/^["'“‘«(\[]+/, '').match(/^[\p{L}]+/u);
        if (rightMatch) {
          var rightWord = rightMatch[0].toLowerCase();
          if (FS_CONNECTOR_WORDS[rightWord]) {
            bonus -= 7;
          }
        }
      }
      return bonus;
    };

    var bestCost = Infinity;
    var bestK = candidates[0];
    var denom = Math.max(1, idealUnits);
    for (var ci = 0; ci < candidates.length; ci++) {
      var k = candidates[ci];
      var leftUnits = lineUnitsFor(0, k);
      var rightUnits = lineUnitsFor(k + 1, n - 1);
      var diffRatio = (leftUnits - idealUnits) / denom;
      var cost = diffRatio * diffRatio * 140 + breakLinguisticCost(k);
      if (leftUnits > rightUnits) cost += 3;
      if (cost < bestCost) {
        bestCost = cost;
        bestK = k;
      }
    }

    var breakNode = leaves[bestK];
    if (!breakNode || !breakNode.parentNode) return;
    if (isSpaceOnly[bestK]) {
      breakNode.classList.add('media-fs-break-space');
    }
    var br = document.createElement('br');
    br.className = 'media-fs-br';
    breakNode.parentNode.insertBefore(br, breakNode.nextSibling);
  }

  function fitFsSubtitleToTwoLines(boxEl) {
    if (!boxEl || !window.getComputedStyle) return;
    var curSize = prefs.fsSubSize || defaultFsSubSize || 24;
    var minSize = Math.max(14, Math.round(curSize * 0.78));
    var cs = window.getComputedStyle(boxEl);
    var padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    var maxTwoLineH = curSize * 1.62 * 2.38;
    var innerH = boxEl.getBoundingClientRect().height - padY;
    if (innerH <= maxTwoLineH) return;

    for (var step = 0; step < 6 && curSize > minSize; step++) {
      curSize = Math.max(minSize, curSize - 2);
      boxEl.style.setProperty('--media-fs-sub-size', curSize + 'px');
      innerH = boxEl.getBoundingClientRect().height - padY;
      if (innerH <= curSize * 1.62 * 2.38) break;
    }
  }

  function renderFsSubtitle() {
    if (!fsSubLayer || !fsSubBox) return;
    applyFsSubtitleStyle();

    if (!state.isFullscreen || !prefs.ccEnabled) {
      state.fsWordElsByWidx = null;
      state.activeFsWordEl = null;
      state.lastFsSubCueKey = null;
      state.lastFsSubText = '';
      fsSubLayer.classList.add('is-hidden');
      return;
    }

    var theText = document.getElementById('thetext');
    if (!theText) {
      state.fsWordElsByWidx = null;
      state.activeFsWordEl = null;
      state.lastFsSubCueKey = null;
      state.lastFsSubText = '';
      fsSubLayer.classList.add('is-hidden');
      return;
    }

    var idx = state.activeIdx;
    if (idx < 0) idx = findCueIndexOnCurrentPage(getEffectiveTime());
    var paragraphs = theText.querySelectorAll('p');
    var activeP = (idx >= 0 && paragraphs[idx]) ? paragraphs[idx] : null;
    if (!activeP) {
      var hadSub = Boolean(state.lastFsSubCueKey || state.lastFsSubText);
      state.fsWordElsByWidx = null;
      state.activeFsWordEl = null;
      state.lastFsSubCueKey = null;
      state.lastFsSubText = '';
      fsSubBox.innerHTML = '';
      fsSubLayer.classList.add('is-hidden');
      if (hadSub) {
        try {
          window.dispatchEvent(new CustomEvent('lute-media-fs-subtitle-updated', {
            detail: { box: fsSubBox, paraIndex: -1, pageNum: state.loadedPageNum, cueKey: '', cueChanged: true, text: '', textChanged: true }
          }));
        } catch (e) {}
      }
      return;
    }
    var cueKey = state.loadedPageNum + ':' + idx;
    var cueChanged = state.lastFsSubCueKey !== cueKey;
    state.lastFsSubCueKey = cueKey;
    if (cueChanged && prefs.subSpoiler && isPlaying() && !isAnyLookupOrCardOpen()) {
      fsSubBox.classList.remove('is-spoiler-revealed');
    }

    var frag = document.createDocumentFragment();
    var children = activeP.childNodes;
    for (var i = 0; i < children.length; i++) {
      var child = children[i];
      if (child.nodeType !== 1) continue;
      if (child.classList.contains('media-ts-pill')) continue;
      if (child.tagName === 'SPAN' && child.classList.contains('textitem') && !child.hasAttribute('data-order')) {
        continue;
      }
      var clone = child.cloneNode(true);
      // Remove duplicate DOM IDs so #thetext remains the sole ID owner
      if (clone.removeAttribute) clone.removeAttribute('id');
      if (clone.classList) clone.classList.remove('media-word-active');
      if (clone.style && clone.style.fontSize) clone.style.removeProperty('font-size');
      var nestedWithId = clone.querySelectorAll ? clone.querySelectorAll('[id]') : [];
      for (var k = 0; k < nestedWithId.length; k++) {
        nestedWithId[k].removeAttribute('id');
      }
      var nestedActiveWords = clone.querySelectorAll ? clone.querySelectorAll('.media-word-active') : [];
      for (var nw = 0; nw < nestedActiveWords.length; nw++) {
        nestedActiveWords[nw].classList.remove('media-word-active');
      }
      var innerItems = clone.querySelectorAll ? clone.querySelectorAll('span.textitem') : [];
      for (var j = 0; j < innerItems.length; j++) {
        innerItems[j].style.removeProperty('font-size');
      }
      frag.appendChild(clone);
    }

    fsSubBox.innerHTML = '';
    fsSubBox.appendChild(frag);
    balanceFsSubtitleBox(fsSubBox);
    var fsWordMap = {};
    var fsWordEls = fsSubBox.querySelectorAll('span.word[data-media-widx]');
    for (var fw = 0; fw < fsWordEls.length; fw++) {
      var widxAttr = parseInt(fsWordEls[fw].getAttribute('data-media-widx'), 10);
      if (!isNaN(widxAttr)) {
        fsWordMap[widxAttr] = fsWordEls[fw];
      }
    }
    state.fsWordElsByWidx = fsWordMap;
    state.activeFsWordEl = null;
    if (
      getEffectiveHighlightMode() !== 'line' &&
      state.activeWordCueIdx === idx &&
      state.activeWordIdx >= 0 &&
      fsWordMap[state.activeWordIdx]
    ) {
      fsWordMap[state.activeWordIdx].classList.add('media-word-active');
      state.activeFsWordEl = fsWordMap[state.activeWordIdx];
    }
    var subText = (fsSubBox.textContent || '').replace(/\u200B/g, '').trim();
    var textChanged = state.lastFsSubText !== subText;
    state.lastFsSubText = subText;
    var hasText = subText.length > 0;
    fsSubLayer.classList.toggle('is-hidden', !hasText);
    if (hasText) {
      fitFsSubtitleToTwoLines(fsSubBox);
    }
    if (window.LuteQuickTooltip && typeof window.LuteQuickTooltip.syncSelectionBorder === 'function') {
      window.LuteQuickTooltip.syncSelectionBorder();
    }
    if (window.LuteQuickTooltip && window.LuteQuickTooltip.getMode && window.LuteQuickTooltip.getMode() === 'hover') {
      var pointerInTip = Boolean(window.LuteQuickTooltip.isPointerInside && window.LuteQuickTooltip.isPointerInside());
      if (!pointerInTip && (cueChanged || textChanged)) {
        window.LuteQuickTooltip.cancelHover();
      }
    }

    try {
      window.dispatchEvent(new CustomEvent('lute-media-fs-subtitle-updated', {
        detail: {
          box: fsSubBox,
          paraIndex: idx,
          pageNum: state.loadedPageNum,
          cueKey: cueKey,
          cueChanged: cueChanged,
          text: subText,
          textChanged: textChanged
        }
      }));
    } catch (e) {}
  }

  function getNativeFsEl() {
    return (
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement ||
      null
    );
  }

  function isTouchOrMobileDevice() {
    return isMobileViewport() || (typeof navigator !== 'undefined' && (navigator.maxTouchPoints || 0) > 0);
  }

  function lockLandscapeOrientation() {
    if (!isTouchOrMobileDevice()) return;
    try {
      if (window.screen && window.screen.orientation && typeof window.screen.orientation.lock === 'function') {
        var p = window.screen.orientation.lock('landscape');
        if (p && typeof p.catch === 'function') {
          p.catch(function () {});
        }
      }
    } catch (e) {}
  }

  function unlockOrientation() {
    try {
      if (window.screen && window.screen.orientation && typeof window.screen.orientation.unlock === 'function') {
        window.screen.orientation.unlock();
      }
    } catch (e) {}
  }

  function updateFullscreenBtnUI() {
    if (!fsBtn) return;
    fsBtn.innerHTML = state.isFullscreen ? ICONS.fullscreenExit : ICONS.fullscreen;
    fsBtn.title = state.isFullscreen ? 'Exit fullscreen' : 'Fullscreen';
    fsBtn.setAttribute('aria-label', state.isFullscreen ? 'Exit fullscreen' : 'Fullscreen');
  }

  function syncOverlayBarModeUI() {
    var isMobFs = isMobileViewport() && state.isFullscreen;
    if (skipBackBtn) {
      if (isMobFs) {
        skipBackBtn.innerHTML = ICONS.prevCue;
        skipBackBtn.title = 'Restart / Previous sentence';
        skipBackBtn.setAttribute('aria-label', 'Restart or previous sentence');
      } else {
        skipBackBtn.innerHTML = ICONS.skipBack;
      }
    }
    if (skipFwdBtn) {
      if (isMobFs) {
        skipFwdBtn.innerHTML = ICONS.nextCue;
        skipFwdBtn.title = 'Next sentence';
        skipFwdBtn.setAttribute('aria-label', 'Next sentence');
      } else {
        skipFwdBtn.innerHTML = ICONS.skipFwd;
      }
    }
    if (!isMobFs) {
      updateSkipUI();
    }
    if (ccBtn) {
      if (isMobFs || !isMobileViewport()) {
        ccBtn.innerHTML = ICONS.subtitles;
        ccBtn.classList.add('is-svg-cc');
      } else {
        ccBtn.textContent = 'CC';
        ccBtn.classList.remove('is-svg-cc');
      }
    }
    if (fsSpeedBtn) fsSpeedBtn.hidden = !isMobFs;
    if (fsSpoilerBtn) fsSpoilerBtn.hidden = !isMobFs;
    updateSpeedUI();
    updateSpoilerUI();
  }

  function enterFullscreen() {
    if (isAudioOnly()) return;
    exitMobDockEditMode();
    if (window.LuteQuickTooltip) {
      window.LuteQuickTooltip.hide({ resume: false, clearResume: true });
      if (typeof window.LuteQuickTooltip.syncMount === 'function') {
        window.LuteQuickTooltip.syncMount();
      }
    }
    if (window.LuteMobileTermCard && typeof window.LuteMobileTermCard.isOpen === 'function' && window.LuteMobileTermCard.isOpen()) {
      window.LuteMobileTermCard.close({ resume: false });
    }
    if (document.body.classList.contains('lute-mobile-lookup-open') && typeof window.closeRightPane === 'function') {
      window.closeRightPane();
    }
    refreshFsPrefsFromStorage();
    if (window.LutePagedReader && typeof window.LutePagedReader.onFullscreenChanged === 'function') {
      window.LutePagedReader.onFullscreenChanged(true);
    }
    state.isFullscreen = true;
    document.body.classList.add('media-fullscreen-active');
    if (window.LuteMobileBackNav) {
      window.LuteMobileBackNav.push('media-fs', function () { exitFullscreen(false); });
    }
    updateFullscreenBtnUI();
    syncOverlayBarModeUI();
    syncMobileTopbarState();
    applyFsSubtitleStyle();
    syncSettingsPopoverUI();
    renderFsSubtitle();
    scheduleJumpActiveBtnUpdate();
    showOverlayBar(true);

    var docEl = document.documentElement;
    if (!getNativeFsEl()) {
      try {
        var req = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
        if (typeof req === 'function') {
          var res = req.call(docEl);
          if (res && typeof res.then === 'function') {
            res.then(function () {
              if (state.isFullscreen) {
                state.fsNativeActive = true;
                lockLandscapeOrientation();
              }
            }).catch(function () {
              state.fsNativeActive = false;
            });
          }
        }
      } catch (e) {
        state.fsNativeActive = false;
      }
    } else {
      state.fsNativeActive = true;
      lockLandscapeOrientation();
    }
  }

  function exitFullscreen(fromNativeChange) {
    if (window.LuteMobileBackNav) {
      window.LuteMobileBackNav.popManual('media-fs');
    }
    var wasNativeYt = state.nativeYtMode || dock.classList.contains('is-native-yt');
    state.overlayBarHovered = false;
    state.isFullscreen = false;
    state.fsNativeActive = false;
    document.body.classList.remove('media-fullscreen-active');
    hideFsPagePrompt();
    scheduleJumpActiveBtnUpdate(120);
    if (state.settingsOpen) setSettingsOpen(false);
    if (window.LuteQuickTooltip) {
      window.LuteQuickTooltip.hide({ resume: false, clearResume: true });
      if (typeof window.LuteQuickTooltip.syncMount === 'function') {
        window.LuteQuickTooltip.syncMount();
      }
    }
    if (window.LuteMobileTermCard && typeof window.LuteMobileTermCard.isOpen === 'function' && window.LuteMobileTermCard.isOpen()) {
      window.LuteMobileTermCard.close({ resume: false });
    }
    closeFsLookup({ skipResume: true });
    if (fsSubLayer) fsSubLayer.classList.add('is-hidden');
    if (fsSubBox) fsSubBox.innerHTML = '';
    if (wasNativeYt) {
      setNativeYtMode(false);
    }
    unlockOrientation();
    updateFullscreenBtnUI();
    syncOverlayBarModeUI();
    syncMobileTopbarState();
    showOverlayBar(true);
    placeDock(false);
    updateMobileLayoutMetrics();
    if (pcMiniPlayer) {
      pcMiniPlayer.setAttribute('aria-hidden', isPcPanelsHidden() ? 'false' : 'true');
    }
    syncPcMediaAutohideUI();
    updateScrubberUI(getEffectiveTime(), getDuration(), true);
    if (window.LutePagedReader && typeof window.LutePagedReader.onFullscreenChanged === 'function') {
      window.LutePagedReader.onFullscreenChanged(false);
    }
    positionJumpActiveBtn();
    scheduleJumpActiveBtnUpdate(120);

    if (!fromNativeChange) {
      var fsEl = getNativeFsEl();
      if (fsEl) {
        try {
          var ex = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
          if (typeof ex === 'function') {
            var res = ex.call(document);
            if (res && typeof res.catch === 'function') {
              res.catch(function () {});
            }
          }
        } catch (e) {}
      }
    }
  }

  function toggleFullscreen() {
    var activeFs = state.isFullscreen || Boolean(getNativeFsEl()) || document.body.classList.contains('media-fullscreen-active');
    if (activeFs) {
      exitFullscreen(false);
    } else {
      enterFullscreen();
    }
  }

  /* ================================================================
     FULLSCREEN SUBTITLE LOOKUP (SINGLE + MULTI-WORD) & FLOATING WINDOW
     Zero DOM reparenting of iframes (#wordframeid, #dictframes, YT)
     ================================================================ */

  function isMobileFsLookupLayout() {
    if (window.innerWidth <= 980) return true;
    try {
      if (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function getDefaultFsLookupRect() {
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 720;
    var w = Math.max(360, Math.min(840, Math.round(vw * 0.76)));
    var h = Math.max(300, Math.min(540, Math.round(vh * 0.66)));
    var left = Math.round((vw - w) / 2);
    var top = Math.max(16, Math.round((vh - h) * 0.28));
    return { left: left, top: top, width: w, height: h };
  }

  function clampFsLookupRect(rect) {
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 720;
    var def = getDefaultFsLookupRect();
    var minW = Math.min(340, Math.max(260, vw - 24));
    var minH = Math.min(280, Math.max(220, vh - 24));
    var maxW = Math.max(minW, vw - 24);
    var maxH = Math.max(minH, vh - 24);
    var w = Math.max(minW, Math.min(maxW, Math.round((rect && Number(rect.width)) || def.width)));
    var h = Math.max(minH, Math.min(maxH, Math.round((rect && Number(rect.height)) || def.height)));
    var left = Math.max(12, Math.min(Math.max(12, vw - w - 12), Math.round(rect && isFinite(rect.left) ? Number(rect.left) : def.left)));
    var top = Math.max(12, Math.min(Math.max(12, vh - h - 12), Math.round(rect && isFinite(rect.top) ? Number(rect.top) : def.top)));
    return { left: left, top: top, width: w, height: h };
  }

  function loadFsLookupRect() {
    var raw = readPref('lute_media_fs_lookup_rect', '');
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return clampFsLookupRect(parsed);
        }
      } catch (e) {}
    }
    return clampFsLookupRect(getDefaultFsLookupRect());
  }

  function saveFsLookupRect(rect) {
    var clamped = clampFsLookupRect(rect);
    state.fsLookupRect = clamped;
    writePref('lute_media_fs_lookup_rect', JSON.stringify(clamped));
  }

  function loadFsMobileWidthPct() {
    var raw = readPref('lute_media_fs_lookup_mobile_w', '');
    if (!raw) return null;
    var n = parseFloat(raw);
    if (isNaN(n)) return null;
    return Math.max(60, Math.min(95, n));
  }

  function saveFsMobileWidthPct(pct) {
    var clamped = Math.max(60, Math.min(95, Number(pct) || 76));
    writePref('lute_media_fs_lookup_mobile_w', clamped.toFixed(1));
    return clamped;
  }

  function applyFsLookupRect(rect) {
    if (!fsLookupShell) return;
    if (!state.isFullscreen || !state.fsLookupOpen) {
      fsLookupShell.style.removeProperty('left');
      fsLookupShell.style.removeProperty('top');
      fsLookupShell.style.removeProperty('width');
      fsLookupShell.style.removeProperty('height');
      fsLookupShell.classList.remove('is-narrow');
      return;
    }
    if (isMobileFsLookupLayout()) {
      fsLookupShell.style.removeProperty('left');
      fsLookupShell.style.removeProperty('top');
      fsLookupShell.style.removeProperty('height');
      fsLookupShell.classList.remove('is-narrow');
      var savedMobileW = loadFsMobileWidthPct();
      if (savedMobileW !== null) {
        fsLookupShell.style.setProperty('width', savedMobileW.toFixed(1) + 'vw', 'important');
      } else {
        fsLookupShell.style.removeProperty('width');
      }
      return;
    }
    var r = clampFsLookupRect(rect || state.fsLookupRect || loadFsLookupRect());
    state.fsLookupRect = r;
    fsLookupShell.style.left = r.left + 'px';
    fsLookupShell.style.top = r.top + 'px';
    fsLookupShell.style.width = r.width + 'px';
    fsLookupShell.style.height = r.height + 'px';
    fsLookupShell.classList.toggle('is-narrow', r.width < 540);
  }

  function clearFsSubtitleSelectionHighlight() {
    if (!fsSubBox) return;
    var prev = fsSubBox.querySelectorAll('.fs-sub-selecting');
    for (var i = 0; i < prev.length; i++) {
      prev[i].classList.remove('fs-sub-selecting');
    }
  }

  function applyFsGlassToFrame(iframeEl, enabled) {
    if (!iframeEl) return;
    try {
      var doc = iframeEl.contentDocument;
      if (!doc || !doc.documentElement) return;
      if (enabled) {
        doc.documentElement.dataset.fsGlass = '1';
      } else {
        delete doc.documentElement.dataset.fsGlass;
      }
    } catch (e) {}
  }

  function wireFsGlassFrame(iframeEl) {
    if (!iframeEl || iframeEl.__luteFsGlassWired) return;
    iframeEl.__luteFsGlassWired = true;
    iframeEl.addEventListener('load', function () {
      applyFsGlassToFrame(iframeEl, Boolean(state.isFullscreen && state.fsLookupOpen));
    });
  }

  function syncFsGlassToIframes(enabled) {
    if (window.LuteGlassPopup && typeof window.LuteGlassPopup.syncIframes === 'function') {
      window.LuteGlassPopup.syncIframes(Boolean(enabled));
      return;
    }
    var flag = Boolean(enabled);
    var wordFrameEl = document.getElementById('wordframeid');
    if (wordFrameEl) {
      wireFsGlassFrame(wordFrameEl);
      applyFsGlassToFrame(wordFrameEl, flag);
    }
    var dictFramesEl = document.getElementById('dictframes');
    if (dictFramesEl) {
      var frames = dictFramesEl.querySelectorAll('iframe');
      for (var i = 0; i < frames.length; i++) {
        wireFsGlassFrame(frames[i]);
        applyFsGlassToFrame(frames[i], flag);
      }
    }
  }

  function setTheTextRefreshing(isRefreshing) {
    state.theTextRefreshing = Boolean(isRefreshing);
    if (state.theTextRefreshTimer) {
      clearTimeout(state.theTextRefreshTimer);
      state.theTextRefreshTimer = null;
    }
    if (state.theTextRefreshing) {
      state.theTextRefreshTimer = setTimeout(function () {
        state.theTextRefreshing = false;
        state.theTextRefreshTimer = null;
      }, 3000);
    }
  }

  function onTheTextRefreshed() {
    setTheTextRefreshing(false);
    decorateParagraphs();
    renderFsSubtitle();
    if (!state.pendingFsLookup || !state.isFullscreen) {
      state.pendingFsLookup = null;
      return;
    }
    var req = state.pendingFsLookup;
    state.pendingFsLookup = null;
    if (req.type === 'word') {
      var target = findRealTextItemByMeta(req.order, req.paraId, req.sentId, req.text);
      if (target) {
        triggerFsWordLookup(target);
      }
    } else if (req.type === 'multi') {
      triggerFsMultiwordLookup(req.minOrd, req.maxOrd);
    }
  }

  function openFsLookup(titleText, inheritedWasPlaying) {
    if (!state.isFullscreen) return;
    if (typeof state.activeMobileResizeCleanup === 'function') {
      state.activeMobileResizeCleanup();
    }
    document.body.classList.remove('media-fs-dragging', 'media-fs-mobile-resizing');
    if (typeof window.setIFrameStatus === 'function') window.setIFrameStatus('auto');
    if (window.LuteQuickTooltip) {
      window.LuteQuickTooltip.hide({ resume: false });
    }
    if (!state.fsLookupOpen) {
      var playingNow = isPlaying();
      state.wasPlayingBeforeLookup = Boolean(inheritedWasPlaying) || playingNow;
      if (playingNow) {
        pauseMedia();
      }
    } else if (inheritedWasPlaying) {
      state.wasPlayingBeforeLookup = true;
    }
    state.fsLookupOpen = true;
    state.fsLookupOpenedAt = Date.now();
    state.fsLookupCloseHandler = closeFsLookup;
    if (state.settingsOpen) setSettingsOpen(false);
    if (fsLookupTitle) {
      var cleanTitle = String(titleText || 'Term Lookup').replace(/\u200B/g, '').trim();
      fsLookupTitle.textContent = cleanTitle || 'Term Lookup';
    }
    document.body.classList.add('media-fs-lookup-open');
    if (window.LuteMobileBackNav) {
      window.LuteMobileBackNav.push('media-fs-lookup', function () { closeFsLookup(); });
    }
    if (isMobileFsLookupLayout() && fsLookupShell && window.LuteGlassPopup && typeof window.LuteGlassPopup.mountOpenTapShield === 'function') {
      window.LuteGlassPopup.mountOpenTapShield(fsLookupShell, 350);
    }
    applyFsLookupRect(state.fsLookupRect || loadFsLookupRect());
    syncFsGlassToIframes(true);
    if (rightBody) {
      var dictCont = rightBody.querySelector('.dictcontainer');
      if (dictCont && dictCont.style.display === 'none') {
        dictCont.style.display = '';
      }
    }
    if (typeof window.refreshActiveDictFrame === 'function') {
      setTimeout(function () {
        syncFsGlassToIframes(state.isFullscreen && state.fsLookupOpen);
        window.refreshActiveDictFrame();
      }, 90);
    }
  }

  function closeFsLookup(opts) {
    var skipResume = Boolean(opts && opts.skipResume);
    var wasOpen = state.fsLookupOpen || document.body.classList.contains('media-fs-lookup-open');
    var shouldResume = state.wasPlayingBeforeLookup && !skipResume && state.isFullscreen;

    state.fsLookupOpen = false;
    state.fsLookupOpenedAt = 0;
    state.wasPlayingBeforeLookup = false;
    if (typeof state.activeMobileResizeCleanup === 'function') {
      state.activeMobileResizeCleanup();
    }
    if (window.LuteGlassPopup && typeof window.LuteGlassPopup.clearOpenTapShield === 'function') {
      window.LuteGlassPopup.clearOpenTapShield();
    }
    document.body.classList.remove('media-fs-lookup-open');
    if (window.LuteMobileBackNav) {
      window.LuteMobileBackNav.popManual('media-fs-lookup');
    }
    document.body.classList.remove('media-fs-dragging', 'media-fs-mobile-resizing');
    if (typeof window.setIFrameStatus === 'function') window.setIFrameStatus('auto');
    clearFsSubtitleSelectionHighlight();
    syncFsGlassToIframes(false);

    if (wasOpen) {
      // Clear stale Term Form document from #wordframeid (same as native Lute)
      // so old #delete / #btnsubmit / #status buttons are never alive on reopen.
      if (window.LuteGlassPopup && typeof window.LuteGlassPopup.markWordFrameLoading === 'function') {
        window.LuteGlassPopup.markWordFrameLoading(false);
      }
      if (typeof window._hide_term_edit_form === 'function') {
        window._hide_term_edit_form();
      } else {
        var wf = document.getElementById('wordframeid');
        if (wf) wf.setAttribute('src', '/read/empty');
      }
    }

    if (fsLookupShell && (!state.isFullscreen || isMobileFsLookupLayout())) {
      fsLookupShell.style.removeProperty('left');
      fsLookupShell.style.removeProperty('top');
      fsLookupShell.style.removeProperty('width');
      fsLookupShell.style.removeProperty('height');
      fsLookupShell.classList.remove('is-narrow');
    }

    if (wasOpen) {
      try { window.focus(); } catch (e) {}
    }

    if (shouldResume) {
      playMedia();
    }
  }

  function onFsTermFormOpened(wordFrameEl) {
    syncFsGlassToIframes(state.isFullscreen && state.fsLookupOpen);
    setTimeout(function () {
      syncFsGlassToIframes(state.isFullscreen && state.fsLookupOpen);
    }, 120);
    if (!wordFrameEl) return;
    try {
      var win = wordFrameEl.contentWindow;
      if (win && !win.__luteFsEscWired) {
        win.__luteFsEscWired = true;
        win.addEventListener('keydown', function (ev) {
          if (ev.code === 'Escape' && state.isFullscreen && state.fsLookupOpen) {
            ev.preventDefault();
            ev.stopPropagation();
            closeFsLookup();
          }
        }, true);
      }
    } catch (e) {}
  }

  function findRealTextItemByMeta(order, paraId, sentId, fallbackText) {
    var theText = document.getElementById('thetext');
    if (!theText) return null;
    if (order !== null && order !== undefined && order !== '') {
      var matches = theText.querySelectorAll('span.textitem[data-order="' + order + '"]');
      if (matches && matches.length === 1) return matches[0];
      if (matches && matches.length > 1) {
        for (var i = 0; i < matches.length; i++) {
          var m = matches[i];
          if (paraId !== null && paraId !== undefined && m.getAttribute('data-paragraph-id') !== paraId) continue;
          if (sentId !== null && sentId !== undefined && m.getAttribute('data-sentence-id') !== sentId) continue;
          return m;
        }
        return matches[0];
      }
    }
    // Fallback if a newly saved multi-word term merged this token's old data-order
    var ordNum = parseInt(order, 10);
    var paragraphs = theText.querySelectorAll('p');
    var activeP = (state.activeIdx >= 0 && paragraphs[state.activeIdx]) ? paragraphs[state.activeIdx] : null;
    if (activeP) {
      var words = activeP.querySelectorAll('span.word[data-order]');
      if (!isNaN(ordNum)) {
        var covering = null;
        for (var j = 0; j < words.length; j++) {
          var wOrd = parseInt(words[j].getAttribute('data-order'), 10);
          if (!isNaN(wOrd) && wOrd <= ordNum) {
            covering = words[j];
          }
        }
        if (covering) return covering;
      }
      if (fallbackText) {
        var cleanFallback = String(fallbackText).replace(/\u200B/g, '').trim().toLowerCase();
        for (var k = 0; k < words.length; k++) {
          var wTxt = (words[k].textContent || '').replace(/\u200B/g, '').trim().toLowerCase();
          if (wTxt && (wTxt === cleanFallback || wTxt.indexOf(cleanFallback) !== -1)) {
            return words[k];
          }
        }
      }
    }
    return null;
  }

  function findRealTextItemForClone(cloneEl) {
    if (!cloneEl) return null;
    return findRealTextItemByMeta(
      cloneEl.getAttribute('data-order'),
      cloneEl.getAttribute('data-paragraph-id'),
      cloneEl.getAttribute('data-sentence-id'),
      cloneEl.getAttribute('data-text') || cloneEl.textContent
    );
  }

  function triggerFsWordLookup(cloneWordEl, inheritedWasPlaying) {
    if (!state.isFullscreen || !cloneWordEl || typeof window.$ !== 'function') return;
    if (state.theTextRefreshing) {
      state.pendingFsLookup = {
        type: 'word',
        order: cloneWordEl.getAttribute('data-order'),
        paraId: cloneWordEl.getAttribute('data-paragraph-id'),
        sentId: cloneWordEl.getAttribute('data-sentence-id'),
        text: cloneWordEl.getAttribute('data-text') || cloneWordEl.textContent
      };
      return;
    }
    var realEl = findRealTextItemForClone(cloneWordEl);
    if (!realEl) return;
    var $real = window.$(realEl);
    window.$('#thetext span.kwordmarked').removeClass('kwordmarked');
    window.$('#thetext span.wordhover').removeClass('wordhover');
    $real.removeClass('hasflash').addClass('kwordmarked');
    if (typeof window.save_curr_data_order === 'function') {
      window.save_curr_data_order($real);
    }
    var labelText = ($real.data('text') || $real.text() || '').replace(/\u200B/g, '').trim();
    if (window.LuteGlassPopup && typeof window.LuteGlassPopup.beginFrameLoading === 'function') {
      window.LuteGlassPopup.beginFrameLoading('both');
    }
    openFsLookup(labelText, inheritedWasPlaying);
    if (typeof window.show_term_edit_form === 'function') {
      window.show_term_edit_form($real);
    }
  }

  function triggerFsMultiwordLookup(minOrd, maxOrd, inheritedWasPlaying) {
    if (!state.isFullscreen || typeof window.$ !== 'function') return;
    if (state.theTextRefreshing) {
      state.pendingFsLookup = { type: 'multi', minOrd: minOrd, maxOrd: maxOrd };
      return;
    }
    var $selected = window.$('#thetext span.textitem').filter(function () {
      var ord = parseInt(this.getAttribute('data-order'), 10);
      return !isNaN(ord) && ord >= minOrd && ord <= maxOrd;
    });
    if (!$selected.length) return;

    window.$('#thetext span.kwordmarked').removeClass('kwordmarked');
    window.$('#thetext span.wordhover').removeClass('wordhover');
    var $firstWord = $selected.filter('.word').first();
    if ($firstWord.length) {
      $firstWord.addClass('kwordmarked');
      if (typeof window.save_curr_data_order === 'function') {
        window.save_curr_data_order($firstWord);
      }
    }

    var titleParts = [];
    $selected.each(function () {
      var txt = (this.textContent || '').replace(/\u200B/g, '');
      if (txt) titleParts.push(txt);
    });
    var titleText = titleParts.join('').replace(/\s+/g, ' ').trim();
    if (window.LuteGlassPopup && typeof window.LuteGlassPopup.beginFrameLoading === 'function') {
      window.LuteGlassPopup.beginFrameLoading('both');
    }
    openFsLookup(titleText || 'Multi-word Term', inheritedWasPlaying);
    if (typeof window.show_multiword_term_edit_form === 'function') {
      window.show_multiword_term_edit_form($selected);
    }
  }

  function wireFsSubtitleInteractions() {
    if (!fsSubBox) return;

    var dragSel = null;

    var findWordAtPoint = function (x, y) {
      var hit = document.elementFromPoint(x, y);
      if (hit && fsSubBox.contains(hit)) {
        var directWord = hit.closest ? hit.closest('span.word') : null;
        if (directWord && fsSubBox.contains(directWord)) return directWord;
      }
      // Fallback for brief pointer crossing over whitespace/punctuation between words
      var words = fsSubBox.querySelectorAll('span.word');
      var best = null;
      var bestDist = Infinity;
      for (var i = 0; i < words.length; i++) {
        var r = words[i].getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (y >= r.top - 10 && y <= r.bottom + 10) {
          var dx = x < r.left ? (r.left - x) : (x > r.right ? (x - r.right) : 0);
          if (dx < bestDist && dx <= 28) {
            bestDist = dx;
            best = words[i];
          }
        }
      }
      return best;
    };

    var highlightRangeInBox = function (startOrd, endOrd) {
      clearFsSubtitleSelectionHighlight();
      var minO = Math.min(startOrd, endOrd);
      var maxO = Math.max(startOrd, endOrd);
      var words = fsSubBox.querySelectorAll('span.word[data-order]');
      for (var i = 0; i < words.length; i++) {
        var o = parseInt(words[i].getAttribute('data-order'), 10);
        if (!isNaN(o) && o >= minO && o <= maxO) {
          words[i].classList.add('fs-sub-selecting');
        }
      }
    };

    // Isolate subtitle box completely from video click-shield & touch gestures,
    // and suppress synthetic mobile click on touchend when a subtitle word handled the touch.
    var suppressNextTouchEnd = false;
    var fsSpoilerTap = null;
    fsSubBox.addEventListener('click', function (e) {
      e.stopPropagation();
      if (prefs.subSpoiler && isMobileViewport() && !fsSubBox.classList.contains('is-spoiler-revealed')) {
        if (e.cancelable) e.preventDefault();
        e.stopImmediatePropagation();
      }
    });
    fsSubBox.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    fsSubBox.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
    fsSubBox.addEventListener('touchend', function (e) {
      e.stopPropagation();
      if (suppressNextTouchEnd) {
        suppressNextTouchEnd = false;
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false });
    fsSubBox.addEventListener('touchcancel', function () {
      suppressNextTouchEnd = false;
      fsSpoilerTap = null;
    }, { passive: true });

    // PC Fullscreen hover quick definition tooltip (~180ms delay)
    fsSubBox.addEventListener('pointerover', function (e) {
      if (!state.isFullscreen || state.fsLookupOpen || dragSel) return;
      if (prefs.subSpoiler && isMobileViewport() && !fsSubBox.classList.contains('is-spoiler-revealed')) return;
      if (e.pointerType !== 'mouse') return;
      var wordEl = e.target && e.target.closest ? e.target.closest('span.word') : null;
      if (wordEl && fsSubBox.contains(wordEl)) {
        if (!isMobileFsLookupLayout() && window.LutePcTermCard && window.LutePcTermCard.isActive()) {
          window.LutePcTermCard.scheduleHover(wordEl);
        } else if (window.LuteQuickTooltip) {
          window.LuteQuickTooltip.scheduleHover(wordEl);
        }
      }
    });
    fsSubBox.addEventListener('pointerout', function (e) {
      if (e.pointerType !== 'mouse') return;
      var rel = e.relatedTarget;
      var fromWord = e.target && e.target.closest ? e.target.closest('span.word') : null;
      if (!fromWord) return;
      var toWord = rel && rel.closest ? rel.closest('span.word') : null;
      if (toWord !== fromWord) {
        if (!isMobileFsLookupLayout() && window.LutePcTermCard && window.LutePcTermCard.isActive()) {
          window.LutePcTermCard.cancelHover(e);
        } else if (window.LuteQuickTooltip && !(rel && rel.closest && rel.closest('#pc-mini-tooltip'))) {
          window.LuteQuickTooltip.cancelHover();
        }
      }
    });
    fsSubBox.addEventListener('mouseleave', function (e) {
      var rel = e && e.relatedTarget;
      if (!isMobileFsLookupLayout() && window.LutePcTermCard && window.LutePcTermCard.isActive()) {
        window.LutePcTermCard.cancelHover(e);
      } else if (window.LuteQuickTooltip && !(rel && rel.closest && rel.closest('#pc-mini-tooltip'))) {
        window.LuteQuickTooltip.cancelHover();
      }
    });

    fsSubBox.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      if (!state.isFullscreen) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (prefs.subSpoiler && isMobileViewport() && !fsSubBox.classList.contains('is-spoiler-revealed')) {
        if (e.cancelable) e.preventDefault();
        e.stopImmediatePropagation();
        if (e.pointerType === 'touch') {
          state.lastTouchTs = Date.now();
          suppressNextTouchEnd = true;
        }
        fsSpoilerTap = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          moved: false
        };
        return;
      }
      var inheritedHoverPlay = false;
      if (e.pointerType === 'mouse' && window.LuteQuickTooltip) {
        if (typeof window.LuteQuickTooltip.consumeHoverForLookup === 'function') {
          inheritedHoverPlay = Boolean(window.LuteQuickTooltip.consumeHoverForLookup());
        } else {
          window.LuteQuickTooltip.cancelHover(true);
        }
      }

      var wordEl = e.target && e.target.closest ? e.target.closest('span.word') : null;
      if (!wordEl || !fsSubBox.contains(wordEl)) {
        wordEl = findWordAtPoint(e.clientX, e.clientY);
      }
      if (!wordEl || !fsSubBox.contains(wordEl)) {
        if (inheritedHoverPlay) playMedia();
        return;
      }

      var ord = parseInt(wordEl.getAttribute('data-order'), 10);
      if (isNaN(ord)) {
        if (inheritedHoverPlay) playMedia();
        return;
      }

      e.preventDefault();
      if (e.pointerType === 'touch') {
        state.lastTouchTs = Date.now();
        suppressNextTouchEnd = true;
      }
      dragSel = {
        pointerId: e.pointerId,
        startWord: wordEl,
        startOrd: ord,
        endOrd: ord,
        inheritedWasPlaying: inheritedHoverPlay
      };
      highlightRangeInBox(ord, ord);
      if (fsSubBox.setPointerCapture) {
        try { fsSubBox.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });

    fsSubBox.addEventListener('pointermove', function (e) {
      if (fsSpoilerTap && e.pointerId === fsSpoilerTap.pointerId) {
        e.stopPropagation();
        if (Math.hypot(e.clientX - fsSpoilerTap.startX, e.clientY - fsSpoilerTap.startY) > 10) {
          fsSpoilerTap.moved = true;
        }
        return;
      }
      if (!dragSel || e.pointerId !== dragSel.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      var hitWord = findWordAtPoint(e.clientX, e.clientY);
      if (!hitWord) return;
      var ord = parseInt(hitWord.getAttribute('data-order'), 10);
      if (isNaN(ord)) return;
      if (ord !== dragSel.endOrd) {
        dragSel.endOrd = ord;
        highlightRangeInBox(dragSel.startOrd, dragSel.endOrd);
      }
    });

    var finishDrag = function (e, cancelled) {
      if (fsSpoilerTap && e.pointerId === fsSpoilerTap.pointerId) {
        e.stopPropagation();
        if (e.pointerType === 'touch') {
          if (e.cancelable) e.preventDefault();
          state.lastTouchTs = Date.now();
        }
        var spSnap = fsSpoilerTap;
        fsSpoilerTap = null;
        if (!cancelled && !spSnap.moved && Math.hypot(e.clientX - spSnap.startX, e.clientY - spSnap.startY) <= 10) {
          fsSubBox.classList.add('is-spoiler-revealed');
        }
        if (cancelled) {
          suppressNextTouchEnd = false;
        }
        return;
      }
      if (!dragSel || e.pointerId !== dragSel.pointerId) return;
      e.stopPropagation();
      if (e.pointerType === 'touch') {
        if (e.cancelable) e.preventDefault();
        state.lastTouchTs = Date.now();
      }
      var sel = dragSel;
      dragSel = null;
      if (cancelled) {
        suppressNextTouchEnd = false;
      }
      if (fsSubBox.releasePointerCapture) {
        try { fsSubBox.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      clearFsSubtitleSelectionHighlight();
      if (cancelled) {
        if (sel.inheritedWasPlaying) playMedia();
        return;
      }

      var minOrd = Math.min(sel.startOrd, sel.endOrd);
      var maxOrd = Math.max(sel.startOrd, sel.endOrd);
      var isMobileTouch = (e.pointerType === 'touch' || isMobileFsLookupLayout());
      if (minOrd === maxOrd) {
        if (isMobileTouch && window.LuteQuickTooltip && typeof window.LuteQuickTooltip.handleMobileWordTap === 'function') {
          window.LuteQuickTooltip.handleMobileWordTap(sel.startWord);
        } else if (!isMobileTouch && window.LutePcTermCard && window.LutePcTermCard.isActive()) {
          window.LutePcTermCard.openWord(sel.startWord);
        } else {
          if (window.LuteQuickTooltip) window.LuteQuickTooltip.hide({ resume: false });
          triggerFsWordLookup(sel.startWord, sel.inheritedWasPlaying);
        }
      } else {
        if (isMobileTouch && window.LuteQuickTooltip && typeof window.LuteQuickTooltip.handleMobileMultiwordSelection === 'function') {
          var $mwSel = window.$('#thetext span.textitem').filter(function () {
            var o = parseInt(this.getAttribute('data-order'), 10);
            return !isNaN(o) && o >= minOrd && o <= maxOrd;
          });
          window.LuteQuickTooltip.handleMobileMultiwordSelection($mwSel, sel.startWord);
        } else if (!isMobileTouch && window.LutePcTermCard && window.LutePcTermCard.isActive()) {
          var $pcMwSel = window.$('#thetext span.textitem').filter(function () {
            var o = parseInt(this.getAttribute('data-order'), 10);
            return !isNaN(o) && o >= minOrd && o <= maxOrd;
          });
          window.LutePcTermCard.openMultiword($pcMwSel, sel.startWord);
        } else {
          if (window.LuteQuickTooltip) window.LuteQuickTooltip.hide({ resume: false });
          triggerFsMultiwordLookup(minOrd, maxOrd, sel.inheritedWasPlaying);
        }
      }
    };

    fsSubBox.addEventListener('pointerup', function (e) { finishDrag(e, false); });
    fsSubBox.addEventListener('pointercancel', function (e) { finishDrag(e, true); });
  }

  function wireFsLookupWindowControls() {
    var wireCloseBtn = function (btn) {
      if (!btn) return;
      var stopBtn = function (e) { e.stopPropagation(); };
      btn.addEventListener('pointerdown', stopBtn);
      btn.addEventListener('touchstart', stopBtn, { passive: true });
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        closeFsLookup();
      });
    };
    wireCloseBtn(fsLookupCloseBtn);
    wireCloseBtn(fsLookupMobileCloseBtn);

    if (fsLookupBackdrop) {
      var backdropDownPointerId = null;
      var stopBackdropEvt = function (e) {
        e.stopPropagation();
      };
      fsLookupBackdrop.addEventListener('mousedown', stopBackdropEvt);
      fsLookupBackdrop.addEventListener('touchstart', stopBackdropEvt, { passive: true });
      fsLookupBackdrop.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
      });
      fsLookupBackdrop.addEventListener('pointerdown', function (e) {
        e.stopPropagation();
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target !== fsLookupBackdrop || !state.fsLookupOpen) {
          backdropDownPointerId = null;
          return;
        }
        if (Date.now() - state.fsLookupOpenedAt < 380) {
          backdropDownPointerId = null;
          return;
        }
        backdropDownPointerId = e.pointerId;
      });
      fsLookupBackdrop.addEventListener('pointerup', function (e) {
        e.stopPropagation();
        var matched = backdropDownPointerId !== null && e.pointerId === backdropDownPointerId;
        backdropDownPointerId = null;
        if (!matched) return;
        if (e.target !== fsLookupBackdrop || !state.fsLookupOpen) return;
        if (Date.now() - state.fsLookupOpenedAt < 380) return;
        e.preventDefault();
        if (e.pointerType === 'touch') {
          state.lastTouchTs = Date.now();
        }
        closeFsLookup();
      });
      fsLookupBackdrop.addEventListener('pointercancel', function (e) {
        e.stopPropagation();
        if (backdropDownPointerId !== null && e.pointerId === backdropDownPointerId) {
          backdropDownPointerId = null;
        }
      });
    }

    if (!fsLookupShell) return;

    var stopShellEvt = function (e) { e.stopPropagation(); };
    fsLookupShell.addEventListener('click', stopShellEvt);
    fsLookupShell.addEventListener('mousedown', stopShellEvt);

    var startWindowOp = function (mode, edge, e) {
      if (!state.isFullscreen || !state.fsLookupOpen || isMobileFsLookupLayout()) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      var startRect = clampFsLookupRect(state.fsLookupRect || loadFsLookupRect());
      var startX = e.clientX;
      var startY = e.clientY;
      var curRect = {
        left: startRect.left,
        top: startRect.top,
        width: startRect.width,
        height: startRect.height
      };

      document.body.classList.add('media-fs-dragging');
      if (typeof window.setIFrameStatus === 'function') window.setIFrameStatus('none');
      var desktopCleaned = false;

      var onMove = function (ev) {
        var dx = ev.clientX - startX;
        var dy = ev.clientY - startY;
        var vw = window.innerWidth || 1280;
        var vh = window.innerHeight || 720;
        var minW = 340;
        var minH = 280;

        if (mode === 'drag') {
          curRect.left = Math.max(12, Math.min(vw - startRect.width - 12, startRect.left + dx));
          curRect.top = Math.max(12, Math.min(vh - startRect.height - 12, startRect.top + dy));
        } else {
          var nextLeft = startRect.left;
          var nextWidth = startRect.width;
          var nextHeight = startRect.height;

          if (edge.indexOf('e') !== -1) {
            nextWidth = Math.max(minW, Math.min(vw - startRect.left - 12, startRect.width + dx));
          }
          if (edge.indexOf('w') !== -1) {
            var maxLeft = startRect.left + startRect.width - minW;
            nextLeft = Math.max(12, Math.min(maxLeft, startRect.left + dx));
            nextWidth = startRect.left + startRect.width - nextLeft;
          }
          if (edge.indexOf('s') !== -1) {
            nextHeight = Math.max(minH, Math.min(vh - startRect.top - 12, startRect.height + dy));
          }
          curRect.left = Math.round(nextLeft);
          curRect.width = Math.round(nextWidth);
          curRect.height = Math.round(nextHeight);
        }
        applyFsLookupRect(curRect);
      };

      var cleanupDesktop = function () {
        if (desktopCleaned) return;
        desktopCleaned = true;
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', cleanupDesktop);
        document.removeEventListener('pointercancel', cleanupDesktop);
        window.removeEventListener('pointerup', cleanupDesktop);
        window.removeEventListener('pointercancel', cleanupDesktop);
        window.removeEventListener('blur', cleanupDesktop);
        document.body.classList.remove('media-fs-dragging');
        if (typeof window.setIFrameStatus === 'function') window.setIFrameStatus('auto');
        saveFsLookupRect(curRect);
        if (typeof window.refreshActiveDictFrame === 'function') {
          setTimeout(window.refreshActiveDictFrame, 40);
        }
      };

      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', cleanupDesktop);
      document.addEventListener('pointercancel', cleanupDesktop);
      window.addEventListener('pointerup', cleanupDesktop);
      window.addEventListener('pointercancel', cleanupDesktop);
      window.addEventListener('blur', cleanupDesktop);
    };

    if (fsLookupHeader) {
      fsLookupHeader.addEventListener('pointerdown', function (e) {
        if (e.target && e.target.closest && e.target.closest('#media-fs-lookup-close')) return;
        startWindowOp('drag', '', e);
      });
    }

    var startMobileEdgeResize = function (edge, e) {
      if (!state.isFullscreen || !state.fsLookupOpen || !isMobileFsLookupLayout()) return;
      if (edge !== 'e' && edge !== 'w') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      if (typeof state.activeMobileResizeCleanup === 'function') {
        state.activeMobileResizeCleanup();
      }

      var vw = window.innerWidth || 800;
      var startWidthPx = fsLookupShell.getBoundingClientRect().width || (vw * 0.76);
      var startX = e.clientX;
      var sign = edge === 'e' ? 1 : -1;
      var curPct = Math.max(60, Math.min(95, (startWidthPx / vw) * 100));
      var activePointerId = e.pointerId;
      var cleaned = false;

      // Use a temporary full-screen transparent drag shield instead of mutating
      // pointer-events: none on #wordframeid / #dictframes (which triggers a
      // Chromium/Android compositor bug that can leave iframe touch scrolling dead).
      var existingShield = document.getElementById('media-fs-drag-shield');
      if (existingShield && existingShield.parentNode) {
        existingShield.parentNode.removeChild(existingShield);
      }
      var shieldEl = document.createElement('div');
      shieldEl.id = 'media-fs-drag-shield';
      shieldEl.className = 'media-fs-drag-shield';
      document.body.appendChild(shieldEl);
      document.body.classList.add('media-fs-mobile-resizing');

      var onMove = function (ev) {
        if (cleaned) return;
        if (ev.pointerId !== undefined && ev.pointerId !== activePointerId) return;
        ev.preventDefault();
        var dx = ev.clientX - startX;
        var nextW = startWidthPx + (dx * 2 * sign);
        var curVw = window.innerWidth || vw;
        curPct = Math.max(60, Math.min(95, (nextW / curVw) * 100));
        fsLookupShell.style.setProperty('width', curPct.toFixed(1) + 'vw', 'important');
      };

      var cleanup = function () {
        if (cleaned) return;
        cleaned = true;
        if (state.activeMobileResizeCleanup === cleanup) {
          state.activeMobileResizeCleanup = null;
        }
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onPointerUpMatch);
        document.removeEventListener('pointercancel', cleanup);
        document.removeEventListener('touchend', cleanup);
        document.removeEventListener('touchcancel', cleanup);
        document.removeEventListener('visibilitychange', cleanup);
        window.removeEventListener('pointerup', onPointerUpMatch);
        window.removeEventListener('pointercancel', cleanup);
        window.removeEventListener('touchend', cleanup);
        window.removeEventListener('touchcancel', cleanup);
        window.removeEventListener('blur', cleanup);
        if (shieldEl && shieldEl.parentNode) {
          shieldEl.parentNode.removeChild(shieldEl);
        }
        document.body.classList.remove('media-fs-mobile-resizing');
        document.body.classList.remove('media-fs-dragging');
        if (typeof window.setIFrameStatus === 'function') window.setIFrameStatus('auto');
        saveFsMobileWidthPct(curPct);
        if (typeof window.refreshActiveDictFrame === 'function') {
          setTimeout(window.refreshActiveDictFrame, 40);
        }
      };

      var onPointerUpMatch = function (ev) {
        if (ev && ev.pointerId !== undefined && ev.pointerId !== activePointerId) return;
        cleanup();
      };

      state.activeMobileResizeCleanup = cleanup;
      shieldEl.addEventListener('pointerdown', cleanup);
      document.addEventListener('pointermove', onMove, { passive: false });
      document.addEventListener('pointerup', onPointerUpMatch);
      document.addEventListener('pointercancel', cleanup);
      document.addEventListener('touchend', cleanup, { passive: true });
      document.addEventListener('touchcancel', cleanup, { passive: true });
      document.addEventListener('visibilitychange', cleanup);
      window.addEventListener('pointerup', onPointerUpMatch);
      window.addEventListener('pointercancel', cleanup);
      window.addEventListener('touchend', cleanup, { passive: true });
      window.addEventListener('touchcancel', cleanup, { passive: true });
      window.addEventListener('blur', cleanup);
    };

    var handles = fsLookupShell.querySelectorAll('[data-fs-resize]');
    for (var i = 0; i < handles.length; i++) {
      (function (hEl) {
        var edge = hEl.getAttribute('data-fs-resize') || 'se';
        hEl.addEventListener('pointerdown', function (e) {
          if (isMobileFsLookupLayout()) {
            startMobileEdgeResize(edge, e);
          } else {
            startWindowOp('resize', edge, e);
          }
        });
      })(handles[i]);
    }
  }

  function getTotalPages() {
    var fromEl = pageCountEl ? parseInt(pageCountEl.value, 10) : 0;
    if (fromEl > 0) return fromEl;
    if (state.allCuesByPage) {
      var nums = Object.keys(state.allCuesByPage).map(function (k) { return parseInt(k, 10) || 0; });
      if (nums.length) return Math.max.apply(null, nums);
    }
    return 1;
  }

  function syncFsPagePromptChrome() {
    if (!fsPagePrompt) return;
    var head = fsPagePrompt.querySelector('.media-fs-prompt-head');
    if (head) {
      var headActions = head.querySelector('.media-fs-prompt-head-actions');
      if (!headActions) {
        headActions = document.createElement('div');
        headActions.className = 'media-fs-prompt-head-actions';
        head.appendChild(headActions);
      }
      if (fsPromptHint && fsPromptHint.parentNode !== headActions) {
        headActions.appendChild(fsPromptHint);
      }
      if (fsPromptClose && fsPromptClose.parentNode !== headActions) {
        headActions.appendChild(fsPromptClose);
      }
    }
    if (fsPromptHint) {
      fsPromptHint.innerHTML = ICONS.gear;
      fsPromptHint.setAttribute('title', 'Page end settings');
      fsPromptHint.setAttribute('aria-label', 'Page end settings');
    }
    if (fsPromptClose) {
      fsPromptClose.innerHTML = ICONS.close;
    }
    if (fsPromptKnownBtn) {
      var kIcon = fsPromptKnownBtn.querySelector('.media-fs-prompt-icon');
      if (kIcon) kIcon.innerHTML = ICONS.check;
    }
    if (fsPromptReadBtn) {
      var rIcon = fsPromptReadBtn.querySelector('.media-fs-prompt-icon');
      if (rIcon) rIcon.innerHTML = ICONS.chevronRight;
    }
  }

  function showFsPagePrompt(currentPage, totalPages) {
    if (!fsPagePrompt) return;
    var isLast = currentPage >= totalPages;
    syncFsPagePromptChrome();
    if (fsPromptTitle) {
      fsPromptTitle.textContent = 'Page ' + currentPage + ' / ' + totalPages + ' completed';
    }
    if (fsPromptKnownLabel) {
      fsPromptKnownLabel.textContent = isLast ? 'Mark rest as known' : 'Mark rest as known & Next';
    }
    if (fsPromptReadLabel) {
      fsPromptReadLabel.textContent = isLast ? 'Mark page as read' : 'Mark as read & Next';
    }
    fsPagePrompt.setAttribute('data-is-last', isLast ? '1' : '0');
    fsPagePrompt.classList.remove('is-open');
    fsPagePrompt.style.display = 'flex';
    void fsPagePrompt.offsetWidth;
    fsPagePrompt.classList.add('is-open');
  }

  function hideFsPagePrompt() {
    if (!fsPagePrompt) return;
    fsPagePrompt.classList.remove('is-open');
    fsPagePrompt.style.display = 'none';
  }

  function executeFsPageAction(markRestKnown, nextDelta, resumeAfterLoad) {
    hideFsPagePrompt();
    if (typeof window.handle_page_done !== 'function') return;

    state.isSwitchingPage = true;
    state.scrollToCueAfterPageLoad = true;
    state.resumeAfterPageLoad = Boolean(resumeAfterLoad && nextDelta > 0);
    state.mediaInitiatedPageJump = true;

    if (state.switchUnlockTimer) clearTimeout(state.switchUnlockTimer);
    state.switchUnlockTimer = setTimeout(function () {
      state.isSwitchingPage = false;
      state.resumeAfterPageLoad = false;
      state.switchUnlockTimer = null;
    }, 5000);

    window.handle_page_done(Boolean(markRestKnown), nextDelta);
  }

  function triggerFullscreenPageEnd(currentPage, totalPages) {
    if (state.isSwitchingPage || state.pageEndPromptShownForPage === currentPage) return;
    state.pageEndPromptShownForPage = currentPage;
    var isLast = currentPage >= totalPages;
    var nextDelta = isLast ? 0 : 1;

    if (prefs.fsPageMode === 'ask') {
      pauseMedia();
      showFsPagePrompt(currentPage, totalPages);
      return;
    }

    if (prefs.fsPageMode === 'auto_read') {
      executeFsPageAction(false, nextDelta, false);
      return;
    }

    if (prefs.fsPageMode === 'auto_known') {
      executeFsPageAction(true, nextDelta, false);
      return;
    }

    if (prefs.fsPageMode === 'auto_next') {
      if (!isLast && typeof window.goto_relative_page === 'function') {
        state.isSwitchingPage = true;
        state.scrollToCueAfterPageLoad = true;
        state.mediaInitiatedPageJump = true;
        if (state.switchUnlockTimer) clearTimeout(state.switchUnlockTimer);
        state.switchUnlockTimer = setTimeout(function () {
          state.isSwitchingPage = false;
          state.switchUnlockTimer = null;
        }, 4000);
        window.goto_relative_page(1, false, { source: 'media-sync' });
      }
    }
  }

  function updatePodcastPosUI() {
    if (!podPosBtn) return;
    var isBottom = prefs.podcastPos === 'bottom';
    podPosBtn.innerHTML = isBottom ? ICONS.dockTop : ICONS.dockBottom;
    podPosBtn.title = isBottom ? 'Move player to top' : 'Move player to bottom';
    podPosBtn.setAttribute('aria-label', isBottom ? 'Move player to top' : 'Move player to bottom');
  }

  var podBarHeightObserver = null;

  function syncPodcastBarHeight() {
    if (isMobileViewport() || !podcastBar || !dock.classList.contains('is-podcast') || !document.body.classList.contains('media-dock-right') || isPcPanelsHidden() || isPcMiniPosLeft()) {
      document.documentElement.style.removeProperty('--pc-pod-bar-h');
      return;
    }
    var h = Math.ceil(podcastBar.offsetHeight || 0);
    if (h > 20) {
      document.documentElement.style.setProperty('--pc-pod-bar-h', h + 'px');
    } else {
      document.documentElement.style.removeProperty('--pc-pod-bar-h');
    }
  }

  function applyPodcastMode(animateEnter) {
    var wasPodcast = dock.classList.contains('is-podcast');
    var audioOnly = isAudioOnly();
    var podcastActive = audioOnly || prefs.podcastMode;
    var podcastBottom = !isMobileViewport() && podcastActive;
    dock.classList.toggle('is-podcast', podcastActive);
    dock.classList.toggle('is-podcast-bottom', podcastBottom);
    dock.classList.toggle('is-audio-only', audioOnly);
    document.body.classList.toggle('has-media-audio-only', audioOnly);
    document.body.classList.toggle('has-media-video', !audioOnly);
    document.body.classList.toggle('media-podcast-active', podcastActive);
    document.body.classList.toggle('media-podcast-bottom', podcastBottom);
    if (podcastBar) {
      podcastBar.style.display = podcastActive ? 'flex' : 'none';
      if (!podBarHeightObserver && window.ResizeObserver) {
        podBarHeightObserver = new ResizeObserver(syncPodcastBarHeight);
        podBarHeightObserver.observe(podcastBar);
      }
    }
    if (podShowBtn) {
      podShowBtn.style.display = audioOnly ? 'none' : '';
    }
    if (podShowSep) {
      podShowSep.style.display = (audioOnly && isMobileViewport()) ? 'none' : '';
    }
    syncPcMiniPosUI();
    syncPcMediaAutohideUI();
    syncPodcastBarHeight();
    notifyPagedRelayout(true);
    if (animateEnter && !wasPodcast && podcastActive && !isMobileViewport() && !state.isFullscreen && !isPcPanelsHidden() && podcastBar) {
      runPcPodcastPopIn(podcastBar);
    }
    var rmPcPod = document.getElementById('rm-pc-podcast-switch');
    if (rmPcPod) {
      rmPcPod.checked = Boolean(podcastActive);
      rmPcPod.disabled = audioOnly;
    }
    if (mobPodcastBtn) {
      mobPodcastBtn.classList.toggle('is-active', podcastActive);
      mobPodcastBtn.disabled = audioOnly;
      var podTitle = audioOnly ? 'Audio only' : (podcastActive ? 'Show video' : 'Podcast mode (hide video)');
      mobPodcastBtn.title = podTitle;
      mobPodcastBtn.setAttribute('aria-label', podTitle);
    }
    if (podcastActive && state.nativeYtMode) {
      setNativeYtMode(false);
    }
    updateScrubberUI(getEffectiveTime(), getDuration(), true);
    updatePodcastPosUI();
    syncMobileTopbarState();
    updateMobileLayoutMetrics();
    positionJumpActiveBtn();
    setTimeout(function () {
      syncMobileTopbarState();
      updateMobileLayoutMetrics();
      syncPodcastBarHeight();
      notifyPagedRelayout(true);
      positionJumpActiveBtn();
    }, 40);
    if (state.settingsOpen) updateSettingsPopoverBounds();
  }

  function updateSettingsPopoverBounds() {
    if (!settingsPopover || !state.settingsOpen) return;
    if (state.isFullscreen) {
      settingsPopover.classList.remove('is-over-video', 'is-mob-video-pop', 'is-mob-dock-pop', 'is-pc-mini-pop');
      settingsPopover.style.removeProperty('--media-pop-top');
      settingsPopover.style.removeProperty('--media-pop-bottom');
      settingsPopover.style.removeProperty('--media-pop-right');
      settingsPopover.style.removeProperty('--media-pop-max-h');
      return;
    }

    var vh = (window.visualViewport && window.visualViewport.height) ||
      window.innerHeight ||
      document.documentElement.clientHeight ||
      600;

    if (isMobileViewport()) {
      var mobHdr = document.getElementById('reading-header');
      var hdrBottom = mobHdr ? Math.ceil(mobHdr.getBoundingClientRect().bottom) : 48;
      var mobDockRect = mobileDock ? mobileDock.getBoundingClientRect() : null;
      var mobDockH = mobDockRect ? Math.ceil(mobDockRect.height) : 64;
      settingsPopover.classList.remove('is-over-video', 'is-pc-mini-pop');
      settingsPopover.style.removeProperty('--media-pop-right');

      if (dock.classList.contains('is-podcast')) {
        settingsPopover.classList.add('is-mob-dock-pop');
        settingsPopover.classList.remove('is-mob-video-pop');
        var bottomPx = (mobDockRect && mobDockRect.height > 0)
          ? Math.max(mobDockH + 8, Math.ceil(vh - mobDockRect.top + 8))
          : (mobDockH + 16);
        var availDockH = Math.floor(vh - bottomPx - hdrBottom - 10);
        settingsPopover.style.setProperty('--media-pop-bottom', bottomPx + 'px');
        settingsPopover.style.removeProperty('--media-pop-top');
        settingsPopover.style.setProperty('--media-pop-max-h', Math.max(150, availDockH) + 'px');
      } else {
        settingsPopover.classList.add('is-mob-video-pop');
        settingsPopover.classList.remove('is-mob-dock-pop');
        var btnRect = mobVideoSettingsBtn ? mobVideoSettingsBtn.getBoundingClientRect() : null;
        var topPx = (btnRect && btnRect.bottom > 0)
          ? Math.ceil(btnRect.bottom + 6)
          : Math.ceil(dock.getBoundingClientRect().top + 46);
        var bottomLimit = (mobDockRect && mobDockRect.height > 0)
          ? Math.ceil(vh - mobDockRect.top + 12)
          : (mobDockH + 16);
        var availVidH = Math.floor(vh - topPx - bottomLimit);
        settingsPopover.style.setProperty('--media-pop-top', topPx + 'px');
        settingsPopover.style.removeProperty('--media-pop-bottom');
        settingsPopover.style.setProperty('--media-pop-max-h', Math.max(150, availVidH) + 'px');
      }
      return;
    }

    var isPcFloatingOrRightPod = !isPcPanelsHidden() && dock.classList.contains('is-podcast') && (document.body.classList.contains('media-dock-right') || document.body.classList.contains('media-dock-left')) && podcastBar;
    if ((isPcPanelsHidden() && pcMiniPlayer) || isPcFloatingOrRightPod) {
      var activeMiniBar = isPcPanelsHidden() ? pcMiniPlayer : podcastBar;
      settingsPopover.classList.remove('is-mob-video-pop', 'is-mob-dock-pop', 'is-over-video');
      settingsPopover.classList.add('is-pc-mini-pop');
      var vwPc = window.innerWidth || document.documentElement.clientWidth || 1280;
      var mpRect = activeMiniBar.getBoundingClientRect();
      var mpBottomPx = (mpRect && mpRect.height > 0) ? Math.ceil(vh - mpRect.top + 10) : 112;
      var mpRightPx = (mpRect && mpRect.width > 0) ? Math.max(12, Math.min(Math.max(12, vwPc - 292), Math.ceil(vwPc - mpRect.right))) : 24;
      var mpAvailH = (mpRect && mpRect.top > 0) ? Math.floor(mpRect.top - 74) : Math.floor(vh - 180);
      settingsPopover.style.removeProperty('--media-pop-top');
      settingsPopover.style.setProperty('--media-pop-bottom', mpBottomPx + 'px');
      settingsPopover.style.setProperty('--media-pop-right', mpRightPx + 'px');
      settingsPopover.style.setProperty('--media-pop-max-h', Math.max(160, mpAvailH) + 'px');
      return;
    }

    settingsPopover.classList.remove('is-mob-video-pop', 'is-mob-dock-pop', 'is-pc-mini-pop');
    settingsPopover.style.removeProperty('--media-pop-top');
    settingsPopover.style.removeProperty('--media-pop-bottom');
    settingsPopover.style.removeProperty('--media-pop-right');

    var dockRect = dock.getBoundingClientRect();
    var isPodcastBottom = dock.classList.contains('is-podcast-bottom');

    if (isPodcastBottom) {
      settingsPopover.classList.remove('is-over-video');
      var hdr = document.getElementById('reading-header');
      var topSafe = (isMobileViewport() && hdr) ? Math.ceil(hdr.getBoundingClientRect().bottom) + 8 : 12;
      var availH = Math.floor(dockRect.top - topSafe - 8);
      settingsPopover.style.setProperty('--media-pop-max-h', Math.max(150, availH) + 'px');
      return;
    }

    var availBelow = Math.floor(vh - dockRect.bottom - 14);
    if (availBelow < 180 && (dockRect.bottom - 62) > availBelow) {
      settingsPopover.classList.add('is-over-video');
      var availOver = Math.floor(dockRect.bottom - 66);
      settingsPopover.style.setProperty('--media-pop-max-h', Math.max(150, availOver) + 'px');
    } else {
      settingsPopover.classList.remove('is-over-video');
      settingsPopover.style.setProperty('--media-pop-max-h', Math.max(150, availBelow) + 'px');
    }
  }

  function updateSubtitlesSummaryUI() {
    if (popSubtitlesSummary) {
      popSubtitlesSummary.textContent = prefs.fsSubSize + 'px \u00B7 ' + prefs.fsSubPos + '%';
    }
  }

  function setSettingsView(view) {
    state.settingsView = (view === 'subtitles' && state.isFullscreen) ? 'subtitles' : 'main';
    if (popViewMain) {
      popViewMain.style.display = state.settingsView === 'main' ? 'block' : 'none';
    }
    if (popViewSubtitles) {
      popViewSubtitles.style.display = state.settingsView === 'subtitles' ? 'block' : 'none';
    }
    if (state.settingsView === 'subtitles') {
      updateRangeFill(popFsSize);
      updateRangeFill(popFsPos);
    }
    updateSubtitlesSummaryUI();
    if (state.settingsOpen) updateSettingsPopoverBounds();
  }

  function setSettingsOpen(open) {
    state.settingsOpen = Boolean(open);
    if (settingsBtn) settingsBtn.classList.toggle('is-active', state.settingsOpen);
    if (podSettingsBtn) podSettingsBtn.classList.toggle('is-active', state.settingsOpen);
    if (pcMpSettingsBtn) pcMpSettingsBtn.classList.toggle('is-active', state.settingsOpen);
    if (mobVideoSettingsBtn) mobVideoSettingsBtn.classList.toggle('is-active', state.settingsOpen);

    if (state.settingsOpen) {
      if (window.LuteMobileBackNav) {
        window.LuteMobileBackNav.push('media-settings', function () { setSettingsOpen(false); });
      }
      showOverlayBar(false);
      if (settingsPopover) {
        settingsPopover.style.display = 'block';
        setSettingsView('main');
        syncSettingsPopoverUI();
        updateSettingsPopoverBounds();
        settingsPopover.classList.remove('is-open');
        void settingsPopover.offsetWidth;
        settingsPopover.classList.add('is-open');
      } else {
        setSettingsView('main');
        syncSettingsPopoverUI();
      }
    } else {
      if (window.LuteMobileBackNav) {
        window.LuteMobileBackNav.popManual('media-settings');
      }
      if (settingsPopover) {
        settingsPopover.classList.remove('is-open');
        settingsPopover.style.display = 'none';
        setSettingsView('main');
        settingsPopover.classList.remove('is-over-video', 'is-mob-video-pop', 'is-mob-dock-pop');
        settingsPopover.style.removeProperty('--media-pop-top');
        settingsPopover.style.removeProperty('--media-pop-bottom');
        settingsPopover.style.removeProperty('--media-pop-max-h');
      } else {
        setSettingsView('main');
      }
      showOverlayBar(true);
      scheduleClosePcMediaAutohideDock(320);
    }
    syncMobileTopbarState();
    scheduleJumpActiveBtnUpdate();
  }

  function syncSettingsPopoverUI() {
    if (popSpeedSelect) {
      popSpeedSelect.value = String(prefs.speed);
    }
    updateSpeedUI();
    if (popLoopSelect) {
      popLoopSelect.value = state.loopMode;
    }
    if (popSkipModeSelect) {
      popSkipModeSelect.value = prefs.skipMode;
    }
    var disableSkipInterval = isMobileViewport() && prefs.skipMode === 'sentence';
    if (popSkipRow) {
      popSkipRow.classList.toggle('is-disabled', disableSkipInterval);
      popSkipRow.title = disableSkipInterval ? 'Switch Skip mode to Seconds (Fullscreen) to change interval' : '';
    }
    if (popSkipSelect) {
      popSkipSelect.value = String(prefs.skipSec);
      popSkipSelect.disabled = disableSkipInterval;
    }
    if (popHideDelaySelect) {
      popHideDelaySelect.value = String(prefs.overlayHideMs);
    }
    if (popAutopause) {
      popAutopause.checked = prefs.autoPause;
    }
    syncHighlightControlsUI();
    if (popHoverAutopause) {
      popHoverAutopause.checked = prefs.hoverAutoPause;
    }
    if (popTipScale) {
      popTipScale.value = String(prefs.tooltipScale);
      updateRangeFill(popTipScale);
    }
    if (popTipScaleVal) popTipScaleVal.textContent = prefs.tooltipScale + '%';
    if (popNativeYtRow) {
      var isYt = Boolean(state.mediaInfo && state.mediaInfo.media_type === 'youtube');
      popNativeYtRow.style.display = isYt ? 'flex' : 'none';
    }
    if (popNativeYt) {
      popNativeYt.checked = state.nativeYtMode;
    }
    if (popFsSize) {
      popFsSize.value = String(prefs.fsSubSize);
      updateRangeFill(popFsSize);
    }
    if (popFsSizeVal) popFsSizeVal.textContent = prefs.fsSubSize + 'px';
    if (popFsPos) {
      popFsPos.value = String(prefs.fsSubPos);
      updateRangeFill(popFsPos);
    }
    if (popFsPosVal) popFsPosVal.textContent = prefs.fsSubPos + '%';
    if (popFsHideColors) popFsHideColors.checked = prefs.fsHideColors;
    if (popFsPageModeSelect) {
      popFsPageModeSelect.value = prefs.fsPageMode;
    }
    updateSubtitlesSummaryUI();
  }

  function setNativeYtMode(enabled) {
    var next = Boolean(enabled) && Boolean(state.mediaInfo && state.mediaInfo.media_type === 'youtube');
    dock.classList.toggle('is-native-yt', next);
    if (popNativeYt) popNativeYt.checked = next;
    if (state.nativeYtMode === next) return;
    state.nativeYtMode = next;
    if (next) {
      setSettingsOpen(false);
    } else {
      showOverlayBar(true);
    }
    if (state.mounted && state.mediaInfo && state.mediaInfo.media_type === 'youtube') {
      rebuildYTPlayer(next);
    }
  }

  function updateMobileLayoutMetrics() {
    var hdr = document.getElementById('reading-header');
    if (isMobileViewport() && !state.isFullscreen) {
      var hdrH = hdr ? Math.ceil(hdr.getBoundingClientRect().height) : 40;
      var videoHidden = dock.classList.contains('is-podcast');
      var topSlotH = (!videoHidden && leftSlot) ? Math.ceil(leftSlot.getBoundingClientRect().height) : 0;
      var mobDockH = mobileDock ? Math.ceil(mobileDock.getBoundingClientRect().height) : 0;
      var tbMode = getMobileTopbarMode();
      var topbarTakesSpace = videoHidden || tbMode === 'compact' || (tbMode === 'collapsible' && !document.body.classList.contains('lute-topbar-collapsed'));
      var topStackH = (topbarTakesSpace ? hdrH : 0) + topSlotH;
      document.documentElement.style.setProperty('--mobile-header-h', hdrH + 'px');
      document.documentElement.style.setProperty('--mobile-top-stack-h', topStackH + 'px');
      document.documentElement.style.setProperty('--mobile-bottom-dock-h', mobDockH + 'px');
      if (leftPane) leftPane.style.setProperty('--mobile-header-h', hdrH + 'px');
      positionJumpActiveBtn();
      scheduleJumpActiveBtnUpdate();
    } else if (!isMobileViewport()) {
      document.documentElement.style.removeProperty('--mobile-header-h');
      document.documentElement.style.removeProperty('--mobile-top-stack-h');
      document.documentElement.style.removeProperty('--mobile-bottom-dock-h');
      if (leftPane) leftPane.style.removeProperty('--mobile-header-h');
    }
  }

  function getModeIconSVG(mode, mobile) {
    if (mode === 'split') {
      if (mobile) {
        return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
      }
      return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>';
    }
    if (mode === 'term') {
      return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    }
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>';
  }

  function getModeTooltip(mode, mobile) {
    if (mode === 'split') {
      return mobile
        ? 'View: Split (Top/Bottom) — Click for Term Form only'
        : 'View: Side-by-Side Split — Click for Term Form only';
    }
    if (mode === 'term') {
      return 'View: Term Form only — Click for Dictionary only';
    }
    return mobile
      ? 'View: Dictionary only — Click for Split (Top/Bottom)'
      : 'View: Dictionary only — Click for Side-by-Side Split';
  }

  function updateLayoutToggleBtn() {
    var btn = document.getElementById('media-layout-toggle-btn');
    if (!btn) return;
    var mobile = isMobileViewport();
    btn.innerHTML = getModeIconSVG(prefs.panelMode, mobile);
    btn.title = getModeTooltip(prefs.panelMode, mobile);
    btn.classList.toggle('is-active', prefs.panelMode === 'split' || prefs.panelMode === 'term');
  }

  function mountTabsSlotAndButtons() {
    var dictTabs = document.getElementById('dicttabs');
    if (tabsSlot && dictTabs && dictTabs.parentNode !== tabsSlot) {
      tabsSlot.appendChild(dictTabs);
      tabsSlot.style.display = 'block';
    }

    var staticTabs = document.getElementById('dicttabsstatic');
    if (!staticTabs) return;

    if (!document.getElementById('media-layout-toggle-btn')) {
      var toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.id = 'media-layout-toggle-btn';
      toggleBtn.className = 'dict-btn media-layout-toggle-btn';
      toggleBtn.setAttribute('aria-label', 'Switch layout mode (Split / Term Form / Dictionary)');
      toggleBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var order = ['split', 'term', 'dict'];
        var next = order[(order.indexOf(prefs.panelMode) + 1) % order.length];
        applyPanelMode(next);
      });

      var aiBtn = document.getElementById('dict-ai-btn') || staticTabs.querySelector('.dict-ai-btn');
      if (aiBtn) {
        staticTabs.insertBefore(toggleBtn, aiBtn);
      } else {
        staticTabs.appendChild(toggleBtn);
      }
    }

    if (!document.getElementById('media-mobile-close-btn')) {
      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.id = 'media-mobile-close-btn';
      closeBtn.className = 'dict-btn media-mobile-close-btn';
      closeBtn.title = 'Close and return to text';
      closeBtn.setAttribute('aria-label', 'Close dictionary');
      closeBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
      closeBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof window.closeRightPane === 'function') {
          window.closeRightPane();
        }
      });
      staticTabs.appendChild(closeBtn);
    }

    if (dictTabs && !dictTabs.getAttribute('data-media-smart-jump')) {
      dictTabs.setAttribute('data-media-smart-jump', '1');
      dictTabs.addEventListener('click', function (e) {
        var clickedBtn = e.target.closest('.dict-btn');
        if (!clickedBtn) return;
        if (clickedBtn.id === 'media-layout-toggle-btn' || clickedBtn.id === 'media-mobile-close-btn') return;
        if (prefs.panelMode === 'term') {
          applyPanelMode('dict');
        }
      });
    }

    updateLayoutToggleBtn();
  }

  function rebuildYTPlayer(useNativeControls) {
    if (!state.mediaInfo || state.mediaInfo.media_type !== 'youtube') return;
    resetSmoothClock();
    stopWordSyncLoop();
    var savedTime = getCurrentTime();
    var wasPlaying = isPlaying();
    if (state.ytPlayer && typeof state.ytPlayer.destroy === 'function') {
      try { state.ytPlayer.destroy(); } catch (e) {}
      state.ytPlayer = null;
    }
    stage.innerHTML = '<div id="media-yt-mount"></div>';
    if (window.YT && window.YT.Player) {
      initYTPlayer(state.mediaInfo.source_ref, savedTime, wasPlaying, prefs.speed, useNativeControls);
    }
  }

  function placeDock(isInitial) {
    if (!leftSlot || !rightSlot) return;
    var targetIsRight = !isMobileViewport() && prefs.videoPos === 'right';
    var targetContainer = targetIsRight ? rightSlot : leftSlot;
    var alreadyInTarget = dock.parentNode === targetContainer;

    if (targetIsRight) {
      rightSlot.style.display = 'block';
      if (rightPane) rightPane.classList.add('has-media-right');
      document.body.classList.add('media-dock-right');
      document.body.classList.remove('media-dock-left');
    } else {
      rightSlot.style.display = 'none';
      if (rightPane) rightPane.classList.remove('has-media-right');
      document.body.classList.add('media-dock-left');
      document.body.classList.remove('media-dock-right');
    }

    if (!alreadyInTarget) {
      if (isInitial || !state.mounted || !state.mediaInfo) {
        targetContainer.appendChild(dock);
      } else {
        var savedTime = getCurrentTime();
        var wasPlaying = isPlaying();

        if (state.mediaInfo.media_type === 'youtube') {
          if (state.ytPlayer && typeof state.ytPlayer.destroy === 'function') {
            try { state.ytPlayer.destroy(); } catch (e) {}
            state.ytPlayer = null;
          }
          stage.innerHTML = '<div id="media-yt-mount"></div>';
          targetContainer.appendChild(dock);
          if (window.YT && window.YT.Player) {
            initYTPlayer(state.mediaInfo.source_ref, savedTime, wasPlaying, prefs.speed, state.nativeYtMode);
          }
        } else {
          targetContainer.appendChild(dock);
          if (state.htmlMedia) {
            try {
              state.htmlMedia.currentTime = savedTime;
              state.htmlMedia.playbackRate = prefs.speed;
              if (wasPlaying) state.htmlMedia.play().catch(function () {});
            } catch (e) {}
          }
        }
      }
    }

    updateMobileLayoutMetrics();
    updateLayoutToggleBtn();
    syncPcMediaAutohideUI();
  }

  function applyPanelMode(mode) {
    if (!mode || (mode !== 'split' && mode !== 'term' && mode !== 'dict')) {
      mode = 'split';
    }
    prefs.panelMode = mode;
    writePref('lute_media_panel_mode', mode);

    if (rightBody) {
      rightBody.classList.remove('panel-mode-split', 'panel-mode-term', 'panel-mode-dict');
      rightBody.classList.add('panel-mode-' + mode);
      rightBody.classList.toggle('split-swapped', prefs.splitSwapped);
      rightBody.style.setProperty('--media-split-col', prefs.splitColPct + '%');
      if (isMobileViewport() && (mode === 'term' || mode === 'dict')) {
        rightBody.style.removeProperty('grid-template-rows');
      }
    }

    updateLayoutToggleBtn();

    if (typeof window.refreshActiveDictFrame === 'function') {
      setTimeout(window.refreshActiveDictFrame, 80);
    }
  }

  function getEffectiveHighlightMode() {
    if (!state.hasWordTimings) return 'line';
    return ALLOWED_HIGHLIGHT_MODES.indexOf(prefs.highlightMode) !== -1 ? prefs.highlightMode : 'both';
  }

  function syncHighlightControlsUI() {
    var hasWords = Boolean(state.hasWordTimings);
    var effMode = getEffectiveHighlightMode();
    var disabledTip = 'Word highlight requires an AI transcript with word timings';

    if (menuHighlightRow) {
      if (hasWords) menuHighlightRow.removeAttribute('title');
      else menuHighlightRow.title = disabledTip;
    }
    if (menuHighlightGroup) {
      if (hasWords) menuHighlightGroup.removeAttribute('title');
      else menuHighlightGroup.title = disabledTip;
      var hlBtns = menuHighlightGroup.querySelectorAll('[data-media-pref="highlightMode"]');
      for (var i = 0; i < hlBtns.length; i++) {
        var btn = hlBtns[i];
        var val = btn.value;
        btn.disabled = (!hasWords && val !== 'line');
        btn.classList.toggle('is-active', val === effMode);
        if (!hasWords && val !== 'line') {
          btn.title = disabledTip;
        } else {
          btn.removeAttribute('title');
        }
      }
    }

    if (popHighlightRow) {
      if (hasWords) popHighlightRow.removeAttribute('title');
      else popHighlightRow.title = disabledTip;
    }
    if (popHighlightSelect) {
      for (var j = 0; j < popHighlightSelect.options.length; j++) {
        var opt = popHighlightSelect.options[j];
        if (opt.value === 'word') {
          opt.disabled = !hasWords;
          opt.textContent = hasWords ? 'Word' : 'Word (AI transcript)';
        } else if (opt.value === 'both') {
          opt.disabled = !hasWords;
          opt.textContent = hasWords ? 'Both' : 'Both (AI transcript)';
        }
      }
      popHighlightSelect.value = effMode;
    }

    var activeWordStyle = ALLOWED_WORD_STYLES.indexOf(prefs.wordHighlightStyle) !== -1 ? prefs.wordHighlightStyle : 'soft';
    var wordStyleDisabled = !hasWords || effMode === 'line';
    var wordStyleTip = !hasWords
      ? disabledTip
      : 'Switch Highlight to Word or Both to choose word style';

    if (menuWordStyleRow) {
      menuWordStyleRow.classList.toggle('is-disabled', wordStyleDisabled);
      if (wordStyleDisabled) menuWordStyleRow.title = wordStyleTip;
      else menuWordStyleRow.removeAttribute('title');
    }
    if (menuWordStyleGroup) {
      var wsBtns = menuWordStyleGroup.querySelectorAll('[data-media-pref="wordHighlightStyle"]');
      for (var k = 0; k < wsBtns.length; k++) {
        var wsBtn = wsBtns[k];
        wsBtn.disabled = wordStyleDisabled;
        wsBtn.classList.toggle('is-active', wsBtn.value === activeWordStyle);
        if (wordStyleDisabled) wsBtn.title = wordStyleTip;
        else wsBtn.removeAttribute('title');
      }
    }

    if (popWordStyleRow) {
      popWordStyleRow.classList.toggle('is-disabled', wordStyleDisabled);
      if (wordStyleDisabled) popWordStyleRow.title = wordStyleTip;
      else popWordStyleRow.removeAttribute('title');
    }
    if (popWordStyleSelect) {
      popWordStyleSelect.disabled = wordStyleDisabled;
      popWordStyleSelect.value = activeWordStyle;
    }

    var activeWordColor = ALLOWED_WORD_COLORS.indexOf(prefs.wordHighlightColor) !== -1 ? prefs.wordHighlightColor : 'blue';
    var syncColorSwatches = function (rowEl, groupEl) {
      if (rowEl) {
        rowEl.classList.toggle('is-disabled', wordStyleDisabled);
        if (wordStyleDisabled) rowEl.title = wordStyleTip;
        else rowEl.removeAttribute('title');
      }
      if (!groupEl) return;
      var swBtns = groupEl.querySelectorAll('[data-media-pref="wordHighlightColor"]');
      for (var c = 0; c < swBtns.length; c++) {
        var sw = swBtns[c];
        var isSel = sw.value === activeWordColor;
        sw.disabled = wordStyleDisabled;
        sw.classList.toggle('is-active', isSel);
        sw.setAttribute('aria-pressed', isSel ? 'true' : 'false');
        var baseLabel = sw.getAttribute('aria-label') || sw.value;
        sw.title = wordStyleDisabled ? wordStyleTip : baseLabel;
      }
    };
    syncColorSwatches(menuWordColorRow, menuWordColorGroup);
    syncColorSwatches(popWordColorRow, popWordColorGroup);
  }

  function normalizeKaraokeText(str) {
    if (!str) return '';
    return String(str)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/\u200B/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '');
  }

  function sliceAsrTimeRange(asrEntries, matchStart, matchEnd, cueStart, cueEnd) {
    var first = null;
    var last = null;
    for (var i = 0; i < asrEntries.length; i++) {
      var a = asrEntries[i];
      if (a.endChar <= matchStart) continue;
      if (a.startChar >= matchEnd) break;
      if (!first) first = a;
      last = a;
    }
    if (!first || !last) {
      return { s: cueStart, e: Math.max(cueStart + 0.02, cueEnd) };
    }
    var fLen = Math.max(1, first.endChar - first.startChar);
    var fFrac = Math.max(0, Math.min(1, (Math.max(matchStart, first.startChar) - first.startChar) / fLen));
    var s = first.s + (first.e - first.s) * fFrac;

    var lLen = Math.max(1, last.endChar - last.startChar);
    var lFrac = Math.max(0, Math.min(1, (Math.min(matchEnd, last.endChar) - last.startChar) / lLen));
    var e = last.s + (last.e - last.s) * lFrac;

    s = Math.max(cueStart, Math.min(cueEnd, s));
    e = Math.max(s + 0.02, Math.min(cueEnd, e));
    return { s: s, e: e };
  }

  function alignCueWordsToParagraph(pEl, cue) {
    if (!pEl || !cue || !Array.isArray(cue.words) || !cue.words.length) return null;

    var cueStart = Number(cue.start_sec) || 0;
    var cueEnd = Math.max(cueStart + 0.05, Number(cue.end_sec) || cueStart + 0.05);

    var rawSpans = Array.from(pEl.querySelectorAll('span.word'));
    var domEntries = [];
    var domStream = '';
    for (var i = 0; i < rawSpans.length; i++) {
      var sp = rawSpans[i];
      if (sp.closest && sp.closest('.media-ts-pill')) continue;
      // Use visible textContent (NOT data-text, which includes covered prefix in .overlapped terms)
      var norm = normalizeKaraokeText(sp.textContent);
      if (!norm) continue;
      var dStart = domStream.length;
      domStream += norm;
      domEntries.push({
        el: sp,
        norm: norm,
        startChar: dStart,
        endChar: domStream.length,
        s: null,
        e: null
      });
    }
    if (!domEntries.length) return null;

    var asrEntries = [];
    var asrStream = '';
    for (var j = 0; j < cue.words.length; j++) {
      var wObj = cue.words[j];
      if (!wObj) continue;
      var wNorm = normalizeKaraokeText(wObj.w);
      if (!wNorm) continue;
      var ws = Number(wObj.s);
      var we = Number(wObj.e);
      if (!isFinite(ws)) ws = cueStart;
      if (!isFinite(we) || we < ws) we = ws + 0.05;
      var aStart = asrStream.length;
      asrStream += wNorm;
      asrEntries.push({
        norm: wNorm,
        s: ws,
        e: we,
        startChar: aStart,
        endChar: asrStream.length
      });
    }
    if (!asrEntries.length) return null;

    if (domStream === asrStream) {
      var aCursor = 0;
      for (var d = 0; d < domEntries.length; d++) {
        var de = domEntries[d];
        while (aCursor < asrEntries.length && asrEntries[aCursor].endChar <= de.startChar) {
          aCursor++;
        }
        var firstA = asrEntries[aCursor];
        var lastA = firstA;
        var scan = aCursor;
        while (scan < asrEntries.length && asrEntries[scan].startChar < de.endChar) {
          lastA = asrEntries[scan];
          scan++;
        }
        if (firstA && lastA) {
          var fLen = Math.max(1, firstA.endChar - firstA.startChar);
          var fFrac = Math.max(0, Math.min(1, (Math.max(de.startChar, firstA.startChar) - firstA.startChar) / fLen));
          var lLen = Math.max(1, lastA.endChar - lastA.startChar);
          var lFrac = Math.max(0, Math.min(1, (Math.min(de.endChar, lastA.endChar) - lastA.startChar) / lLen));
          de.s = Math.max(cueStart, Math.min(cueEnd, firstA.s + (firstA.e - firstA.s) * fFrac));
          de.e = Math.max(de.s + 0.02, Math.min(cueEnd, lastA.s + (lastA.e - lastA.s) * lFrac));
        }
      }
    } else {
      var asrPos = 0;
      for (var k = 0; k < domEntries.length; k++) {
        var entry = domEntries[k];
        var nLen = entry.norm.length;
        var maxJump = nLen === 1 ? 4 : (nLen === 2 ? 12 : 30);
        var matchIdx = -1;
        if (asrStream.startsWith(entry.norm, asrPos)) {
          matchIdx = asrPos;
        } else {
          var found = asrStream.indexOf(entry.norm, asrPos);
          if (found !== -1 && (found - asrPos) <= maxJump) {
            matchIdx = found;
          }
        }
        if (matchIdx !== -1) {
          var matchEnd = matchIdx + nLen;
          var rng = sliceAsrTimeRange(asrEntries, matchIdx, matchEnd, cueStart, cueEnd);
          entry.s = rng.s;
          entry.e = rng.e;
          asrPos = matchEnd;
        }
      }
    }

    // Linearly interpolate any unmatched DOM spans between matched neighbors
    var idx = 0;
    while (idx < domEntries.length) {
      if (domEntries[idx].s !== null) {
        idx++;
        continue;
      }
      var gapStart = idx;
      while (idx < domEntries.length && domEntries[idx].s === null) {
        idx++;
      }
      var gapEnd = idx;
      var count = gapEnd - gapStart;
      var prevEnd = gapStart > 0 ? domEntries[gapStart - 1].e : cueStart;
      var nextStart = gapEnd < domEntries.length ? domEntries[gapEnd].s : cueEnd;
      if (nextStart < prevEnd) nextStart = prevEnd;
      var step = count > 0 ? (nextStart - prevEnd) / count : 0;
      for (var g = 0; g < count; g++) {
        var gs = prevEnd + step * g;
        var ge = (g === count - 1) ? nextStart : (prevEnd + step * (g + 1));
        domEntries[gapStart + g].s = Math.max(cueStart, Math.min(cueEnd, gs));
        domEntries[gapStart + g].e = Math.max(domEntries[gapStart + g].s + 0.02, Math.min(cueEnd, ge));
      }
    }

    // Enforce monotonic start times for reliable binary search and tag DOM spans
    var aligned = [];
    var prevS = cueStart;
    for (var m = 0; m < domEntries.length; m++) {
      var item = domEntries[m];
      var sVal = Math.max(prevS, item.s);
      var eVal = Math.max(sVal, item.e);
      prevS = sVal;
      item.el.dataset.mediaWidx = String(m);
      aligned.push({ el: item.el, s: sVal, e: eVal, widx: m });
    }
    return aligned;
  }

  function resetSmoothClock() {
    state.lastYtRawTime = -1;
    state.lastYtPerfNow = 0;
  }

  function getSmoothWordTime() {
    if (state.htmlMedia) {
      return getEffectiveTime();
    }
    if (state.pendingSeek) {
      resetSmoothClock();
      return getEffectiveTime();
    }
    if (state.ytPlayer && typeof state.ytPlayer.getCurrentTime === 'function') {
      try {
        var raw = state.ytPlayer.getCurrentTime() || 0;
        var ytState = typeof state.ytPlayer.getPlayerState === 'function' ? state.ytPlayer.getPlayerState() : -1;
        if (ytState === 1) {
          var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
          if (raw === state.lastYtRawTime && state.lastYtPerfNow > 0) {
            var elapsed = Math.max(0, (now - state.lastYtPerfNow) / 1000);
            var rate = Number(prefs.speed) || 1;
            return raw + Math.min(elapsed * rate, 0.28);
          }
          state.lastYtRawTime = raw;
          state.lastYtPerfNow = now;
          return raw;
        }
        resetSmoothClock();
        return raw;
      } catch (e) {}
    }
    return getEffectiveTime();
  }

  function clearActiveWord() {
    if (state.activeWordEl) {
      state.activeWordEl.classList.remove('media-word-active');
      state.activeWordEl = null;
    }
    if (state.activeFsWordEl) {
      state.activeFsWordEl.classList.remove('media-word-active');
      state.activeFsWordEl = null;
    }
    state.activeWordIdx = -1;
    state.activeWordCueIdx = -1;
  }

  function updateActiveWord(t) {
    if (document.body && document.body.classList.contains('reading-menu-open')) {
      return;
    }
    if (!state.hasWordTimings || getEffectiveHighlightMode() === 'line' || state.activeIdx < 0) {
      clearActiveWord();
      return;
    }
    var aligned = state.alignedWordsByCueIdx.get(state.activeIdx);
    if (!aligned || !aligned.length) {
      clearActiveWord();
      return;
    }
    var cueObj = findCurrentCueObj();
    if (cueObj && (t < cueObj.start_sec - 0.15 || t > cueObj.end_sec + 0.15)) {
      clearActiveWord();
      return;
    }

    var probe = t + 0.04;
    var lo = 0;
    var hi = aligned.length - 1;
    var cand = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (aligned[mid].s <= probe) {
        cand = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }

    var nextWidx = -1;
    if (cand >= 0) {
      var curItem = aligned[cand];
      if (probe <= curItem.e) {
        nextWidx = curItem.widx;
      } else {
        var nextItem = (cand + 1 < aligned.length) ? aligned[cand + 1] : null;
        var sinceEnd = probe - curItem.e;
        var gap = nextItem ? (nextItem.s - curItem.e) : Infinity;
        if (gap < 0.20) {
          nextWidx = curItem.widx;
        } else if (sinceEnd > 0.35) {
          nextWidx = -1;
        } else if (state.activeWordCueIdx === state.activeIdx && state.activeWordIdx === curItem.widx) {
          nextWidx = curItem.widx;
        } else {
          nextWidx = -1;
        }
      }
    }

    var staleDom = Boolean(state.activeWordEl && !state.activeWordEl.isConnected);
    if (nextWidx === state.activeWordIdx && state.activeWordCueIdx === state.activeIdx && !staleDom) {
      return;
    }

    if (state.activeWordEl) {
      state.activeWordEl.classList.remove('media-word-active');
      state.activeWordEl = null;
    }
    if (state.activeFsWordEl) {
      state.activeFsWordEl.classList.remove('media-word-active');
      state.activeFsWordEl = null;
    }

    if (nextWidx >= 0 && aligned[nextWidx]) {
      var el = aligned[nextWidx].el;
      if (el) {
        el.classList.add('media-word-active');
        state.activeWordEl = el;
        if (
          !state.isFullscreen &&
          !isMobileViewport() &&
          window.LutePagedReader &&
          typeof window.LutePagedReader.isActive === 'function' &&
          window.LutePagedReader.isActive() &&
          prefs.autoScroll &&
          isPlaying() &&
          Date.now() >= state.manualScrollPauseUntil &&
          !state.manualPageBrowse
        ) {
          var targetSheetIdx = window.LutePagedReader.findSheetForElement(el);
          if (targetSheetIdx !== window.LutePagedReader.getSheetIndex()) {
            if (typeof window.LutePagedReader.revealElement === 'function') {
              window.LutePagedReader.revealElement(el, { source: 'auto' });
            }
            scheduleJumpActiveBtnUpdate();
          }
        }
      }
      if (state.isFullscreen && state.fsWordElsByWidx && state.fsWordElsByWidx[nextWidx]) {
        var fsEl = state.fsWordElsByWidx[nextWidx];
        fsEl.classList.add('media-word-active');
        state.activeFsWordEl = fsEl;
      }
      state.activeWordIdx = nextWidx;
      state.activeWordCueIdx = state.activeIdx;
    } else {
      state.activeWordIdx = -1;
      state.activeWordCueIdx = -1;
    }
  }

  function wordSyncTick() {
    state.wordRafId = null;
    if (
      !state.hasWordTimings ||
      getEffectiveHighlightMode() === 'line' ||
      !isPlaying() ||
      document.hidden ||
      (document.body && document.body.classList.contains('reading-menu-open'))
    ) {
      return;
    }
    updateActiveWord(getSmoothWordTime());
    state.wordRafId = window.requestAnimationFrame(wordSyncTick);
  }

  function startWordSyncLoop() {
    if (state.wordRafId !== null) return;
    if (typeof window.requestAnimationFrame !== 'function') return;
    if (
      !state.hasWordTimings ||
      getEffectiveHighlightMode() === 'line' ||
      !isPlaying() ||
      document.hidden ||
      (document.body && document.body.classList.contains('reading-menu-open'))
    ) {
      return;
    }
    state.wordRafId = window.requestAnimationFrame(wordSyncTick);
  }

  function stopWordSyncLoop() {
    if (state.wordRafId !== null) {
      if (typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(state.wordRafId);
      }
      state.wordRafId = null;
    }
  }

  function applyCustomization() {
    if (!state.mediaInfo || !state.mediaInfo.has_media || !document.body.classList.contains('has-media-book')) {
      return;
    }
    dock.style.setProperty('--media-video-height', prefs.videoHeight + 'px');
    document.documentElement.style.setProperty('--media-video-height', prefs.videoHeight + 'px');

    var heightRange = document.getElementById('media-height-range');
    var heightVal = document.getElementById('media-height-val');
    if (heightRange) heightRange.value = String(prefs.videoHeight);
    if (heightVal) heightVal.textContent = prefs.videoHeight + 'px';

    var gapRange = document.getElementById('media-gap-range');
    var gapVal = document.getElementById('media-gap-val');
    if (gapRange) gapRange.value = String(prefs.cueGap);
    if (gapVal) gapVal.textContent = prefs.cueGap + 'px';

    var offsetRange = document.getElementById('media-offset-range');
    var offsetVal = document.getElementById('media-offset-val');
    if (offsetRange) offsetRange.value = String(prefs.textOffset);
    if (offsetVal) offsetVal.textContent = prefs.textOffset + 'px';

    var theText = document.getElementById('thetext');
    if (theText) {
      theText.classList.remove('media-ts-column', 'media-ts-inline', 'media-ts-hidden');
      theText.classList.add('media-ts-' + prefs.tsMode);

      theText.classList.remove('media-flow-lines', 'media-flow-paragraphs');
      theText.classList.add('media-flow-' + prefs.flowMode);

      theText.classList.remove('media-hl-line', 'media-hl-word', 'media-hl-both');
      theText.classList.add('media-hl-' + getEffectiveHighlightMode());

      var activeWStyle = ALLOWED_WORD_STYLES.indexOf(prefs.wordHighlightStyle) !== -1 ? prefs.wordHighlightStyle : 'soft';
      var activeWColor = ALLOWED_WORD_COLORS.indexOf(prefs.wordHighlightColor) !== -1 ? prefs.wordHighlightColor : 'blue';
      theText.classList.remove('media-wstyle-underline', 'media-wstyle-soft', 'media-wstyle-bold');
      theText.classList.add('media-wstyle-' + activeWStyle);
      theText.setAttribute('data-word-color', activeWColor);

      theText.classList.toggle('media-text-compact', prefs.textWidth === 'compact');
      theText.classList.remove('media-text-align-left', 'media-text-align-center', 'media-text-align-right', 'media-text-align-justify');
      theText.classList.add('media-text-align-' + prefs.textAlign);
      theText.style.setProperty('--media-cue-gap', prefs.cueGap + 'px');
      theText.style.setProperty('--media-text-offset', prefs.textOffset + 'px');
    }

    applyCcState();

    if (menuSection) {
      var syncGroup = function (attr, currentVal) {
        var pills = menuSection.querySelectorAll('[' + attr + ']');
        for (var i = 0; i < pills.length; i++) {
          pills[i].classList.toggle('is-active', pills[i].getAttribute(attr) === currentVal);
        }
      };
      syncGroup('data-media-pos', prefs.videoPos);
      syncGroup('data-media-ts', prefs.tsMode);
      syncGroup('data-media-flow', prefs.flowMode);
      syncGroup('data-media-autoscroll', prefs.autoScroll ? '1' : '0');
      if (menuAutoScrollSwitch) {
        menuAutoScrollSwitch.checked = Boolean(prefs.autoScroll);
      }
      syncGroup('data-media-width', prefs.textWidth);
      if (menuScrollPauseSelect) {
        menuScrollPauseSelect.value = String(prefs.autoScrollPauseMs);
      }
    }

    var alignScope = document.getElementById('reading_menu') || menuSection;
    if (alignScope) {
      var alignPills = alignScope.querySelectorAll('[data-media-align]');
      for (var ai = 0; ai < alignPills.length; ai++) {
        var isAlignActive = alignPills[ai].getAttribute('data-media-align') === prefs.textAlign;
        alignPills[ai].classList.toggle('is-active', isAlignActive);
        alignPills[ai].setAttribute('aria-pressed', isAlignActive ? 'true' : 'false');
      }
    }

    if (fsSubBox) {
      var fsWStyle = ALLOWED_WORD_STYLES.indexOf(prefs.wordHighlightStyle) !== -1 ? prefs.wordHighlightStyle : 'soft';
      var fsWColor = ALLOWED_WORD_COLORS.indexOf(prefs.wordHighlightColor) !== -1 ? prefs.wordHighlightColor : 'blue';
      fsSubBox.classList.remove('media-wstyle-underline', 'media-wstyle-soft', 'media-wstyle-bold');
      fsSubBox.classList.add('media-wstyle-' + fsWStyle);
      fsSubBox.setAttribute('data-word-color', fsWColor);
    }

    syncHighlightControlsUI();
    if (getEffectiveHighlightMode() === 'line') {
      clearActiveWord();
      stopWordSyncLoop();
    } else {
      updateActiveWord(getSmoothWordTime());
      if (isPlaying() && !document.hidden) {
        startWordSyncLoop();
      }
    }

    updateMobileLayoutMetrics();
    if (state.settingsOpen) updateSettingsPopoverBounds();
  }

  /* ================================================================
     PAGE LOOKUP & SMART JUMP (reusable in Phase 2 Fullscreen)
     ================================================================ */

  function findPageForTime(sec) {
    if (!state.allCuesByPage) return null;
    var t = Math.max(0, typeof sec === 'number' && !isNaN(sec) ? sec : 0);
    var pageNums = Object.keys(state.allCuesByPage)
      .map(function (k) { return parseInt(k, 10); })
      .filter(function (n) { return !isNaN(n); })
      .sort(function (a, b) { return a - b; });

    if (!pageNums.length) return null;

    var ranges = [];
    for (var i = 0; i < pageNums.length; i++) {
      var pNum = pageNums[i];
      var cues = state.allCuesByPage[String(pNum)] || [];
      if (!cues.length) continue;
      for (var j = 0; j < cues.length; j++) {
        var c = cues[j];
        if (t >= c.start_sec && t < c.end_sec) {
          return pNum;
        }
      }
      ranges.push({
        pageNum: pNum,
        firstStart: cues[0].start_sec,
        lastEnd: cues[cues.length - 1].end_sec
      });
    }

    if (!ranges.length) return pageNums[0];
    if (t < ranges[0].firstStart) return ranges[0].pageNum;

    for (var r = 0; r < ranges.length; r++) {
      if (t >= ranges[r].firstStart && t <= ranges[r].lastEnd) {
        return ranges[r].pageNum;
      }
      if (r + 1 < ranges.length && t > ranges[r].lastEnd && t < ranges[r + 1].firstStart) {
        return ranges[r].pageNum;
      }
    }

    return ranges[ranges.length - 1].pageNum;
  }

  function findCueIndexOnCurrentPage(sec) {
    var t = Math.max(0, typeof sec === 'number' && !isNaN(sec) ? sec : 0);
    for (var i = 0; i < state.cues.length; i++) {
      var c = state.cues[i];
      if (t >= c.start_sec && t < c.end_sec) {
        return c.para_index;
      }
    }
    return -1;
  }

  function findCurrentCueObj() {
    if (state.activeIdx >= 0) {
      for (var i = 0; i < state.cues.length; i++) {
        if (state.cues[i].para_index === state.activeIdx) {
          return state.cues[i];
        }
      }
    }
    var idx = findCueIndexOnCurrentPage(getEffectiveTime());
    if (idx >= 0) {
      for (var j = 0; j < state.cues.length; j++) {
        if (state.cues[j].para_index === idx) {
          return state.cues[j];
        }
      }
    }
    return null;
  }

  function getOrderedAllCues() {
    var flat = [];
    if (state.allCuesByPage) {
      var pageNums = Object.keys(state.allCuesByPage)
        .map(function (k) { return parseInt(k, 10); })
        .filter(function (n) { return !isNaN(n); })
        .sort(function (a, b) { return a - b; });
      for (var i = 0; i < pageNums.length; i++) {
        var pNum = pageNums[i];
        var pageCues = (state.allCuesByPage[String(pNum)] || []).slice().sort(function (a, b) {
          if (a.start_sec !== b.start_sec) return a.start_sec - b.start_sec;
          return (a.para_index || 0) - (b.para_index || 0);
        });
        for (var j = 0; j < pageCues.length; j++) {
          var c = pageCues[j];
          flat.push({
            pageNum: pNum,
            para_index: c.para_index,
            start_sec: c.start_sec,
            end_sec: c.end_sec,
            cue: c
          });
        }
      }
    }
    if (!flat.length && state.cues && state.cues.length) {
      var curPg = parseInt(pageNumEl.value || state.loadedPageNum, 10) || 1;
      var sortedCur = state.cues.slice().sort(function (a, b) {
        if (a.start_sec !== b.start_sec) return a.start_sec - b.start_sec;
        return (a.para_index || 0) - (b.para_index || 0);
      });
      for (var k = 0; k < sortedCur.length; k++) {
        var sc = sortedCur[k];
        flat.push({
          pageNum: curPg,
          para_index: sc.para_index,
          start_sec: sc.start_sec,
          end_sec: sc.end_sec,
          cue: sc
        });
      }
    }
    return flat;
  }

  function jumpSmartPrevCue() {
    var flat = getOrderedAllCues();

    if (!flat.length) {
      seekTo(0, false, { isManualSeek: true });
      return;
    }

    var t = getEffectiveTime();
    var curIdx = -1;
    for (var idx = 0; idx < flat.length; idx++) {
      if (t >= flat[idx].start_sec && t < flat[idx].end_sec) {
        curIdx = idx;
        break;
      }
      if (flat[idx].start_sec <= t) {
        curIdx = idx;
      }
    }

    if (curIdx < 0) {
      seekTo(0, false, { isManualSeek: true });
      return;
    }

    var now = Date.now();
    var isDoubleTap = (now - state.lastPrevCueTapMs) <= 1500;
    state.lastPrevCueTapMs = now;

    var target = ((isDoubleTap || (t - flat[curIdx].start_sec) <= 1.25) && curIdx > 0)
      ? flat[curIdx - 1]
      : flat[curIdx];

    state.lastAutoPausedCueKey = null;
    if (state.loopMode !== 'off') {
      if (String(target.pageNum) === state.loadedPageNum) {
        state.loopCue = target.cue;
        state.loopPlaysDone = 0;
      } else {
        state.loopCue = null;
        state.loopPlaysDone = 0;
      }
    }

    seekTo(target.start_sec, false, { isManualSeek: true, forcePageJump: true, keepLoop: true });
  }

  function jumpNextCue() {
    var flat = getOrderedAllCues();
    if (!flat.length) return;
    var t = getEffectiveTime();
    var curIdx = -1;
    for (var idx = 0; idx < flat.length; idx++) {
      if (t >= flat[idx].start_sec && t < flat[idx].end_sec) {
        curIdx = idx;
        break;
      }
      if (flat[idx].start_sec <= t) {
        curIdx = idx;
      }
    }
    var targetIdx = Math.min(flat.length - 1, curIdx + 1);
    var target = flat[targetIdx];
    if (!target) return;
    state.lastAutoPausedCueKey = null;
    if (state.loopMode !== 'off') {
      if (String(target.pageNum) === state.loadedPageNum) {
        state.loopCue = target.cue;
        state.loopPlaysDone = 0;
      } else {
        state.loopCue = null;
        state.loopPlaysDone = 0;
      }
    }
    seekTo(target.start_sec, false, { isManualSeek: true, forcePageJump: true, keepLoop: true });
  }

  function jumpToPageForTime(sec, options) {
    var opts = options || {};
    var isManualSeek = Boolean(opts.isManualSeek);
    var force = Boolean(opts.force);

    var targetPage = findPageForTime(sec);
    if (!targetPage) return false;

    var currentPage = parseInt(pageNumEl.value || state.loadedPageNum, 10) || 1;

    if (targetPage === currentPage) {
      if (isManualSeek || force) {
        state.manualScrollPauseUntil = 0;
        state.manualPageBrowse = false;
        var cueIdx = findCueIndexOnCurrentPage(sec);
        if (cueIdx >= 0) {
          highlightCue(cueIdx, Boolean(force || prefs.autoScroll));
        }
      }
      return false;
    }

    if (!force && !prefs.autoScroll && !(state.isFullscreen && isManualSeek)) {
      return false;
    }

    if (!isManualSeek && !force && (Date.now() < state.manualScrollPauseUntil || state.manualPageBrowse)) {
      return false;
    }

    if (state.isSwitchingPage) {
      state.pendingJumpSec = sec;
      state.pendingJumpManual = isManualSeek;
      return false;
    }

    if (typeof window.goto_relative_page !== 'function') {
      return false;
    }

    if (isManualSeek || force) {
      state.manualScrollPauseUntil = 0;
      state.manualPageBrowse = false;
    }

    state.isSwitchingPage = true;
    state.pendingJumpSec = null;
    state.scrollToCueAfterPageLoad = true;
    state.mediaInitiatedPageJump = true;

    if (state.switchUnlockTimer) {
      clearTimeout(state.switchUnlockTimer);
    }
    state.switchUnlockTimer = setTimeout(function () {
      state.isSwitchingPage = false;
      state.switchUnlockTimer = null;
    }, 4000);

    window.goto_relative_page(targetPage - currentPage, false, { source: 'media-sync' });
    return true;
  }

  function triggerMobBtnPop(el) {
    if (!el) return;
    if (el._popTimer) {
      clearTimeout(el._popTimer);
      el._popTimer = null;
    }
    el.classList.remove('is-popping');
    void el.offsetWidth;
    el.classList.add('is-popping');
    el._popTimer = setTimeout(function () {
      el.classList.remove('is-popping');
      el._popTimer = null;
    }, 230);
  }

  function runPcPodcastPopIn(targetEl) {
    if (!targetEl || isMobileViewport()) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof targetEl.animate !== 'function') return;
    if (targetEl._pcFlipAnim) {
      try { targetEl._pcFlipAnim.cancel(); } catch (err) {}
      targetEl._pcFlipAnim = null;
    }
    targetEl.classList.add('is-pc-flipping');
    void targetEl.offsetWidth;
    var cleanup = function () {
      targetEl.classList.remove('is-pc-flipping');
      targetEl._pcFlipAnim = null;
      syncPodcastBarHeight();
      positionJumpActiveBtn();
    };
    var baseT = window.getComputedStyle(targetEl).transform;
    var hasBase = baseT && baseT !== 'none';
    var startT = (hasBase ? baseT + ' ' : '') + 'translate3d(0, 10px, 0) scale(0.92)';
    var endT = (hasBase ? baseT : 'translate3d(0, 0, 0)') + ' scale(1)';
    try {
      var anim = targetEl.animate([
        { transform: startT },
        { transform: endT }
      ], {
        duration: 215,
        easing: 'cubic-bezier(0.32, 1.30, 0.56, 1)'
      });
      targetEl._pcFlipAnim = anim;
      anim.onfinish = cleanup;
      anim.oncancel = cleanup;
    } catch (err) {
      cleanup();
    }
  }

  function isPcMiniPosLeft() {
    return !isMobileViewport() && document.documentElement.getAttribute('data-pc-mini-pos') === 'left';
  }

  function isPcMediaAutohideEnabled() {
    try {
      return localStorage.getItem(PC_AUDIO_AUTOHIDE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function getActivePcFloatingMediaBar() {
    if (isMobileViewport() || state.isFullscreen) return null;
    if (isPcPanelsHidden()) return pcMiniPlayer || null;
    if (
      dock.classList.contains('is-podcast') &&
      (isPcMiniPosLeft() || document.body.classList.contains('media-dock-left'))
    ) {
      return podcastBar || null;
    }
    return null;
  }

  function isPcMediaFloatingLeft() {
    return Boolean(getActivePcFloatingMediaBar());
  }

  function isPcMediaBarAutoHiddenClosed() {
    var activeBar = getActivePcFloatingMediaBar();
    return Boolean(
      activeBar &&
      isPcMediaAutohideEnabled() &&
      !activeBar.classList.contains('is-pc-autohide-open')
    );
  }

  function isPcMediaAutohidePointerInside() {
    var activeBar = getActivePcFloatingMediaBar();
    if (activeBar && typeof activeBar.matches === 'function' && activeBar.matches(':hover')) {
      return true;
    }
    if (pcMediaHotzone && typeof pcMediaHotzone.matches === 'function' && pcMediaHotzone.matches(':hover')) {
      return true;
    }
    return false;
  }

  function canClosePcMediaAutohide() {
    var activeBar = getActivePcFloatingMediaBar();
    if (pcMediaHotzoneHover || pcMediaBarHover || isPcMediaAutohidePointerInside()) return false;
    if (state.scrubberDragging || state.settingsOpen) return false;
    if (activeBar && document.activeElement && activeBar.contains(document.activeElement)) return false;
    return true;
  }

  function clearPcMediaAutohideTimer() {
    if (pcMediaAutohideTimer) {
      clearTimeout(pcMediaAutohideTimer);
      pcMediaAutohideTimer = null;
    }
  }

  function openPcMediaAutohideDock() {
    var activeBar = getActivePcFloatingMediaBar();
    if (!activeBar || !isPcMediaAutohideEnabled()) return;
    clearPcMediaAutohideTimer();
    if (pcMiniPlayer && pcMiniPlayer !== activeBar) pcMiniPlayer.classList.remove('is-pc-autohide-open');
    if (podcastBar && podcastBar !== activeBar) podcastBar.classList.remove('is-pc-autohide-open');
    activeBar.classList.add('is-pc-autohide-open');
    if (pcMediaHotzone) pcMediaHotzone.classList.add('is-dock-open');
    positionJumpActiveBtn();
  }

  function scheduleClosePcMediaAutohideDock(delayMs) {
    clearPcMediaAutohideTimer();
    var activeBar = getActivePcFloatingMediaBar();
    if (!activeBar || !isPcMediaAutohideEnabled()) return;
    if (!canClosePcMediaAutohide()) return;
    var ms = typeof delayMs === 'number' ? delayMs : 320;
    pcMediaAutohideTimer = setTimeout(function () {
      pcMediaAutohideTimer = null;
      var curBar = getActivePcFloatingMediaBar();
      if (!curBar || !isPcMediaAutohideEnabled()) return;
      if (!canClosePcMediaAutohide()) return;
      if (pcMiniPlayer) pcMiniPlayer.classList.remove('is-pc-autohide-open');
      if (podcastBar) podcastBar.classList.remove('is-pc-autohide-open');
      if (pcMediaHotzone) pcMediaHotzone.classList.remove('is-dock-open');
      positionJumpActiveBtn();
    }, ms);
  }

  function syncPcMediaAutohideUI() {
    var enabled = isPcMediaAutohideEnabled();
    if (!isMobileViewport() && enabled) {
      document.documentElement.setAttribute('data-pc-audio-autohide', '1');
    } else if (!isMobileViewport()) {
      document.documentElement.removeAttribute('data-pc-audio-autohide');
    }
    var btns = [pcMpAutohideBtn, podAutohideBtn];
    var label = enabled ? 'Pin audio bar (always visible)' : 'Auto-hide audio bar (dock)';
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (!b) continue;
      b.innerHTML = enabled ? ICONS.dockPin : ICONS.dockHide;
      b.classList.toggle('is-active', enabled);
      b.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      b.title = label;
      b.setAttribute('aria-label', label);
    }
    var activeBar = getActivePcFloatingMediaBar();
    if (!activeBar || !enabled) {
      clearPcMediaAutohideTimer();
      pcMediaHotzoneHover = false;
      pcMediaBarHover = false;
      if (pcMiniPlayer) pcMiniPlayer.classList.remove('is-pc-autohide-open');
      if (podcastBar) podcastBar.classList.remove('is-pc-autohide-open');
      if (pcMediaHotzone) pcMediaHotzone.classList.remove('is-dock-open');
    } else {
      if (pcMiniPlayer && pcMiniPlayer !== activeBar) pcMiniPlayer.classList.remove('is-pc-autohide-open');
      if (podcastBar && podcastBar !== activeBar) podcastBar.classList.remove('is-pc-autohide-open');
    }
    positionJumpActiveBtn();
  }

  function togglePcMediaAutohide(btn) {
    if (isMobileViewport()) return;
    var next = isPcMediaAutohideEnabled() ? '0' : '1';
    try { localStorage.setItem(PC_AUDIO_AUTOHIDE_KEY, next); } catch (err) {}
    if (state.settingsOpen) setSettingsOpen(false);
    clearPcMediaAutohideTimer();
    if (next === '1') {
      pcMediaBarHover = false;
      pcMediaHotzoneHover = false;
      if (pcMiniPlayer) pcMiniPlayer.classList.remove('is-pc-autohide-open');
      if (podcastBar) podcastBar.classList.remove('is-pc-autohide-open');
      if (pcMediaHotzone) pcMediaHotzone.classList.remove('is-dock-open');
    }
    if (btn) triggerMobBtnPop(btn);
    syncPcMediaAutohideUI();
    if (btn && typeof btn.blur === 'function') {
      setTimeout(function () { try { btn.blur(); } catch (err) {} }, 0);
    }
  }

  function wirePcMediaAutohide() {
    var autohideBtns = [pcMpAutohideBtn, podAutohideBtn];
    autohideBtns.forEach(function (btn) {
      if (!btn) return;
      btn.addEventListener('click', function (e) {
        if (isMobileViewport()) return;
        e.preventDefault();
        e.stopPropagation();
        togglePcMediaAutohide(btn);
      });
    });

    if (pcMediaHotzone) {
      pcMediaHotzone.addEventListener('pointerenter', function (e) {
        if (isMobileViewport() || e.pointerType !== 'mouse') return;
        pcMediaHotzoneHover = true;
        openPcMediaAutohideDock();
      });
      pcMediaHotzone.addEventListener('pointerleave', function (e) {
        pcMediaHotzoneHover = false;
        var activeBar = getActivePcFloatingMediaBar();
        if (e.relatedTarget && activeBar && activeBar.contains(e.relatedTarget)) {
          pcMediaBarHover = true;
          clearPcMediaAutohideTimer();
          return;
        }
        scheduleClosePcMediaAutohideDock(320);
      });
    }

    var floatBars = [pcMiniPlayer, podcastBar];
    floatBars.forEach(function (bar) {
      if (!bar) return;
      bar.addEventListener('pointerenter', function (e) {
        if (isMobileViewport() || e.pointerType !== 'mouse') return;
        if (bar !== getActivePcFloatingMediaBar()) return;
        pcMediaBarHover = true;
        openPcMediaAutohideDock();
      });
      bar.addEventListener('pointerleave', function (e) {
        if (bar !== getActivePcFloatingMediaBar()) return;
        pcMediaBarHover = false;
        if (e.relatedTarget && pcMediaHotzone && pcMediaHotzone.contains(e.relatedTarget)) {
          pcMediaHotzoneHover = true;
          clearPcMediaAutohideTimer();
          return;
        }
        pcMediaHotzoneHover = false;
        scheduleClosePcMediaAutohideDock(320);
      });
      bar.addEventListener('focusin', function () {
        if (isMobileViewport() || bar !== getActivePcFloatingMediaBar()) return;
        openPcMediaAutohideDock();
      });
      bar.addEventListener('focusout', function () {
        if (isMobileViewport() || bar !== getActivePcFloatingMediaBar()) return;
        setTimeout(function () {
          scheduleClosePcMediaAutohideDock(320);
        }, 0);
      });
    });
  }

  function isElementVisibleForFlip(el) {
    if (!el) return null;
    if (isPcMediaAutohideEnabled() && el === getActivePcFloatingMediaBar() && !el.classList.contains('is-pc-autohide-open')) {
      return null;
    }
    var cs = window.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return null;
    var r = el.getBoundingClientRect();
    return (r.width > 40 && r.height > 20) ? r : null;
  }

  function runPcMiniFlip(targetEl, fromRect) {
    if (!targetEl) return;
    var cleanup = function () {
      targetEl.classList.remove('is-pc-flipping');
      targetEl._pcFlipAnim = null;
      syncPodcastBarHeight();
      positionJumpActiveBtn();
    };
    if (!fromRect || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || typeof targetEl.animate !== 'function') {
      cleanup();
      return;
    }
    if (targetEl._pcFlipAnim) {
      try { targetEl._pcFlipAnim.cancel(); } catch (err) {}
      targetEl._pcFlipAnim = null;
    }
    targetEl.classList.add('is-pc-flipping');
    void targetEl.offsetWidth;
    var toRect = targetEl.getBoundingClientRect();
    if (toRect.width <= 40 || toRect.height <= 20) {
      cleanup();
      return;
    }
    var dx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
    var dy = (fromRect.top + fromRect.height / 2) - (toRect.top + toRect.height / 2);
    if (Math.hypot(dx, dy) < 4) {
      cleanup();
      return;
    }
    var baseT = window.getComputedStyle(targetEl).transform;
    var hasBase = baseT && baseT !== 'none';
    var startT = 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0) ' + (hasBase ? baseT + ' ' : '') + 'scale(0.96)';
    var endT = (hasBase ? baseT : 'translate3d(0, 0, 0)') + ' scale(1)';
    try {
      var anim = targetEl.animate([
        { transform: startT },
        { transform: endT }
      ], {
        duration: 310,
        easing: 'cubic-bezier(0.22, 1.04, 0.36, 1)'
      });
      targetEl._pcFlipAnim = anim;
      anim.onfinish = cleanup;
      anim.oncancel = cleanup;
    } catch (err) {
      cleanup();
    }
  }

  function syncPcMiniPosUI() {
    if (isMobileViewport()) return;
    var isLeft = isPcMiniPosLeft();
    var icon = isLeft ? ICONS.dockRight : ICONS.dockLeft;
    var label = isLeft ? 'Move mini-player right' : 'Move mini-player left';
    if (podSideBtn) {
      podSideBtn.innerHTML = icon;
      podSideBtn.classList.toggle('is-active', isLeft);
      podSideBtn.title = label;
      podSideBtn.setAttribute('aria-label', label);
    }
  }

  var pendingPcFooterWasVisible = false;

  function isPcReadingFooterVisible() {
    if (isMobileViewport() || state.isFullscreen) return false;
    var footer = document.getElementById('reading-footer');
    if (!footer) return false;
    var r = footer.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    return r.height > 0 && r.top < vh && r.bottom > 0;
  }

  function ensurePcFooterClearsMiniPlayer(wasVisible, barEl) {
    if (!wasVisible || isMobileViewport() || state.isFullscreen || !barEl) return;
    if (isPcMediaAutohideEnabled() && isPcMediaFloatingLeft()) return;
    var footer = document.getElementById('reading-footer');
    if (!footer) return;
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    var barH = Math.ceil(barEl.offsetHeight || 86);
    var safeBottom = vh - (barH + 18 + 16);
    var fr = footer.getBoundingClientRect();
    var overlap = Math.ceil(fr.bottom - safeBottom);
    if (overlap > 2) {
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollBy({ top: overlap, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  function togglePcMiniPos(btn) {
    if (isMobileViewport()) return;
    var fromRect = isElementVisibleForFlip(podcastBar);
    var footerWasVisible = isPcReadingFooterVisible();
    if (podcastBar && fromRect) podcastBar.classList.add('is-pc-flipping');
    var next = isPcMiniPosLeft() ? 'right' : 'left';
    if (next === 'left') {
      document.documentElement.setAttribute('data-pc-mini-pos', 'left');
    } else {
      document.documentElement.removeAttribute('data-pc-mini-pos');
    }
    writePref('lute_pc_mini_pos', next);
    if (state.settingsOpen) setSettingsOpen(false);
    if (btn) triggerMobBtnPop(btn);
    syncPcMiniPosUI();
    syncPcMediaAutohideUI();
    syncPodcastBarHeight();
    runPcMiniFlip(podcastBar, fromRect);
    if (next === 'left') {
      ensurePcFooterClearsMiniPlayer(footerWasVisible, podcastBar);
    }
    setTimeout(positionJumpActiveBtn, 40);
    window.dispatchEvent(new CustomEvent('lute:pc-mini-pos-changed', { detail: { pos: next } }));
  }

  function positionJumpActiveBtn() {
    if (!jumpActiveBtn || state.isFullscreen) return;
    if (!isMobileViewport()) {
      var leftPane = document.getElementById('read_pane_left');
      var lr = leftPane ? leftPane.getBoundingClientRect() : null;
      var centerPx = (lr && lr.width > 0) ? (lr.left + lr.width / 2) : ((window.innerWidth || 1280) * 0.25);
      var vhNow = window.innerHeight || document.documentElement.clientHeight || 800;
      var bottomPxPc = 26;
      var activeFloatBar = getActivePcFloatingMediaBar();
      if (activeFloatBar) {
        if (isPcMediaBarAutoHiddenClosed()) {
          bottomPxPc = 26;
        } else {
          var fbR = activeFloatBar.getBoundingClientRect();
          bottomPxPc = (fbR && fbR.height > 0) ? Math.max(96, Math.ceil(vhNow - fbR.top + 12)) : 114;
        }
      }
      jumpActiveBtn.style.setProperty('--pc-jump-left', centerPx.toFixed(1) + 'px');
      jumpActiveBtn.style.setProperty('--pc-jump-bottom', bottomPxPc + 'px');
      return;
    }
    if (!mobileDock) return;
    var dockRect = mobileDock.getBoundingClientRect();
    if (!dockRect || dockRect.width <= 0 || dockRect.height <= 0) return;
    var vw = document.documentElement.clientWidth || window.innerWidth || 0;
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    var rightPx = Math.max(0, vw - dockRect.right);
    var bottomPx = Math.max(12, vh - dockRect.top + 11);
    jumpActiveBtn.style.setProperty('--jump-btn-right', rightPx.toFixed(1) + 'px');
    jumpActiveBtn.style.setProperty('--jump-btn-bottom', bottomPx.toFixed(1) + 'px');
  }

  function setJumpActiveBtnVisible(show) {
    var next = Boolean(show);
    if (!jumpActiveBtn) return;
    if (next) {
      positionJumpActiveBtn();
    }
    if (jumpBtnVisible === next) return;
    jumpBtnVisible = next;
    jumpActiveBtn.hidden = !next;
    jumpActiveBtn.classList.toggle('is-visible', next);
  }

  function scheduleJumpActiveBtnUpdate(delayMs) {
    if (!jumpActiveBtn) return;
    if (typeof delayMs === 'number' && delayMs > 0) {
      if (jumpBtnTimer) clearTimeout(jumpBtnTimer);
      jumpBtnTimer = setTimeout(function () {
        jumpBtnTimer = null;
        scheduleJumpActiveBtnUpdate();
      }, delayMs);
      return;
    }
    if (jumpBtnRafId !== null) return;
    if (typeof window.requestAnimationFrame === 'function') {
      jumpBtnRafId = window.requestAnimationFrame(function () {
        jumpBtnRafId = null;
        evaluateJumpActiveBtn();
      });
    } else {
      jumpBtnRafId = setTimeout(function () {
        jumpBtnRafId = null;
        evaluateJumpActiveBtn();
      }, 16);
    }
  }

  function scrollCueElementIntoView(el, opts) {
    if (!el) return;
    if (
      !isMobileViewport() &&
      !state.isFullscreen &&
      window.LutePagedReader &&
      typeof window.LutePagedReader.isActive === 'function' &&
      window.LutePagedReader.isActive()
    ) {
      var pagedVp = document.getElementById('lute-paged-viewport');
      if (pagedVp && pagedVp.scrollLeft !== 0) pagedVp.scrollLeft = 0;
      if (typeof window.LutePagedReader.revealElement === 'function') {
        window.LutePagedReader.revealElement(el, { immediate: Boolean(opts && opts.immediate), source: 'auto' });
      }
      return;
    }
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var behavior = ((opts && opts.immediate) || reduceMotion) ? 'auto' : 'smooth';
    if (isMobileViewport() && !state.isFullscreen && textScroll) {
      var cRect = textScroll.getBoundingClientRect();
      var visTop = cRect.top + 14;
      var visBottom = (mobileDock && mobileDock.offsetParent)
        ? Math.min(cRect.bottom, mobileDock.getBoundingClientRect().top - 10)
        : cRect.bottom;
      var pRect = el.getBoundingClientRect();
      var targetCenter = visTop + Math.max(0, visBottom - visTop) / 2;
      var curCenter = pRect.top + pRect.height / 2;
      var maxScroll = Math.max(0, textScroll.scrollHeight - textScroll.clientHeight);
      var targetTop = Math.max(0, Math.min(maxScroll, textScroll.scrollTop + (curCenter - targetCenter)));
      try {
        textScroll.scrollTo({ top: targetTop, behavior: behavior });
      } catch (e) {
        textScroll.scrollTop = targetTop;
      }
      return;
    }
    try {
      el.scrollIntoView({ behavior: behavior, block: 'center' });
    } catch (e) {
      el.scrollIntoView(true);
    }
  }

  function evaluateJumpActiveBtn() {
    if (!jumpActiveBtn) return;
    if (
      state.isFullscreen ||
      state.mobDockEditMode ||
      state.settingsOpen ||
      state.isSwitchingPage ||
      document.body.classList.contains('reading-menu-open') ||
      document.body.classList.contains('lute-mob-card-open') ||
      document.body.classList.contains('lute-mobile-lookup-open') ||
      document.body.classList.contains('media-mobile-lookup-open') ||
      (window.LuteQuickTooltip && typeof window.LuteQuickTooltip.isOpen === 'function' && window.LuteQuickTooltip.isOpen()) ||
      (window.LuteMobileTermCard && typeof window.LuteMobileTermCard.isOpen === 'function' && window.LuteMobileTermCard.isOpen())
    ) {
      setJumpActiveBtnVisible(false);
      return;
    }
    var t = getEffectiveTime();
    var currentPage = parseInt(pageNumEl.value || state.loadedPageNum, 10) || 1;
    var audioPage = findPageForTime(t);
    var hasAudioPageCues = Boolean(
      audioPage &&
      state.allCuesByPage &&
      state.allCuesByPage[String(audioPage)] &&
      state.allCuesByPage[String(audioPage)].length > 0
    );
    var isManualCrossPage = Boolean(state.manualPageBrowse && audioPage && audioPage !== currentPage && hasAudioPageCues);
    if (!isPlaying() && !isManualCrossPage) {
      setJumpActiveBtnVisible(false);
      return;
    }
    var progRemaining = state.programmaticScrollUntil - Date.now();
    if (progRemaining > 0 && !isManualCrossPage) {
      setJumpActiveBtnVisible(false);
      scheduleJumpActiveBtnUpdate(progRemaining + 40);
      return;
    }
    if (
      audioPage &&
      audioPage !== currentPage &&
      hasAudioPageCues &&
      (t > 0 || isPlaying() || isManualCrossPage)
    ) {
      setJumpActiveBtnVisible(true);
      return;
    }
    var idx = state.activeIdx >= 0 ? state.activeIdx : findCueIndexOnCurrentPage(t);
    if (idx < 0) {
      setJumpActiveBtnVisible(false);
      return;
    }
    var theText = document.getElementById('thetext');
    var p = theText ? theText.querySelectorAll('p')[idx] : null;
    if (!p) {
      setJumpActiveBtnVisible(false);
      return;
    }
    if (
      !isMobileViewport() &&
      window.LutePagedReader &&
      typeof window.LutePagedReader.isActive === 'function' &&
      window.LutePagedReader.isActive()
    ) {
      var targetEl = (state.activeWordEl && state.activeWordEl.isConnected && p.contains(state.activeWordEl))
        ? state.activeWordEl
        : p;
      var isCueVisiblePaged = window.LutePagedReader.findSheetForElement(targetEl) === window.LutePagedReader.getSheetIndex();
      setJumpActiveBtnVisible(!isCueVisiblePaged);
      return;
    }
    var pRect = p.getBoundingClientRect();
    var visTop;
    var visBottom;
    if (!isMobileViewport()) {
      var pcHdr = document.getElementById('reading-header');
      visTop = pcHdr ? (pcHdr.getBoundingClientRect().bottom + 4) : 56;
      visBottom = (window.innerHeight || document.documentElement.clientHeight || 800) - 16;
    } else {
      var cRect = textScroll ? textScroll.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
      visTop = cRect.top + 8;
      visBottom = (mobileDock && mobileDock.offsetParent)
        ? Math.min(cRect.bottom, mobileDock.getBoundingClientRect().top - 6)
        : cRect.bottom;
    }
    var isCueVisible = pRect.bottom > visTop + 8 && pRect.top < visBottom - 8;
    setJumpActiveBtnVisible(!isCueVisible);
  }

  function jumpToActiveAudioLine(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    state.manualScrollPauseUntil = 0;
    state.manualPageBrowse = false;
    setJumpActiveBtnVisible(false);
    var t = getEffectiveTime();
    var currentPage = parseInt(pageNumEl.value || state.loadedPageNum, 10) || 1;
    var audioPage = findPageForTime(t);
    if (audioPage && audioPage !== currentPage) {
      jumpToPageForTime(t, { isManualSeek: true, force: true });
      return;
    }
    var idx = state.activeIdx >= 0 ? state.activeIdx : findCueIndexOnCurrentPage(t);
    if (idx >= 0) {
      var theText = document.getElementById('thetext');
      var p = theText ? theText.querySelectorAll('p')[idx] : null;
      if (p) {
        var scrollTarget = p;
        if (
          !isMobileViewport() &&
          window.LutePagedReader &&
          typeof window.LutePagedReader.isActive === 'function' &&
          window.LutePagedReader.isActive() &&
          state.activeWordEl &&
          state.activeWordEl.isConnected &&
          p.contains(state.activeWordEl)
        ) {
          scrollTarget = state.activeWordEl;
        }
        state.programmaticScrollUntil = Date.now() + 900;
        scrollCueElementIntoView(scrollTarget);
        scheduleJumpActiveBtnUpdate(950);
      }
    }
  }

  function ensureJumpActiveBtn() {
    if (jumpActiveBtn) return jumpActiveBtn;
    var existing = document.getElementById('media-jump-active-btn');
    if (existing) {
      jumpActiveBtn = existing;
      return jumpActiveBtn;
    }
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'media-jump-active-btn';
    btn.className = 'media-jump-active-btn';
    btn.title = 'Return to audio';
    btn.setAttribute('aria-label', 'Return to active audio line');
    btn.innerHTML = ICONS.waveform;
    btn.hidden = true;
    btn.addEventListener('click', jumpToActiveAudioLine);
    dock.appendChild(btn);
    jumpActiveBtn = btn;
    return btn;
  }

  function markManualScroll() {
    if (Date.now() <= state.programmaticScrollUntil) return;
    if (prefs.autoScroll) {
      state.manualScrollPauseUntil = Date.now() + prefs.autoScrollPauseMs;
    }
    scheduleJumpActiveBtnUpdate();
  }

  function wireManualScrollDetection() {
    var onWheelOrTouch = function (e) {
      if (e.target && e.target.closest && e.target.closest('#media-sync-dock')) return;
      markManualScroll();
    };
    window.addEventListener('wheel', onWheelOrTouch, { passive: true });
    window.addEventListener('scroll', markManualScroll, { passive: true });
    if (textScroll) {
      textScroll.addEventListener('wheel', onWheelOrTouch, { passive: true });
      textScroll.addEventListener('touchmove', onWheelOrTouch, { passive: true });
      textScroll.addEventListener('scroll', markManualScroll, { passive: true });
    }
  }

  function highlightCue(idx, forceScroll) {
    var theText = document.getElementById('thetext');
    if (!theText) return;
    var paragraphs = theText.querySelectorAll('p');

    var changed = state.activeIdx !== idx;
    if (!changed && !forceScroll) return;

    if (changed && state.activeIdx >= 0 && paragraphs[state.activeIdx]) {
      paragraphs[state.activeIdx].classList.remove('media-cue-active');
    }
    if (changed && prefs.subSpoiler && isPlaying()) {
      clearSpoilerReveals();
    }
    state.activeIdx = idx;

    if (idx >= 0 && paragraphs[idx]) {
      paragraphs[idx].classList.add('media-cue-active');
      updateActiveWord(getSmoothWordTime());

      var canAutoScroll = !state.isFullscreen && (
        forceScroll ||
        (prefs.autoScroll && isPlaying() && Date.now() >= state.manualScrollPauseUntil)
      );
      if (canAutoScroll) {
        state.programmaticScrollUntil = Date.now() + (forceScroll ? 850 : 750);
        scrollCueElementIntoView(paragraphs[idx]);
      }
    } else {
      clearActiveWord();
    }

    if (state.isFullscreen) {
      renderFsSubtitle();
    } else {
      scheduleJumpActiveBtnUpdate();
    }
  }

  function jumpToCueOnCurrentPage(cue) {
    if (!cue) return;
    state.lastAutoPausedCueKey = null;
    state.manualScrollPauseUntil = 0;
    state.manualPageBrowse = false;
    if (state.loopMode !== 'off') {
      state.loopCue = cue;
      state.loopPlaysDone = 0;
    }
    var safeTarget = cue.start_sec;
    if (typeof cue.end_sec === 'number' && cue.end_sec > cue.start_sec + 0.06) {
      safeTarget = cue.start_sec + 0.02;
    }
    seekTo(safeTarget, true, {
      isManualSeek: false,
      keepLoop: true,
      targetCue: cue
    });
    highlightCue(cue.para_index, true);
  }

  function syncTick() {
    var t = getEffectiveTime();
    var dur = getDuration();
    var playing = isPlaying();
    var withinOptimisticPlay = state.uiPlaying && Date.now() < state.pendingPlayUntil;
    if (playing !== state.uiPlaying && !withinOptimisticPlay) {
      state.uiPlaying = playing;
      updatePlayPauseUI();
    }

    if (!playing && !withinOptimisticPlay && !state.overlayManuallyHidden && viewport && viewport.classList.contains('overlay-hidden')) {
      showOverlayBar(false);
    }

    var curPg = String(pageNumEl ? pageNumEl.value : state.loadedPageNum);
    var tickAudioPg = state.allCuesByPage ? findPageForTime(t) : null;
    if (tickAudioPg !== lastJumpAudioPage) {
      lastJumpAudioPage = tickAudioPg;
      scheduleJumpActiveBtnUpdate();
    }
    var tQ = Math.round(t * 20) / 20;
    var durQ = Math.round(dur * 20) / 20;
    if (!playing && !state.lockedCueSeek && !state.pendingSeek && !state.scrubberDragging && state.mounted) {
      var ltc = state.lastTickCache;
      if (
        ltc.playing === false &&
        ltc.t === tQ &&
        ltc.dur === durQ &&
        ltc.activeIdx === state.activeIdx &&
        ltc.pageNum === curPg
      ) {
        return;
      }
    }

    if (!state.scrubberDragging && (t > 0 || dur > 0 || !state.mounted)) {
      updateScrubberUI(t, dur);
    }

    if (playing) {
      state.lastTickCache.playing = true;
      persistProgress(false, t);
      if (state.hasWordTimings && getEffectiveHighlightMode() !== 'line' && state.wordRafId === null && !document.hidden) {
        startWordSyncLoop();
      }
    } else {
      state.lastTickCache.playing = false;
      state.lastTickCache.t = tQ;
      state.lastTickCache.dur = durQ;
      state.lastTickCache.activeIdx = state.activeIdx;
      state.lastTickCache.pageNum = curPg;
    }

    // 3-state Loop handling (Off / 3x / Infinite)
    if (state.loopMode !== 'off' && playing) {
      if (!state.loopCue) {
        state.loopCue = findCurrentCueObj();
      }
      if (state.loopCue && t >= state.loopCue.end_sec - 0.06) {
        if (state.loopMode === 'inf') {
          seekTo(state.loopCue.start_sec, true, { isManualSeek: false, keepLoop: true });
          return;
        }
        if (state.loopMode === '3x') {
          state.loopPlaysDone += 1;
          if (state.loopPlaysDone < 3) {
            seekTo(state.loopCue.start_sec, true, { isManualSeek: false, keepLoop: true });
            return;
          }
          setLoopMode('off');
        }
      }
    }

    // Auto-pause per cue (yields to active Loop)
    if (prefs.autoPause && state.loopMode === 'off' && playing && state.activeIdx >= 0) {
      var activeCue = findCurrentCueObj();
      if (activeCue) {
        var cueKey = state.loadedPageNum + ':' + activeCue.para_index;
        if (t >= activeCue.end_sec - 0.08 && state.lastAutoPausedCueKey !== cueKey) {
          state.lastAutoPausedCueKey = cueKey;
          pauseMedia();
          return;
        }
      }
    }

    // Cross-page jump / Fullscreen page-end handling during continuous playback
    if (playing && state.allCuesByPage && !state.pendingSeek) {
      if (state.isFullscreen && state.loopMode === 'off') {
        var curPage = parseInt(pageNumEl.value || state.loadedPageNum, 10) || 1;
        var totalPgs = getTotalPages();
        var isLastPg = curPage >= totalPgs;
        var lastCue = state.cues.length ? state.cues[state.cues.length - 1] : null;
        var targetPg = findPageForTime(t);
        var passedPageEnd = isLastPg
          ? Boolean(lastCue && t >= lastCue.end_sec + 0.1)
          : Boolean((targetPg && targetPg > curPage) || (lastCue && t >= lastCue.end_sec + 0.05));

        if (passedPageEnd) {
          if (state.pageEndDismissedForPage === curPage) {
            if (!isLastPg && targetPg && targetPg > curPage) {
              if (jumpToPageForTime(t, { isManualSeek: false, force: true })) return;
            }
          } else if (state.pageEndPromptShownForPage !== curPage) {
            triggerFullscreenPageEnd(curPage, totalPgs);
            return;
          }
        }
      } else {
        if (state.manualPageBrowse) {
          if (findCueIndexOnCurrentPage(t) !== -1) {
            state.manualPageBrowse = false;
          } else {
            scheduleJumpActiveBtnUpdate();
          }
        } else if (jumpToPageForTime(t, { isManualSeek: false })) {
          return;
        }
      }
    }

    if (!state.cues.length) return;
    if (state.lockedCueSeek) {
      var rawT = getCurrentTime();
      var lockReached =
        Date.now() >= state.lockedCueSeek.expiresAt ||
        (rawT >= state.lockedCueSeek.targetSec - 0.08 && rawT < state.lockedCueSeek.endSec);
      if (lockReached) {
        state.lockedCueSeek = null;
      } else {
        if (state.activeIdx !== state.lockedCueSeek.paraIndex) {
          highlightCue(state.lockedCueSeek.paraIndex, false);
        }
        return;
      }
    }
    var foundIdx = findCueIndexOnCurrentPage(t);
    if (foundIdx !== -1) {
      highlightCue(foundIdx, false);
    } else if (state.isFullscreen && state.activeIdx !== -1) {
      // Clear subtitle box during long silence gaps between cues if cue ended
      var curCueObj = findCurrentCueObj();
      if (curCueObj && (t < curCueObj.start_sec || t >= curCueObj.end_sec)) {
        state.activeIdx = -1;
        renderFsSubtitle();
      }
    }
  }

  function decorateParagraphs() {
    if (!state.mediaInfo || !state.mediaInfo.has_media) return;
    var theText = document.getElementById('thetext');
    if (!theText) return;

    applyCustomization();

    if (!state.cues.length) return;
    var paragraphs = theText.querySelectorAll('p');
    if (!paragraphs.length) return;

    var hasUndecorated = Boolean(theText.querySelector('p:not([data-media-decorated="1"])'));
    if (hasUndecorated) {
      clearActiveWord();
      state.alignedWordsByCueIdx.clear();
    }

    state.cues.forEach(function (cue) {
      var p = paragraphs[cue.para_index];
      if (!p) return;
      var wasDecorated = p.getAttribute('data-media-decorated') === '1';
      if (!wasDecorated) {
        p.setAttribute('data-media-decorated', '1');
        p.setAttribute('data-cue-start', cue.start_sec);
        p.setAttribute('data-cue-end', cue.end_sec);

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'media-ts-pill';
        btn.textContent = formatSec(cue.start_sec);
        btn.title = 'Jump to ' + formatSec(cue.start_sec);
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          jumpToCueOnCurrentPage(cue);
        });
        btn.addEventListener('mousedown', function (e) { e.stopPropagation(); });
        btn.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
        p.insertBefore(btn, p.firstChild);
      }

      if (state.hasWordTimings && Array.isArray(cue.words) && cue.words.length) {
        var existingAligned = state.alignedWordsByCueIdx.get(cue.para_index);
        var needsAlign = !existingAligned || !existingAligned.length || !existingAligned[0].el || !existingAligned[0].el.isConnected;
        if (needsAlign) {
          var aligned = alignCueWordsToParagraph(p, cue);
          if (aligned && aligned.length) {
            state.alignedWordsByCueIdx.set(cue.para_index, aligned);
          }
        }
      }
    });

    if (state.activeIdx >= 0 && paragraphs[state.activeIdx]) {
      paragraphs[state.activeIdx].classList.add('media-cue-active');
      if (getEffectiveHighlightMode() !== 'line') {
        updateActiveWord(getSmoothWordTime());
      }
    }
    if (state.isFullscreen) {
      renderFsSubtitle();
    }
  }

  function finishPageDecoration() {
    decorateParagraphs();

    var shouldScroll = state.scrollToCueAfterPageLoad;
    state.scrollToCueAfterPageLoad = false;

    var curIdx = findCueIndexOnCurrentPage(getEffectiveTime());
    if (curIdx >= 0) {
      if (
        shouldScroll &&
        window.LutePagedReader &&
        typeof window.LutePagedReader.isActive === 'function' &&
        window.LutePagedReader.isActive()
      ) {
        highlightCue(curIdx, false);
        if (window.__luteChangingPage) {
          state.pendingPagedRevealParaIdx = curIdx;
        } else {
          var theTextPaged = document.getElementById('thetext');
          var pagedPara = theTextPaged ? theTextPaged.querySelectorAll('p')[curIdx] : null;
          if (pagedPara && typeof window.LutePagedReader.revealElement === 'function') {
            window.LutePagedReader.revealElement(pagedPara, { immediate: true, source: 'auto' });
          }
        }
      } else {
        highlightCue(curIdx, shouldScroll);
      }
    } else if (state.isFullscreen) {
      renderFsSubtitle();
    }

    var shouldResume = state.resumeAfterPageLoad;
    state.resumeAfterPageLoad = false;

    state.isSwitchingPage = false;
    if (state.switchUnlockTimer) {
      clearTimeout(state.switchUnlockTimer);
      state.switchUnlockTimer = null;
    }

    if (shouldResume && state.isFullscreen) {
      playMedia();
    }

    scheduleJumpActiveBtnUpdate();

    if (state.pendingJumpSec !== null) {
      var nextSec = state.pendingJumpSec;
      var nextManual = state.pendingJumpManual;
      state.pendingJumpSec = null;
      state.pendingJumpManual = false;
      setTimeout(function () {
        jumpToPageForTime(nextSec, { isManualSeek: nextManual });
      }, 80);
    }
  }

  function decorateForPage(pNum) {
    if (!state.mediaInfo || !state.mediaInfo.has_media) return;
    var key = String(pNum);
    var pageChanged = key !== state.loadedPageNum;
    state.loadedPageNum = key;
    state.activeIdx = -1;
    clearActiveWord();
    state.alignedWordsByCueIdx.clear();

    if (pageChanged) {
      hideFsPagePrompt();
      state.pageEndPromptShownForPage = null;
      state.pageEndDismissedForPage = null;
    }

    if (state.allCuesByPage && Object.prototype.hasOwnProperty.call(state.allCuesByPage, key)) {
      state.cues = state.allCuesByPage[key] || [];
      finishPageDecoration();
      return;
    }

    fetch('/media/api/book/' + encodeURIComponent(bookId) + '/page/' + encodeURIComponent(key) + '/cues' + (state.hasWordTimings ? '?include_words=1' : ''))
      .then(function (r2) { return r2.json(); })
      .then(function (cueData) {
        state.cues = (cueData && cueData.cues) || [];
        if (state.allCuesByPage) state.allCuesByPage[key] = state.cues;
        finishPageDecoration();
      })
      .catch(function (err) {
        state.isSwitchingPage = false;
        console.debug('Media cues notice:', err);
      });
  }

  function wireSplitDividerDrag() {
    if (!splitHandle || !rightBody) return;
    splitHandle.title = 'Drag to resize · Double-click to swap sides';

    var dragging = false;

    splitHandle.addEventListener('dblclick', function (e) {
      if (isMobileViewport()) return;
      e.preventDefault();
      e.stopPropagation();
      prefs.splitSwapped = !prefs.splitSwapped;
      writePref('lute_media_split_swapped', prefs.splitSwapped ? '1' : '0');
      rightBody.classList.toggle('split-swapped', prefs.splitSwapped);
      if (typeof window.refreshActiveDictFrame === 'function') {
        setTimeout(window.refreshActiveDictFrame, 40);
      }
    });

    splitHandle.addEventListener('pointerdown', function (e) {
      if (isMobileViewport()) return;
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      splitHandle.classList.add('is-dragging');
      if (typeof window.setIFrameStatus === 'function') window.setIFrameStatus('none');
      if (splitHandle.setPointerCapture) {
        try { splitHandle.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });

    var onMove = function (e) {
      if (!dragging) return;
      var rect = rightBody.getBoundingClientRect();
      if (rect.width <= 0) return;
      var pct = ((e.clientX - rect.left) / rect.width) * 100;
      prefs.splitColPct = Math.max(28, Math.min(72, pct));
      rightBody.style.setProperty('--media-split-col', prefs.splitColPct.toFixed(1) + '%');
    };

    var onEnd = function (e) {
      if (!dragging) return;
      dragging = false;
      splitHandle.classList.remove('is-dragging');
      if (typeof window.setIFrameStatus === 'function') window.setIFrameStatus('auto');
      writePref('lute_media_split_col_pct', prefs.splitColPct.toFixed(1));
      if (splitHandle.releasePointerCapture && e.pointerId !== undefined) {
        try { splitHandle.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      if (typeof window.refreshActiveDictFrame === 'function') {
        window.refreshActiveDictFrame();
      }
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onEnd);
    document.addEventListener('pointercancel', onEnd);
  }

  function initStaticIcons() {
    if (skipBackBtn) skipBackBtn.innerHTML = ICONS.skipBack;
    if (skipFwdBtn) skipFwdBtn.innerHTML = ICONS.skipFwd;
    if (podPrevCueBtn) podPrevCueBtn.innerHTML = ICONS.prevCue;
    if (podSkipBackBtn) podSkipBackBtn.innerHTML = ICONS.skipBack;
    if (podSkipFwdBtn) podSkipFwdBtn.innerHTML = ICONS.skipFwd;
    if (podNextCueBtn) podNextCueBtn.innerHTML = ICONS.nextCue;
    if (podcastBtn) podcastBtn.innerHTML = ICONS.headphones;
    if (settingsBtn) settingsBtn.innerHTML = ICONS.gear;
    if (podSettingsBtn) podSettingsBtn.innerHTML = ICONS.gear;
    if (pcMpPrevCueBtn) pcMpPrevCueBtn.innerHTML = ICONS.prevCue;
    if (pcMpSkipBackBtn) pcMpSkipBackBtn.innerHTML = ICONS.skipBack;
    if (pcMpSkipFwdBtn) pcMpSkipFwdBtn.innerHTML = ICONS.skipFwd;
    if (pcMpNextCueBtn) pcMpNextCueBtn.innerHTML = ICONS.nextCue;
    if (pcMpSettingsBtn) pcMpSettingsBtn.innerHTML = ICONS.gear;
    syncPcMiniPosUI();
    syncPcMediaAutohideUI();
    if (mobVideoSettingsBtn) mobVideoSettingsBtn.innerHTML = ICONS.gear;
    if (mobPrevCueBtn) mobPrevCueBtn.innerHTML = ICONS.skipBack;
    if (mobPodcastBtn) mobPodcastBtn.innerHTML = ICONS.headphones;
    if (mobMenuBtn) mobMenuBtn.innerHTML = ICONS.moreVert;
    updateFullscreenBtnUI();
    applyFsSubtitleStyle();
    if (podShowBtn) {
      podShowBtn.innerHTML = ICONS.videoShow;
    }
    updatePlayPauseUI();
    updateSkipUI();
    updateSpeedUI();
    updateVolumeUI();
    updateLoopUI();
    syncOverlayBarModeUI();
    updateSpoilerUI();
    applyCcState();
  }

  function applyTooltipScale(pct) {
    var clamped = Math.max(100, Math.min(160, parseInt(pct, 10) || 100));
    prefs.tooltipScale = clamped;
    document.documentElement.style.setProperty('--lute-tip-scale', (clamped / 100).toFixed(2));
    if (window.LuteQuickTooltip && typeof window.LuteQuickTooltip.applyScale === 'function') {
      window.LuteQuickTooltip.applyScale(clamped);
    }
    if (popTipScale) {
      popTipScale.value = String(clamped);
      updateRangeFill(popTipScale);
    }
    if (popTipScaleVal) popTipScaleVal.textContent = clamped + '%';
  }

  function ensurePlayerVisibleOverFocusMode() {
    if (isMobileViewport() || prefs.videoPos !== 'right') return;
    var container = document.getElementById('read_pane_container');
    if (container && container.classList.contains('focus-mode-active')) {
      container.classList.remove('focus-mode-active');
      var focusChkEl = document.getElementById('focus');
      if (focusChkEl) focusChkEl.checked = false;
      try {
        localStorage.setItem('focusMode-book' + bookId, 'false');
      } catch (e) {}
      if (typeof window.LutePcSyncColumns === 'function') {
        window.LutePcSyncColumns();
      }
    }
  }

  function mountPlayer(info) {
    document.body.classList.add('has-media-book');
    var audioOnlyInit = Boolean(info && info.media_type === 'local_audio');
    document.body.classList.toggle('has-media-audio-only', audioOnlyInit);
    document.body.classList.toggle('has-media-video', !audioOnlyInit);
    if (rightPane) rightPane.classList.add('has-media-panel');
    ensurePlayerVisibleOverFocusMode();
    if (typeof window.LutePcSyncColumns === 'function') {
      window.LutePcSyncColumns();
    }
    applyTooltipScale(prefs.tooltipScale);

    initStaticIcons();
    placeDock(true);
    dock.style.display = 'block';
    if (menuSection) menuSection.style.display = 'block';
    if (leftPane) leftPane.classList.add('has-media-sync');

    mountTabsSlotAndButtons();
    var staticTabs = document.getElementById('dicttabsstatic');
    if (staticTabs && window.MutationObserver) {
      var tabsObs = new MutationObserver(function () {
        mountTabsSlotAndButtons();
      });
      tabsObs.observe(staticTabs, { childList: true });
    }

    applyPanelMode(prefs.panelMode);
    applyCustomization();
    applyPodcastMode();
    refreshFsPrefsFromStorage();
    applyFsSubtitleStyle();
    syncSettingsPopoverUI();

    if (pcMiniPlayer) {
      pcMiniPlayer.setAttribute('aria-hidden', isPcPanelsHidden() ? 'false' : 'true');
    }
    syncPcMediaAutohideUI();

    var initialSec = readSavedProgress(info);
    state.initialResumeSec = initialSec;
    updateScrubberUI(initialSec, info.duration_sec || 0, true);

    if (info.media_type === 'youtube') {
      if (window.YT && window.YT.Player) {
        initYTPlayer(info.source_ref, initialSec, false, prefs.speed, state.nativeYtMode);
      } else {
        window.onYouTubeIframeAPIReady = function () {
          initYTPlayer(info.source_ref, initialSec, false, prefs.speed, state.nativeYtMode);
        };
        var tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
    } else if (info.media_type === 'local_video') {
      stage.innerHTML = '';
      var vid = document.createElement('video');
      vid.id = 'media-html5-el';
      vid.controls = false;
      vid.playsInline = true;
      vid.preload = 'metadata';
      vid.src = '/media/stream/' + bookId;
      vid.volume = prefs.volume;
      vid.muted = prefs.muted;
      vid.playbackRate = prefs.speed;
      vid.addEventListener('loadedmetadata', function () {
        state.mediaTimeReady = true;
        vid.playbackRate = prefs.speed;
        vid.volume = prefs.volume;
        vid.muted = prefs.muted;
        if (initialSec > 0) {
          try { vid.currentTime = initialSec; } catch (e) {}
        }
        updateScrubberUI(vid.currentTime || initialSec, getDuration());
      }, { once: true });
      vid.addEventListener('durationchange', function () {
        updateScrubberUI(getCurrentTime(), getDuration());
      });
      vid.addEventListener('timeupdate', syncTick);
      vid.addEventListener('play', function () {
        state.uiPlaying = true;
        updatePlayPauseUI();
        showOverlayBar(true);
        startWordSyncLoop();
      });
      vid.addEventListener('pause', function () {
        state.uiPlaying = false;
        resetSmoothClock();
        stopWordSyncLoop();
        updatePlayPauseUI();
        persistProgress(true);
        showOverlayBar(false);
      });
      vid.addEventListener('ended', function () {
        state.uiPlaying = false;
        resetSmoothClock();
        stopWordSyncLoop();
        updatePlayPauseUI();
        showOverlayBar(false);
        if (state.isFullscreen) {
          var curPg = parseInt(pageNumEl.value || state.loadedPageNum, 10) || 1;
          var totPg = getTotalPages();
          if (curPg >= totPg && state.pageEndPromptShownForPage !== curPg) {
            triggerFullscreenPageEnd(curPg, totPg);
          }
        }
      });
      stage.appendChild(vid);
      state.htmlMedia = vid;
    } else {
      stage.innerHTML = '';
      var aud = document.createElement('audio');
      aud.id = 'media-html5-el';
      aud.controls = false;
      aud.preload = 'metadata';
      aud.src = '/media/stream/' + bookId;
      aud.volume = prefs.volume;
      aud.muted = prefs.muted;
      aud.playbackRate = prefs.speed;
      aud.addEventListener('loadedmetadata', function () {
        state.mediaTimeReady = true;
        aud.playbackRate = prefs.speed;
        aud.volume = prefs.volume;
        aud.muted = prefs.muted;
        if (initialSec > 0) {
          try { aud.currentTime = initialSec; } catch (e) {}
        }
        updateScrubberUI(aud.currentTime || initialSec, getDuration());
      }, { once: true });
      aud.addEventListener('durationchange', function () {
        updateScrubberUI(getCurrentTime(), getDuration());
      });
      aud.addEventListener('timeupdate', syncTick);
      aud.addEventListener('play', function () {
        state.uiPlaying = true;
        updatePlayPauseUI();
        startWordSyncLoop();
      });
      aud.addEventListener('pause', function () {
        state.uiPlaying = false;
        resetSmoothClock();
        stopWordSyncLoop();
        updatePlayPauseUI();
        persistProgress(true);
      });
      aud.addEventListener('ended', function () {
        state.uiPlaying = false;
        resetSmoothClock();
        stopWordSyncLoop();
        updatePlayPauseUI();
      });
      stage.appendChild(aud);
      state.htmlMedia = aud;
    }

    state.mounted = true;
    showOverlayBar(false);
    setTimeout(updateMobileLayoutMetrics, 60);

    if (!state.pollTimer) {
      state.pollTimer = setInterval(syncTick, 200);
    }
  }

  function initYTPlayer(videoId, startSec, autoPlay, playbackRate, useNativeControls) {
    var nativeMode = Boolean(useNativeControls);
    var pVars = {
      controls: nativeMode ? 1 : 0,
      fs: 0,
      rel: 0,
      modestbranding: 1,
      playsinline: 1,
      disablekb: nativeMode ? 0 : 1
    };
    if (typeof startSec === 'number' && startSec >= 1) {
      pVars.start = Math.floor(startSec);
    }
    state.ytPlayer = new window.YT.Player('media-yt-mount', {
      videoId: videoId,
      width: '100%',
      height: '100%',
      playerVars: pVars,
      events: {
        onReady: function (ev) {
          try {
            var ytIframe = ev.target && typeof ev.target.getIframe === 'function' ? ev.target.getIframe() : null;
            if (ytIframe) ytIframe.setAttribute('tabindex', '-1');
          } catch (e) {}
          applyVolumeToPlayer();
          try {
            ev.target.setPlaybackRate(playbackRate || prefs.speed || 1);
          } catch (e) {}
          if (typeof startSec === 'number' && startSec > 0 && autoPlay) {
            state.mediaTimeReady = true;
            ev.target.seekTo(startSec, true);
          }
          if (autoPlay) {
            state.mediaTimeReady = true;
            ev.target.playVideo();
          }
          var ytReadyT = getCurrentTime();
          if (ytReadyT > 0 || !startSec) {
            state.mediaTimeReady = true;
          }
          updateScrubberUI(ytReadyT || startSec || 0, getDuration());
          updatePlayPauseUI();
          updateMobileLayoutMetrics();
        },
        onStateChange: function (ev) {
          if (!ev) return;
          updateScrubberUI(getEffectiveTime(), getDuration());
          if (ev.data === 1) {
            state.mediaTimeReady = true;
            state.pendingPlayUntil = 0;
            state.uiPlaying = true;
            updatePlayPauseUI();
            showOverlayBar(true);
            startWordSyncLoop();
          } else if (ev.data === 3) {
            // BUFFERING: keep optimistic playing UI intact (do not revert button or re-show overlay)
            resetSmoothClock();
            if (state.uiPlaying) {
              state.pendingPlayUntil = Math.max(state.pendingPlayUntil, Date.now() + 1200);
            }
          } else if (ev.data === 2 || ev.data === 0) {
            if (ev.data === 2 && !state.nativeYtMode && state.uiPlaying && Date.now() < state.pendingPlayUntil) {
              return;
            }
            resetSmoothClock();
            stopWordSyncLoop();
            state.pendingPlayUntil = 0;
            state.uiPlaying = false;
            updatePlayPauseUI();
            if (ev.data === 2) persistProgress(true);
            showOverlayBar(false);
            if (ev.data === 0 && state.isFullscreen) {
              var curPg = parseInt(pageNumEl.value || state.loadedPageNum, 10) || 1;
              var totPg = getTotalPages();
              if (curPg >= totPg && state.pageEndPromptShownForPage !== curPg) {
                triggerFullscreenPageEnd(curPg, totPg);
              }
            }
          }
        }
      }
    });
  }

  function wireScrubber(inputEl) {
    if (!inputEl) return;
    var wrapEl = inputEl.closest('.media-scrubber-wrap');
    var isHiddenOverlay = function () {
      return inputEl === overlayScrubber && viewport && viewport.classList.contains('overlay-hidden');
    };
    if (wrapEl) {
      var tooltip = wrapEl.querySelector('.media-scrubber-tooltip');
      if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.className = 'media-scrubber-tooltip';
        tooltip.setAttribute('aria-hidden', 'true');
        tooltip.textContent = '00:00';
        wrapEl.appendChild(tooltip);
      }
      var hideScrubberTooltip = function () {
        tooltip.classList.remove('is-visible');
      };
      wrapEl.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var dur = getDuration();
        if (isHiddenOverlay() || dur <= 0) {
          hideScrubberTooltip();
          return;
        }
        var rect = wrapEl.getBoundingClientRect();
        if (rect.width <= 0) return;
        var ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        tooltip.textContent = formatSec(ratio * dur);
        tooltip.classList.add('is-visible');
        var halfW = (tooltip.offsetWidth || 42) / 2;
        var minLeft = Math.min(rect.width / 2, halfW + 2);
        var maxLeft = Math.max(minLeft, rect.width - halfW - 2);
        tooltip.style.left = Math.max(minLeft, Math.min(maxLeft, ratio * rect.width)) + 'px';
      });
      wrapEl.addEventListener('pointerleave', hideScrubberTooltip);
      wrapEl.addEventListener('pointercancel', hideScrubberTooltip);
    }
    var startDrag = function (e) {
      if (isHiddenOverlay()) {
        if (e && e.stopPropagation) e.stopPropagation();
        return;
      }
      if (e && e.stopPropagation) e.stopPropagation();
      var dur = getDuration();
      if (dur > 0) inputEl.max = String(dur);
      state.scrubberDragging = true;
      if (wrapEl) wrapEl.classList.add('is-dragging');
      showOverlayBar(false);
    };
    inputEl.addEventListener('mousedown', startDrag);
    inputEl.addEventListener('pointerdown', startDrag);
    inputEl.addEventListener('touchstart', startDrag, { passive: true });

    inputEl.addEventListener('input', function () {
      if (isHiddenOverlay() && !state.scrubberDragging) return;
      state.scrubberDragging = true;
      if (wrapEl) wrapEl.classList.add('is-dragging');
      var val = parseFloat(inputEl.value) || 0;
      updateScrubberUI(val, getDuration());
    });

    var commitSeek = function () {
      if (!state.scrubberDragging) return;
      var val = parseFloat(inputEl.value) || 0;
      state.scrubberDragging = false;
      if (wrapEl) wrapEl.classList.remove('is-dragging');
      if (inputEl.blur) inputEl.blur();
      seekTo(val, false, { isManualSeek: true });
      showOverlayBar(true);
      scheduleClosePcMediaAutohideDock(320);
    };

    inputEl.addEventListener('change', commitSeek);
    inputEl.addEventListener('pointerup', commitSeek);
    inputEl.addEventListener('touchend', commitSeek);
  }

  function wireVolume(muteEl, sliderEl) {
    if (muteEl) {
      muteEl.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        prefs.muted = !prefs.muted;
        if (!prefs.muted && prefs.volume <= 0.001) {
          prefs.volume = 0.8;
          writePref('lute_media_volume', prefs.volume.toFixed(2));
        }
        writePref('lute_media_muted', prefs.muted ? '1' : '0');
        applyVolumeToPlayer();
        updateVolumeUI();
        showOverlayBar(true);
      });
    }
    if (sliderEl) {
      sliderEl.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      sliderEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      sliderEl.addEventListener('input', function () {
        var v = Math.max(0, Math.min(1, parseFloat(sliderEl.value) || 0));
        prefs.volume = v;
        prefs.muted = v <= 0.001;
        writePref('lute_media_volume', prefs.volume.toFixed(2));
        writePref('lute_media_muted', prefs.muted ? '1' : '0');
        applyVolumeToPlayer();
        updateVolumeUI();
        showOverlayBar(true);
      });
    }
  }

  function isValidMobDockOrder(arr) {
    if (!Array.isArray(arr) || arr.length !== DEFAULT_MOB_DOCK_ORDER.length) return false;
    var seen = Object.create(null);
    for (var i = 0; i < arr.length; i++) {
      var key = arr[i];
      if (DEFAULT_MOB_DOCK_ORDER.indexOf(key) === -1 || seen[key]) return false;
      seen[key] = true;
    }
    return true;
  }

  function loadMobDockOrder() {
    var raw = readPref(MOB_DOCK_ORDER_KEY, '');
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          var didMigrate = false;
          var migrated = parsed.map(function (k) {
            if (k === 'loop') {
              didMigrate = true;
              return 'spoiler';
            }
            return k;
          });
          if (isValidMobDockOrder(migrated)) {
            if (didMigrate) {
              saveMobDockOrder(migrated);
            }
            return migrated;
          }
        }
      } catch (e) {}
    }
    return DEFAULT_MOB_DOCK_ORDER.slice();
  }

  function saveMobDockOrder(order) {
    if (isValidMobDockOrder(order)) {
      writePref(MOB_DOCK_ORDER_KEY, JSON.stringify(order));
    }
  }

  function readDomMobDockOrder() {
    if (!mobDockRow) return DEFAULT_MOB_DOCK_ORDER.slice();
    var out = [];
    var children = mobDockRow.children;
    for (var i = 0; i < children.length; i++) {
      var k = children[i].getAttribute('data-dock-item');
      if (k) out.push(k);
    }
    return out;
  }

  function applyMobDockOrder(order) {
    if (!mobDockRow) return;
    var targetOrder = isValidMobDockOrder(order) ? order : DEFAULT_MOB_DOCK_ORDER;
    var map = Object.create(null);
    var children = mobDockRow.children;
    for (var i = 0; i < children.length; i++) {
      var k = children[i].getAttribute('data-dock-item');
      if (k) map[k] = children[i];
    }
    for (var j = 0; j < targetOrder.length; j++) {
      var el = map[targetOrder[j]];
      if (el) mobDockRow.appendChild(el);
    }
  }

  function enterMobDockEditMode() {
    if (!mobileDock || state.mobDockEditMode) return;
    state.mobDockEditMode = true;
    state.mobDockSuppressClickUntil = Date.now() + 400;
    if (state.settingsOpen) setSettingsOpen(false);
    if (mobDockAnchor) mobDockAnchor.classList.add('is-editing');
    mobileDock.classList.add('is-editing');
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(14);
      }
    } catch (e) {}
    updateMobileLayoutMetrics();
    scheduleJumpActiveBtnUpdate();
  }

  function exitMobDockEditMode() {
    if (!state.mobDockEditMode) return;
    state.mobDockEditMode = false;
    if (mobDockAnchor) mobDockAnchor.classList.remove('is-editing');
    if (mobileDock) mobileDock.classList.remove('is-editing');
    if (mobDockRow) {
      mobDockRow.classList.remove('is-reordering');
      var btns = mobDockRow.querySelectorAll('[data-dock-item]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].classList.remove('is-dragging');
        btns[i].style.transform = '';
      }
    }
    updateMobileLayoutMetrics();
    scheduleJumpActiveBtnUpdate();
  }

  function wireMobDockReorder() {
    if (!mobDockRow || !mobileDock) return;
    applyMobDockOrder(loadMobDockOrder());

    var holdState = null;
    var dragSession = null;

    var triggerPop = function (el) {
      if (!el) return;
      if (el._popTimer) {
        clearTimeout(el._popTimer);
        el._popTimer = null;
      }
      el.classList.remove('is-popping');
      void el.offsetWidth;
      el.classList.add('is-popping');
      el._popTimer = setTimeout(function () {
        el.classList.remove('is-popping');
        el._popTimer = null;
      }, 230);
    };

    var onWindowMove = function (ev) {
      if (!dragSession || ev.pointerId !== dragSession.pointerId) return;
      ev.preventDefault();
      var ds = dragSession;
      var dx = Math.max(ds.minDx, Math.min(ds.maxDx, ev.clientX - ds.startClientX));
      ds.dragEl.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, -2px, 0) scale(1.10)';

      var liveCenterX = ds.items[ds.dragIdx].centerX + dx;
      var nextTargetIdx = ds.dragIdx;
      if (dx > 0) {
        for (var r = ds.dragIdx + 1; r < ds.items.length; r++) {
          if (liveCenterX > ds.items[r].centerX) nextTargetIdx = r;
          else break;
        }
      } else if (dx < 0) {
        for (var l = ds.dragIdx - 1; l >= 0; l--) {
          if (liveCenterX < ds.items[l].centerX) nextTargetIdx = l;
          else break;
        }
      }

      if (nextTargetIdx !== ds.targetIdx) {
        ds.targetIdx = nextTargetIdx;
        try {
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(8);
          }
        } catch (err) {}
        for (var i = 0; i < ds.items.length; i++) {
          if (i === ds.dragIdx) continue;
          if (ds.dragIdx < ds.targetIdx && i > ds.dragIdx && i <= ds.targetIdx) {
            ds.items[i].el.style.transform = 'translate3d(' + (-ds.dragStep).toFixed(1) + 'px, 0, 0)';
          } else if (ds.dragIdx > ds.targetIdx && i >= ds.targetIdx && i < ds.dragIdx) {
            ds.items[i].el.style.transform = 'translate3d(' + ds.dragStep.toFixed(1) + 'px, 0, 0)';
          } else {
            ds.items[i].el.style.transform = '';
          }
        }
      }
    };

    var onWindowEnd = function (ev) {
      if (!dragSession) return;
      if (ev && ev.type !== 'blur' && ev.pointerId !== dragSession.pointerId) return;
      var ds = dragSession;
      dragSession = null;

      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowEnd);
      window.removeEventListener('pointercancel', onWindowEnd);
      window.removeEventListener('blur', onWindowEnd);

      ds.dragEl.classList.remove('is-dragging');
      mobDockRow.classList.remove('is-reordering');
      for (var i = 0; i < ds.items.length; i++) {
        ds.items[i].el.style.transform = '';
      }

      if (ds.targetIdx !== ds.dragIdx) {
        var keys = ds.items.map(function (it) { return it.key; });
        var moved = keys.splice(ds.dragIdx, 1)[0];
        keys.splice(ds.targetIdx, 0, moved);
        applyMobDockOrder(keys);
        saveMobDockOrder(keys);
      }

      triggerPop(ds.dragEl);
    };

    var startMobDockItemDrag = function (dragEl, pointerId, startClientX) {
      var items = [];
      var children = mobDockRow.children;
      var dragIdx = -1;
      for (var i = 0; i < children.length; i++) {
        var child = children[i];
        var key = child.getAttribute('data-dock-item');
        if (!key) continue;
        var r = child.getBoundingClientRect();
        if (child === dragEl) dragIdx = items.length;
        items.push({
          el: child,
          key: key,
          left: r.left,
          width: r.width,
          centerX: r.left + r.width / 2
        });
      }
      if (dragIdx < 0 || !items.length) return;
      var gap = items.length > 1 ? Math.max(0, items[1].left - (items[0].left + items[0].width)) : 8;
      var dragStep = items[dragIdx].width + gap;
      var minDx = items[0].left - items[dragIdx].left - 12;
      var maxDx = (items[items.length - 1].left + items[items.length - 1].width) - (items[dragIdx].left + items[dragIdx].width) + 12;

      dragEl.classList.add('is-dragging');
      mobDockRow.classList.add('is-reordering');
      dragEl.style.transform = 'translate3d(0px, -2px, 0) scale(1.10)';
      dragSession = {
        items: items,
        dragIdx: dragIdx,
        targetIdx: dragIdx,
        dragEl: dragEl,
        dragStep: dragStep,
        minDx: minDx,
        maxDx: maxDx,
        startClientX: startClientX,
        pointerId: pointerId
      };
      window.addEventListener('pointermove', onWindowMove, { passive: false });
      window.addEventListener('pointerup', onWindowEnd);
      window.addEventListener('pointercancel', onWindowEnd);
      window.addEventListener('blur', onWindowEnd);
    };

    var clearHold = function () {
      if (!holdState) return;
      if (holdState.timer) clearTimeout(holdState.timer);
      window.removeEventListener('pointermove', onHoldMove);
      window.removeEventListener('pointerup', onHoldEnd);
      window.removeEventListener('pointercancel', onHoldEnd);
      holdState = null;
    };

    var onHoldMove = function (ev) {
      if (!holdState || ev.pointerId !== holdState.pointerId) return;
      holdState.curX = ev.clientX;
      if (Math.hypot(ev.clientX - holdState.startX, ev.clientY - holdState.startY) > 10) {
        clearHold();
      }
    };

    var onHoldEnd = function (ev) {
      if (!holdState || ev.pointerId !== holdState.pointerId) return;
      clearHold();
    };

    mobDockRow.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });

    mobDockRow.addEventListener('click', function (e) {
      var item = e.target && e.target.closest ? e.target.closest('[data-dock-item]') : null;
      if (!item) return;
      if (state.mobDockEditMode || Date.now() < state.mobDockSuppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    mobDockRow.addEventListener('pointerdown', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-dock-item]') : null;
      if (!btn || !mobDockRow.contains(btn)) return;

      if (state.mobDockEditMode) {
        e.preventDefault();
        e.stopPropagation();
        startMobDockItemDrag(btn, e.pointerId, e.clientX);
        return;
      }

      clearHold();
      holdState = {
        el: btn,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        curX: e.clientX,
        timer: setTimeout(function () {
          if (!holdState) return;
          var hs = holdState;
          clearHold();
          enterMobDockEditMode();
          startMobDockItemDrag(hs.el, hs.pointerId, hs.curX);
        }, 420)
      };
      window.addEventListener('pointermove', onHoldMove, { passive: true });
      window.addEventListener('pointerup', onHoldEnd);
      window.addEventListener('pointercancel', onHoldEnd);
    });

    if (mobEditCloseBtn) {
      mobEditCloseBtn.addEventListener('pointerdown', function (e) {
        e.stopPropagation();
      });
      mobEditCloseBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        exitMobDockEditMode();
      });
    }

    document.addEventListener('pointerdown', function (e) {
      if (!state.mobDockEditMode) return;
      if (e.target && e.target.closest && e.target.closest('#media-mob-dock-anchor')) return;
      exitMobDockEditMode();
    });
  }

  function wireSubtitleLineEmptySpaceJump() {
    var root = textScroll || document.getElementById('thetext');
    if (!root) return;
    var down = null;
    var EXCLUDE_SEL = 'span.word, .media-ts-pill, a, button, input, select, textarea, #reading-footer, .read-footer, #thetexttitle, #media-sync-dock, #reading-header, #reading_menu, #read_pane_right, #lute-quick-tooltip';

    var findCueParagraphAtPoint = function (targetEl, clientX, clientY, theText) {
      var direct = (targetEl && targetEl.closest) ? targetEl.closest('p[data-media-decorated="1"][data-cue-start]') : null;
      if (!isMobileViewport()) {
        // Desktop (> 980px): strictly limit hit-area to the cue block (<p>) itself (full blue highlight block)
        return (direct && theText.contains(direct)) ? direct : null;
      }

      // Mobile (<= 980px): preserve existing generous tap behavior untouched
      if (direct && theText.contains(direct)) return direct;

      var tRect = theText.getBoundingClientRect();
      if (clientY < tRect.top - 28 || clientY > tRect.bottom + 28) return null;

      var decorated = theText.querySelectorAll('p[data-media-decorated="1"][data-cue-start]');
      var closest = null;
      var closestDist = Infinity;
      for (var i = 0; i < decorated.length; i++) {
        var p = decorated[i];
        var r = p.getBoundingClientRect();
        if (clientY >= r.top && clientY <= r.bottom) {
          return p;
        }
        var dist = clientY < r.top ? (r.top - clientY) : (clientY - r.bottom);
        if (dist <= 42 && dist < closestDist) {
          closestDist = dist;
          closest = p;
        }
      }
      return closest;
    };

    root.addEventListener('pointerdown', function (e) {
      down = null;
      if (!state.mounted || !state.mediaInfo || !state.mediaInfo.has_media || state.isFullscreen) return;
      if (state.mobDockEditMode || state.settingsOpen) return;
      if (document.body.classList.contains('lute-mobile-lookup-open') || document.body.classList.contains('media-mobile-lookup-open')) return;
      if (window.LuteQuickTooltip && typeof window.LuteQuickTooltip.isOpen === 'function' && window.LuteQuickTooltip.isOpen()) return;
      var rm = document.getElementById('reading_menu');
      if (rm && rm.classList.contains('open-menu')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      var theText = document.getElementById('thetext');
      if (!theText || theText.classList.contains('media-flow-paragraphs')) return;
      var tgt = e.target;
      if (!tgt || !tgt.closest || tgt.closest(EXCLUDE_SEL)) return;
      var pEl = findCueParagraphAtPoint(tgt, e.clientX, e.clientY, theText);
      if (!pEl) return;

      down = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        p: pEl
      };
    });

    root.addEventListener('pointerup', function (e) {
      if (!down || e.pointerId !== down.id) return;
      var snap = down;
      down = null;

      if (Math.hypot(e.clientX - snap.x, e.clientY - snap.y) > 16) return;
      if (window.getSelection && window.getSelection().toString().trim()) return;
      if (e.target && e.target.closest && e.target.closest(EXCLUDE_SEL)) return;

      var theText = document.getElementById('thetext');
      if (!theText || !theText.contains(snap.p)) return;
      var paragraphs = theText.querySelectorAll('p');
      var pIdx = -1;
      for (var i = 0; i < paragraphs.length; i++) {
        if (paragraphs[i] === snap.p) {
          pIdx = i;
          break;
        }
      }

      var startAttr = parseFloat(snap.p.getAttribute('data-cue-start'));
      var cue = null;
      for (var j = 0; j < state.cues.length; j++) {
        if (state.cues[j].para_index === pIdx) {
          cue = state.cues[j];
          break;
        }
      }
      if (!cue && !isNaN(startAttr)) {
        for (var k = 0; k < state.cues.length; k++) {
          if (Math.abs(state.cues[k].start_sec - startAttr) < 0.05) {
            cue = state.cues[k];
            break;
          }
        }
      }
      if (!cue) return;

      jumpToCueOnCurrentPage(cue);

      if (snap.p._tapFlashTimer) {
        clearTimeout(snap.p._tapFlashTimer);
        snap.p._tapFlashTimer = null;
      }
      snap.p.classList.remove('media-cue-tap-flash');
      void snap.p.offsetWidth;
      snap.p.classList.add('media-cue-tap-flash');
      snap.p._tapFlashTimer = setTimeout(function () {
        snap.p.classList.remove('media-cue-tap-flash');
        snap.p._tapFlashTimer = null;
      }, 210);
    });

    root.addEventListener('pointercancel', function (e) {
      if (down && e.pointerId === down.id) down = null;
    });
  }

  function wireControls() {
    ensureJumpActiveBtn();
    dock.addEventListener('mousedown', function (e) {
      e.stopPropagation();
    });
    if (clickShield) {
      var activeTouch = null;
      var clickTimer = null;

      clickShield.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'touch') return;
        state.overlayBarHovered = false;
        if (viewport) viewport.classList.add('is-touch-ui');
        activeTouch = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          moved: false
        };
      });

      clickShield.addEventListener('pointermove', function (e) {
        if (!activeTouch || e.pointerId !== activeTouch.id) return;
        if (Math.abs(e.clientX - activeTouch.x) > 12 || Math.abs(e.clientY - activeTouch.y) > 12) {
          activeTouch.moved = true;
        }
      });

      clickShield.addEventListener('pointercancel', function (e) {
        if (activeTouch && e.pointerId === activeTouch.id) {
          activeTouch = null;
        }
      });

      clickShield.addEventListener('pointerup', function (e) {
        if (e.pointerType !== 'touch') return;
        state.lastTouchTs = Date.now();
        var wasMoved = activeTouch && activeTouch.id === e.pointerId && activeTouch.moved;
        activeTouch = null;
        if (wasMoved) return;
        e.preventDefault();
        e.stopPropagation();
        handleTouchShieldTap(e.clientX);
      });

      clickShield.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (Date.now() - state.lastTouchTs < 600) return;
        if (state.settingsOpen) {
          if (clickTimer) {
            clearTimeout(clickTimer);
            clickTimer = null;
          }
          setSettingsOpen(false);
          return;
        }
        if (clickTimer) clearTimeout(clickTimer);
        clickTimer = setTimeout(function () {
          clickTimer = null;
          togglePlayPause(true);
        }, 160);
      });

      clickShield.addEventListener('dblclick', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (Date.now() - state.lastTouchTs < 600) return;
        if (clickTimer) {
          clearTimeout(clickTimer);
          clickTimer = null;
        }
        if (state.settingsOpen) {
          setSettingsOpen(false);
        }
        if (!isAudioOnly()) {
          if (typeof state.fullscreenHandler === 'function') {
            state.fullscreenHandler();
          } else {
            toggleFullscreen();
          }
        }
      });
    }

    if (centerPlayBtn) {
      var stopCenterEvt = function (e) { e.stopPropagation(); };
      centerPlayBtn.addEventListener('mousedown', stopCenterEvt);
      centerPlayBtn.addEventListener('pointerdown', stopCenterEvt);
      centerPlayBtn.addEventListener('pointerup', stopCenterEvt);
      centerPlayBtn.addEventListener('touchstart', stopCenterEvt, { passive: true });
      centerPlayBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (viewport && viewport.classList.contains('overlay-hidden')) return;
        togglePlayPause(false);
        showOverlayBar(true);
      });
    }

    if (viewport) {
      viewport.addEventListener('mousemove', function (e) {
        if (Date.now() - state.lastTouchTs < 600) return;
        if (state.nativeYtMode) return;
        var vw = window.innerWidth || document.documentElement.clientWidth || 0;
        var atFsEdge = Boolean(
          state.isFullscreen &&
          !state.fsLookupOpen &&
          !state.overlayBarHovered &&
          vw > 0 &&
          (e.clientX <= 4 || e.clientX >= vw - 4)
        );
        if (atFsEdge) {
          scheduleQuickMouseHide(120);
          return;
        }
        showOverlayBar(true);
      });
      viewport.addEventListener('mouseleave', function (e) {
        if (Date.now() - state.lastTouchTs < 600) return;
        var rel = e && e.relatedTarget;
        if (rel && rel.closest && rel.closest('#pc-mini-tooltip')) return;
        if (isPcMiniTooltipBlockingOverlay()) return;
        state.overlayBarHovered = false;
        scheduleQuickMouseHide(120);
      });
    }

    if (overlayBar) {
      overlayBar.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'mouse') {
          state.overlayBarHovered = true;
          showOverlayBar(false);
        } else if (e.pointerType === 'touch') {
          state.overlayBarHovered = false;
        }
      });
      overlayBar.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'mouse') {
          state.overlayBarHovered = false;
          showOverlayBar(true);
        }
      });
      overlayBar.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'touch') {
          state.overlayBarHovered = false;
        }
      });
      overlayBar.addEventListener('click', function (e) {
        e.stopPropagation();
        showOverlayBar(true);
      });
    }

    var onPlayClick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      togglePlayPause(false);
    };
    if (playBtn) playBtn.addEventListener('click', onPlayClick);
    if (podPlayBtn) podPlayBtn.addEventListener('click', onPlayClick);
    if (mobPlayBtn) {
      mobPlayBtn.addEventListener('click', function (e) {
        onPlayClick(e);
        triggerMobBtnPop(mobPlayBtn);
      });
    }

    var onSkip = function (dir, isOverlayBtn) {
      return function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isOverlayBtn && isMobileViewport() && state.isFullscreen) {
          if (dir < 0) jumpSmartPrevCue();
          else jumpNextCue();
          triggerMobBtnPop(dir < 0 ? skipBackBtn : skipFwdBtn);
          showOverlayBar(true);
          return;
        }
        var nextSec = getEffectiveTime() + dir * prefs.skipSec;
        seekTo(nextSec, false, { isManualSeek: true });
        showOverlayBar(true);
      };
    };
    if (skipBackBtn) skipBackBtn.addEventListener('click', onSkip(-1, true));
    if (skipFwdBtn) skipFwdBtn.addEventListener('click', onSkip(1, true));
    if (podSkipBackBtn) podSkipBackBtn.addEventListener('click', onSkip(-1, false));
    if (podSkipFwdBtn) podSkipFwdBtn.addEventListener('click', onSkip(1, false));

    wireScrubber(overlayScrubber);
    wireScrubber(podcastScrubber);
    wireScrubber(mobScrubber);
    wireScrubber(pcMpScrubber);
    wireVolume(muteBtn, volSlider);
    wireVolume(podMuteBtn, podVolSlider);

    if (ccBtn) {
      ccBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        prefs.ccEnabled = !prefs.ccEnabled;
        writePref('lute_media_cc_enabled', prefs.ccEnabled ? '1' : '0');
        applyCcState();
        showOverlayBar(true);
      });
    }

    var onLoopClick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      cycleLoopMode();
      showOverlayBar(true);
    };

    if (loopBtn) loopBtn.addEventListener('click', onLoopClick);
    if (podLoopBtn) podLoopBtn.addEventListener('click', onLoopClick);
    if (podPlayBtn) {
      podPlayBtn.addEventListener('click', function (e) {
        triggerMobBtnPop(podPlayBtn);
      });
    }
    if (podPrevCueBtn) {
      podPrevCueBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        jumpSmartPrevCue();
        triggerMobBtnPop(podPrevCueBtn);
      });
    }
    if (podNextCueBtn) {
      podNextCueBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        jumpNextCue();
        triggerMobBtnPop(podNextCueBtn);
      });
    }
    if (podSkipBackBtn) {
      podSkipBackBtn.addEventListener('click', function () {
        triggerMobBtnPop(podSkipBackBtn);
      });
    }
    if (podSkipFwdBtn) {
      podSkipFwdBtn.addEventListener('click', function () {
        triggerMobBtnPop(podSkipFwdBtn);
      });
    }
    if (podSpeedBtn) {
      podSpeedBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var curIdx = ALLOWED_SPEEDS.indexOf(prefs.speed);
        var nextSp = ALLOWED_SPEEDS[(curIdx + 1) % ALLOWED_SPEEDS.length];
        prefs.speed = nextSp;
        writePref('lute_media_speed', String(nextSp));
        applySpeedToPlayer();
        syncSettingsPopoverUI();
        updateSpeedUI();
        triggerMobBtnPop(podSpeedBtn);
      });
    }
    if (pcMpPlayBtn) {
      pcMpPlayBtn.addEventListener('click', function (e) {
        onPlayClick(e);
        triggerMobBtnPop(pcMpPlayBtn);
      });
    }
    if (pcMpPrevCueBtn) {
      pcMpPrevCueBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        jumpSmartPrevCue();
        triggerMobBtnPop(pcMpPrevCueBtn);
      });
    }
    if (pcMpNextCueBtn) {
      pcMpNextCueBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        jumpNextCue();
        triggerMobBtnPop(pcMpNextCueBtn);
      });
    }
    if (pcMpSkipBackBtn) {
      pcMpSkipBackBtn.addEventListener('click', function (e) {
        onSkip(-1, false)(e);
        triggerMobBtnPop(pcMpSkipBackBtn);
      });
    }
    if (pcMpSkipFwdBtn) {
      pcMpSkipFwdBtn.addEventListener('click', function (e) {
        onSkip(1, false)(e);
        triggerMobBtnPop(pcMpSkipFwdBtn);
      });
    }
    if (pcMpSpeedBtn) {
      pcMpSpeedBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var curIdx = ALLOWED_SPEEDS.indexOf(prefs.speed);
        var nextSp = ALLOWED_SPEEDS[(curIdx + 1) % ALLOWED_SPEEDS.length];
        prefs.speed = nextSp;
        writePref('lute_media_speed', String(nextSp));
        applySpeedToPlayer();
        syncSettingsPopoverUI();
        updateSpeedUI();
        triggerMobBtnPop(pcMpSpeedBtn);
      });
    }
    if (pcMpSpoilerBtn) {
      pcMpSpoilerBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        setSubSpoiler(!prefs.subSpoiler, true);
        triggerMobBtnPop(pcMpSpoilerBtn);
      });
    }
    if (pcMiniPlayer) {
      pcMiniPlayer.addEventListener('mousedown', function (e) {
        e.stopPropagation();
      });
      pcMiniPlayer.addEventListener('click', function (e) {
        var ctrl = e.target && e.target.closest ? e.target.closest('button, input[type="range"]') : null;
        if (ctrl && typeof ctrl.blur === 'function') {
          setTimeout(function () { try { ctrl.blur(); } catch (err) {} }, 0);
        }
      }, true);
    }
    if (mobSpoilerBtn) {
      mobSpoilerBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        setSubSpoiler(!prefs.subSpoiler, true);
        triggerMobBtnPop(mobSpoilerBtn);
      });
    }
    if (fsSpoilerBtn) {
      fsSpoilerBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        setSubSpoiler(!prefs.subSpoiler, true);
        triggerMobBtnPop(fsSpoilerBtn);
        showOverlayBar(true);
      });
    }
    if (fsSpeedBtn) {
      fsSpeedBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var curIdx = ALLOWED_SPEEDS.indexOf(prefs.speed);
        var nextSp = ALLOWED_SPEEDS[(curIdx + 1) % ALLOWED_SPEEDS.length];
        prefs.speed = nextSp;
        writePref('lute_media_speed', String(nextSp));
        applySpeedToPlayer();
        syncSettingsPopoverUI();
        updateSpeedUI();
        triggerMobBtnPop(fsSpeedBtn);
        showOverlayBar(true);
      });
    }
    if (popLoopSelect) {
      popLoopSelect.addEventListener('change', function () {
        setLoopMode(popLoopSelect.value);
      });
    }
    if (menuLoopGroup) {
      menuLoopGroup.addEventListener('click', function (e) {
        var pill = e.target && e.target.closest ? e.target.closest('[data-media-loop]') : null;
        if (!pill) return;
        e.preventDefault();
        e.stopPropagation();
        setLoopMode(pill.getAttribute('data-media-loop'));
      });
    }

    if (mobPrevCueBtn) {
      mobPrevCueBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        jumpSmartPrevCue();
        triggerMobBtnPop(mobPrevCueBtn);
      });
    }

    if (mobSpeedBtn) {
      mobSpeedBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var curIdx = ALLOWED_SPEEDS.indexOf(prefs.speed);
        var nextSp = ALLOWED_SPEEDS[(curIdx + 1) % ALLOWED_SPEEDS.length];
        prefs.speed = nextSp;
        writePref('lute_media_speed', String(nextSp));
        applySpeedToPlayer();
        syncSettingsPopoverUI();
        updateSpeedUI();
        triggerMobBtnPop(mobSpeedBtn);
      });
    }

    if (mobPodcastBtn) {
      mobPodcastBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isAudioOnly()) return;
        prefs.podcastMode = !prefs.podcastMode;
        writePref('lute_media_podcast_mode', prefs.podcastMode ? '1' : '0');
        if (state.settingsOpen) setSettingsOpen(false);
        applyPodcastMode();
        if (!prefs.podcastMode) {
          showOverlayBar(true);
        }
        updateScrubberUI(getEffectiveTime(), getDuration(), true);
        triggerMobBtnPop(mobPodcastBtn);
      });
    }

    if (mobMenuBtn) {
      mobMenuBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (state.settingsOpen) setSettingsOpen(false);
        triggerMobBtnPop(mobMenuBtn);
        if (typeof window.toggleMenu === 'function') window.toggleMenu();
      });
    }

    if (podcastBtn) {
      podcastBtn.addEventListener('click', function (e) {
        if (state.isFullscreen) return;
        e.preventDefault();
        e.stopPropagation();
        prefs.podcastMode = true;
        writePref('lute_media_podcast_mode', '1');
        setSettingsOpen(false);
        applyPodcastMode(true);
      });
    }

    if (podShowBtn) {
      podShowBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        triggerMobBtnPop(podShowBtn);
        prefs.podcastMode = false;
        writePref('lute_media_podcast_mode', '0');
        setSettingsOpen(false);
        applyPodcastMode();
        showOverlayBar(true);
      });
    }

    if (podSideBtn) {
      podSideBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        togglePcMiniPos(podSideBtn);
      });
    }

    window.addEventListener('lute:pc-mini-pos-changed', syncPcMiniPosUI);
    wirePcMediaAutohide();

    if (podPosBtn) {
      podPosBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        prefs.podcastPos = prefs.podcastPos === 'bottom' ? 'top' : 'bottom';
        writePref('lute_media_podcast_pos', prefs.podcastPos);
        setSettingsOpen(false);
        applyPodcastMode();
      });
    }

    var onSettingsToggle = function (e) {
      e.preventDefault();
      e.stopPropagation();
      setSettingsOpen(!state.settingsOpen);
    };
    if (settingsBtn) settingsBtn.addEventListener('click', onSettingsToggle);
    if (podSettingsBtn) podSettingsBtn.addEventListener('click', onSettingsToggle);
    if (pcMpSettingsBtn) pcMpSettingsBtn.addEventListener('click', onSettingsToggle);
    if (menuPlayerSettingsBtn) {
      menuPlayerSettingsBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof window.closeMenu === 'function') window.closeMenu();
        setTimeout(function () {
          setSettingsOpen(true);
        }, 30);
      });
    }
    if (mobVideoSettingsBtn) {
      var stopVidGearEvt = function (e) { e.stopPropagation(); };
      mobVideoSettingsBtn.addEventListener('mousedown', stopVidGearEvt);
      mobVideoSettingsBtn.addEventListener('pointerdown', stopVidGearEvt);
      mobVideoSettingsBtn.addEventListener('pointerup', stopVidGearEvt);
      mobVideoSettingsBtn.addEventListener('touchstart', stopVidGearEvt, { passive: true });
      mobVideoSettingsBtn.addEventListener('click', onSettingsToggle);
    }

    if (fsBtn) {
      fsBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof state.fullscreenHandler === 'function') {
          state.fullscreenHandler();
        } else {
          toggleFullscreen();
        }
      });
    }

    wireFsSubtitleInteractions();
    wireFsLookupWindowControls();
    wireMobDockReorder();
    wireSubtitleLineEmptySpaceJump();

    // PC-only controls: Spoiler buttons, Menu switches, Video Height Drag Resize, Focus Recovery
    (function wirePcMediaEnhancements() {
      var pcSpoilerBtn = document.getElementById('media-pc-spoiler-btn');
      var podSpoilerBtn = document.getElementById('media-pod-spoiler-btn');
      var rmPcSpoiler = document.getElementById('rm-pc-spoiler-switch');
      var rmPcPod = document.getElementById('rm-pc-podcast-switch');

      var onSpoilerToggle = function (e) {
        e.preventDefault();
        e.stopPropagation();
        setSubSpoiler(!prefs.subSpoiler, true);
        if (e.currentTarget) triggerMobBtnPop(e.currentTarget);
        if (e.currentTarget && typeof e.currentTarget.blur === 'function') e.currentTarget.blur();
      };
      if (pcSpoilerBtn) pcSpoilerBtn.addEventListener('click', onSpoilerToggle);
      if (podSpoilerBtn) podSpoilerBtn.addEventListener('click', onSpoilerToggle);
      if (rmPcSpoiler) {
        rmPcSpoiler.addEventListener('change', function () {
          setSubSpoiler(Boolean(rmPcSpoiler.checked), true);
        });
      }
      if (rmPcPod) {
        rmPcPod.addEventListener('change', function () {
          if (isAudioOnly()) return;
          prefs.podcastMode = Boolean(rmPcPod.checked);
          writePref('lute_media_podcast_mode', prefs.podcastMode ? '1' : '0');
          applyPodcastMode(true);
        });
      }

      // PC Video Height Drag-Resize Handle (uses external shield, zero iframe pointer-events mutation on mobile)
      var vidResizeHandle = document.getElementById('pc-video-resize-handle');
      if (vidResizeHandle) {
        vidResizeHandle.addEventListener('pointerdown', function (e) {
          if (isMobileViewport() || state.isFullscreen || e.button !== 0) return;
          e.preventDefault();
          e.stopPropagation();
          var startY = e.clientY;
          var mediaEl = viewport || (stage ? (stage.querySelector('iframe, video') || stage) : null);
          var measuredH = mediaEl ? Math.round(mediaEl.getBoundingClientRect().height) : 0;
          var startH = (measuredH >= 80) ? measuredH : (prefs.videoHeight || 240);
          var slotEl = (rightSlot && rightSlot.offsetParent !== null) ? rightSlot : dock;
          var slotW = slotEl ? Math.round(slotEl.getBoundingClientRect().width) : 0;
          var maxH = Math.max(140, Math.min(560, Math.round((window.innerHeight || 800) * 0.58), slotW > 180 ? Math.round(slotW * 9 / 16) : 560));
          var activePid = e.pointerId;
          try {
            if (vidResizeHandle.setPointerCapture) vidResizeHandle.setPointerCapture(activePid);
          } catch (err) {}
          var shield = document.createElement('div');
          shield.className = 'pc-drag-shield';
          shield.style.cursor = 'row-resize';
          document.body.appendChild(shield);
          document.body.classList.add('pc-video-resizing');

          var onMove = function (ev) {
            var nextH = Math.max(140, Math.min(maxH, Math.round(startH + (ev.clientY - startY))));
            prefs.videoHeight = nextH;
            dock.style.setProperty('--media-video-height', nextH + 'px');
            document.documentElement.style.setProperty('--media-video-height', nextH + 'px');
            applyCustomization();
            if (prefs.videoPos === 'left') notifyPagedRelayout(false);
          };
          var onUp = function () {
            window.removeEventListener('pointermove', onMove, true);
            window.removeEventListener('pointerup', onUp, true);
            window.removeEventListener('pointercancel', onUp, true);
            try {
              if (vidResizeHandle.releasePointerCapture) vidResizeHandle.releasePointerCapture(activePid);
            } catch (err) {}
            if (shield.parentNode) shield.parentNode.removeChild(shield);
            document.body.classList.remove('pc-video-resizing');
            if (prefs.videoHeight >= maxH - 2) {
              prefs.videoHeight = 560;
              applyCustomization();
            }
            writePref('lute_media_video_height_169', prefs.videoHeight);
            if (prefs.videoPos === 'left') notifyPagedRelayout(true);
          };
          window.addEventListener('pointermove', onMove, true);
          window.addEventListener('pointerup', onUp, true);
          window.addEventListener('pointercancel', onUp, true);
        });
        vidResizeHandle.addEventListener('dblclick', function (e) {
          if (isMobileViewport() || state.isFullscreen) return;
          e.preventDefault();
          e.stopPropagation();
          prefs.videoHeight = 560;
          writePref('lute_media_video_height_169', 560);
          applyCustomization();
          if (prefs.videoPos === 'left') notifyPagedRelayout(true);
        });
      }

      // Auto-blur PC player controls after mouse click so keyboard hotkeys keep working
      if (dock) {
        dock.addEventListener('click', function (e) {
          if (isMobileViewport()) return;
          var ctrl = e.target && e.target.closest ? e.target.closest('button, input[type="range"]') : null;
          if (ctrl && typeof ctrl.blur === 'function') {
            setTimeout(function () { try { ctrl.blur(); } catch (err) {} }, 0);
          }
        }, true);
        dock.addEventListener('change', function (e) {
          if (isMobileViewport()) return;
          var sel = e.target && e.target.closest ? e.target.closest('select, input[type="range"], input[type="checkbox"]') : null;
          if (sel && typeof sel.blur === 'function') {
            setTimeout(function () { try { sel.blur(); } catch (err) {} }, 0);
          }
        }, true);
      }

      // Defeat YouTube iframe focus stealing on PC
      var reclaimFocusFromYt = function () {
        if (isMobileViewport() || !state.mounted) return;
        var ae = document.activeElement;
        if (ae && ae.tagName === 'IFRAME' && dock && dock.contains(ae)) {
          try { window.focus(); } catch (e) {}
        }
      };
      window.addEventListener('blur', function () {
        if (isMobileViewport() || !state.mounted) return;
        setTimeout(function () {
          var ae = document.activeElement;
          if (ae && ae.tagName === 'IFRAME' && dock && dock.contains(ae) && !state.nativeYtMode) {
            try { window.focus(); } catch (e) {}
          }
        }, 40);
      });
      var txtScrollEl = document.getElementById('media-text-scroll');
      if (txtScrollEl) {
        txtScrollEl.addEventListener('pointerenter', reclaimFocusFromYt, { passive: true });
      }
      window.addEventListener('scroll', function () {
        if (!isMobileViewport() && state.mounted) scheduleJumpActiveBtnUpdate();
      }, { passive: true });
      window.addEventListener('resize', function () {
        if (!isMobileViewport() && state.mounted) {
          positionJumpActiveBtn();
          if (state.settingsOpen) updateSettingsPopoverBounds();
        }
      }, { passive: true });
    })();

    // Window-mode 2-step Spoiler / Blur shield (zero reveal on scroll, 1st tap reveals only)
    function wireWindowSpoilerShield() {
      var theTextSpoilerEl = document.getElementById('thetext');
      if (!theTextSpoilerEl) return;

      var TAP_MAX_MOVE_PX = 10;
      var spoilerTap = null;
      var suppressUntil = 0;

      var isWindowSpoilerActive = function () {
        return Boolean(
          isMobileViewport() &&
          prefs.subSpoiler &&
          document.body.classList.contains('lute-sub-spoiler-active') &&
          !state.isFullscreen
        );
      };

      var findUnrevealedParagraph = function (target) {
        if (!target || !target.closest) return null;
        if (target.closest('.media-ts-pill, button, a, input, select, textarea')) return null;
        var p = target.closest('p');
        if (!p || !theTextSpoilerEl.contains(p)) return null;
        if (p.classList.contains('is-spoiler-revealed')) return null;
        return p;
      };

      var markScrolled = function () {
        if (spoilerTap) {
          spoilerTap.scrolled = true;
          spoilerTap.moved = true;
        }
      };

      if (textScroll) {
        textScroll.addEventListener('scroll', markScrolled, { passive: true });
      }
      window.addEventListener('scroll', markScrolled, { passive: true });

      var findTouchById = function (touchList, id) {
        if (!touchList) return null;
        for (var i = 0; i < touchList.length; i++) {
          if (touchList[i].identifier === id) return touchList[i];
        }
        return null;
      };

      theTextSpoilerEl.addEventListener('touchstart', function (e) {
        if (!isWindowSpoilerActive()) {
          spoilerTap = null;
          suppressUntil = 0;
          return;
        }
        if (!e.touches || e.touches.length !== 1) {
          spoilerTap = null;
          return;
        }
        var p = findUnrevealedParagraph(e.target);
        if (!p) {
          spoilerTap = null;
          suppressUntil = 0;
          return;
        }
        var t = e.touches[0];
        spoilerTap = {
          mode: 'touch',
          id: t.identifier,
          startX: t.clientX,
          startY: t.clientY,
          p: p,
          moved: false,
          scrolled: false
        };
        e.stopPropagation();
        e.stopImmediatePropagation();
      }, { capture: true, passive: true });

      window.addEventListener('touchmove', function (e) {
        if (!spoilerTap || spoilerTap.mode !== 'touch') return;
        var t = findTouchById(e.touches, spoilerTap.id);
        if (!t) return;
        if (Math.hypot(t.clientX - spoilerTap.startX, t.clientY - spoilerTap.startY) > TAP_MAX_MOVE_PX) {
          spoilerTap.moved = true;
        }
      }, { capture: true, passive: true });

      theTextSpoilerEl.addEventListener('touchend', function (e) {
        if (!spoilerTap || spoilerTap.mode !== 'touch') return;
        var t = findTouchById(e.changedTouches, spoilerTap.id);
        if (!t) return;
        var dist = Math.hypot(t.clientX - spoilerTap.startX, t.clientY - spoilerTap.startY);
        var snap = spoilerTap;
        spoilerTap = null;
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (!snap.moved && !snap.scrolled && dist <= TAP_MAX_MOVE_PX && snap.p && snap.p.isConnected) {
          if (e.cancelable) e.preventDefault();
          suppressUntil = Date.now() + 450;
          snap.p.classList.add('is-spoiler-revealed');
        }
      }, { capture: true, passive: false });

      window.addEventListener('touchcancel', function () {
        if (spoilerTap && spoilerTap.mode === 'touch') {
          spoilerTap = null;
        }
      }, { capture: true, passive: true });

      theTextSpoilerEl.addEventListener('pointerdown', function (e) {
        if (!isWindowSpoilerActive()) return;
        var p = findUnrevealedParagraph(e.target);
        if (!p) {
          if (e.pointerType !== 'touch') {
            suppressUntil = 0;
          }
          return;
        }
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (e.pointerType !== 'touch') {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          spoilerTap = {
            mode: 'pointer',
            id: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            p: p,
            moved: false,
            scrolled: false
          };
        }
      }, { capture: true, passive: true });

      window.addEventListener('pointermove', function (e) {
        if (!spoilerTap || spoilerTap.mode !== 'pointer' || e.pointerId !== spoilerTap.id) return;
        if (Math.hypot(e.clientX - spoilerTap.startX, e.clientY - spoilerTap.startY) > TAP_MAX_MOVE_PX) {
          spoilerTap.moved = true;
        }
      }, { capture: true, passive: true });

      theTextSpoilerEl.addEventListener('pointerup', function (e) {
        if (Date.now() < suppressUntil) {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          return;
        }
        if (spoilerTap && spoilerTap.mode === 'pointer' && e.pointerId === spoilerTap.id) {
          var dist = Math.hypot(e.clientX - spoilerTap.startX, e.clientY - spoilerTap.startY);
          var snap = spoilerTap;
          spoilerTap = null;
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (!snap.moved && !snap.scrolled && dist <= TAP_MAX_MOVE_PX && snap.p && snap.p.isConnected) {
            if (e.cancelable) e.preventDefault();
            suppressUntil = Date.now() + 450;
            snap.p.classList.add('is-spoiler-revealed');
          }
          return;
        }
        if (isWindowSpoilerActive() && findUnrevealedParagraph(e.target)) {
          if (e.pointerType !== 'touch' && e.cancelable) e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
      }, { capture: true, passive: false });

      window.addEventListener('pointercancel', function (e) {
        if (spoilerTap && spoilerTap.mode === 'pointer' && e.pointerId === spoilerTap.id) {
          spoilerTap = null;
        }
      }, { capture: true, passive: true });

      var blockBubbleMouseClick = function (e) {
        if (Date.now() < suppressUntil) {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          return;
        }
        if (isWindowSpoilerActive() && findUnrevealedParagraph(e.target)) {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
      };
      theTextSpoilerEl.addEventListener('mousedown', blockBubbleMouseClick, { capture: true, passive: false });
      theTextSpoilerEl.addEventListener('mouseup', blockBubbleMouseClick, { capture: true, passive: false });
      theTextSpoilerEl.addEventListener('click', blockBubbleMouseClick, { capture: true, passive: false });
    }
    wireWindowSpoilerShield();

    // Collapsible topbar scroll detection
    if (textScroll) {
      state.topbarLastScrollTop = textScroll.scrollTop || 0;
      textScroll.addEventListener('scroll', function () {
        if (!hasVisibleMobileVideo() || getMobileTopbarMode() !== 'collapsible') return;
        if (Date.now() <= state.programmaticScrollUntil) {
          state.topbarLastScrollTop = textScroll.scrollTop || 0;
          return;
        }
        var st = textScroll.scrollTop || 0;
        var dy = st - state.topbarLastScrollTop;
        state.topbarLastScrollTop = st;
        if (st <= 4) {
          state.topbarScrollAccum = 0;
          setTopbarCollapsed(false);
        } else if (dy > 0) {
          state.topbarScrollAccum = state.topbarScrollAccum > 0 ? state.topbarScrollAccum + dy : dy;
          if (state.topbarScrollAccum > 16) {
            setTopbarCollapsed(true);
          }
        } else if (dy < 0) {
          state.topbarScrollAccum = state.topbarScrollAccum < 0 ? state.topbarScrollAccum + dy : dy;
          if (state.topbarScrollAccum < -8) {
            setTopbarCollapsed(false);
          }
        }
      }, { passive: true });
    }

    window.addEventListener('lute-mobile-topbar-mode-changed', function () {
      state.topbarScrollAccum = 0;
      if (textScroll) state.topbarLastScrollTop = textScroll.scrollTop || 0;
      syncMobileTopbarState();
      updateMobileLayoutMetrics();
    });

    var videoWidthRafId = null;
    window.addEventListener('lute-mobile-video-width-changed', function () {
      if (typeof window.requestAnimationFrame === 'function') {
        if (videoWidthRafId !== null) return;
        videoWidthRafId = window.requestAnimationFrame(function () {
          videoWidthRafId = null;
          syncMobileTopbarState();
          updateMobileLayoutMetrics();
        });
      } else {
        syncMobileTopbarState();
        updateMobileLayoutMetrics();
      }
    });

    if (fsPagePrompt) {
      fsPagePrompt.addEventListener('click', function (e) {
        e.stopPropagation();
      });
    }

    if (fsPromptClose) {
      fsPromptClose.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var curPg = parseInt(pageNumEl.value || state.loadedPageNum, 10) || 1;
        state.pageEndDismissedForPage = curPg;
        hideFsPagePrompt();
      });
    }

    if (fsPromptKnownBtn) {
      fsPromptKnownBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var isLast = fsPagePrompt && fsPagePrompt.getAttribute('data-is-last') === '1';
        executeFsPageAction(true, isLast ? 0 : 1, !isLast);
      });
    }

    if (fsPromptReadBtn) {
      fsPromptReadBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var isLast = fsPagePrompt && fsPagePrompt.getAttribute('data-is-last') === '1';
        executeFsPageAction(false, isLast ? 0 : 1, !isLast);
      });
    }

    if (fsPromptHint) {
      fsPromptHint.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof setSettingsView === 'function') setSettingsView('main');
        setSettingsOpen(true);
      });
    }

    var onFullscreenChange = function () {
      var fsEl = getNativeFsEl();
      if (fsEl) {
        state.fsNativeActive = true;
        if (state.isFullscreen) {
          lockLandscapeOrientation();
        } else if (fsEl === document.documentElement) {
          state.isFullscreen = true;
          document.body.classList.add('media-fullscreen-active');
          updateFullscreenBtnUI();
          syncOverlayBarModeUI();
          syncMobileTopbarState();
          refreshFsPrefsFromStorage();
          applyFsSubtitleStyle();
          syncSettingsPopoverUI();
          renderFsSubtitle();
          scheduleJumpActiveBtnUpdate();
          lockLandscapeOrientation();
        }
      } else if (state.fsNativeActive || state.isFullscreen || document.body.classList.contains('media-fullscreen-active')) {
        exitFullscreen(true);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    document.addEventListener('mozfullscreenchange', onFullscreenChange);
    document.addEventListener('MSFullscreenChange', onFullscreenChange);

    // Desktop PC Media Hotkeys (windowed + fullscreen, capture phase)
    window.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      var aiModal = document.getElementById('ai-global-settings-modal');
      if (aiModal && aiModal.classList.contains('open')) return;
      if (window.LutePcTermCard && typeof window.LutePcTermCard.isAnyModalOpen === 'function' && window.LutePcTermCard.isAnyModalOpen()) return;

      var tgtEl = e.target || document.activeElement;
      var tgtTag = tgtEl && tgtEl.tagName ? tgtEl.tagName.toUpperCase() : '';
      var tgtEditable = Boolean(
        tgtEl && (
          tgtTag === 'TEXTAREA' ||
          tgtTag === 'SELECT' ||
          tgtEl.isContentEditable ||
          (tgtTag === 'INPUT' && ['range', 'checkbox', 'radio', 'button'].indexOf((tgtEl.type || '').toLowerCase()) === -1)
        )
      );

      // PC Video books: KeyF toggles Fullscreen cleanly instead of triggering Focus mode
      if (e.code === 'KeyF' && state.mounted && !isMobileViewport() && !isAudioOnly() && !state.fsLookupOpen && !tgtEditable) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (typeof state.fullscreenHandler === 'function') {
          state.fullscreenHandler();
        } else {
          toggleFullscreen();
        }
        return;
      }

      // Windowed PC Media Sync hotkeys (> 980px, non-fullscreen, respects user-bound LUTE_USER_HOTKEYS)
      if (!state.isFullscreen && state.mounted && !isMobileViewport() && !tgtEditable) {
        var userHk = (typeof window.get_hotkey_name === 'function') ? window.get_hotkey_name(e) : null;
        if (e.code === 'Space' || (!userHk && e.code === 'KeyK')) {
          e.preventDefault();
          e.stopImmediatePropagation();
          togglePlayPause(true);
          return;
        }
        if (!userHk && e.code === 'KeyJ') {
          e.preventDefault();
          e.stopImmediatePropagation();
          seekTo(getEffectiveTime() - prefs.skipSec, false, { isManualSeek: true });
          return;
        }
        if (!userHk && e.code === 'KeyL') {
          e.preventDefault();
          e.stopImmediatePropagation();
          seekTo(getEffectiveTime() + prefs.skipSec, false, { isManualSeek: true });
          return;
        }
        if (!userHk && (e.code === 'BracketLeft' || e.code === 'Comma')) {
          e.preventDefault();
          e.stopImmediatePropagation();
          jumpSmartPrevCue();
          return;
        }
        if (!userHk && (e.code === 'BracketRight' || e.code === 'Period')) {
          e.preventDefault();
          e.stopImmediatePropagation();
          jumpNextCue();
          return;
        }
        if (!userHk && e.code === 'KeyR') {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (e.shiftKey) {
            cycleLoopMode();
          } else {
            var curIdx = state.activeIdx >= 0 ? state.activeIdx : findCueIndexOnCurrentPage(getEffectiveTime());
            if (curIdx >= 0 && state.cues && state.cues[curIdx]) {
              seekTo(state.cues[curIdx].start, false, { isManualSeek: true });
            } else {
              jumpSmartPrevCue();
            }
          }
          return;
        }
        if (!userHk && e.code === 'KeyS') {
          e.preventDefault();
          e.stopImmediatePropagation();
          setSubSpoiler(!prefs.subSpoiler, true);
          return;
        }
        if (!userHk && e.code === 'KeyV' && !isAudioOnly()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          prefs.podcastMode = !prefs.podcastMode;
          writePref('lute_media_podcast_mode', prefs.podcastMode ? '1' : '0');
          applyPodcastMode(true);
          return;
        }
        if (!userHk && e.code === 'KeyP') {
          e.preventDefault();
          e.stopImmediatePropagation();
          prefs.autoPause = !prefs.autoPause;
          writePref('lute_media_autopause', prefs.autoPause ? '1' : '0');
          state.lastAutoPausedCueKey = null;
          syncSettingsPopoverUI();
          return;
        }
        return;
      }

      if (!state.isFullscreen) return;

      if (state.fsLookupOpen) {
        if (e.code === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (typeof state.fsLookupCloseHandler === 'function') {
            state.fsLookupCloseHandler();
          } else {
            closeFsLookup();
          }
        }
        return;
      }

      if (tgtEditable) return;

      var code = e.code;
      if (code === 'Space' || code === 'KeyK') {
        e.preventDefault();
        e.stopImmediatePropagation();
        togglePlayPause(true);
        return;
      }
      if (code === 'ArrowLeft' || code === 'KeyJ') {
        e.preventDefault();
        e.stopImmediatePropagation();
        seekTo(getEffectiveTime() - prefs.skipSec, false, { isManualSeek: true });
        showOverlayBar(true);
        return;
      }
      if (code === 'ArrowRight') {
        e.preventDefault();
        e.stopImmediatePropagation();
        seekTo(getEffectiveTime() + prefs.skipSec, false, { isManualSeek: true });
        showOverlayBar(true);
        return;
      }
      if (code === 'BracketLeft' || code === 'Comma') {
        e.preventDefault();
        e.stopImmediatePropagation();
        jumpSmartPrevCue();
        showOverlayBar(true);
        return;
      }
      if (code === 'BracketRight' || code === 'Period') {
        e.preventDefault();
        e.stopImmediatePropagation();
        jumpNextCue();
        showOverlayBar(true);
        return;
      }
      if (code === 'KeyS') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setSubSpoiler(!prefs.subSpoiler, true);
        showOverlayBar(true);
        return;
      }
      if (code === 'KeyR') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.shiftKey) cycleLoopMode();
        else {
          var fsIdx = state.activeIdx >= 0 ? state.activeIdx : findCueIndexOnCurrentPage(getEffectiveTime());
          if (fsIdx >= 0 && state.cues && state.cues[fsIdx]) {
            seekTo(state.cues[fsIdx].start, false, { isManualSeek: true });
          }
        }
        showOverlayBar(true);
        return;
      }
      if (code === 'ArrowUp') {
        e.preventDefault();
        e.stopImmediatePropagation();
        adjustVolume(0.05);
        showOverlayBar(true);
        return;
      }
      if (code === 'ArrowDown') {
        e.preventDefault();
        e.stopImmediatePropagation();
        adjustVolume(-0.05);
        showOverlayBar(true);
        return;
      }
      if (code === 'KeyL') {
        e.preventDefault();
        e.stopImmediatePropagation();
        cycleLoopMode();
        showOverlayBar(true);
        return;
      }
      if (code === 'KeyP') {
        e.preventDefault();
        e.stopImmediatePropagation();
        prefs.autoPause = !prefs.autoPause;
        writePref('lute_media_autopause', prefs.autoPause ? '1' : '0');
        state.lastAutoPausedCueKey = null;
        syncSettingsPopoverUI();
        showOverlayBar(true);
        return;
      }
      if (code === 'KeyC') {
        e.preventDefault();
        e.stopImmediatePropagation();
        prefs.ccEnabled = !prefs.ccEnabled;
        writePref('lute_media_cc_enabled', prefs.ccEnabled ? '1' : '0');
        applyCcState();
        showOverlayBar(true);
        return;
      }
      if (code === 'Escape') {
        if (window.LutePcTermCard && window.LutePcTermCard.isActive() && (window.LutePcTermCard.isTooltipOpen() || window.LutePcTermCard.isInspectorOpen())) {
          return;
        }
        if (window.LuteQuickTooltip && window.LuteQuickTooltip.isOpen && window.LuteQuickTooltip.isOpen()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          window.LuteQuickTooltip.hide({ resume: true });
          return;
        }
        if (state.fsLookupOpen) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (typeof state.fsLookupCloseHandler === 'function') {
            state.fsLookupCloseHandler();
          }
          return;
        }
        if (state.settingsOpen) {
          e.preventDefault();
          e.stopImmediatePropagation();
          setSettingsOpen(false);
          return;
        }
        e.preventDefault();
        e.stopImmediatePropagation();
        exitFullscreen();
      }
    }, true);

    if (exitNativeYtBtn) {
      exitNativeYtBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        setNativeYtMode(false);
      });
    }

    if (exitFsNativeBtn) {
      exitFsNativeBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        exitFullscreen(false);
      });
    }

    if (settingsPopover) {
      settingsPopover.addEventListener('click', function (e) {
        e.stopPropagation();
      });
      settingsPopover.addEventListener('mousedown', function (e) {
        e.stopPropagation();
      });
      settingsPopover.addEventListener('wheel', function (e) {
        e.stopPropagation();
      }, { passive: true });
      settingsPopover.addEventListener('touchstart', function (e) {
        e.stopPropagation();
      }, { passive: true });
      settingsPopover.addEventListener('touchmove', function (e) {
        e.stopPropagation();
      }, { passive: true });
    }

    if (popSpeedSelect) {
      popSpeedSelect.addEventListener('change', function () {
        var sp = parseFloat(popSpeedSelect.value);
        if (ALLOWED_SPEEDS.indexOf(sp) !== -1) {
          prefs.speed = sp;
          writePref('lute_media_speed', String(sp));
          applySpeedToPlayer();
          updateSpeedUI();
        }
      });
    }

    if (popSkipModeSelect) {
      popSkipModeSelect.addEventListener('change', function () {
        prefs.skipMode = popSkipModeSelect.value === 'seconds' ? 'seconds' : 'sentence';
        writePref('lute_media_skip_mode', prefs.skipMode);
        syncSettingsPopoverUI();
      });
    }

    if (popSkipSelect) {
      popSkipSelect.addEventListener('change', function () {
        var sk = parseInt(popSkipSelect.value, 10);
        if (ALLOWED_SKIPS.indexOf(sk) !== -1) {
          prefs.skipSec = sk;
          writePref('lute_media_skip_sec', String(sk));
          updateSkipUI();
        }
      });
    }

    if (popHideDelaySelect) {
      popHideDelaySelect.addEventListener('change', function () {
        var ms = parseInt(popHideDelaySelect.value, 10);
        if (ALLOWED_HIDE_DELAYS.indexOf(ms) !== -1) {
          prefs.overlayHideMs = ms;
          writePref('lute_media_overlay_hide_ms', String(ms));
        }
      });
    }

    if (menuScrollPauseSelect) {
      menuScrollPauseSelect.addEventListener('change', function () {
        var ms = parseInt(menuScrollPauseSelect.value, 10);
        if (ALLOWED_SCROLL_PAUSES.indexOf(ms) !== -1) {
          prefs.autoScrollPauseMs = ms;
          writePref('lute_media_autoscroll_pause_ms', String(ms));
        }
      });
    }

    if (menuAutoScrollSwitch) {
      menuAutoScrollSwitch.addEventListener('change', function () {
        prefs.autoScroll = Boolean(menuAutoScrollSwitch.checked);
        writePref('lute_media_autoscroll', prefs.autoScroll ? '1' : '0');
        state.manualScrollPauseUntil = 0;
        applyCustomization();
        scheduleJumpActiveBtnUpdate();
      });
    }

    if (popFsPageModeSelect) {
      popFsPageModeSelect.addEventListener('change', function () {
        var pm = popFsPageModeSelect.value;
        if (ALLOWED_FS_PAGE_MODES.indexOf(pm) !== -1) {
          prefs.fsPageMode = pm;
          writePref('lute_media_fs_page_mode', pm);
        }
      });
    }

    if (popOpenSubtitlesBtn) {
      popOpenSubtitlesBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        setSettingsView('subtitles');
      });
    }

    if (popBackMainBtn) {
      popBackMainBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        setSettingsView('main');
      });
    }

    if (popFsSize) {
      var onFsSizeChange = function () {
        var sz = Math.max(16, Math.min(44, parseInt(popFsSize.value, 10) || defaultFsSubSize));
        prefs.fsSubSize = sz;
        writePref('lute_media_fs_sub_size', String(sz));
        applyFsSubtitleStyle();
        updateRangeFill(popFsSize);
        if (popFsSizeVal) popFsSizeVal.textContent = sz + 'px';
        updateSubtitlesSummaryUI();
        if (state.isFullscreen) renderFsSubtitle();
      };
      popFsSize.addEventListener('input', onFsSizeChange);
      popFsSize.addEventListener('change', onFsSizeChange);
    }

    if (popFsPos) {
      var onFsPosChange = function () {
        var pos = Math.max(6, Math.min(45, parseInt(popFsPos.value, 10) || 12));
        prefs.fsSubPos = pos;
        writePref('lute_media_fs_sub_pos', String(pos));
        applyFsSubtitleStyle();
        updateRangeFill(popFsPos);
        if (popFsPosVal) popFsPosVal.textContent = pos + '%';
        updateSubtitlesSummaryUI();
      };
      popFsPos.addEventListener('input', onFsPosChange);
      popFsPos.addEventListener('change', onFsPosChange);
    }

    if (popFsHideColors) {
      popFsHideColors.addEventListener('change', function () {
        prefs.fsHideColors = Boolean(popFsHideColors.checked);
        writePref('lute_media_fs_hide_colors', prefs.fsHideColors ? '1' : '0');
        applyFsSubtitleStyle();
      });
    }

    if (popAutopause) {
      popAutopause.addEventListener('change', function () {
        prefs.autoPause = Boolean(popAutopause.checked);
        writePref('lute_media_autopause', prefs.autoPause ? '1' : '0');
        state.lastAutoPausedCueKey = null;
      });
    }

    if (popHighlightSelect) {
      popHighlightSelect.addEventListener('change', function () {
        var val = popHighlightSelect.value;
        if (ALLOWED_HIGHLIGHT_MODES.indexOf(val) === -1) return;
        if (!state.hasWordTimings && val !== 'line') {
          syncHighlightControlsUI();
          return;
        }
        prefs.highlightMode = val;
        writePref('lute_media_highlight_mode', val);
        applyCustomization();
      });
    }

    if (popWordStyleSelect) {
      popWordStyleSelect.addEventListener('change', function () {
        var val = popWordStyleSelect.value;
        if (ALLOWED_WORD_STYLES.indexOf(val) === -1) return;
        if (!state.hasWordTimings || getEffectiveHighlightMode() === 'line') {
          syncHighlightControlsUI();
          return;
        }
        prefs.wordHighlightStyle = val;
        writePref('lute_media_word_hl_style', val);
        applyCustomization();
      });
    }

    if (popWordColorGroup) {
      popWordColorGroup.addEventListener('click', function (e) {
        var swBtn = e.target.closest('[data-media-pref="wordHighlightColor"]');
        if (!swBtn || swBtn.disabled) return;
        var val = swBtn.value;
        if (ALLOWED_WORD_COLORS.indexOf(val) === -1) return;
        if (!state.hasWordTimings || getEffectiveHighlightMode() === 'line') return;
        prefs.wordHighlightColor = val;
        writePref('lute_media_word_hl_color', val);
        applyCustomization();
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden || document.visibilityState === 'hidden') {
        stopWordSyncLoop();
        flushMediaProgressKeepalive();
      } else if (isPlaying()) {
        startWordSyncLoop();
      }
    });

    if (popHoverAutopause) {
      popHoverAutopause.addEventListener('change', function () {
        prefs.hoverAutoPause = Boolean(popHoverAutopause.checked);
        writePref('lute_media_hover_autopause', prefs.hoverAutoPause ? '1' : '0');
      });
    }

    if (popTipScale) {
      var onTipScaleChange = function () {
        var val = Math.max(100, Math.min(160, parseInt(popTipScale.value, 10) || 100));
        writePref('lute_quick_tooltip_scale', String(val));
        applyTooltipScale(val);
        if (window.LutePcTermCard && typeof window.LutePcTermCard.applyTooltipScale === 'function') {
          window.LutePcTermCard.applyTooltipScale(val);
        }
      };
      popTipScale.addEventListener('input', onTipScaleChange);
      popTipScale.addEventListener('change', onTipScaleChange);
    }

    if (popNativeYt) {
      popNativeYt.addEventListener('change', function () {
        setNativeYtMode(Boolean(popNativeYt.checked));
      });
    }

    document.addEventListener('click', function (e) {
      if (!state.settingsOpen) return;
      if (e.target && e.target.closest && (
        e.target.closest('#media-settings-popover') ||
        e.target.closest('#media-settings-btn') ||
        e.target.closest('#media-pod-settings-btn') ||
        e.target.closest('#pc-mp-settings-btn') ||
        e.target.closest('#media-mob-video-settings-btn') ||
        e.target.closest('#media-menu-player-settings-btn')
      )) {
        return;
      }
      setSettingsOpen(false);
    });

    window.addEventListener('pagehide', flushMediaProgressKeepalive);
    window.addEventListener('beforeunload', flushMediaProgressKeepalive);

    wireSplitDividerDrag();
    wireManualScrollDetection();

    if (menuSection) {
      menuSection.addEventListener('click', function (e) {
        var posBtn = e.target.closest('[data-media-pos]');
        if (posBtn) {
          prefs.videoPos = posBtn.getAttribute('data-media-pos');
          writePref('lute_media_video_pos', prefs.videoPos);
          applyCustomization();
          placeDock(false);
          notifyPagedRelayout(true);
          return;
        }
        var tsBtn = e.target.closest('[data-media-ts]');
        if (tsBtn) {
          prefs.tsMode = tsBtn.getAttribute('data-media-ts');
          writePref('lute_media_ts_mode', prefs.tsMode);
          applyCustomization();
          notifyPagedRelayout(true);
          return;
        }
        var flowBtn = e.target.closest('[data-media-flow]');
        if (flowBtn) {
          prefs.flowMode = flowBtn.getAttribute('data-media-flow');
          writePref('lute_media_flow_mode', prefs.flowMode);
          applyCustomization();
          notifyPagedRelayout(true);
          return;
        }
        var hlBtn = e.target.closest('[data-media-pref="highlightMode"]');
        if (hlBtn) {
          if (hlBtn.disabled) return;
          var hlVal = hlBtn.value;
          if (ALLOWED_HIGHLIGHT_MODES.indexOf(hlVal) === -1) return;
          if (!state.hasWordTimings && hlVal !== 'line') return;
          prefs.highlightMode = hlVal;
          writePref('lute_media_highlight_mode', hlVal);
          applyCustomization();
          return;
        }
        var wsBtn = e.target.closest('[data-media-pref="wordHighlightStyle"]');
        if (wsBtn) {
          if (wsBtn.disabled) return;
          var wsVal = wsBtn.value;
          if (ALLOWED_WORD_STYLES.indexOf(wsVal) === -1) return;
          if (!state.hasWordTimings || getEffectiveHighlightMode() === 'line') return;
          prefs.wordHighlightStyle = wsVal;
          writePref('lute_media_word_hl_style', wsVal);
          applyCustomization();
          return;
        }
        var wcBtn = e.target.closest('[data-media-pref="wordHighlightColor"]');
        if (wcBtn) {
          if (wcBtn.disabled) return;
          var wcVal = wcBtn.value;
          if (ALLOWED_WORD_COLORS.indexOf(wcVal) === -1) return;
          if (!state.hasWordTimings || getEffectiveHighlightMode() === 'line') return;
          prefs.wordHighlightColor = wcVal;
          writePref('lute_media_word_hl_color', wcVal);
          applyCustomization();
          return;
        }
        var autoBtn = e.target.closest('[data-media-autoscroll]');
        if (autoBtn) {
          prefs.autoScroll = autoBtn.getAttribute('data-media-autoscroll') === '1';
          writePref('lute_media_autoscroll', prefs.autoScroll ? '1' : '0');
          state.manualScrollPauseUntil = 0;
          applyCustomization();
          scheduleJumpActiveBtnUpdate();
          return;
        }
        var widthBtn = e.target.closest('[data-media-width]');
        if (widthBtn) {
          prefs.textWidth = widthBtn.getAttribute('data-media-width');
          writePref('lute_media_text_width', prefs.textWidth);
          applyCustomization();
          notifyPagedRelayout(true);
          return;
        }
        var alignBtn = e.target.closest('[data-media-align]');
        if (alignBtn) {
          var nextAlign = alignBtn.getAttribute('data-media-align');
          if (nextAlign === 'left' || nextAlign === 'center' || nextAlign === 'right' || nextAlign === 'justify') {
            prefs.textAlign = nextAlign;
            writePref('lute_media_text_align', prefs.textAlign);
            applyCustomization();
            notifyPagedRelayout(true);
          }
        }
      });

      var mobMediaAlignGroup = document.getElementById('rm-mob-media-text-align-group');
      if (mobMediaAlignGroup) {
        mobMediaAlignGroup.addEventListener('click', function (e) {
          var alignBtn = e.target && e.target.closest ? e.target.closest('[data-media-align]') : null;
          if (!alignBtn) return;
          var nextAlign = alignBtn.getAttribute('data-media-align');
          if (nextAlign === 'left' || nextAlign === 'center' || nextAlign === 'right' || nextAlign === 'justify') {
            e.preventDefault();
            prefs.textAlign = nextAlign;
            writePref('lute_media_text_align', prefs.textAlign);
            applyCustomization();
          }
        });
      }

      var heightRange = document.getElementById('media-height-range');
      if (heightRange) {
        heightRange.addEventListener('input', function () {
          prefs.videoHeight = Math.max(140, Math.min(560, parseInt(heightRange.value, 10) || 220));
          writePref('lute_media_video_height_169', prefs.videoHeight);
          applyCustomization();
          if (prefs.videoPos === 'left') notifyPagedRelayout(false);
        });
      }

      var gapRange = document.getElementById('media-gap-range');
      if (gapRange) {
        gapRange.addEventListener('input', function () {
          prefs.cueGap = Math.max(2, Math.min(24, parseInt(gapRange.value, 10) || 10));
          writePref('lute_media_cue_gap', prefs.cueGap);
          applyCustomization();
          notifyPagedRelayout(true);
        });
      }

      var offsetRange = document.getElementById('media-offset-range');
      if (offsetRange) {
        offsetRange.addEventListener('input', function () {
          prefs.textOffset = Math.max(0, Math.min(240, parseInt(offsetRange.value, 10) || 0));
          writePref('lute_media_text_offset', prefs.textOffset);
          applyCustomization();
          notifyPagedRelayout(true);
        });
      }
    }

    if (mobileMQ.addEventListener) {
      mobileMQ.addEventListener('change', function () {
        if (state.isFullscreen) return;
        if (!isMobileViewport()) {
          document.body.classList.remove('media-mobile-lookup-open');
        }
        placeDock(false);
        applyPodcastMode();
        applyPanelMode(prefs.panelMode);
        syncOverlayBarModeUI();
        syncMobileTopbarState();
      });
    }
    window.addEventListener('resize', function () {
      if (state.fsNativeActive && !getNativeFsEl()) {
        exitFullscreen(true);
      }
      if (state.isFullscreen && state.fsLookupOpen) {
        applyFsLookupRect(state.fsLookupRect || loadFsLookupRect());
      }
      updateMobileLayoutMetrics();
      scheduleJumpActiveBtnUpdate();
      if (state.settingsOpen) {
        updateSettingsPopoverBounds();
      }
      if (state.isFullscreen) {
        if (window.LuteMobileTermCard && typeof window.LuteMobileTermCard.isOpen === 'function' && window.LuteMobileTermCard.isOpen()) {
          return;
        }
        if (state.fsResizeBalanceTimer) clearTimeout(state.fsResizeBalanceTimer);
        state.fsResizeBalanceTimer = setTimeout(function () {
          state.fsResizeBalanceTimer = null;
          if (state.isFullscreen) renderFsSubtitle();
        }, 80);
      }
    });

    if ((leftSlot || mobileDock) && window.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        if (isMobileViewport()) updateMobileLayoutMetrics();
      });
      if (leftSlot) ro.observe(leftSlot);
      if (mobileDock) ro.observe(mobileDock);
    }

    if (document.body && window.MutationObserver) {
      var prevMenuOpen = document.body.classList.contains('reading-menu-open');
      var lookupObs = new MutationObserver(function () {
        var lookupOpen = document.body.classList.contains('lute-mobile-lookup-open') ||
          document.body.classList.contains('media-mobile-lookup-open');
        var cardOrFsOpen = document.body.classList.contains('lute-mob-card-open') ||
          document.body.classList.contains('media-fs-lookup-open');
        if (lookupOpen) {
          if (state.mobDockEditMode) exitMobDockEditMode();
          if (state.settingsOpen) setSettingsOpen(false);
        }
        if ((lookupOpen || cardOrFsOpen) && prefs.subSpoiler && isMobileViewport()) {
          revealActiveSpoilerCue();
        }
        var menuOpen = document.body.classList.contains('reading-menu-open');
        if (menuOpen !== prevMenuOpen) {
          prevMenuOpen = menuOpen;
          if (menuOpen) {
            stopWordSyncLoop();
          } else if (isPlaying() && state.hasWordTimings && getEffectiveHighlightMode() !== 'line' && !document.hidden) {
            updateActiveWord(getSmoothWordTime());
            startWordSyncLoop();
          }
          syncMobileTopbarState();
        }
        scheduleJumpActiveBtnUpdate();
      });
      lookupObs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      var qtEl = document.getElementById('lute-quick-tooltip');
      if (qtEl) {
        var qtObs = new MutationObserver(function () {
          if (qtEl.classList.contains('is-interactive') && prefs.subSpoiler && isMobileViewport()) {
            revealActiveSpoilerCue();
          }
          scheduleJumpActiveBtnUpdate();
        });
        qtObs.observe(qtEl, { attributes: true, attributeFilter: ['class'] });
      }
    }

    if (typeof LUTE_USER_SETTINGS !== 'undefined' && LUTE_USER_SETTINGS.stop_audio_on_term_form_open) {
      document.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('#thetext span.word')) {
          pauseMedia();
        }
      });
    }
  }

  window.LuteMediaSync = {
    setPanelMode: applyPanelMode,
    updateMobileLayoutMetrics: updateMobileLayoutMetrics,
    pokeTopbar: pokeTopbar,
    decorateForPage: decorateForPage,
    findPageForTime: findPageForTime,
    jumpToPageForTime: jumpToPageForTime,
    enterFullscreen: enterFullscreen,
    exitFullscreen: exitFullscreen,
    toggleFullscreen: toggleFullscreen,
    getFsSubtitleBox: function () { return fsSubBox; },
    renderFsSubtitle: renderFsSubtitle,
    openFsLookup: openFsLookup,
    closeFsLookup: closeFsLookup,
    onFsTermFormOpened: onFsTermFormOpened,
    setTheTextRefreshing: setTheTextRefreshing,
    onTheTextRefreshed: onTheTextRefreshed,
    isPlaying: isPlaying,
    pauseMedia: pauseMedia,
    playMedia: playMedia,
    playFromWordEl: function (wordEl) {
      var cue = null;
      if (wordEl && wordEl.closest) {
        var p = wordEl.closest('p[data-media-decorated="1"][data-cue-start]');
        if (p) {
          var startSec = parseFloat(p.getAttribute('data-cue-start'));
          if (!isNaN(startSec)) {
            for (var i = 0; i < state.cues.length; i++) {
              if (Math.abs(state.cues[i].start_sec - startSec) < 0.05) {
                cue = state.cues[i];
                break;
              }
            }
            if (!cue) {
              seekTo(startSec, true, { isManualSeek: true });
              return true;
            }
          }
        }
      }
      if (!cue) cue = findCurrentCueObj();
      if (cue) {
        jumpToCueOnCurrentPage(cue);
        return true;
      }
      playMedia();
      return false;
    },
    markTouchTs: function () { state.lastTouchTs = Date.now(); },
    setFsLookupState: function (isOpen, closeFn) {
      state.fsLookupOpen = Boolean(isOpen);
      state.fsLookupCloseHandler = typeof closeFn === 'function' ? closeFn : null;
    },
    getState: function () { return state; },
    getPrefs: function () { return prefs; },
    notifyManualNavigation: function () {
      if (prefs.autoScroll) {
        state.manualScrollPauseUntil = Date.now() + prefs.autoScrollPauseMs;
      }
      scheduleJumpActiveBtnUpdate();
    },
    onBeforePageChange: function (prevPage, nextPage, opts) {
      var isMedia = Boolean((opts && opts.source === 'media-sync') || state.mediaInitiatedPageJump);
      state.mediaInitiatedPageJump = false;
      if (!isMedia && state.mediaInfo && state.mediaInfo.has_media && !state.isFullscreen) {
        var audioPage = findPageForTime(getEffectiveTime());
        if (audioPage && nextPage !== audioPage) {
          state.manualPageBrowse = true;
          state.pendingJumpSec = null;
          state.scrollToCueAfterPageLoad = false;
          state.pendingPagedRevealParaIdx = -1;
        } else if (audioPage && nextPage === audioPage) {
          state.manualPageBrowse = false;
          if (prefs.autoScroll) {
            state.manualScrollPauseUntil = Date.now() + prefs.autoScrollPauseMs;
          }
        }
        scheduleJumpActiveBtnUpdate();
      }
    },
    onPagedPageReady: function () {
      var idx = state.pendingPagedRevealParaIdx;
      state.pendingPagedRevealParaIdx = -1;
      if (idx >= 0 && window.LutePagedReader && typeof window.LutePagedReader.revealElement === 'function') {
        var theTextEl = document.getElementById('thetext');
        var paras = theTextEl ? theTextEl.querySelectorAll('p') : [];
        if (paras[idx]) {
          window.LutePagedReader.revealElement(paras[idx], { immediate: true, source: 'auto' });
        }
      }
      scheduleJumpActiveBtnUpdate();
    },
    setFullscreenHandler: function (fn) { state.fullscreenHandler = fn; },
    beforePcPanelsHiddenChange: function () {
      if (isMobileViewport() || state.isFullscreen) {
        pendingPcMiniFlipRect = null;
        pendingPcFooterWasVisible = false;
        return;
      }
      pendingPcFooterWasVisible = isPcReadingFooterVisible();
      if (isPcPanelsHidden()) {
        pendingPcMiniFlipRect = isElementVisibleForFlip(pcMiniPlayer);
        if (pendingPcMiniFlipRect && podcastBar && dock.classList.contains('is-podcast')) {
          podcastBar.classList.add('is-pc-flipping');
        }
      } else if (dock.classList.contains('is-podcast')) {
        pendingPcMiniFlipRect = isElementVisibleForFlip(podcastBar);
        if (pendingPcMiniFlipRect && pcMiniPlayer) {
          pcMiniPlayer.classList.add('is-pc-flipping');
        }
      } else {
        pendingPcMiniFlipRect = null;
      }
    },
    onPcPanelsHiddenChanged: function () {
      var fromRect = pendingPcMiniFlipRect;
      var footerWasVisible = pendingPcFooterWasVisible;
      pendingPcMiniFlipRect = null;
      pendingPcFooterWasVisible = false;
      if (state.settingsOpen) setSettingsOpen(false);
      if (pcMiniPlayer) {
        pcMiniPlayer.setAttribute('aria-hidden', isPcPanelsHidden() ? 'false' : 'true');
      }
      syncPcMiniPosUI();
      syncPcMediaAutohideUI();
      syncPodcastBarHeight();
      var destEl = isPcPanelsHidden()
        ? pcMiniPlayer
        : (dock.classList.contains('is-podcast') ? podcastBar : null);
      if (fromRect && destEl) {
        runPcMiniFlip(destEl, fromRect);
      } else {
        if (pcMiniPlayer) pcMiniPlayer.classList.remove('is-pc-flipping');
        if (podcastBar) podcastBar.classList.remove('is-pc-flipping');
        if (!fromRect && isPcPanelsHidden() && !isMobileViewport() && !state.isFullscreen && pcMiniPlayer) {
          runPcPodcastPopIn(pcMiniPlayer);
        }
      }
      if (isPcPanelsHidden() && pcMiniPlayer) {
        ensurePcFooterClearsMiniPlayer(footerWasVisible, pcMiniPlayer);
      }
      updateScrubberUI(getEffectiveTime(), getDuration(), true);
      positionJumpActiveBtn();
      setTimeout(function () {
        syncPodcastBarHeight();
        updateScrubberUI(getEffectiveTime(), getDuration(), true);
        positionJumpActiveBtn();
      }, 220);
    }
  };

  function setupMobileEnhancements() {
    if (mobLoopBtn && !mobSpoilerBtn) {
      mobSpoilerBtn = mobLoopBtn;
      mobSpoilerBtn.id = 'media-mob-spoiler-btn';
      mobSpoilerBtn.setAttribute('data-dock-item', 'spoiler');
      mobSpoilerBtn.setAttribute('data-action', 'spoiler');
      mobSpoilerBtn.classList.remove('media-loop-btn');
      mobSpoilerBtn.classList.add('media-mob-spoiler-btn');
    }

    if (overlayBar && !fsSpeedBtn && !fsSpoilerBtn) {
      var barRight = overlayBar.querySelector('.media-bar-right');
      if (barRight) {
        fsSpeedBtn = document.createElement('button');
        fsSpeedBtn.type = 'button';
        fsSpeedBtn.id = 'media-fs-speed-btn';
        fsSpeedBtn.className = 'media-icon-btn media-fs-speed-btn media-mobile-only';
        fsSpeedBtn.title = 'Cycle playback speed';
        fsSpeedBtn.setAttribute('aria-label', 'Playback speed');
        fsSpeedBtn.textContent = formatSpeedLabel(prefs.speed);
        fsSpeedBtn.hidden = true;

        fsSpoilerBtn = document.createElement('button');
        fsSpoilerBtn.type = 'button';
        fsSpoilerBtn.id = 'media-fs-spoiler-btn';
        fsSpoilerBtn.className = 'media-icon-btn media-fs-spoiler-btn media-mobile-only';
        fsSpoilerBtn.setAttribute('data-action', 'spoiler');
        fsSpoilerBtn.title = 'Blur subtitles (Spoiler)';
        fsSpoilerBtn.setAttribute('aria-label', 'Blur subtitles');
        fsSpoilerBtn.hidden = true;

        if (ccBtn && ccBtn.parentNode === barRight) {
          barRight.insertBefore(fsSpeedBtn, ccBtn);
          barRight.insertBefore(fsSpoilerBtn, ccBtn);
        } else {
          barRight.appendChild(fsSpeedBtn);
          barRight.appendChild(fsSpoilerBtn);
        }
      }
    }

    if (popViewMain && !popLoopSelect) {
      var existingPopLoop = document.getElementById('media-pop-loop');
      if (existingPopLoop) {
        popLoopSelect = existingPopLoop;
      } else {
        var loopRow = document.createElement('div');
        loopRow.id = 'media-pop-loop-row';
        loopRow.className = 'media-pop-row';
        loopRow.innerHTML =
          '<label class="media-pop-row-label" for="media-pop-loop">Loop cue</label>' +
          '<select id="media-pop-loop" class="media-pop-select" autocomplete="off" aria-label="Loop cue">' +
          '<option value="off">Off</option>' +
          '<option value="3x">3×</option>' +
          '<option value="inf">∞</option>' +
          '</select>';
        var autoPauseRow = popAutopause ? popAutopause.closest('.media-pop-row') : null;
        if (autoPauseRow && autoPauseRow.parentNode === popViewMain) {
          popViewMain.insertBefore(loopRow, autoPauseRow.nextSibling);
        } else {
          popViewMain.appendChild(loopRow);
        }
        popLoopSelect = loopRow.querySelector('#media-pop-loop');
      }
    }

    if (viewport && !topbarWakeZone) {
      topbarWakeZone = document.createElement('div');
      topbarWakeZone.id = 'media-topbar-wake-zone';
      topbarWakeZone.className = 'media-topbar-wake-zone';
      topbarWakeZone.setAttribute('aria-hidden', 'true');
      topbarWakeZone.addEventListener('pointerdown', function (e) {
        if (!hasVisibleMobileVideo() || getMobileTopbarMode() !== 'overlay') return;
        if (!document.body.classList.contains('lute-topbar-hidden')) return;
        e.preventDefault();
        e.stopPropagation();
        pokeTopbar(true);
      });
      viewport.appendChild(topbarWakeZone);
    }
  }

  function boot() {
    fetch('/media/api/book/' + encodeURIComponent(bookId) + '/info')
      .then(function (r) { return r.json(); })
      .then(function (info) {
        if (!info || !info.has_media) return;
        state.mediaInfo = info;
        state.hasWordTimings = Boolean(info.has_word_timings);
        setupMobileEnhancements();
        wireControls();
        mountPlayer(info);

        return fetch('/media/api/book/' + encodeURIComponent(bookId) + '/cues' + (state.hasWordTimings ? '?include_words=1' : ''))
          .then(function (r2) { return r2.json(); })
          .then(function (allData) {
            state.allCuesByPage = (allData && allData.pages) || {};
            decorateForPage(pageNumEl.value || state.loadedPageNum);

            if (!state.initialLandingDone && state.initialResumeSec > 0) {
              state.initialLandingDone = true;
              var curPgNum = parseInt(pageNumEl.value || state.loadedPageNum, 10) || 1;
              var targetPgNum = findPageForTime(state.initialResumeSec);
              if (targetPgNum && targetPgNum !== curPgNum) {
                if (window.LutePagedReader && typeof window.LutePagedReader.cancelPendingRestore === 'function') {
                  window.LutePagedReader.cancelPendingRestore();
                }
                state.scrollToCueAfterPageLoad = true;
                jumpToPageForTime(state.initialResumeSec, { isManualSeek: true, force: true });
              } else {
                var landIdx = findCueIndexOnCurrentPage(state.initialResumeSec);
                var theTextLand = document.getElementById('thetext');
                var landParas = theTextLand ? theTextLand.querySelectorAll('p') : [];
                if (landIdx >= 0 && landParas[landIdx]) {
                  if (window.LutePagedReader && typeof window.LutePagedReader.cancelPendingRestore === 'function') {
                    window.LutePagedReader.cancelPendingRestore();
                  }
                  highlightCue(landIdx, false);
                  if (
                    window.LutePagedReader &&
                    typeof window.LutePagedReader.isActive === 'function' &&
                    window.LutePagedReader.isActive()
                  ) {
                    if (typeof window.LutePagedReader.relayout === 'function') {
                      window.LutePagedReader.relayout({ immediate: true, force: true });
                    }
                    if (typeof window.LutePagedReader.revealElement === 'function') {
                      window.LutePagedReader.revealElement(landParas[landIdx], { immediate: true });
                    }
                  } else {
                    scrollCueElementIntoView(landParas[landIdx], { immediate: true });
                  }
                }
              }
            }

            var theText = document.getElementById('thetext');
            if (theText && window.MutationObserver) {
              var mutRafId = null;
              var flushTheTextMutation = function () {
                mutRafId = null;
                var curPage = String(pageNumEl.value || state.loadedPageNum);
                if (curPage !== state.loadedPageNum) {
                  decorateForPage(curPage);
                } else if (theText.querySelector('p:not([data-media-decorated="1"])')) {
                  decorateParagraphs();
                }
              };
              var obs = new MutationObserver(function () {
                if (mutRafId !== null) return;
                if (typeof window.requestAnimationFrame === 'function') {
                  mutRafId = window.requestAnimationFrame(flushTheTextMutation);
                } else {
                  mutRafId = setTimeout(flushTheTextMutation, 16);
                }
              });
              obs.observe(theText, { childList: true, subtree: true });
            }
          });
      })
      .catch(function (err) {
        console.debug('Media sync notice:', err);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
