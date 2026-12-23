"""
AI audio transcription service for Media Sync (/media/import Alpha B1).

Supports:
- Gemini Transcribe 1 (`gemini-transcribe-1`) via Files API resumable upload + Interactions API
- Deepgram (`nova-3` / `nova-2`) via REST `/v1/listen`

Also manages a thread-safe in-memory job store and temporary preview cue cache (TTL 30 min).
Uses only `requests` + stdlib + local yt-dlp/ffmpeg/ffprobe binaries (no new pip packages).
"""

import glob
import json
import os
import re
import shutil
import subprocess
import tempfile
import threading
import time
import urllib.parse
import uuid

import requests

FFMPEG_BIN = shutil.which("ffmpeg") or "/usr/bin/ffmpeg"
FFPROBE_BIN = shutil.which("ffprobe") or "/usr/bin/ffprobe"

GEMINI_UPLOAD_URL = "https://generativelanguage.googleapis.com/upload/v1beta/files"
GEMINI_FILES_BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
DEEPGRAM_LISTEN_URL = "https://api.deepgram.com/v1/listen"

CACHE_TTL_SEC = 1800  # 30 minutes
_LOCK = threading.Lock()
_JOBS = {}
_PREVIEW_CACHE = {}

_EXTRA_KEY_RE = re.compile(r"^[A-Za-z0-9_]+$")


def _purge_expired_locked(now=None):
    """Remove expired entries from in-memory job and preview caches. Caller holds _LOCK."""
    ts = now if now is not None else time.time()
    expired_jobs = [k for k, v in _JOBS.items() if ts - v.get("updated_at", 0) > CACHE_TTL_SEC]
    for k in expired_jobs:
        _JOBS.pop(k, None)
    expired_previews = [
        k for k, v in _PREVIEW_CACHE.items() if ts - v.get("updated_at", 0) > CACHE_TTL_SEC
    ]
    for k in expired_previews:
        _PREVIEW_CACHE.pop(k, None)


def store_preview_cache(entry):
    """Store raw preview cue data in memory and return a preview_token."""
    token = uuid.uuid4().hex
    now = time.time()
    stored = dict(entry)
    stored["updated_at"] = now
    with _LOCK:
        _purge_expired_locked(now)
        _PREVIEW_CACHE[token] = stored
    return token


def get_preview_cache(token):
    """Retrieve a cached preview entry by token and refresh its TTL, or return None."""
    if not token:
        return None
    now = time.time()
    with _LOCK:
        _purge_expired_locked(now)
        entry = _PREVIEW_CACHE.get(token)
        if not entry:
            return None
        entry["updated_at"] = now
        return dict(entry)


def _update_job(job_id, **fields):
    """Thread-safe partial update for a transcription job."""
    now = time.time()
    with _LOCK:
        job = _JOBS.get(job_id)
        if not job:
            return
        job.update(fields)
        job["updated_at"] = now


def get_transcription_job(job_id):
    """Return a shallow snapshot of a transcription job, or None if missing/expired."""
    if not job_id:
        return None
    now = time.time()
    with _LOCK:
        _purge_expired_locked(now)
        job = _JOBS.get(job_id)
        if not job:
            return None
        snap = dict(job)
        if job.get("warnings") is not None:
            snap["warnings"] = list(job["warnings"])
        if job.get("result") is not None:
            snap["result"] = dict(job["result"])
        return snap


def probe_audio_duration(path):
    """Return audio/video duration in seconds using ffprobe, or 0.0 on failure."""
    from lute.media.service import build_media_subprocess_env

    if not path or not os.path.exists(FFPROBE_BIN):
        return 0.0
    try:
        cmd = [
            FFPROBE_BIN,
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            path,
        ]
        proc = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=15,
            env=build_media_subprocess_env(),
        )
        if proc.returncode == 0:
            raw = proc.stdout.decode("utf-8", errors="replace").strip()
            return float(raw) if raw and raw != "N/A" else 0.0
    except Exception:
        pass
    return 0.0


