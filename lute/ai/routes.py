"""
Blueprint routes for Lute AI Dictionary and in-tab Settings.
"""

from flask import Blueprint, render_template, request, jsonify, Response
from lute.db import db
from lute.models.language import Language
from lute.ai.service import (
    get_cached_lookup,
    save_cached_lookup,
    list_term_senses,
    list_combined_senses,
    set_term_sense_pref,
    create_term_sense,
    regen_term_sense,
    update_sense,
    update_sense_translation,
    move_sense_to_term,
    delete_term_sense,
    restore_term_sense,
    query_gemini_dictionary,
    get_gemini_api_key,
    get_all_settings,
    get_setting,
    set_setting,
    get_translation_lang_map,
    get_translation_language_for,
    set_translation_language_for,
    get_cache_stats,
    get_cache_db_size,
    clear_cache,
    get_term_audio_service,
    get_audio_cache_stats,
    get_audio_cache_db_size,
    clear_audio_cache,
    DEFAULT_SYSTEM_PROMPT,
    DEFAULT_MODEL,
)

bp = Blueprint("ai", __name__, url_prefix="/ai")


@bp.route("/lookup_page", methods=["GET"])
def lookup_page():
    """
    Render the standalone AI dictionary tab iframe page.
    """
    langid = request.args.get("langid", "0")
    term = request.args.get("text", "").replace("\u200b", "").strip()
    sentence = request.args.get("sentence", "").replace("\u200b", "").strip()

    language_name = "English"
    try:
        lid = int(langid)
        if lid > 0:
            lang = db.session.get(Language, lid)
            if lang and lang.name:
                language_name = lang.name
    except Exception:
        pass

    has_api_key = bool(get_gemini_api_key())
    native_language = get_translation_language_for(language_name)

    # Autoplay audio check per language (defaults to True for French, False for others)
    audio_autoplay_key = f"audio_autoplay_{language_name}"
    default_autoplay = "true" if language_name.lower() == "french" else "false"
    audio_autoplay = get_setting(audio_autoplay_key, default_autoplay).lower() == "true"

    return render_template(
        "ai/lookup.html",
        term=term,
        sentence=sentence,
        langid=langid,
        language_name=language_name,
        native_language=native_language,
        has_api_key=has_api_key,
        audio_autoplay=audio_autoplay,
    )


@bp.route("/api/lookup", methods=["POST"])
def api_lookup():
    """
    JSON API endpoint for fetching or caching AI definitions.
    """
    data = request.get_json(silent=True) or {}
    term = data.get("term", "").replace("\u200b", "").strip()
    sentence = data.get("sentence", "").replace("\u200b", "").strip()
    lang_id = data.get("lang_id", 0)
    language_name = data.get("language_name", "English")
    force_refresh = data.get("force_refresh", False)

    if not term:
        return jsonify({"error": "PARAM_ERROR", "message": "No term provided"}), 400

    api_key = get_gemini_api_key()
    if not api_key:
        return jsonify({
            "error": "NO_API_KEY",
            "message": "No Gemini API key configured. Please enter your API key in Settings."
        }), 400

    # 1. Check isolated SQLite cache if not forcing refresh (reuses cache across sentences)
    if not force_refresh:
        cached = get_cached_lookup(term, sentence, lang_id=lang_id)
        if cached:
            return jsonify(cached)

    # 2. Query Gemini
    native_language = get_translation_language_for(language_name)
    result = query_gemini_dictionary(term, sentence, language_name=language_name, native_language=native_language)

    # 3. Cache valid response
    if "error" not in result:
        try:
            save_cached_lookup(term, sentence, lang_id, result)
        except Exception as e:
            print(f"Warning: Failed to save to AI cache: {e}")

    return jsonify(result)


@bp.route("/api/senses", methods=["POST"])
def api_list_senses():
    """Return ordered list of cached senses (1-hop parent + child) + context match_index."""
    data = request.get_json(silent=True) or {}
    term = data.get("term", "").replace("\u200b", "").strip()
    sentence = data.get("sentence", "").replace("\u200b", "").strip()
    lang_id = data.get("lang_id", 0)
    parent_term = data.get("parent_term")
    child_legacy_image = data.get("child_legacy_image")
    parent_legacy_image = data.get("parent_legacy_image")
    if not term:
        return jsonify({"error": "PARAM_ERROR", "message": "No term provided"}), 400
    res = list_combined_senses(
        term,
        lang_id=lang_id,
        context_sentence=sentence,
        parent_term=parent_term,
        child_legacy_image=child_legacy_image,
        parent_legacy_image=parent_legacy_image,
    )
    return jsonify(res)


