"""
Blueprint routes for Sidecar Media Sync (/media/import, /media/api/*, /media/stream/*).
"""

import json
import mimetypes
import os
import re
from flask import Blueprint, current_app, flash, jsonify, redirect, render_template, request, send_file

import lute.utils.formutils
from lute.ai.service import get_gemini_api_key, get_setting, set_setting
from lute.book.model import Repository as BookModelRepository
from lute.db import db
from lute.models.language import Language
from lute.models.repositories import UserSettingRepository
from lute.media.service import (
    ALLOWED_AUDIO_EXTS,
    ALLOWED_MEDIA_EXTS,
    ALLOWED_VIDEO_EXTS,
    LANG_BCP47_MAP,
    LANG_ISO_MAP,
    MAX_COVER_BYTES,
    analyze_cues_difficulty,
    browse_local_media_dir,
    cleanup_stale_upload_staging,
    create_synced_book,
    delete_book_cover,
    delete_staged_media_upload,
    extract_local_subtitles,
    extract_youtube_video_id,
    fetch_image_bytes_from_url,
    fetch_youtube_metadata_and_subtitles,
    fetch_youtube_subtitle_track,
    find_sibling_subtitle,
    get_all_book_cues,
    get_book_cover_info,
    get_book_media,
    get_local_media_root,
    get_media_duration,
    get_page_cues,
    get_staged_media_upload,
    get_suggested_local_dirs,
    inspect_youtube_video,
    is_cjk_language,
    merge_short_cues,
    parse_subtitle_cues,
    promote_staged_media_upload,
    resolve_safe_local_path,
    save_book_cover_bytes,
    save_book_media_progress,
    save_staged_media_upload,
    set_local_media_root,
)
from lute.media.transcribe import (
    get_preview_cache,
    get_transcription_job,
    start_transcription_job,
    store_preview_cache,
)

bp = Blueprint("media", __name__, url_prefix="/media")


def _parse_book_tags(raw_value):
    """Parse Tagify JSON input (or comma-separated fallback) into a list of tag strings."""
    raw = (raw_value or "").strip()
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        if isinstance(parsed, list):
            tags = []
            for item in parsed:
                val = item.get("value") if isinstance(item, dict) else item
                cleaned = str(val or "").strip()
                if cleaned:
                    tags.append(cleaned)
            return tags
    except (ValueError, TypeError):
        pass
    return [t.strip() for t in raw.split(",") if t.strip()]


def _parse_words_per_page(raw_value, default=250):
    """Parse and validate Words per page (1..1500)."""
    raw = (raw_value or "").strip()
    if not raw:
        return default
    try:
        val = int(raw)
    except ValueError as e:
        raise ValueError("Words per page must be a number between 1 and 1500.") from e
    if val < 1 or val > 1500:
        raise ValueError("Words per page must be a number between 1 and 1500.")
    return val


def _mask_key(key_str):
    k = (key_str or "").strip()
    if not k:
        return ""
    if len(k) > 8:
        return "••••••••" + k[-4:]
    return "••••••••"


def _parse_bool_flag(val, default=False):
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


def _preferred_isos_from_choices(lang_choices):
    isos = []
    for _, lname in (lang_choices or []):
        iso = LANG_ISO_MAP.get((lname or "").strip().lower())
        if iso and iso not in isos:
            isos.append(iso)
    return isos


def _extract_first_http_url(*candidates):
    """Extract the first http(s) URL from candidate strings, trimming trailing punctuation."""
    for raw in candidates:
        s = (raw or "").strip()
        if not s:
            continue
        m = re.search(r"https?://\S+", s, re.IGNORECASE)
        if m:
            cleaned = m.group(0).rstrip(".,;:!?)]}>\"'")
            if cleaned:
                return cleaned
    return ""


def _apply_line_grouping(raw_cues, line_grouping, lang):
    if (line_grouping or "original").strip().lower() == "smart":
        return merge_short_cues(raw_cues, is_cjk=is_cjk_language(lang))
    return list(raw_cues)