def _convert_to_light_mp3(input_path, output_mp3):
    """Convert any audio/video file to mono 16kHz 48kbps MP3 (~360 KB/min)."""
    from lute.media.service import build_media_subprocess_env

    if not os.path.exists(FFMPEG_BIN):
        raise RuntimeError(f"ffmpeg not found at {FFMPEG_BIN}")
    cmd = [
        FFMPEG_BIN,
        "-y",
        "-i", input_path,
        "-vn",
        "-ac", "1",
        "-ar", "16000",
        "-b:a", "48k",
        output_mp3,
    ]
    proc = subprocess.run(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        timeout=180,
        env=build_media_subprocess_env(),
    )
    if proc.returncode != 0 or not os.path.isfile(output_mp3):
        err = proc.stderr.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"ffmpeg conversion failed: {err[-400:] or 'unknown error'}")
    return output_mp3


def prepare_audio_mp3(source_mode, source_ref, workdir, on_progress=None):
    """
    Download/extract audio and convert to a compact mono MP3 inside `workdir`.
    Returns `(mp3_path, duration_sec, meta_dict)`.
    Caller owns `workdir` and MUST clean it up in a `finally` block.
    """
    from lute.media.service import (
        build_media_subprocess_env,
        extract_youtube_video_id,
        extract_yt_dlp_error,
        resolve_yt_dlp_bin,
        yt_dlp_common_flags,
    )

    out_mp3 = os.path.join(workdir, "audio.mp3")

    if source_mode == "youtube":
        video_id = extract_youtube_video_id(source_ref)
        if not video_id:
            raise ValueError("Invalid YouTube URL. Could not extract video ID.")
        yt_dlp_bin = resolve_yt_dlp_bin()
        if not os.path.exists(yt_dlp_bin):
            raise RuntimeError(f"yt-dlp not found at {yt_dlp_bin}")

        if on_progress:
            on_progress("Downloading YouTube audio...", 12)

        out_tmpl = os.path.join(workdir, "src.%(ext)s")
        cmd = [
            yt_dlp_bin,
            *yt_dlp_common_flags(include_ffmpeg=True),
            "--no-playlist",
            "-f", "bestaudio/best",
            "--print-json",
            "-o", out_tmpl,
            f"https://www.youtube.com/watch?v={video_id}",
        ]
        proc = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=180,
            env=build_media_subprocess_env(),
        )
        stdout_str = proc.stdout.decode("utf-8", errors="replace").strip()
        if proc.returncode != 0:
            err = proc.stderr.decode("utf-8", errors="replace").strip()
            raise RuntimeError(f"yt-dlp audio download failed: {extract_yt_dlp_error(err, stdout_str)}")
        meta_json = {}
        for line in reversed(stdout_str.splitlines()):
            line = line.strip()
            if line.startswith("{") and line.endswith("}"):
                try:
                    meta_json = json.loads(line)
                    break
                except ValueError:
                    continue

        candidates = [
            p for p in sorted(glob.glob(os.path.join(workdir, "src.*")))
            if not p.endswith((".part", ".json", ".ytdl")) and os.path.isfile(p)
        ]
        if not candidates:
            raise RuntimeError("yt-dlp finished but no audio file was created.")

        if on_progress:
            on_progress("Converting audio to lightweight MP3...", 24)

        _convert_to_light_mp3(candidates[0], out_mp3)

        meta_duration = 0.0
        try:
            meta_duration = float(meta_json.get("duration") or 0.0)
        except (TypeError, ValueError):
            meta_duration = 0.0

        duration = probe_audio_duration(out_mp3) or meta_duration
        title = str(meta_json.get("title") or f"YouTube ({video_id})").strip()[:180]
        return out_mp3, duration, {
            "video_id": video_id,
            "title": title,
            "duration": duration,
            "source_url": source_ref,
            "media_type": "youtube",
            "source_ref": video_id,
        }

    if source_mode == "local":
        from lute.media.service import ALLOWED_VIDEO_EXTS

        clean_path = (source_ref or "").strip().strip('"').strip("'")
        if not clean_path or not os.path.isfile(clean_path):
            raise ValueError(f"Local media file not found: {clean_path}")

        if on_progress:
            on_progress("Extracting audio track with ffmpeg...", 18)

        _convert_to_light_mp3(clean_path, out_mp3)
        duration = probe_audio_duration(out_mp3) or probe_audio_duration(clean_path)
        fallback_title = os.path.splitext(os.path.basename(clean_path))[0].replace("_", " ")
        ext = os.path.splitext(clean_path)[1].lower()
        media_type = "local_video" if ext in ALLOWED_VIDEO_EXTS else "local_audio"
        return out_mp3, duration, {
            "video_id": None,
            "title": fallback_title[:180],
            "duration": duration,
            "source_url": None,
            "media_type": media_type,
            "source_ref": os.path.abspath(clean_path),
        }

    raise ValueError(f"Unsupported transcription source mode: {source_mode}")