@bp.route("/api/senses/pref", methods=["POST"])
def api_set_sense_pref():
    """Persist last active sense_id for exact (term_lc, lang_id)."""
    data = request.get_json(silent=True) or {}
    term = data.get("term", "").replace("\u200b", "").strip()
    if not term:
        return jsonify({"error": "PARAM_ERROR", "message": "No term provided"}), 400
    lang_id = data.get("lang_id", 0)
    sense_id = data.get("sense_id", 0)
    try:
        lang_id = int(lang_id or 0)
    except (TypeError, ValueError):
        lang_id = 0
    try:
        sense_id = int(sense_id or 0)
    except (TypeError, ValueError):
        sense_id = 0
    set_term_sense_pref(term, lang_id=lang_id, sense_id=sense_id)
    return jsonify({"ok": True})


@bp.route("/api/senses/create", methods=["POST"])
def api_create_sense():
    """
    Create and persist a new sense row in ai_cache.db.
    When skip_ai is True, inserts immediately without calling Gemini (or requiring an API key).
    When skip_ai is False, inserts first and returns ai_error metadata if Gemini fails.
    """
    data = request.get_json(silent=True) or {}
    term = data.get("term", "").replace("\u200b", "").strip()
    sentence = data.get("sentence", "").replace("\u200b", "").strip()
    lang_id = data.get("lang_id", 0)
    language_name = data.get("language_name", "English")
    skip_ai = bool(data.get("skip_ai", False))
    user_translation = data.get("user_translation", "")
    image = data["image"] if "image" in data else None
    if not term:
        return jsonify({"error": "PARAM_ERROR", "message": "No term provided"}), 400
    res = create_term_sense(
        term,
        sentence,
        lang_id=lang_id,
        language_name=language_name,
        skip_ai=skip_ai,
        user_translation=user_translation,
        image=image,
    )
    return jsonify(res)


@bp.route("/api/senses/<int:sense_id>/regen", methods=["POST"])
def api_regen_sense(sense_id):
    """Regenerate AI definition for a single sense row without touching other pages."""
    data = request.get_json(silent=True) or {}
    term = data.get("term")
    sentence = data.get("sentence")
    language_name = data.get("language_name", "English")
    if not get_gemini_api_key():
        return jsonify({
            "error": "NO_API_KEY",
            "message": "No Gemini API key configured. Please enter your API key in Settings."
        }), 400
    res = regen_term_sense(sense_id, term=term, context_sentence=sentence, language_name=language_name)
    if "error" in res:
        status = 404 if res.get("error") == "NOT_FOUND" else 400
        return jsonify(res), status
    return jsonify(res)


@bp.route("/api/senses/<int:sense_id>", methods=["PATCH"])
def api_update_sense(sense_id):
    """Update user_translation and/or image for a single sense row."""
    data = request.get_json(silent=True) or {}
    kwargs = {}
    if "user_translation" in data:
        kwargs["user_translation"] = data.get("user_translation")
    if "image" in data:
        kwargs["image"] = data.get("image")
    if not kwargs:
        return jsonify({"error": "PARAM_ERROR", "message": "No fields to update"}), 400
    res = update_sense(sense_id, **kwargs)
    if not res:
        return jsonify({"error": "NOT_FOUND", "message": "Sense not found"}), 404
    return jsonify(res)


@bp.route("/api/senses/<int:sense_id>/move", methods=["POST"])
def api_move_sense(sense_id):
    """Move a sense row to a target parent term."""
    data = request.get_json(silent=True) or {}
    target_term = (data.get("target_term") or "").replace("\u200b", "").strip()
    lang_id = data.get("lang_id")
    if not target_term:
        return jsonify({"error": "PARAM_ERROR", "message": "No target_term provided"}), 400
    res = move_sense_to_term(sense_id, target_term, lang_id=lang_id)
    if "error" in res:
        status = 404 if res.get("error") == "NOT_FOUND" else 400
        return jsonify(res), status
    return jsonify(res)