@bp.route("/import", methods=["GET", "POST"])
def import_media():
    """Render and handle YouTube / Local Video+Audio smart import."""
    lang_choices = lute.utils.formutils.language_choices(db.session)
    usrepo = UserSettingRepository(db.session)
    try:
        current_lang_id = int(usrepo.get_value("current_language_id"))
    except Exception:
        current_lang_id = lang_choices[0][0] if lang_choices else 1

    book_tags_whitelist = BookModelRepository(db.session).get_book_tags()
    book_tags_value = ""
    threshold_page_tokens = 250

    if request.method == "POST":
        mode = (request.form.get("mode") or "youtube").strip()
        subtitle_source = (request.form.get("subtitle_source") or "").strip().lower()
        line_grouping = (request.form.get("line_grouping") or "original").strip().lower()
        preview_token = (request.form.get("preview_token") or "").strip()
        track_code = (request.form.get("track_code") or "").strip()
        track_is_auto = _parse_bool_flag(request.form.get("track_is_auto"), False)
        inspected_title = (request.form.get("inspected_title") or "").strip()
        raw_inspected_dur = (request.form.get("inspected_duration") or "").strip()
        try:
            inspected_duration = float(raw_inspected_dur) if raw_inspected_dur else 0.0
        except ValueError:
            inspected_duration = 0.0

        language_id = request.form.get("language_id", current_lang_id)
        custom_title = (request.form.get("title") or "").strip()
        book_tags_value = request.form.get("book_tags", "")
        raw_wpp = (request.form.get("threshold_page_tokens") or "").strip()
        threshold_page_tokens = raw_wpp or 250

        try:
            parsed_tags = _parse_book_tags(book_tags_value)
            words_per_page = _parse_words_per_page(raw_wpp)
            lang = db.session.get(Language, int(language_id))
            if not lang:
                raise ValueError(f"Language ID {language_id} not found.")

            cached = get_preview_cache(preview_token) if preview_token else None

            if mode == "youtube":
                yt_url = (request.form.get("youtube_url") or "").strip()
                sub_lang = (request.form.get("sub_lang") or "").strip()
                if not yt_url:
                    raise ValueError("Please enter a YouTube URL.")
                video_id = extract_youtube_video_id(yt_url)
                if not video_id:
                    raise ValueError("Invalid YouTube URL. Could not extract video ID.")

                sub_file = request.files.get("subtitle_file")
                has_uploaded_file = bool(sub_file and sub_file.filename)

                raw_cues = None
                resolved_title = custom_title or inspected_title
                resolved_duration = inspected_duration

                # Reuse cached preview cues if matching this YouTube video
                if cached and cached.get("raw_cues"):
                    cached_vid = cached.get("video_id")
                    cached_mode = cached.get("mode") or "youtube"
                    if (cached_vid == video_id or (cached_mode == "youtube" and not cached_vid)) and (
                        not subtitle_source or cached.get("source") in (subtitle_source, "youtube_track", "subtitle_file", "ai")
                    ):
                        raw_cues = cached["raw_cues"]
                        if not resolved_title and cached.get("title"):
                            resolved_title = cached["title"]
                        if not resolved_duration and cached.get("duration"):
                            resolved_duration = float(cached["duration"])

                if raw_cues is None:
                    if subtitle_source == "upload" or has_uploaded_file:
                        if not has_uploaded_file:
                            raise ValueError("Please select a .srt or .vtt subtitle file.")
                        raw_bytes = sub_file.stream.read()
                        if not raw_bytes:
                            raise ValueError("Uploaded subtitle file is empty.")
                        raw_text = raw_bytes.decode("utf-8-sig", errors="replace")
                        raw_cues = parse_subtitle_cues(raw_text)
                        if not raw_cues:
                            raise ValueError("Subtitle file contained no readable text cues.")
                        if not resolved_title:
                            try:
                                meta_info = inspect_youtube_video(
                                    yt_url, preferred_isos=_preferred_isos_from_choices(lang_choices)
                                )
                                resolved_title = meta_info.get("title") or f"YouTube ({video_id})"
                                if not resolved_duration:
                                    resolved_duration = float(meta_info.get("duration") or 0.0)
                            except Exception:
                                resolved_title = f"YouTube ({video_id})"
                    elif track_code:
                        raw_cues = fetch_youtube_subtitle_track(
                            video_id, track_code, is_auto=track_is_auto
                        )
                        if not resolved_title:
                            resolved_title = f"YouTube ({video_id})"
                    elif subtitle_source == "ai":
                        raise ValueError("Please run 'Generate & Preview Subtitles' before importing.")
                    else:
                        lang_name = dict(lang_choices).get(int(language_id), "French")
                        meta = fetch_youtube_metadata_and_subtitles(
                            yt_url, language_name=lang_name, sub_lang_override=sub_lang
                        )
                        raw_cues = meta["cues"]
                        resolved_title = resolved_title or meta["title"]
                        resolved_duration = resolved_duration or float(meta["duration"] or 0.0)

                final_cues = _apply_line_grouping(raw_cues, line_grouping, lang)
                if not resolved_duration and final_cues:
                    resolved_duration = float(final_cues[-1]["end_sec"])

                book = create_synced_book(
                    session=db.session,
                    language_id=language_id,
                    title=resolved_title or f"YouTube ({video_id})",
                    media_type="youtube",
                    source_ref=video_id,
                    cues=final_cues,
                    source_url=yt_url,
                    duration_sec=resolved_duration,
                    tags=parsed_tags,
                    words_per_page=words_per_page,
                )
                return redirect(f"/read/{book.id}/page/1", 302)

            if mode == "local":
                upload_token = (request.form.get("upload_token") or "").strip()
                media_path = (request.form.get("media_path") or "").strip().strip('"').strip("'")
                staged_duration = 0.0
                promoted_path = None

                if upload_token:
                    staged = get_staged_media_upload(upload_token)
                    if not staged or not os.path.isfile(staged["staged_path"]):
                        raise ValueError("Uploaded media file expired or was not found. Please upload it again.")
                    working_path = staged["staged_path"]
                    _, ext = os.path.splitext(working_path)
                    ext = ext.lower()
                    if ext not in ALLOWED_MEDIA_EXTS:
                        raise ValueError(
                            f"Unsupported file extension '{ext}'. Allowed: {', '.join(sorted(ALLOWED_MEDIA_EXTS))}"
                        )
                    fallback_title = staged.get("suggested_title") or "Uploaded media"
                    staged_duration = float(staged.get("duration_sec") or 0.0)
                else:
                    if not media_path:
                        raise ValueError("Please select a local file, upload a file, or enter its absolute path.")
                    if not os.path.isfile(media_path):
                        raise ValueError(f"File not found: {media_path}")
                    _, ext = os.path.splitext(media_path)
                    ext = ext.lower()
                    if ext not in ALLOWED_MEDIA_EXTS:
                        raise ValueError(
                            f"Unsupported file extension '{ext}'. Allowed: {', '.join(sorted(ALLOWED_MEDIA_EXTS))}"
                        )
                    working_path = os.path.abspath(media_path)
                    fallback_title = os.path.splitext(os.path.basename(media_path))[0].replace("_", " ")

                raw_cues = None
                cached_duration = 0.0

                if cached and cached.get("raw_cues"):
                    cached_ref = cached.get("source_ref")
                    cached_src = cached.get("source")
                    if cached_src == "subtitle_file":
                        raw_cues = cached["raw_cues"]
                        cached_duration = float(cached.get("duration") or 0.0)
                    elif cached_src == "local_sibling" and (not cached_ref or cached_ref == working_path):
                        raw_cues = cached["raw_cues"]
                        cached_duration = float(cached.get("duration") or 0.0)
                    elif cached_src == "ai" and (
                        (upload_token and cached.get("upload_token") == upload_token)
                        or (not cached_ref or cached_ref == working_path)
                    ):
                        raw_cues = cached["raw_cues"]
                        cached_duration = float(cached.get("duration") or 0.0)

                if raw_cues is None:
                    if subtitle_source == "ai":
                        raise ValueError("Please run 'Generate & Preview Subtitles' before importing.")
                    sub_file = request.files.get("subtitle_file")
                    raw_cues = extract_local_subtitles(
                        working_path,
                        uploaded_subtitle_stream=sub_file.stream if sub_file and sub_file.filename else None,
                        uploaded_filename=sub_file.filename if sub_file else None,
                    )

                final_cues = _apply_line_grouping(raw_cues, line_grouping, lang)
                media_type = "local_video" if ext in ALLOWED_VIDEO_EXTS else "local_audio"
                duration = cached_duration or staged_duration or get_media_duration(working_path) or (
                    final_cues[-1]["end_sec"] if final_cues else 0.0
                )

                final_source_ref = working_path
                if upload_token:
                    promoted_path, _ = promote_staged_media_upload(upload_token)
                    final_source_ref = promoted_path

                try:
                    book = create_synced_book(
                        session=db.session,
                        language_id=language_id,
                        title=custom_title or fallback_title,
                        media_type=media_type,
                        source_ref=final_source_ref,
                        cues=final_cues,
                        source_url=None,
                        duration_sec=duration,
                        tags=parsed_tags,
                        words_per_page=words_per_page,
                    )
                except Exception:
                    if promoted_path and os.path.isfile(promoted_path):
                        try:
                            os.remove(promoted_path)
                        except OSError:
                            pass
                    raise
                return redirect(f"/read/{book.id}/page/1", 302)

            raise ValueError(f"Unknown import mode: {mode}")

        except Exception as e:
            flash(f"Media import error: {str(e)}", "notice")

    arg_url = request.args.get("url") or ""
    arg_text = request.args.get("text") or ""
    arg_title = (request.args.get("title") or "").strip()
    initial_url = _extract_first_http_url(arg_url, arg_text)
    initial_title = "" if (not arg_title or re.match(r"^https?://", arg_title, re.I)) else arg_title

    return render_template(
        "media/import.html",
        language_choices=lang_choices,
        current_language_id=current_lang_id,
        tags=book_tags_whitelist,
        book_tags_value=book_tags_value,
        threshold_page_tokens=threshold_page_tokens,
        lang_iso_map=LANG_ISO_MAP,
        lang_bcp47_map=LANG_BCP47_MAP,
        has_gemini_key=bool(get_gemini_api_key()),
        has_deepgram_key=bool((get_setting("deepgram_api_key", "") or "").strip()),
        initial_url=initial_url,
        initial_title=initial_title,
        local_root_dir=get_local_media_root(),
    )