def _parse_google_duration(val):
    """Parse Google duration string (e.g. '1.240s', '12s') or numeric value to float seconds."""
    if val is None:
        return None
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val).strip()
    if not s:
        return None
    if s.endswith("s"):
        s = s[:-1]
    try:
        return float(s)
    except ValueError:
        return None


def _extract_gemini_error(resp):
    """Extract readable error message from Gemini HTTP response."""
    try:
        data = resp.json()
        err = data.get("error")
        if isinstance(err, dict):
            return err.get("message") or json.dumps(err)
        if err:
            return str(err)
    except Exception:
        pass
    return (resp.text or f"HTTP {resp.status_code}")[:400]


def _extract_gemini_word_info(resp_json):
    """
    Defensively extract word_info annotations from Gemini Interactions response.
    Scans both `outputs` and `steps[*].content`.
    """
    blocks = []
    outputs = resp_json.get("outputs")
    if isinstance(outputs, list):
        blocks.extend(outputs)
    steps = resp_json.get("steps")
    if isinstance(steps, list):
        for step in steps:
            if isinstance(step, dict):
                content = step.get("content")
                if isinstance(content, list):
                    blocks.extend(content)
                elif isinstance(content, dict):
                    blocks.append(content)

    words = []
    has_plain_text = False
    for block in blocks:
        if not isinstance(block, dict):
            continue
        content_text = block.get("text") or ""
        if content_text.strip():
            has_plain_text = True
        content_bytes = content_text.encode("utf-8")
        annotations = block.get("annotations")
        if not isinstance(annotations, list):
            continue
        for ann in annotations:
            if not isinstance(ann, dict) or ann.get("type") != "word_info":
                continue
            word_txt = (ann.get("text") or "").strip()
            if not word_txt:
                start_idx = ann.get("start_index")
                end_idx = ann.get("end_index")
                if start_idx is not None and end_idx is not None:
                    try:
                        word_txt = content_bytes[int(start_idx):int(end_idx)].decode(
                            "utf-8", errors="ignore"
                        ).strip()
                    except (TypeError, ValueError):
                        word_txt = ""
            if not word_txt:
                continue
            s = _parse_google_duration(ann.get("start_offset"))
            if s is None:
                continue
            e = _parse_google_duration(ann.get("end_offset"))
            if e is None:
                e = s + 0.1
            entry = {
                "w": word_txt,
                "s": round(max(0.0, s), 3),
                "e": round(max(s, e), 3),
            }
            spk = ann.get("speaker")
            if spk is not None and str(spk).strip():
                entry["spk"] = str(spk).strip()
            words.append(entry)

    return words, has_plain_text


def _normalize_vocab_list(raw_vocab, max_items=1000):
    """Normalize custom vocabulary list (strings separated by commas/newlines)."""
    if not raw_vocab:
        return []
    items = []
    if isinstance(raw_vocab, str):
        parts = re.split(r"[,;\n\r]+", raw_vocab)
    elif isinstance(raw_vocab, list):
        parts = []
        for x in raw_vocab:
            parts.extend(re.split(r"[,;\n\r]+", str(x or "")))
    else:
        return []

    seen = set()
    for p in parts:
        cleaned = p.strip()
        if cleaned and cleaned.lower() not in seen:
            seen.add(cleaned.lower())
            items.append(cleaned)
            if len(items) >= max_items:
                break
    return items