@bp.route("/api/senses/<int:sense_id>", methods=["DELETE"])
def api_delete_sense(sense_id):
    """Delete a single sense row and return its snapshot for Undo."""
    res = delete_term_sense(sense_id)
    if not res:
        return jsonify({"error": "NOT_FOUND", "message": "Sense not found"}), 404
    return jsonify(res)


@bp.route("/api/senses/restore", methods=["POST"])
def api_restore_sense():
    """Restore a previously deleted sense row from its snapshot."""
    data = request.get_json(silent=True) or {}
    snapshot = data.get("snapshot") or data.get("deleted") or data
    res = restore_term_sense(snapshot)
    if "error" in res:
        return jsonify(res), 400
    return jsonify(res)


@bp.route("/api/audio", methods=["GET"])
def get_audio():
    """
    Serve speech audio for a term in target language.
    Cached in isolated ai_audio_cache.db.
    """
    term = request.args.get("term", "").replace("\u200b", "").strip()
    lang = request.args.get("lang", "French").strip()

    if not term:
        return jsonify({"error": "PARAM_ERROR", "message": "No term provided"}), 400

    audio_bytes, mime_type = get_term_audio_service(term, lang)
    if not audio_bytes:
        return jsonify({"error": "TTS_ERROR", "message": "Failed to generate audio"}), 500

    return Response(audio_bytes, mimetype=mime_type)


@bp.route("/api/audio/clear_cache", methods=["POST"])
def clear_audio_cache_endpoint():
    """
    Clear all cached audio recordings and vacuum ai_audio_cache.db.
    """
    clear_audio_cache()
    return jsonify({
        "status": "ok",
        "message": "Audio Cache cleared successfully.",
        "audio_cache_count": 0,
        "audio_cache_size": get_audio_cache_db_size(),
    })


@bp.route("/api/settings", methods=["GET"])
def get_settings():
    """
    Return current user AI settings and cache statistics.
    """
    settings = get_all_settings()
    api_key = settings.get("gemini_api_key", "")

    # Mask key for privacy
    if api_key and len(api_key) > 8:
        masked_key = "••••••••" + api_key[-4:]
    elif api_key:
        masked_key = "••••••••"
    else:
        masked_key = ""

    eleven_key = settings.get("elevenlabs_api_key", "")
    if eleven_key and len(eleven_key) > 8:
        masked_eleven = "••••••••" + eleven_key[-4:]
    elif eleven_key:
        masked_eleven = "••••••••"
    else:
        masked_eleven = ""

    lang_param = request.args.get("lang", "").strip()
    default_autoplay = "true" if lang_param.lower() == "french" else "false"
    payload = {
        "has_api_key": bool(api_key),
        "api_key_masked": masked_key,
        "api_key": api_key,
        "model_name": settings.get("model_name", DEFAULT_MODEL),
        "native_language": settings.get("native_language", "Spanish"),
        "translation_lang_by_language": get_translation_lang_map(),
        "translation_language_current": get_translation_language_for(lang_param),
        "system_prompt": settings.get("system_prompt", DEFAULT_SYSTEM_PROMPT),
        "default_system_prompt": DEFAULT_SYSTEM_PROMPT,
        "cache_count": get_cache_stats(),
        "cache_size": get_cache_db_size(),
        "audio_autoplay_French": get_setting("audio_autoplay_French", "true").lower() == "true",
        "audio_autoplay_English": get_setting("audio_autoplay_English", "false").lower() == "true",
        "audio_provider": get_setting("audio_provider", "edge-tts"),
        "audio_rate": get_setting("audio_rate", "-10%"),
        "audio_voice_French": get_setting("audio_voice_French", "fr-FR-HenriNeural"),
        "audio_voice_English": get_setting("audio_voice_English", "en-US-GuyNeural"),
        "elevenlabs_api_key": eleven_key,
        "elevenlabs_api_key_masked": masked_eleven,
        "audio_cache_count": get_audio_cache_stats(),
        "audio_cache_size": get_audio_cache_db_size(),
    }
    for k, v in settings.items():
        if k.startswith("audio_autoplay_") and k not in payload:
            payload[k] = str(v).lower() == "true"
        elif k.startswith("audio_voice_") and k not in payload:
            payload[k] = v
    if lang_param:
        payload["audio_autoplay_current"] = (
            get_setting(f"audio_autoplay_{lang_param}", default_autoplay).lower() == "true"
        )
        default_edge_voices = {
            "french": "fr-FR-HenriNeural",
            "english": "en-US-GuyNeural",
            "spanish": "es-ES-AlvaroNeural",
            "german": "de-DE-ConradNeural",
            "japanese": "ja-JP-KeitaNeural",
            "italian": "it-IT-DiegoNeural",
            "portuguese": "pt-BR-AntonioNeural",
        }
        lang_lower = lang_param.lower()
        default_voice = default_edge_voices.get(
            lang_lower,
            "fr-FR-HenriNeural" if "french" in lang_lower else "en-US-GuyNeural",
        )
        payload["audio_voice_current"] = (
            get_setting(f"audio_voice_{lang_param}", default_voice) or ""
        ).strip() or default_voice
    return jsonify(payload)