@bp.route("/api/local/config", methods=["GET", "POST"])
def api_local_config():
    """Get or save the configured local media library root folder."""
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        raw_root = data.get("root_dir", "")
        try:
            saved = set_local_media_root(raw_root)
            return jsonify({
                "ok": True,
                "root_dir": saved,
                "suggestions": get_suggested_local_dirs(),
            })
        except ValueError as e:
            return jsonify({"ok": False, "error": str(e)}), 400
    return jsonify({
        "ok": True,
        "root_dir": get_local_media_root(),
        "suggestions": get_suggested_local_dirs(),
    })


@bp.route("/api/local/browse", methods=["GET"])
def api_local_browse():
    """List folders and media files inside the configured local media root."""
    sub = request.args.get("sub", "")
    query = request.args.get("q", "")
    try:
        result = browse_local_media_dir(sub_path=sub, query=query)
        return jsonify({"ok": True, **result})
    except PermissionError as e:
        return jsonify({"ok": False, "error": str(e)}), 403
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


@bp.route("/api/local/upload", methods=["POST"])
def api_local_upload():
    """Stage a browser-uploaded audio/video file in DATAPATH/media_uploads/_tmp/."""
    media_file = request.files.get("media_file")
    if not media_file or not media_file.filename:
        return jsonify({"ok": False, "error": "No media file uploaded."}), 400
    try:
        cleanup_stale_upload_staging(max_age_hours=24)
        meta = save_staged_media_upload(media_file)
        return jsonify({"ok": True, **meta})
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