def transcribe_with_gemini(mp3_path, duration_sec=0.0, opts=None, is_cjk=False, on_progress=None):
    """
    Transcribe audio using Gemini Transcribe 1 (`gemini-transcribe-1`):
    1. Upload MP3 via Files API resumable upload.
    2. Call Interactions API with `background=True` and `timestamp_granularities=["word"]`.
    3. Poll until completion, parse `word_info`, group into cues.
    4. Always DELETE the uploaded remote file in `finally`.
    """
    from lute.ai.service import get_gemini_api_key
    from lute.media.service import group_words_into_cues

    opts = opts or {}
    api_key = get_gemini_api_key()
    if not api_key:
        raise ValueError("No Gemini API key configured. Open ⚙ API Keys to add your Gemini API key.")

    file_size = os.path.getsize(mp3_path)
    if file_size <= 0:
        raise ValueError("Prepared audio file is empty.")

    uploaded_file_name = None
    warnings = []

    try:
        if on_progress:
            on_progress("Uploading audio to Gemini Files API...", 35)

        start_headers = {
            "x-goog-api-key": api_key,
            "X-Goog-Upload-Protocol": "resumable",
            "X-Goog-Upload-Command": "start",
            "X-Goog-Upload-Header-Content-Length": str(file_size),
            "X-Goog-Upload-Header-Content-Type": "audio/mp3",
            "Content-Type": "application/json",
        }
        start_resp = requests.post(
            GEMINI_UPLOAD_URL,
            headers=start_headers,
            json={"file": {"display_name": "lute-audio.mp3"}},
            timeout=(15, 60),
        )
        if not start_resp.ok:
            raise RuntimeError(
                f"Gemini Files upload init failed ({start_resp.status_code}): {_extract_gemini_error(start_resp)}"
            )

        upload_url = start_resp.headers.get("X-Goog-Upload-URL")
        if not upload_url:
            raise RuntimeError("Gemini Files API did not return an X-Goog-Upload-URL header.")

        upload_headers = {
            "Content-Length": str(file_size),
            "X-Goog-Upload-Offset": "0",
            "X-Goog-Upload-Command": "upload, finalize",
        }
        with open(mp3_path, "rb") as audio_fh:
            upload_resp = requests.post(
                upload_url,
                headers=upload_headers,
                data=audio_fh,
                timeout=(20, 180),
            )
        if not upload_resp.ok:
            raise RuntimeError(
                f"Gemini Files upload failed ({upload_resp.status_code}): {_extract_gemini_error(upload_resp)}"
            )

        upload_json = upload_resp.json()
        file_info = upload_json.get("file") if isinstance(upload_json.get("file"), dict) else upload_json
        uploaded_file_name = file_info.get("name")
        file_uri = file_info.get("uri")
        if not uploaded_file_name or not file_uri:
            raise RuntimeError("Gemini Files API response missing file name or uri.")

        # Poll file state if still PROCESSING
        file_state = (file_info.get("state") or "").upper()
        if file_state == "PROCESSING":
            deadline = time.time() + 45.0
            while file_state == "PROCESSING" and time.time() < deadline:
                if on_progress:
                    on_progress("Waiting for Gemini to process uploaded audio...", 44)
                time.sleep(1.0)
                poll_file = requests.get(
                    f"{GEMINI_FILES_BASE_URL}/{uploaded_file_name}",
                    headers={"x-goog-api-key": api_key},
                    timeout=20,
                )
                if not poll_file.ok:
                    raise RuntimeError(
                        f"Gemini file status check failed ({poll_file.status_code}): {_extract_gemini_error(poll_file)}"
                    )
                poll_json = poll_file.json()
                p_info = poll_json.get("file") if isinstance(poll_json.get("file"), dict) else poll_json
                file_state = (p_info.get("state") or "").upper()
                if file_state == "ACTIVE":
                    file_uri = p_info.get("uri") or file_uri
                    break
            if file_state == "FAILED":
                raise RuntimeError("Gemini Files API failed to process the audio file.")
            if file_state == "PROCESSING":
                raise RuntimeError("Timed out waiting for Gemini Files API to finish processing audio.")

        # Build transcription config
        mode_cfg = {
            "type": "verbatim",
            "timestamp_granularities": ["word"],
        }
        if opts.get("diarize"):
            if duration_sec and duration_sec > 900:
                warnings.append(
                    "Speaker diarization disabled: Gemini Transcribe 1 limits diarization to 15 min."
                )
            else:
                mode_cfg["diarization_mode"] = "speaker"

        t_cfg = {"mode": mode_cfg}

        lang_codes = opts.get("language_codes") or []
        if isinstance(lang_codes, str):
            lang_codes = [c.strip() for c in lang_codes.split(",") if c.strip()]
        if lang_codes:
            t_cfg["language_codes"] = [str(c).strip() for c in lang_codes if str(c).strip()]

        vocab = _normalize_vocab_list(opts.get("custom_vocabulary"), max_items=1000)
        if vocab:
            t_cfg["custom_vocabulary"] = vocab

        def _post_interaction(transcription_cfg):
            payload = {
                "model": "gemini-transcribe-1",
                "input": [{"type": "audio", "uri": file_uri, "mime_type": "audio/mp3"}],
                "background": True,
                "generation_config": {"transcription_config": transcription_cfg},
            }
            return requests.post(
                GEMINI_INTERACTIONS_URL,
                headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
                json=payload,
                timeout=(15, 90),
            )

        if on_progress:
            on_progress("Starting Gemini Transcribe 1 job...", 52)

        int_resp = _post_interaction(t_cfg)
        # Defensive compatibility fallback if custom_vocabulary conflicts with timestamps/diarization
        if int_resp.status_code == 400 and "custom_vocabulary" in t_cfg:
            t_cfg_fallback = dict(t_cfg)
            t_cfg_fallback.pop("custom_vocabulary", None)
            int_resp = _post_interaction(t_cfg_fallback)
            if int_resp.ok:
                warnings.append(
                    "Custom vocabulary was omitted because Gemini Transcribe 1 does not support it together with word timestamps / diarization."
                )

        if not int_resp.ok:
            raise RuntimeError(
                f"Gemini Transcribe 1 error ({int_resp.status_code}): {_extract_gemini_error(int_resp)}"
            )

        data = int_resp.json()
        interaction_id = data.get("id") or data.get("name")
        status = (data.get("status") or "").lower()

        if status not in ("completed", "failed", "cancelled") and interaction_id:
            # Handle names like "interactions/abc123"
            clean_id = str(interaction_id).split("/")[-1]
            deadline = time.time() + 300.0
            poll_count = 0
            while status not in ("completed", "failed", "cancelled") and time.time() < deadline:
                pct = min(88, 56 + int((poll_count * 3)))
                if on_progress:
                    on_progress("Transcribing with Gemini Transcribe 1...", pct)
                time.sleep(1.5)
                poll_count += 1
                poll_resp = requests.get(
                    f"{GEMINI_INTERACTIONS_URL}/{clean_id}",
                    headers={"x-goog-api-key": api_key},
                    timeout=(15, 45),
                )
                if not poll_resp.ok:
                    raise RuntimeError(
                        f"Gemini polling error ({poll_resp.status_code}): {_extract_gemini_error(poll_resp)}"
                    )
                data = poll_resp.json()
                status = (data.get("status") or "").lower()

            if status not in ("completed", "failed", "cancelled"):
                raise RuntimeError("Gemini Transcribe 1 timed out after 300 seconds.")

        if status in ("failed", "cancelled"):
            err_detail = data.get("error") or data.get("status_message") or status
            raise RuntimeError(f"Gemini Transcribe 1 {status}: {err_detail}")

        if on_progress:
            on_progress("Processing word timestamps...", 93)

        words, has_plain_text = _extract_gemini_word_info(data)
        if not words:
            if has_plain_text:
                raise RuntimeError(
                    "Gemini Transcribe 1 returned transcript text without word_info timestamp annotations."
                )
            raise RuntimeError("Gemini Transcribe 1 returned an empty transcription.")

        cues = group_words_into_cues(
            words,
            is_cjk=is_cjk,
            prefix_speakers=bool(opts.get("prefix_speakers")),
        )
        if not cues:
            raise RuntimeError("No readable subtitle cues could be constructed from Gemini output.")

        return {
            "cues": cues,
            "warnings": warnings,
            "has_word_timings": True,
        }
    finally:
        if uploaded_file_name:
            try:
                requests.delete(
                    f"{GEMINI_FILES_BASE_URL}/{uploaded_file_name}",
                    headers={"x-goog-api-key": api_key},
                    timeout=15,
                )
            except Exception:
                pass


