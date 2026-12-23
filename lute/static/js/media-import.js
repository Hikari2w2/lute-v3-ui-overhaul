/* Smart Media Importer Alpha B1 controller (/media/import) */
(function () {
  'use strict';

  var STORAGE_KEY = 'lute_media_ai_opts_v1';

  var bootEl = document.getElementById('mi-bootstrap-data');
  var boot = {};
  if (bootEl) {
    try {
      boot = JSON.parse(bootEl.textContent || '{}');
    } catch (e) {
      boot = {};
    }
  }

  var state = {
    mode: 'youtube',
    subtitleSource: 'track',
    lineGrouping: 'original',
    provider: 'gemini',
    inspected: null,
    selectedTrack: null,
    previewToken: '',
    hasWordTimings: false,
    hasGeminiKey: Boolean(boot.hasGeminiKey),
    hasDeepgramKey: Boolean(boot.hasDeepgramKey),
    pollTimer: null,
    wppTimer: null,
    activeJobId: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function show(el, visible) {
    if (!el) return;
    el.hidden = !visible;
  }

  function setAlert(el, msg) {
    if (!el) return;
    if (!msg) {
      el.textContent = '';
      el.hidden = true;
      return;
    }
    el.textContent = msg;
    el.hidden = false;
  }

  function formatDuration(sec) {
    var s = Math.max(0, Math.round(Number(sec) || 0));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    if (h > 0) {
      return h + ':' + String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
    }
    return m + ':' + String(r).padStart(2, '0');
  }

  function getSelectedLanguageName() {
    var sel = $('media-lang-select');
    if (!sel || sel.selectedIndex < 0) return '';
    return (sel.options[sel.selectedIndex].text || '').trim();
  }

  function getSelectedIso() {
    var name = getSelectedLanguageName().toLowerCase();
    var map = boot.langIsoMap || {};
    return map[name] || '';
  }

  function getSelectedBcp47() {
    var name = getSelectedLanguageName().toLowerCase();
    var map = boot.langBcp47Map || {};
    return map[name] || '';
  }

  function clearPreviewState(hideCard) {
    state.previewToken = '';
    state.hasWordTimings = false;
    var tokInput = $('mi-preview-token-input');
    if (tokInput) tokInput.value = '';
    if (hideCard) {
      show($('mi-difficulty-card'), false);
    }
  }

  function stopPolling() {
    if (state.pollTimer) {
      clearTimeout(state.pollTimer);
      state.pollTimer = null;
    }
  }

  /* ----------------------------------------------------------------
     API Keys status & Modal
     ---------------------------------------------------------------- */
  function updateKeyBadges() {
    var dot = $('mi-header-key-dot');
    if (dot) {
      dot.classList.toggle('is-ready', state.hasGeminiKey || state.hasDeepgramKey);
    }
    var badge = $('mi-provider-key-badge');
    if (!badge) return;
    var ready = state.provider === 'gemini' ? state.hasGeminiKey : state.hasDeepgramKey;
    badge.textContent = ready ? 'Key ready' : 'Key missing — Configure';
    badge.classList.toggle('is-ready', ready);
    badge.classList.toggle('is-missing', !ready);
  }

  async function openKeysModal() {
    var modal = $('mi-keys-modal');
    if (!modal) return;
    setAlert($('mi-keys-feedback'), '');
    try {
      var resp = await fetch('/media/api/transcribe/keys');
      var data = await resp.json();
      if (resp.ok && data.ok) {
        state.hasGeminiKey = Boolean(data.has_gemini_key);
        state.hasDeepgramKey = Boolean(data.has_deepgram_key);
        updateKeyBadges();
        var gi = $('mi-key-gemini');
        var di = $('mi-key-deepgram');
        if (gi) {
          gi.type = 'password';
          gi.value = data.gemini_key_masked || '';
        }
        if (di) {
          di.type = 'password';
          di.value = data.deepgram_key_masked || '';
        }
      }
    } catch (e) {
      setAlert($('mi-keys-feedback'), 'Could not load current key status.');
    }
    modal.hidden = false;
  }

  function closeKeysModal() {
    var modal = $('mi-keys-modal');
    if (modal) modal.hidden = true;
  }

  async function saveKeys() {
    var gi = $('mi-key-gemini');
    var di = $('mi-key-deepgram');
    var payload = {
      gemini_api_key: gi ? gi.value.trim() : '',
      deepgram_api_key: di ? di.value.trim() : ''
    };
    setAlert($('mi-keys-feedback'), '');
    try {
      var resp = await fetch('/media/api/transcribe/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      var data = await resp.json();
      if (!resp.ok || !data.ok) {
        setAlert($('mi-keys-feedback'), data.error || 'Failed to save API keys.');
        return;
      }
      state.hasGeminiKey = Boolean(data.has_gemini_key);
      state.hasDeepgramKey = Boolean(data.has_deepgram_key);
      updateKeyBadges();
      closeKeysModal();
    } catch (e) {
      setAlert($('mi-keys-feedback'), 'Network error while saving keys.');
    }
  }

  async function clearKeys() {
    if (!confirm('Clear both Gemini and Deepgram API keys?')) return;
    try {
      var resp = await fetch('/media/api/transcribe/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gemini_api_key: '', deepgram_api_key: '' })
      });
      var data = await resp.json();
      if (resp.ok && data.ok) {
        state.hasGeminiKey = false;
        state.hasDeepgramKey = false;
        if ($('mi-key-gemini')) $('mi-key-gemini').value = '';
        if ($('mi-key-deepgram')) $('mi-key-deepgram').value = '';
        updateKeyBadges();
        closeKeysModal();
      }
    } catch (e) {
      setAlert($('mi-keys-feedback'), 'Failed to clear keys.');
    }
  }

  /* ----------------------------------------------------------------
     Mode / Subtitle source / Provider / Line grouping toggles
     ---------------------------------------------------------------- */
  function setMode(mode) {
    state.mode = mode === 'local' ? 'local' : 'youtube';
    $('media-mode-input').value = state.mode;

    document.querySelectorAll('.media-tab-btn').forEach(function (btn) {
      var active = btn.getAttribute('data-mode') === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    show($('mi-source-youtube'), state.mode === 'youtube');
    show($('mi-source-local'), state.mode === 'local');
    show($('mi-sub-btn-track'), state.mode === 'youtube');

    if (state.mode === 'local') {
      show($('mi-yt-preview-card'), false);
      if (state.subtitleSource === 'track') {
        setSubtitleSource('upload');
      }
    } else if (state.inspected) {
      show($('mi-yt-preview-card'), true);
    }

    var uploadHint = $('mi-upload-hint');
    if (uploadHint) {
      uploadHint.textContent = state.mode === 'youtube'
        ? 'Upload a custom .srt/.vtt to sync with this YouTube video. Selecting a file immediately estimates % Known.'
        : 'Optional if a sidecar .srt/.vtt or embedded track exists next to the file. Selecting a file estimates % Known.';
    }

    setAlert($('mi-inspect-error'), '');
    setAlert($('mi-preview-error'), '');
    clearPreviewState(true);
  }

  function setSubtitleSource(src) {
    if (state.mode === 'local' && src === 'track') src = 'upload';
    state.subtitleSource = src;
    $('mi-subtitle-source-input').value = src;

    document.querySelectorAll('.mi-sub-source-switch .mi-seg-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-sub-source') === src);
    });

    show($('mi-panel-tracks'), src === 'track');
    show($('mi-panel-upload'), src === 'upload');
    show($('mi-panel-ai'), src === 'ai');

    setAlert($('mi-preview-error'), '');
  }

  function setProvider(provider) {
    state.provider = provider === 'deepgram' ? 'deepgram' : 'gemini';
    document.querySelectorAll('.mi-provider-switch .mi-seg-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-provider') === state.provider);
    });
    show($('mi-opts-gemini'), state.provider === 'gemini');
    show($('mi-opts-deepgram'), state.provider === 'deepgram');
    updateKeyBadges();
    updateGeminiDiarizeWarning();
    saveAiOptions();
  }

  function setLineGrouping(grouping, triggerRecalc) {
    state.lineGrouping = grouping === 'smart' ? 'smart' : 'original';
    $('mi-line-grouping-input').value = state.lineGrouping;
    document.querySelectorAll('.mi-grouping-switch .mi-seg-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-grouping') === state.lineGrouping);
    });
    var tag = $('mi-sample-grouping-tag');
    if (tag) {
      tag.textContent = state.lineGrouping === 'smart' ? 'Smart Sentences' : 'Original';
    }
    if (triggerRecalc && state.previewToken) {
      recalcCachedPreview();
    }
  }

  /* ----------------------------------------------------------------
     AI Advanced Options persistence (localStorage)
     ---------------------------------------------------------------- */
  function readAiOptionsFromUI() {
    var dgModel = $('mi-dg-model') ? $('mi-dg-model').value : 'nova-3';
    return {
      provider: state.provider,
      gem_lang_mode: $('mi-gem-lang-mode') ? $('mi-gem-lang-mode').value : 'book',
      gem_bcp_override: $('mi-gem-bcp-override') ? $('mi-gem-bcp-override').value.trim() : '',
      gem_diarize: Boolean($('mi-gem-diarize') && $('mi-gem-diarize').checked),
      gem_prefix_spk: Boolean($('mi-gem-prefix-spk') && $('mi-gem-prefix-spk').checked),
      gem_vocab: $('mi-gem-vocab') ? $('mi-gem-vocab').value : '',
      dg_model: dgModel,
      dg_lang_mode: $('mi-dg-lang-mode') ? $('mi-dg-lang-mode').value : 'book',
      dg_hints: $('mi-dg-hints') ? $('mi-dg-hints').value : '',
      dg_smart_format: Boolean($('mi-dg-smart-format') && $('mi-dg-smart-format').checked),
      dg_punctuate: Boolean($('mi-dg-punctuate') && $('mi-dg-punctuate').checked),
      dg_utterances: Boolean($('mi-dg-utterances') && $('mi-dg-utterances').checked),
      dg_utt_split: $('mi-dg-utt-split') ? $('mi-dg-utt-split').value : '0.8',
      dg_numerals: Boolean($('mi-dg-numerals') && $('mi-dg-numerals').checked),
      dg_filler: Boolean($('mi-dg-filler') && $('mi-dg-filler').checked),
      dg_diarize: Boolean($('mi-dg-diarize') && $('mi-dg-diarize').checked),
      dg_profanity: Boolean($('mi-dg-profanity') && $('mi-dg-profanity').checked),
      dg_prefix_spk: Boolean($('mi-dg-prefix-spk') && $('mi-dg-prefix-spk').checked),
      dg_vocab: $('mi-dg-vocab') ? $('mi-dg-vocab').value : '',
      dg_extra: $('mi-dg-extra') ? $('mi-dg-extra').value : ''
    };
  }

  function saveAiOptions() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(readAiOptionsFromUI()));
    } catch (e) {}
  }

  function syncAiOptionVisibility() {
    var gemLangMode = $('mi-gem-lang-mode') ? $('mi-gem-lang-mode').value : 'book';
    show($('mi-gem-bcp-wrap'), gemLangMode !== 'auto');

    var dgLangMode = $('mi-dg-lang-mode') ? $('mi-dg-lang-mode').value : 'book';
    show($('mi-dg-hints-wrap'), dgLangMode === 'multi');

    var dgUtt = Boolean($('mi-dg-utterances') && $('mi-dg-utterances').checked);
    show($('mi-dg-utt-split-wrap'), dgUtt);

    var dgModel = $('mi-dg-model') ? $('mi-dg-model').value : 'nova-3';
    var vocabLabel = $('mi-dg-vocab-label');
    if (vocabLabel) {
      vocabLabel.innerHTML = (dgModel === 'nova-3' ? 'Keyterms (Nova-3)' : 'Keywords (Nova-2)') +
        ' <span class="mi-label-opt">commas or lines</span>';
    }
    updateGeminiDiarizeWarning();
  }

  function updateGeminiDiarizeWarning() {
    var checked = Boolean($('mi-gem-diarize') && $('mi-gem-diarize').checked);
    var dur = state.inspected ? Number(state.inspected.duration || 0) : 0;
    show($('mi-gem-diarize-warn'), checked && dur > 900);
  }

  function loadAiOptions() {
    var raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (e) {}
    if (!raw) {
      syncAiOptionVisibility();
      return;
    }
    try {
      var o = JSON.parse(raw);
      if (o.provider === 'deepgram' || o.provider === 'gemini') {
        state.provider = o.provider;
      }
      if ($('mi-gem-lang-mode') && o.gem_lang_mode) $('mi-gem-lang-mode').value = o.gem_lang_mode;
      if ($('mi-gem-bcp-override') && typeof o.gem_bcp_override === 'string') $('mi-gem-bcp-override').value = o.gem_bcp_override;
      if ($('mi-gem-diarize')) $('mi-gem-diarize').checked = Boolean(o.gem_diarize);
      if ($('mi-gem-prefix-spk')) $('mi-gem-prefix-spk').checked = Boolean(o.gem_prefix_spk);
      if ($('mi-gem-vocab') && typeof o.gem_vocab === 'string') $('mi-gem-vocab').value = o.gem_vocab;

      if ($('mi-dg-model') && o.dg_model) $('mi-dg-model').value = o.dg_model;
      if ($('mi-dg-lang-mode') && o.dg_lang_mode) $('mi-dg-lang-mode').value = o.dg_lang_mode;
      if ($('mi-dg-hints') && typeof o.dg_hints === 'string') $('mi-dg-hints').value = o.dg_hints;
      if ($('mi-dg-smart-format') && typeof o.dg_smart_format === 'boolean') $('mi-dg-smart-format').checked = o.dg_smart_format;
      if ($('mi-dg-punctuate') && typeof o.dg_punctuate === 'boolean') $('mi-dg-punctuate').checked = o.dg_punctuate;
      if ($('mi-dg-utterances') && typeof o.dg_utterances === 'boolean') $('mi-dg-utterances').checked = o.dg_utterances;
      if ($('mi-dg-utt-split') && o.dg_utt_split) $('mi-dg-utt-split').value = o.dg_utt_split;
      if ($('mi-dg-numerals')) $('mi-dg-numerals').checked = Boolean(o.dg_numerals);
      if ($('mi-dg-filler')) $('mi-dg-filler').checked = Boolean(o.dg_filler);
      if ($('mi-dg-diarize')) $('mi-dg-diarize').checked = Boolean(o.dg_diarize);
      if ($('mi-dg-profanity')) $('mi-dg-profanity').checked = Boolean(o.dg_profanity);
      if ($('mi-dg-prefix-spk')) $('mi-dg-prefix-spk').checked = Boolean(o.dg_prefix_spk);
      if ($('mi-dg-vocab') && typeof o.dg_vocab === 'string') $('mi-dg-vocab').value = o.dg_vocab;
      if ($('mi-dg-extra') && typeof o.dg_extra === 'string') $('mi-dg-extra').value = o.dg_extra;
    } catch (e) {}

    document.querySelectorAll('.mi-provider-switch .mi-seg-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-provider') === state.provider);
    });
    show($('mi-opts-gemini'), state.provider === 'gemini');
    show($('mi-opts-deepgram'), state.provider === 'deepgram');
    syncAiOptionVisibility();
  }

  /* ----------------------------------------------------------------
     Difficulty Card (% Known) renderer
     ---------------------------------------------------------------- */
  function renderDifficulty(diff, hasWordTimings) {
    var card = $('mi-difficulty-card');
    if (!card || !diff) return;

    var knownPct = Number(diff.known_pct || 0);
    var learningPct = Number(diff.learning_pct || 0);
    var newPct = Number(diff.new_pct || 0);

    $('mi-diff-known-pct').textContent = knownPct.toFixed(knownPct % 1 === 0 ? 0 : 1) + '%';
    show($('mi-diff-word-badge'), Boolean(hasWordTimings));

    $('mi-diff-seg-known').style.width = Math.max(0, Math.min(100, knownPct)) + '%';
    $('mi-diff-seg-learning').style.width = Math.max(0, Math.min(100, learningPct)) + '%';
    $('mi-diff-seg-new').style.width = Math.max(0, Math.min(100, newPct)) + '%';

    var breakdown = (diff.unique_new || 0) + ' new · ' +
      (diff.unique_learning || 0) + ' learning · ~' +
      (diff.total_words || 0) + ' words · ' +
      (diff.estimated_pages || 0) + ' page' + ((diff.estimated_pages || 0) === 1 ? '' : 's') +
      ' · ' + (diff.cue_count || 0) + ' cues';
    $('mi-diff-breakdown').textContent = breakdown;

    var tag = $('mi-sample-grouping-tag');
    if (tag) {
      tag.textContent = state.lineGrouping === 'smart' ? 'Smart Sentences' : 'Original';
    }

    var linesWrap = $('mi-sample-lines');
    linesWrap.innerHTML = '';
    var lines = Array.isArray(diff.sample_lines) ? diff.sample_lines : [];
    lines.forEach(function (txt) {
      var p = document.createElement('p');
      p.className = 'mi-sample-line';
      p.textContent = txt;
      linesWrap.appendChild(p);
    });

    show(card, true);
  }

  /* ----------------------------------------------------------------
     Step 1: Inspect YouTube
     ---------------------------------------------------------------- */
  function renderTracks(filterText) {
    if (!state.inspected) return;
    var q = (filterText || '').trim().toLowerCase();
    var manual = state.inspected.manual_tracks || [];
    var auto = state.inspected.auto_tracks || [];

    var filteredManual = manual.filter(function (t) {
      return !q || t.code.toLowerCase().indexOf(q) !== -1 || (t.name || '').toLowerCase().indexOf(q) !== -1;
    });
    var filteredAuto = auto.filter(function (t) {
      if (q) {
        return t.code.toLowerCase().indexOf(q) !== -1 || (t.name || '').toLowerCase().indexOf(q) !== -1;
      }
      return t.priority !== false;
    });

    function makeChip(track) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mi-track-chip';
      if (
        state.selectedTrack &&
        state.selectedTrack.code === track.code &&
        Boolean(state.selectedTrack.is_auto) === Boolean(track.is_auto)
      ) {
        btn.classList.add('is-active');
      }
      btn.textContent = track.name && track.name !== track.code
        ? track.name + ' (' + track.code + ')'
        : track.code;
      btn.title = (track.is_auto ? 'Auto-generated: ' : 'Manual: ') + track.code;
      btn.addEventListener('click', function () {
        selectYouTubeTrack(track);
      });
      return btn;
    }

    var manualWrap = $('mi-manual-tracks');
    manualWrap.innerHTML = '';
    filteredManual.forEach(function (t) { manualWrap.appendChild(makeChip(t)); });
    show($('mi-manual-tracks-group'), filteredManual.length > 0);

    var autoWrap = $('mi-auto-tracks');
    autoWrap.innerHTML = '';
    filteredAuto.forEach(function (t) { autoWrap.appendChild(makeChip(t)); });
    show($('mi-auto-tracks-group'), filteredAuto.length > 0);

    var autoCountEl = $('mi-auto-tracks-count');
    if (autoCountEl) {
      var totalAuto = state.inspected.all_auto_count || auto.length;
      autoCountEl.textContent = filteredAuto.length < totalAuto
        ? 'Showing ' + filteredAuto.length + ' of ' + totalAuto + ' (filter to search all)'
        : totalAuto + ' track' + (totalAuto === 1 ? '' : 's');
    }

    var anyTotal = manual.length > 0 || auto.length > 0;
    show($('mi-no-tracks-msg'), !anyTotal);
    show($('mi-track-filter-row'), auto.length > 10 || manual.length > 10);
  }

  function pickBestTrackForLanguage(manual, auto) {
    var iso = getSelectedIso().toLowerCase();
    var all = manual.concat(auto);
    if (!all.length) return null;
    if (iso) {
      var checks = [
        function (t) { return !t.is_auto && t.code.toLowerCase() === iso; },
        function (t) { return !t.is_auto && t.code.toLowerCase() === iso + '-orig'; },
        function (t) { return !t.is_auto && t.code.toLowerCase().indexOf(iso + '-') === 0; },
        function (t) { return t.is_auto && t.code.toLowerCase() === iso + '-orig'; },
        function (t) { return t.is_auto && t.code.toLowerCase() === iso; },
        function (t) { return t.is_auto && t.code.toLowerCase().indexOf(iso + '-') === 0; }
      ];
      for (var i = 0; i < checks.length; i++) {
        var found = all.find(checks[i]);
        if (found) return found;
      }
    }
    return manual[0] || auto[0] || null;
  }

  async function selectYouTubeTrack(track) {
    if (!state.inspected || !track) return;
    state.selectedTrack = track;
    $('mi-track-code-input').value = track.code;
    $('mi-track-is-auto-input').value = track.is_auto ? '1' : '0';
    renderTracks($('mi-track-filter') ? $('mi-track-filter').value : '');

    setAlert($('mi-preview-error'), '');
    show($('mi-track-loading'), true);
    try {
      var resp = await fetch('/media/api/import/preview-cues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'youtube_track',
          video_id: state.inspected.video_id,
          track_code: track.code,
          is_auto: Boolean(track.is_auto),
          language_id: $('media-lang-select').value,
          line_grouping: state.lineGrouping,
          words_per_page: $('threshold_page_tokens').value || 250
        })
      });
      var data = await resp.json();
      if (!resp.ok || !data.ok) {
        setAlert($('mi-preview-error'), data.error || 'Could not preview selected track.');
        return;
      }
      state.previewToken = data.preview_token || '';
      state.hasWordTimings = Boolean(data.has_word_timings);
      $('mi-preview-token-input').value = state.previewToken;
      renderDifficulty(data.difficulty, state.hasWordTimings);
    } catch (e) {
      setAlert($('mi-preview-error'), 'Network error while loading subtitle track.');
    } finally {
      show($('mi-track-loading'), false);
    }
  }

  async function inspectYouTube() {
    var urlInput = $('youtube_url');
    var url = urlInput ? urlInput.value.trim() : '';
    if (!url) {
      setAlert($('mi-inspect-error'), 'Please enter a YouTube URL.');
      return;
    }

    var btn = $('mi-inspect-btn');
    setAlert($('mi-inspect-error'), '');
    setAlert($('mi-preview-error'), '');
    clearPreviewState(true);
    state.selectedTrack = null;
    $('mi-track-code-input').value = '';
    $('mi-track-is-auto-input').value = '0';

    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Inspecting...';
    }

    try {
      var resp = await fetch('/media/api/import/inspect-youtube', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url })
      });
      var data = await resp.json();
      if (!resp.ok || !data.ok) {
        setAlert($('mi-inspect-error'), data.error || 'Failed to inspect YouTube video.');
        return;
      }

      state.inspected = data;
      $('mi-inspected-title-input').value = data.title || '';
      $('mi-inspected-duration-input').value = String(data.duration || 0);

      var titleInput = $('media-title');
      if (titleInput && !titleInput.value.trim() && data.title) {
        titleInput.value = data.title;
      }

      $('mi-yt-thumb').src = data.thumbnail_url || '';
      $('mi-yt-duration').textContent = data.duration ? formatDuration(data.duration) : '';
      $('mi-yt-title').textContent = data.title || '';
      $('mi-yt-channel').textContent = data.channel || '';
      var mCount = (data.manual_tracks || []).length;
      var aCount = data.all_auto_count || (data.auto_tracks || []).length;
      $('mi-yt-track-summary').textContent = mCount + ' manual · ' + aCount + ' auto subtitle track' + (aCount === 1 ? '' : 's');
      show($('mi-yt-preview-card'), true);

      show($('mi-tracks-empty'), false);
      show($('mi-tracks-list-wrap'), true);
      if ($('mi-track-filter')) $('mi-track-filter').value = '';
      renderTracks('');
      updateGeminiDiarizeWarning();

      if (state.subtitleSource === 'track') {
        var best = pickBestTrackForLanguage(data.manual_tracks || [], data.auto_tracks || []);
        if (best) {
          selectYouTubeTrack(best);
        }
      }
    } catch (e) {
      setAlert($('mi-inspect-error'), 'Network error while inspecting YouTube URL.');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Inspect';
      }
    }
  }

  /* ----------------------------------------------------------------
     Upload .srt/.vtt instant preview
     ---------------------------------------------------------------- */
  async function previewUploadedSubtitle() {
    var input = $('subtitle_file');
    if (!input || !input.files || !input.files.length) return;
    setAlert($('mi-preview-error'), '');
    show($('mi-upload-loading'), true);

    var fd = new FormData();
    fd.append('source', 'subtitle_file');
    fd.append('subtitle_file', input.files[0]);
    fd.append('language_id', $('media-lang-select').value);
    fd.append('line_grouping', state.lineGrouping);
    fd.append('words_per_page', $('threshold_page_tokens').value || 250);
    if (state.inspected && state.inspected.video_id) {
      fd.append('video_id', state.inspected.video_id);
    }

    try {
      var resp = await fetch('/media/api/import/preview-cues', {
        method: 'POST',
        body: fd
      });
      var data = await resp.json();
      if (!resp.ok || !data.ok) {
        setAlert($('mi-preview-error'), data.error || 'Could not parse uploaded subtitle file.');
        return;
      }
      state.previewToken = data.preview_token || '';
      state.hasWordTimings = Boolean(data.has_word_timings);
      $('mi-preview-token-input').value = state.previewToken;
      renderDifficulty(data.difficulty, state.hasWordTimings);
    } catch (e) {
      setAlert($('mi-preview-error'), 'Network error while previewing subtitle file.');
    } finally {
      show($('mi-upload-loading'), false);
    }
  }

  /* ----------------------------------------------------------------
     Fast recalculation from cached preview_token
     ---------------------------------------------------------------- */
  async function recalcCachedPreview() {
    if (!state.previewToken) return;
    setAlert($('mi-preview-error'), '');
    try {
      var resp = await fetch('/media/api/import/preview-cues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'cached',
          preview_token: state.previewToken,
          language_id: $('media-lang-select').value,
          line_grouping: state.lineGrouping,
          words_per_page: $('threshold_page_tokens').value || 250
        })
      });
      var data = await resp.json();
      if (!resp.ok || !data.ok) {
        setAlert($('mi-preview-error'), data.error || 'Could not recalculate preview.');
        return;
      }
      renderDifficulty(data.difficulty, state.hasWordTimings);
    } catch (e) {
      setAlert($('mi-preview-error'), 'Network error while updating preview.');
    }
  }

  /* ----------------------------------------------------------------
     AI Transcribe Start + Polling
     ---------------------------------------------------------------- */
  function buildTranscribeOptions() {
    var ui = readAiOptionsFromUI();
    if (state.provider === 'gemini') {
      var langCodes = [];
      if (ui.gem_lang_mode !== 'auto') {
        var bcp = ui.gem_bcp_override || getSelectedBcp47();
        if (bcp) langCodes = [bcp];
      }
      return {
        language_codes: langCodes,
        diarize: ui.gem_diarize,
        prefix_speakers: ui.gem_prefix_spk,
        custom_vocabulary: ui.gem_vocab
      };
    }

    var dgLang = getSelectedIso();
    return {
      model: ui.dg_model,
      lang_mode: ui.dg_lang_mode,
      language: dgLang,
      language_hints: ui.dg_hints,
      smart_format: ui.dg_smart_format,
      punctuate: ui.dg_punctuate,
      utterances: ui.dg_utterances,
      utt_split: ui.dg_utt_split,
      numerals: ui.dg_numerals,
      filler_words: ui.dg_filler,
      diarize: ui.dg_diarize,
      profanity_filter: ui.dg_profanity,
      prefix_speakers: ui.dg_prefix_spk,
      custom_vocabulary: ui.dg_vocab,
      extra_params: ui.dg_extra
    };
  }

  function updateProgress(stage, pct) {
    var p = Math.max(0, Math.min(100, Number(pct) || 0));
    $('mi-ai-stage').textContent = stage || 'Processing...';
    $('mi-ai-pct').textContent = p + '%';
    $('mi-ai-bar').style.width = p + '%';
  }

  function pollTranscribeStatus(jobId) {
    stopPolling();
    var params = new URLSearchParams({
      language_id: $('media-lang-select').value,
      line_grouping: state.lineGrouping,
      words_per_page: $('threshold_page_tokens').value || '250'
    });

    fetch('/media/api/transcribe/status/' + encodeURIComponent(jobId) + '?' + params.toString())
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (!res.ok || !res.data.ok) {
          throw new Error(res.data.error || 'Transcription status failed.');
        }
        var d = res.data;
        updateProgress(d.stage, d.progress_pct);

        if (Array.isArray(d.warnings) && d.warnings.length) {
          setAlert($('mi-ai-warnings'), d.warnings.join(' '));
        }

        if (d.status === 'done') {
          state.previewToken = d.preview_token || '';
          state.hasWordTimings = Boolean(d.has_word_timings);
          $('mi-preview-token-input').value = state.previewToken;

          if (d.title) {
            $('mi-inspected-title-input').value = d.title;
            var titleInput = $('media-title');
            if (titleInput && !titleInput.value.trim()) {
              titleInput.value = d.title;
            }
          }
          if (d.duration) {
            $('mi-inspected-duration-input').value = String(d.duration);
          }
          if (d.difficulty) {
            renderDifficulty(d.difficulty, state.hasWordTimings);
          }
          var genBtn = $('mi-ai-generate-btn');
          if (genBtn) {
            genBtn.disabled = false;
            genBtn.textContent = 'Regenerate Subtitles';
          }
          return;
        }

        if (d.status === 'error') {
          setAlert($('mi-ai-error'), d.error || 'Transcription failed.');
          show($('mi-ai-progress'), false);
          var errBtn = $('mi-ai-generate-btn');
          if (errBtn) {
            errBtn.disabled = false;
            errBtn.textContent = 'Generate & Preview Subtitles';
          }
          return;
        }

        state.pollTimer = setTimeout(function () {
          pollTranscribeStatus(jobId);
        }, 1200);
      })
      .catch(function (err) {
        setAlert($('mi-ai-error'), err.message || 'Network error during transcription polling.');
        show($('mi-ai-progress'), false);
        var genBtn = $('mi-ai-generate-btn');
        if (genBtn) {
          genBtn.disabled = false;
          genBtn.textContent = 'Generate & Preview Subtitles';
        }
      });
  }

  async function startAiTranscribe() {
    saveAiOptions();
    stopPolling();
    setAlert($('mi-ai-error'), '');
    setAlert($('mi-ai-warnings'), '');

    var ready = state.provider === 'gemini' ? state.hasGeminiKey : state.hasDeepgramKey;
    if (!ready) {
      openKeysModal();
      return;
    }

    var payload = {
      mode: state.mode,
      youtube_url: $('youtube_url') ? $('youtube_url').value.trim() : '',
      media_path: $('media_path') ? $('media_path').value.trim() : '',
      provider: state.provider,
      language_id: $('media-lang-select').value,
      options: buildTranscribeOptions()
    };

    var genBtn = $('mi-ai-generate-btn');
    if (genBtn) {
      genBtn.disabled = true;
      genBtn.textContent = 'Transcribing...';
    }
    show($('mi-ai-progress'), true);
    updateProgress('Starting job...', 5);

    try {
      var resp = await fetch('/media/api/transcribe/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      var data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Could not start transcription.');
      }
      state.activeJobId = data.job_id;
      pollTranscribeStatus(data.job_id);
    } catch (e) {
      setAlert($('mi-ai-error'), e.message || 'Failed to start transcription.');
      show($('mi-ai-progress'), false);
      if (genBtn) {
        genBtn.disabled = false;
        genBtn.textContent = 'Generate & Preview Subtitles';
      }
    }
  }

  /* ----------------------------------------------------------------
     Init & Event Wiring
     ---------------------------------------------------------------- */
  function init() {
    loadAiOptions();
    updateKeyBadges();

    // Source tabs
    document.querySelectorAll('.media-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setMode(btn.getAttribute('data-mode'));
      });
    });

    // Subtitle source tabs
    document.querySelectorAll('.mi-sub-source-switch .mi-seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSubtitleSource(btn.getAttribute('data-sub-source'));
      });
    });

    // Provider switch
    document.querySelectorAll('.mi-provider-switch .mi-seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setProvider(btn.getAttribute('data-provider'));
      });
    });

    // Line grouping switch
    document.querySelectorAll('.mi-grouping-switch .mi-seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setLineGrouping(btn.getAttribute('data-grouping'), true);
      });
    });

    // YouTube inspect button & Enter key
    var inspectBtn = $('mi-inspect-btn');
    if (inspectBtn) {
      inspectBtn.addEventListener('click', inspectYouTube);
    }
    var ytInput = $('youtube_url');
    if (ytInput) {
      ytInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          inspectYouTube();
        }
      });
    }

    // Track filter
    var filterInput = $('mi-track-filter');
    if (filterInput) {
      filterInput.addEventListener('input', function () {
        renderTracks(filterInput.value);
      });
    }

    // Subtitle file upload instant preview
    var subFileInput = $('subtitle_file');
    if (subFileInput) {
      subFileInput.addEventListener('change', previewUploadedSubtitle);
    }

    // Language change recalculates cached preview % Known
    var langSel = $('media-lang-select');
    if (langSel) {
      langSel.addEventListener('change', function () {
        if (state.previewToken) {
          recalcCachedPreview();
        }
      });
    }

    // Words per page debounced recalculation
    var wppInput = $('threshold_page_tokens');
    if (wppInput) {
      wppInput.addEventListener('input', function () {
        if (!state.previewToken) return;
        if (state.wppTimer) clearTimeout(state.wppTimer);
        state.wppTimer = setTimeout(recalcCachedPreview, 250);
      });
    }

    // AI options change listeners (persist to localStorage)
    var advBody = document.querySelector('.mi-adv-body');
    if (advBody) {
      advBody.addEventListener('change', function () {
        syncAiOptionVisibility();
        saveAiOptions();
      });
      advBody.addEventListener('input', saveAiOptions);
    }

    // AI generate button
    var genBtn = $('mi-ai-generate-btn');
    if (genBtn) {
      genBtn.addEventListener('click', startAiTranscribe);
    }

    // API Keys modal
    $('mi-open-keys-btn')?.addEventListener('click', openKeysModal);
    $('mi-provider-key-badge')?.addEventListener('click', openKeysModal);
    $('mi-keys-close-btn')?.addEventListener('click', closeKeysModal);
    $('mi-keys-cancel-btn')?.addEventListener('click', closeKeysModal);
    $('mi-keys-save-btn')?.addEventListener('click', saveKeys);
    $('mi-keys-clear-btn')?.addEventListener('click', clearKeys);

    var keysModal = $('mi-keys-modal');
    if (keysModal) {
      keysModal.addEventListener('click', function (e) {
        if (e.target === keysModal) closeKeysModal();
      });
    }

    document.querySelectorAll('.mi-eye-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = $(btn.getAttribute('data-target'));
        if (!target) return;
        target.type = target.type === 'password' ? 'text' : 'password';
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && keysModal && !keysModal.hidden) {
        closeKeysModal();
      }
    });

    // Submit feedback
    var form = $('media-import-form');
    var submitBtn = $('media-submit-btn');
    if (form && submitBtn) {
      form.addEventListener('submit', function () {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Importing...';
      });
    }

    // Tagify init (same config as before)
    var tagslist = $('book_tags');
    if (tagslist && typeof Tagify !== 'undefined') {
      new Tagify(tagslist, {
        placeholder: 'Tags',
        editTags: false,
        autoComplete: { rightKey: true, tabKey: true },
        dropdown: { enabled: 1 },
        enforceWhitelist: false,
        whitelist: Array.isArray(boot.tags) ? boot.tags : []
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