@bp.route("/api/local/upload/<upload_token>", methods=["DELETE"])
def api_local_upload_delete(upload_token):
    """Remove a staged upload file before importing."""
    delete_staged_media_upload(upload_token)
    return jsonify({"ok": True})


@bp.route("/api/import/inspect-youtube", methods=["POST"])
def api_inspect_youtube():
    """Step 1 preview: inspect YouTube metadata and available manual/auto subtitle tracks."""
    data = request.get_json(silent=True) or {}
    url = (data.get("url") or "").strip()
    if not url:
        return jsonify({"ok": False, "error": "Please enter a YouTube URL."}), 400
    try:
        lang_choices = lute.utils.formutils.language_choices(db.session)
        preferred_isos = _preferred_isos_from_choices(lang_choices)
        meta = inspect_youtube_video(url, preferred_isos=preferred_isos)
        return jsonify({"ok": True, **meta})
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400
    except Exception as e:
        status = 429 if ("HTTP Error 429" in str(e) or "429" in str(e)) else 500
        return jsonify({"ok": False, "error": str(e)}), status


@bp.route("/api/import/preview-cues", methods=["POST"])
def api_preview_cues():
    """
    Step 2 preview: fetch/parse subtitles (or reuse cached preview_token),
    optionally apply Smart Sentences grouping, and return strictly read-only % Known stats.
    """
    if request.is_json:
        data = request.get_json(silent=True) or {}
        source = (data.get("source") or "").strip().lower()
        language_id = data.get("language_id")
        line_grouping = (data.get("line_grouping") or "original").strip().lower()
        raw_wpp = data.get("words_per_page", 250)
        preview_token = (data.get("preview_token") or "").strip()
        video_id = (data.get("video_id") or "").strip()
        track_code = (data.get("track_code") or "").strip()
        is_auto = _parse_bool_flag(data.get("is_auto"), False)
        rel_path = (data.get("rel_path") or "").strip()
        media_path = (data.get("media_path") or "").strip().strip('"').strip("'")
    else:
        source = (request.form.get("source") or "").strip().lower()
        language_id = request.form.get("language_id")
        line_grouping = (request.form.get("line_grouping") or "original").strip().lower()
        raw_wpp = request.form.get("words_per_page", 250)
        preview_token = (request.form.get("preview_token") or "").strip()
        video_id = (request.form.get("video_id") or "").strip()
        track_code = (request.form.get("track_code") or "").strip()
        is_auto = _parse_bool_flag(request.form.get("is_auto"), False)
        rel_path = (request.form.get("rel_path") or "").strip()
        media_path = (request.form.get("media_path") or "").strip().strip('"').strip("'")

    try:
        words_per_page = _parse_words_per_page(str(raw_wpp))
        if not language_id:
            raise ValueError("Missing language_id.")
        lang = db.session.get(Language, int(language_id))
        if not lang:
            raise ValueError(f"Language ID {language_id} not found.")

        cached = None
        if source == "cached" or (not source and preview_token):
            cached = get_preview_cache(preview_token)
            if not cached or not cached.get("raw_cues"):
                return jsonify({"ok": False, "error": "Preview session expired. Please re-select the subtitle source."}), 404
            raw_cues = cached["raw_cues"]
            out_token = preview_token
            has_word_timings = bool(cached.get("has_word_timings"))
        elif source == "youtube_track":
            if not video_id or not track_code:
                raise ValueError("Missing video_id or track_code.")
            raw_cues = fetch_youtube_subtitle_track(video_id, track_code, is_auto=is_auto)
            has_word_timings = False
            out_token = store_preview_cache({
                "source": "youtube_track",
                "mode": "youtube",
                "video_id": video_id,
                "track_code": track_code,
                "is_auto": is_auto,
                "raw_cues": raw_cues,
                "has_word_timings": has_word_timings,
            })
        elif source == "subtitle_file":
            sub_file = request.files.get("subtitle_file")
            if not sub_file or not sub_file.filename:
                raise ValueError("No subtitle file uploaded.")
            raw_bytes = sub_file.stream.read()
            if not raw_bytes:
                raise ValueError("Uploaded subtitle file is empty.")
            raw_text = raw_bytes.decode("utf-8-sig", errors="replace")
            raw_cues = parse_subtitle_cues(raw_text)
            if not raw_cues:
                raise ValueError("Subtitle file contained no readable text cues.")
            has_word_timings = False
            out_token = store_preview_cache({
                "source": "subtitle_file",
                "video_id": video_id or None,
                "raw_cues": raw_cues,
                "has_word_timings": has_word_timings,
            })
        elif source == "local_sibling":
            if rel_path:
                resolved_path = resolve_safe_local_path(rel_path)
            elif media_path:
                resolved_path = os.path.abspath(media_path)
            else:
                raise ValueError("Missing rel_path or media_path.")
            if not os.path.isfile(resolved_path):
                raise ValueError(f"File not found: {resolved_path}")
            ext = os.path.splitext(resolved_path)[1].lower()
            if ext not in ALLOWED_MEDIA_EXTS:
                raise ValueError(
                    f"Unsupported file extension '{ext}'. Allowed: {', '.join(sorted(ALLOWED_MEDIA_EXTS))}"
                )
            sib_path = find_sibling_subtitle(resolved_path)
            if not sib_path:
                raise ValueError("No sibling .srt or .vtt subtitle found next to this file.")
            with open(sib_path, "r", encoding="utf-8-sig", errors="replace") as f:
                raw_cues = parse_subtitle_cues(f.read())
            if not raw_cues:
                raise ValueError(f"Sibling subtitle '{os.path.basename(sib_path)}' contained no readable text cues.")
            subtitle_name = os.path.basename(sib_path)
            has_word_timings = False
            out_token = store_preview_cache({
                "source": "local_sibling",
                "mode": "local",
                "source_ref": os.path.abspath(resolved_path),
                "subtitle_name": subtitle_name,
                "raw_cues": raw_cues,
                "has_word_timings": has_word_timings,
            })
        else:
            raise ValueError(f"Unsupported preview source: {source or 'none'}")

        effective_cues = _apply_line_grouping(raw_cues, line_grouping, lang)
        difficulty = analyze_cues_difficulty(
            db.session, lang.id, effective_cues, words_per_page=words_per_page
        )
        resp_payload = {
            "ok": True,
            "preview_token": out_token,
            "difficulty": difficulty,
            "has_word_timings": has_word_timings,
        }
        if source == "local_sibling":
            resp_payload["subtitle_name"] = subtitle_name
        return jsonify(resp_payload)
    except PermissionError as e:
        return jsonify({"ok": False, "error": str(e)}), 403
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400
    except Exception as e:
        status = 429 if ("HTTP Error 429" in str(e) or "429" in str(e)) else 500
        return jsonify({"ok": False, "error": str(e)}), status