def _parse_bool(val, default=False):
    if val is None:
        return default
    if isinstance(val, bool):
        return val
    s = str(val).strip().lower()
    if s in ("1", "true", "yes", "on"):
        return True
    if s in ("0", "false", "no", "off"):
        return False
    return default


def transcribe_with_deepgram(mp3_path, duration_sec=0.0, opts=None, is_cjk=False, on_progress=None):
    """
    Transcribe audio using Deepgram REST `/v1/listen` (`nova-3` or `nova-2`).
    Preserves word-level timestamps and uses `diarize_model=latest` (not legacy `diarize=true`).
    """
    from lute.ai.service import get_setting
    from lute.media.service import _sanitize_cue_text, group_words_into_cues

    opts = opts or {}
    api_key = (get_setting("deepgram_api_key", "") or "").strip()
    if not api_key:
        raise ValueError("No Deepgram API key configured. Open ⚙ API Keys to add your Deepgram API key.")

    model = str(opts.get("model") or "nova-3").strip().lower()
    if model not in ("nova-3", "nova-2"):
        model = "nova-3"

    params = [("model", model)]

    lang_mode = str(opts.get("lang_mode") or "book").strip().lower()
    if lang_mode == "auto":
        params.append(("detect_language", "true"))
    elif lang_mode == "multi":
        params.append(("language", "multi"))
        raw_hints = opts.get("language_hints") or []
        if isinstance(raw_hints, str):
            raw_hints = [h.strip() for h in re.split(r"[,;\s]+", raw_hints) if h.strip()]
        for hint in raw_hints:
            h_clean = str(hint).strip()
            if h_clean:
                params.append(("language_hint", h_clean))
    else:
        lang_code = str(opts.get("language") or "").strip()
        if lang_code:
            params.append(("language", lang_code))
        else:
            params.append(("detect_language", "true"))

    smart_format = _parse_bool(opts.get("smart_format"), True)
    punctuate = _parse_bool(opts.get("punctuate"), True)
    utterances = _parse_bool(opts.get("utterances"), True)
    numerals = _parse_bool(opts.get("numerals"), False)
    filler_words = _parse_bool(opts.get("filler_words"), False)
    profanity_filter = _parse_bool(opts.get("profanity_filter"), False)
    diarize = _parse_bool(opts.get("diarize"), False)
    prefix_speakers = _parse_bool(opts.get("prefix_speakers"), False)

    params.append(("smart_format", "true" if smart_format else "false"))
    params.append(("punctuate", "true" if punctuate else "false"))
    params.append(("utterances", "true" if utterances else "false"))
    if utterances:
        raw_utt_split = opts.get("utt_split")
        if raw_utt_split not in (None, ""):
            try:
                utt_val = float(raw_utt_split)
                if 0.1 <= utt_val <= 5.0:
                    params.append(("utt_split", str(round(utt_val, 2))))
            except (TypeError, ValueError):
                pass
    params.append(("numerals", "true" if numerals else "false"))
    params.append(("filler_words", "true" if filler_words else "false"))
    params.append(("profanity_filter", "true" if profanity_filter else "false"))

    if diarize:
        params.append(("diarize_model", "latest"))

    vocab = _normalize_vocab_list(opts.get("custom_vocabulary"), max_items=1000)
    vocab_param = "keyterm" if model == "nova-3" else "keywords"
    for term in vocab:
        params.append((vocab_param, term))

    extra_str = str(opts.get("extra_params") or "").strip().lstrip("?")
    if extra_str:
        for k, v in urllib.parse.parse_qsl(extra_str, keep_blank_values=False):
            if _EXTRA_KEY_RE.match(k):
                params.append((k, v))

    if on_progress:
        on_progress(f"Uploading & transcribing with Deepgram ({model})...", 45)

    headers = {
        "Authorization": f"Token {api_key}",
        "Content-Type": "audio/mpeg",
    }
    with open(mp3_path, "rb") as audio_fh:
        resp = requests.post(
            DEEPGRAM_LISTEN_URL,
            params=params,
            headers=headers,
            data=audio_fh,
            timeout=(15, 240),
        )

    if not resp.ok:
        err_msg = resp.text[:400]
        try:
            err_json = resp.json()
            err_msg = err_json.get("err_msg") or err_json.get("message") or err_msg
        except Exception:
            pass
        raise RuntimeError(f"Deepgram API error ({resp.status_code}): {err_msg}")

    if on_progress:
        on_progress("Processing word timestamps...", 92)

    data = resp.json()
    results = data.get("results") or {}
    warnings = []

    def _norm_dg_word(w):
        txt = (w.get("punctuated_word") or w.get("word") or "").strip()
        if not txt:
            return None
        s = float(w.get("start") or 0.0)
        e = float(w.get("end") or s + 0.1)
        item = {
            "w": txt,
            "s": round(max(0.0, s), 3),
            "e": round(max(s, e), 3),
        }
        spk = w.get("speaker")
        if spk is not None:
            try:
                item["spk"] = f"Speaker {int(spk) + 1}"
            except (TypeError, ValueError):
                item["spk"] = str(spk).strip()
        return item

    cues = []
    raw_utterances = results.get("utterances") or []
    if isinstance(raw_utterances, list) and raw_utterances:
        all_speakers = set()
        for utt in raw_utterances:
            if utt.get("speaker") is not None:
                try:
                    all_speakers.add(f"Speaker {int(utt['speaker']) + 1}")
                except (TypeError, ValueError):
                    all_speakers.add(str(utt["speaker"]).strip())
            for w in (utt.get("words") or []):
                if w.get("speaker") is not None:
                    try:
                        all_speakers.add(f"Speaker {int(w['speaker']) + 1}")
                    except (TypeError, ValueError):
                        all_speakers.add(str(w["speaker"]).strip())
        multi_speaker = len(all_speakers) > 1

        for utt in raw_utterances:
            utt_words = [nw for nw in (_norm_dg_word(w) for w in (utt.get("words") or [])) if nw]
            utt_text = _sanitize_cue_text(utt.get("transcript") or "", is_cjk=is_cjk)
            if not utt_text and utt_words:
                joiner = "" if is_cjk else " "
                utt_text = _sanitize_cue_text(joiner.join(w["w"] for w in utt_words), is_cjk=is_cjk)
            if not utt_text:
                continue

            too_long = (len(utt_text) > 65) if is_cjk else (len(utt_text.split()) > 24)
            if too_long and utt_words:
                sub_cues = group_words_into_cues(
                    utt_words,
                    is_cjk=is_cjk,
                    prefix_speakers=prefix_speakers and multi_speaker,
                )
                cues.extend(sub_cues)
            else:
                start_sec = round(max(0.0, float(utt.get("start") or (utt_words[0]["s"] if utt_words else 0.0))), 3)
                end_sec = round(max(start_sec + 0.2, float(utt.get("end") or (utt_words[-1]["e"] if utt_words else start_sec + 0.2))), 3)
                if prefix_speakers and multi_speaker:
                    spk_label = None
                    if utt.get("speaker") is not None:
                        try:
                            spk_label = f"Speaker {int(utt['speaker']) + 1}"
                        except (TypeError, ValueError):
                            spk_label = str(utt["speaker"]).strip()
                    elif utt_words and utt_words[0].get("spk"):
                        spk_label = utt_words[0]["spk"]
                    if spk_label and not utt_text.startswith(f"[{spk_label}]"):
                        utt_text = f"[{spk_label}] {utt_text}"
                cue_obj = {
                    "start_sec": start_sec,
                    "end_sec": end_sec,
                    "text": utt_text,
                }
                if utt_words:
                    cue_obj["words"] = utt_words
                cues.append(cue_obj)
    else:
        channels = results.get("channels") or []
        alt = (channels[0].get("alternatives") or [{}])[0] if channels else {}
        dg_words = [nw for nw in (_norm_dg_word(w) for w in (alt.get("words") or [])) if nw]
        if not dg_words:
            raise RuntimeError("Deepgram returned no words for this audio.")
        cues = group_words_into_cues(dg_words, is_cjk=is_cjk, prefix_speakers=prefix_speakers)

    # Ensure monotonic non-overlapping timestamps
    for idx in range(len(cues) - 1):
        if cues[idx]["end_sec"] > cues[idx + 1]["start_sec"]:
            cues[idx]["end_sec"] = cues[idx + 1]["start_sec"]

    if not cues:
        raise RuntimeError("No readable subtitle cues could be constructed from Deepgram output.")

    return {
        "cues": cues,
        "warnings": warnings,
        "has_word_timings": any(bool(c.get("words")) for c in cues),
    }