@bp.route("/api/settings", methods=["POST"])
def save_settings():
    """
    Save user AI settings into ai_settings table.
    """
    data = request.get_json(silent=True) or {}

    new_key = data.get("gemini_api_key")
    if new_key is not None:
        clean_key = new_key.strip()
        # Only update if user entered a real key (not the masked placeholder)
        if clean_key and not clean_key.startswith("••••"):
            set_setting("gemini_api_key", clean_key)
        elif clean_key == "":
            set_setting("gemini_api_key", "")

    new_model = data.get("model_name")
    if new_model is not None:
        clean_model = new_model.strip() or DEFAULT_MODEL
        set_setting("model_name", clean_model)

    new_native_lang = data.get("native_language")
    if new_native_lang is not None:
        clean_native = new_native_lang.strip() or "Spanish"
        set_setting("native_language", clean_native)

    trans_map = data.get("translation_lang_by_language")
    if isinstance(trans_map, dict):
        for lang_k, lang_v in trans_map.items():
            set_translation_language_for(str(lang_k), str(lang_v or ""))

    study_lang = (data.get("study_language") or data.get("lang") or "").strip()
    if study_lang and "translation_language" in data:
        set_translation_language_for(study_lang, str(data.get("translation_language") or ""))

    for key, val in data.items():
        if key.startswith("translation_lang_") and key != "translation_lang_by_language":
            target_study_lang = key[len("translation_lang_"):].strip()
            if target_study_lang:
                set_translation_language_for(target_study_lang, str(val or ""))

    new_prompt = data.get("system_prompt")
    if new_prompt is not None:
        clean_prompt = new_prompt.strip() or DEFAULT_SYSTEM_PROMPT
        set_setting("system_prompt", clean_prompt)

    # Save audio settings (including dynamic per-language keys)
    for field in [
        "audio_autoplay_French",
        "audio_autoplay_English",
        "audio_provider",
        "audio_rate",
        "audio_voice_French",
        "audio_voice_English"
    ]:
        if field in data:
            set_setting(field, str(data[field]))
    for key, val in data.items():
        if (key.startswith("audio_autoplay_") or key.startswith("audio_voice_")) and key not in (
            "audio_autoplay_French",
            "audio_autoplay_English",
            "audio_voice_French",
            "audio_voice_English",
        ):
            set_setting(key, str(val).lower() if key.startswith("audio_autoplay_") and isinstance(val, bool) else str(val))

    if "elevenlabs_api_key" in data:
        el_key = str(data["elevenlabs_api_key"]).strip()
        if el_key and not el_key.startswith("••••"):
            set_setting("elevenlabs_api_key", el_key)
        elif el_key == "":
            set_setting("elevenlabs_api_key", "")

    return jsonify({"status": "ok", "message": "Settings saved successfully."})


@bp.route("/api/clear_cache", methods=["POST"])
def clear_ai_cache():
    """
    Clear all cached definitions and vacuum database.
    """
    clear_cache()
    return jsonify({
        "status": "ok",
        "message": "AI Cache cleared successfully.",
        "cache_count": 0,
        "cache_size": get_cache_db_size(),
    })