@bp.route("/api/transcribe/start", methods=["POST"])
def api_transcribe_start():
    """Start an asynchronous Gemini Transcribe 1 or Deepgram transcription job."""
    data = request.get_json(silent=True) or {}
    mode = (data.get("mode") or "youtube").strip().lower()
    youtube_url = (data.get("youtube_url") or "").strip()
    media_path = (data.get("media_path") or "").strip().strip('"').strip("'")
    upload_token = (data.get("upload_token") or "").strip()
    provider = (data.get("provider") or "gemini").strip().lower()
    language_id = data.get("language_id")
    options = data.get("options") if isinstance(data.get("options"), dict) else {}

    if mode not in ("youtube", "local"):
        return jsonify({"ok": False, "error": "Invalid source mode."}), 400
    if provider not in ("gemini", "deepgram"):
        return jsonify({"ok": False, "error": "Invalid transcription provider."}), 400

    suggested_title = None
    if mode == "youtube":
        if not youtube_url or not extract_youtube_video_id(youtube_url):
            return jsonify({"ok": False, "error": "Please enter a valid YouTube URL."}), 400
    else:
        if upload_token:
            staged = get_staged_media_upload(upload_token)
            if not staged or not os.path.isfile(staged["staged_path"]):
                return jsonify({"ok": False, "error": "Uploaded media file expired or was not found. Please upload it again."}), 400
            media_path = staged["staged_path"]
            suggested_title = staged.get("suggested_title")
        else:
            if not media_path or not os.path.isfile(media_path):
                return jsonify({"ok": False, "error": f"Local file not found: {media_path}"}), 400
        ext = os.path.splitext(media_path)[1].lower()
        if ext not in ALLOWED_MEDIA_EXTS:
            return jsonify({
                "ok": False,
                "error": f"Unsupported file extension '{ext}'. Allowed: {', '.join(sorted(ALLOWED_MEDIA_EXTS))}",
            }), 400

    if provider == "gemini" and not get_gemini_api_key():
        return jsonify({
            "ok": False,
            "error": "No Gemini API key configured. Click '⚙ API Keys' to add your key.",
        }), 400
    if provider == "deepgram" and not (get_setting("deepgram_api_key", "") or "").strip():
        return jsonify({
            "ok": False,
            "error": "No Deepgram API key configured. Click '⚙ API Keys' to add your key.",
        }), 400

    is_cjk = False
    if language_id:
        try:
            lang = db.session.get(Language, int(language_id))
            is_cjk = is_cjk_language(lang)
        except Exception:
            is_cjk = False

    app_obj = current_app._get_current_object()
    job_id = start_transcription_job(
        app=app_obj,
        mode=mode,
        youtube_url=youtube_url,
        media_path=media_path,
        provider=provider,
        language_id=language_id,
        is_cjk=is_cjk,
        options=options,
        upload_token=upload_token or None,
        suggested_title=suggested_title,
    )
    return jsonify({"ok": True, "job_id": job_id})