def start_transcription_job(
    app,
    mode,
    youtube_url,
    media_path,
    provider,
    language_id,
    is_cjk,
    options,
    upload_token=None,
    suggested_title=None,
):
    """Launch a background transcription job and return its `job_id`."""
    job_id = uuid.uuid4().hex
    now = time.time()
    with _LOCK:
        _purge_expired_locked(now)
        _JOBS[job_id] = {
            "status": "queued",
            "stage": "Queued...",
            "progress_pct": 5,
            "error": None,
            "warnings": [],
            "result": None,
            "updated_at": now,
        }

    def _on_progress(stage, pct):
        _update_job(job_id, status="running", stage=stage, progress_pct=int(pct))

    def _worker():
        workdir = tempfile.mkdtemp(prefix="lute_tr_")
        try:
            with app.app_context():
                _update_job(job_id, status="running", stage="Preparing audio...", progress_pct=8)
                source_ref = youtube_url if mode == "youtube" else media_path
                mp3_path, duration_sec, meta = prepare_audio_mp3(
                    mode, source_ref, workdir, on_progress=_on_progress
                )

                if provider == "gemini":
                    tr_res = transcribe_with_gemini(
                        mp3_path,
                        duration_sec=duration_sec,
                        opts=options,
                        is_cjk=is_cjk,
                        on_progress=_on_progress,
                    )
                elif provider == "deepgram":
                    tr_res = transcribe_with_deepgram(
                        mp3_path,
                        duration_sec=duration_sec,
                        opts=options,
                        is_cjk=is_cjk,
                        on_progress=_on_progress,
                    )
                else:
                    raise ValueError(f"Unsupported transcription provider: {provider}")

                raw_cues = tr_res["cues"]
                has_words = bool(tr_res.get("has_word_timings"))
                warnings = list(tr_res.get("warnings") or [])

                preview_entry = {
                    "source": "ai",
                    "mode": mode,
                    "provider": provider,
                    "language_id": int(language_id) if language_id else None,
                    "video_id": meta.get("video_id"),
                    "title": (suggested_title or meta.get("title")),
                    "duration": float(duration_sec or (raw_cues[-1]["end_sec"] if raw_cues else 0.0)),
                    "source_ref": meta.get("source_ref"),
                    "source_url": meta.get("source_url"),
                    "media_type": meta.get("media_type"),
                    "upload_token": upload_token or None,
                    "raw_cues": raw_cues,
                    "has_word_timings": has_words,
                }
                preview_token = store_preview_cache(preview_entry)

                result = {
                    "preview_token": preview_token,
                    "title": preview_entry["title"],
                    "duration": preview_entry["duration"],
                    "video_id": preview_entry["video_id"],
                    "media_type": preview_entry["media_type"],
                    "source_ref": preview_entry["source_ref"],
                    "source_url": preview_entry["source_url"],
                    "upload_token": preview_entry["upload_token"],
                    "raw_cues": raw_cues,
                    "provider": provider,
                    "has_word_timings": has_words,
                }
                _update_job(
                    job_id,
                    status="done",
                    stage="Transcription ready",
                    progress_pct=100,
                    warnings=warnings,
                    error=None,
                    result=result,
                )
        except Exception as exc:
            _update_job(
                job_id,
                status="error",
                stage="Transcription failed",
                progress_pct=0,
                error=str(exc),
            )
        finally:
            shutil.rmtree(workdir, ignore_errors=True)

    t = threading.Thread(target=_worker, daemon=True)
    t.start()
    return job_id