@bp.route("/api/transcribe/status/<job_id>", methods=["GET"])
def api_transcribe_status(job_id):
    """Poll transcription job status; when done, return preview_token and % Known difficulty."""
    job = get_transcription_job(job_id)
    if not job:
        return jsonify({"ok": False, "error": "Transcription job not found or expired."}), 404

    status = job.get("status")
    if status != "done":
        return jsonify({
            "ok": True,
            "status": status,
            "stage": job.get("stage") or "",
            "progress_pct": int(job.get("progress_pct") or 0),
            "warnings": job.get("warnings") or [],
            "error": job.get("error"),
        })

    result = job.get("result") or {}
    raw_cues = result.get("raw_cues") or []
    lang_id = request.args.get("language_id")
    line_grouping = (request.args.get("line_grouping") or "original").strip().lower()
    raw_wpp = request.args.get("words_per_page", "250")

    difficulty = None
    if lang_id:
        try:
            lang = db.session.get(Language, int(lang_id))
            if lang and lang.is_supported:
                words_per_page = _parse_words_per_page(raw_wpp)
                effective_cues = _apply_line_grouping(raw_cues, line_grouping, lang)
                difficulty = analyze_cues_difficulty(
                    db.session, lang.id, effective_cues, words_per_page=words_per_page
                )
        except Exception:
            difficulty = None

    return jsonify({
        "ok": True,
        "status": "done",
        "stage": job.get("stage") or "Transcription ready",
        "progress_pct": 100,
        "warnings": job.get("warnings") or [],
        "error": None,
        "preview_token": result.get("preview_token"),
        "title": result.get("title"),
        "duration": result.get("duration"),
        "difficulty": difficulty,
        "has_word_timings": bool(result.get("has_word_timings")),
    })


@bp.route("/api/transcribe/keys", methods=["GET", "POST"])
def api_transcribe_keys():
    """Read (masked) or save Gemini / Deepgram API keys in isolated ai_settings table."""
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        if "gemini_api_key" in data and data["gemini_api_key"] is not None:
            gk = str(data["gemini_api_key"]).strip()
            if gk == "":
                set_setting("gemini_api_key", "")
            elif not gk.startswith("••••"):
                set_setting("gemini_api_key", gk)
        if "deepgram_api_key" in data and data["deepgram_api_key"] is not None:
            dk = str(data["deepgram_api_key"]).strip()
            if dk == "":
                set_setting("deepgram_api_key", "")
            elif not dk.startswith("••••"):
                set_setting("deepgram_api_key", dk)

    gem_key = get_gemini_api_key() or ""
    dg_key = (get_setting("deepgram_api_key", "") or "").strip()
    return jsonify({
        "ok": True,
        "has_gemini_key": bool(gem_key),
        "gemini_key_masked": _mask_key(gem_key),
        "has_deepgram_key": bool(dg_key),
        "deepgram_key_masked": _mask_key(dg_key),
    })


@bp.route("/api/book/<int:book_id>/info", methods=["GET"])
def api_book_info(book_id):
    """Return whether a book has synced video/audio metadata."""
    info = get_book_media(book_id)
    if not info:
        return jsonify({"has_media": False})
    return jsonify(info)


@bp.route("/api/book/<int:book_id>/page/<int:page_num>/cues", methods=["GET"])
def api_page_cues(book_id, page_num):
    """Return ordered timestamp cues for a book page."""
    include_words = _parse_bool_flag(request.args.get("include_words"), False)
    cues = get_page_cues(book_id, page_num, include_words=include_words)
    return jsonify({"cues": cues})


@bp.route("/api/book/<int:book_id>/cues", methods=["GET"])
def api_all_book_cues(book_id):
    """Return all timestamp cues grouped by page_num for zero-flicker page turns."""
    include_words = _parse_bool_flag(request.args.get("include_words"), False)
    return jsonify({"pages": get_all_book_cues(book_id, include_words=include_words)})


@bp.route("/api/book/<int:book_id>/progress", methods=["POST"])
def api_save_progress(book_id):
    """Save current playback position for a media book."""
    data = request.get_json(silent=True) or {}
    pos = data.get("time", 0)
    try:
        pos = max(0.0, float(pos))
    except (TypeError, ValueError):
        pos = 0.0
    save_book_media_progress(book_id, pos)
    return jsonify({"ok": True, "time": pos})


@bp.route("/stream/<int:book_id>", methods=["GET"])
def stream_media(book_id):
    """Stream local video/audio file with HTTP 206 Partial Content support."""
    info = get_book_media(book_id)
    if not info or info["media_type"] not in ("local_video", "local_audio"):
        return jsonify({"error": "No local media associated with this book"}), 404

    path = info["source_ref"]
    _, ext = os.path.splitext(path)
    if ext.lower() not in ALLOWED_MEDIA_EXTS or not os.path.isfile(path):
        return jsonify({"error": "Media file not found or invalid type"}), 404

    mime, _ = mimetypes.guess_type(path)
    if not mime:
        mime = "video/mp4" if ext.lower() in ALLOWED_VIDEO_EXTS else "audio/mpeg"

    return send_file(path, mimetype=mime, conditional=True, max_age=0)


_COVER_MIME_MAP = {
    ".webp": "image/webp",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
}


@bp.route("/cover/<int:book_id>", methods=["GET"])
def serve_book_cover(book_id):
    """Serve cached cover image for a book (with lazy YouTube fetch fallback)."""
    info = get_book_cover_info(book_id)
    if not info or not info.get("abs_path") or not os.path.isfile(info["abs_path"]):
        return ("", 404)
    _, ext = os.path.splitext(info["abs_path"])
    mime = _COVER_MIME_MAP.get(ext.lower()) or mimetypes.guess_type(info["abs_path"])[0] or "image/jpeg"
    resp = send_file(info["abs_path"], mimetype=mime, conditional=True)
    resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return resp


@bp.route("/api/book/<int:book_id>/cover", methods=["POST"])
def api_set_book_cover(book_id):
    """Set or replace a book cover from an uploaded file or an HTTP/HTTPS image URL."""
    try:
        cover_file = request.files.get("cover_file")
        if cover_file and cover_file.filename:
            raw = cover_file.stream.read(MAX_COVER_BYTES + 1)
            _, ext = os.path.splitext(cover_file.filename)
            saved = save_book_cover_bytes(
                book_id, raw, source_type="manual", original_ext=ext.lower()
            )
            return jsonify({"ok": True, **saved})

        payload = request.get_json(silent=True) or {}
        cover_url = (request.form.get("cover_url") or payload.get("cover_url") or "").strip()
        if not cover_url:
            return jsonify({"ok": False, "error": "Please select an image file or enter an image URL."}), 400

        raw = fetch_image_bytes_from_url(cover_url)
        saved = save_book_cover_bytes(book_id, raw, source_type="url")
        return jsonify({"ok": True, **saved})
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 400


@bp.route("/api/book/<int:book_id>/cover", methods=["DELETE"])
def api_delete_book_cover(book_id):
    """Delete a book's cover image."""
    delete_book_cover(book_id)
    return jsonify({"ok": True})
