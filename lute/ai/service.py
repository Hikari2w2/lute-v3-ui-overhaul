"""
AI dictionary lookup service using Gemini 3.5 Flash Lite with isolated SQLite cache
and manual UI settings storage. Zero dependency on system environment variables.
"""

import os
import re
import json
import hashlib
import contextlib
import sqlite3
import threading
import urllib.request
import urllib.error
import asyncio
from flask import current_app


DEFAULT_MODEL = "gemini-3.5-flash-lite"
DEFAULT_NATIVE_LANGUAGE = "Spanish"
TRANSLATION_LANG_MAP_KEY = "translation_lang_by_language"
API_URL_TEMPLATE = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"

DEFAULT_SYSTEM_PROMPT = (
    "You are an expert language lexicographer and tutor.\n"
    "Analyze the requested term within the given sentence context.\n"
    "CRITICAL REQUIREMENTS:\n"
    "- LANGUAGE RULES:\n"
    "  * 'contextual_meaning' and 'notes': Write concise, natural dictionary-style definitions and explanations in English for maximum learner clarity.\n"
    "  * 'lemma' and 'synonyms': MUST be written strictly in {target_lang}.\n"
    "  * 'translations': MUST be written strictly in the user's selected translation language ({native_lang}).\n"
    "  * 'examples': Provide 2 natural example objects. Each object MUST have:\n"
    "    - 'sentence': a natural example sentence written strictly in {target_lang}.\n"
    "    - 'translation': an accurate, natural translation written strictly in {native_lang}. When {target_lang} and {native_lang} are different languages, 'translation' MUST be genuinely translated into {native_lang} and MUST NEVER repeat the {target_lang} sentence verbatim. If {target_lang} and {native_lang} are the same language, set 'translation' to \"\".\n"
    "- PART OF SPEECH & CANONICAL LEMMAS:\n"
    "  * The 'part_of_speech' MUST accurately identify the grammatical category of the term in context (e.g. 'adjective', 'verb', 'noun', 'adverb').\n"
    "  * 'translations' and 'synonyms' MUST match the term's part of speech and be in base dictionary form (lemma).\n"
    "  * For VERBS ONLY:\n"
    "    - 'translations' ({native_lang}): write in the infinitive (e.g. '-ar', '-er', '-ir' in Spanish like 'mirar', 'comprender').\n"
    "    - 'synonyms': write in the full infinitive (e.g. 'to stare', 'to gaze' or target language infinitive).\n"
    "  * For ADJECTIVES, NOUNS, and ADVERBS:\n"
    "    - NEVER prefix synonyms with 'to '! Synonyms MUST be of the same grammatical category.\n"
    "    - Nouns MUST be in the singular form (unless inherently plural like 'scissors' / 'tijeras').\n"
    "    - Adjectives MUST be in base positive form (masculine singular in Spanish).\n"
    "- IPA PRONUNCIATION:\n"
    '  * Provide standard IPA transcription in "ipa" (e.g. "/ˈpɔːrkjʊpaɪn/") ONLY if the term has 1 to 5 words AND is <= 40 characters; for longer phrases return "".\n\n'
    "Return ONLY a JSON object with this exact schema:\n"
    "{\n"
    '  "term": "the requested term as provided",\n'
    '  "lemma": "base dictionary form / infinitive / singular in {target_lang}",\n'
    '  "part_of_speech": "part of speech (e.g. adjective, verb, noun)",\n'
    '  "ipa": "standard IPA transcription if term has 1-5 words and <= 40 chars, otherwise empty string",\n'
    '  "contextual_meaning": "Concise, natural dictionary-style definition in English (1-2 sentences) matching the sense used in this context. Avoid narrating the scene (do NOT write e.g. \'the character here says...\').",\n'
    '  "translations": ["3-6 concise base-form translation equivalents in {native_lang} (4-6 for single words/short terms, 2-4 for longer idioms/phrasal verbs; infinitive for verbs, singular for nouns)"],\n'
    '  "synonyms": ["3-5 concise base-form synonyms in {target_lang} matching the exact part of speech."],\n'
    '  "examples": [{"sentence": "natural example sentence strictly in {target_lang}", "translation": "accurate translation strictly in {native_lang}"}],\n'
    '  "notes": "1-2 concise sentences in English explaining the exact nuance in this specific sentence context plus any useful grammatical or register note (optional)."\n'
    "}"
)


_UNSET = object()

_SENSE_SELECT_COLS = (
    "id, term, context_hash, lang_id, response_json, "
    "COALESCE(user_translation, ''), COALESCE(context_sentence, ''), created_at, image"
)


def _norm_term_lc(term):
    """Normalize term for Unicode case-insensitive lookups preserving diacritics."""
    return " ".join((term or "").replace("\u200b", "").replace("\u00a0", " ").split()).casefold()


@contextlib.contextmanager
def _connect_db(db_path, timeout=10.0):
    """Open SQLite connection with transaction handling and guaranteed FD closure."""
    conn = sqlite3.connect(db_path, timeout=timeout)
    try:
        with conn:
            yield conn
    finally:
        conn.close()


def get_cache_db_path():
    """Return path to isolated ai_cache.db inside datapath."""
    datapath = current_app.config.get("DATAPATH") if current_app else "."
    return os.path.join(datapath, "ai_cache.db")


_INIT_CACHE_DB_LOCK = threading.Lock()
_INITIALIZED_CACHE_DBS = {}


def _stat_cache_db(norm_path):
    try:
        st = os.stat(norm_path)
        return (st.st_dev, st.st_ino)
    except OSError:
        return None


def _init_cache_db(db_path, force=False):
    """Ensure ai_cache and ai_settings tables and indexes exist (memoized per file inode)."""
    norm_path = os.path.abspath(db_path)
    if not force:
        sig = _stat_cache_db(norm_path)
        if sig is not None and _INITIALIZED_CACHE_DBS.get(norm_path) == sig:
            return
    with _INIT_CACHE_DB_LOCK:
        if not force:
            sig = _stat_cache_db(norm_path)
            if sig is not None and _INITIALIZED_CACHE_DBS.get(norm_path) == sig:
                return
        with _connect_db(db_path, timeout=10.0) as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS ai_cache (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    term TEXT NOT NULL,
                    context_hash TEXT NOT NULL,
                    lang_id INTEGER,
                    response_json TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
                """
            )
            conn.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_ai_cache_lookup
                ON ai_cache (term, context_hash);
                """
            )
            conn.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_ai_cache_term_lang
                ON ai_cache (term, lang_id);
                """
            )
            # Idempotent schema migration for multi-sense pages (ai_cache.db only)
            cols = {row[1] for row in conn.execute("PRAGMA table_info(ai_cache)").fetchall()}
            if "user_translation" not in cols:
                conn.execute("ALTER TABLE ai_cache ADD COLUMN user_translation TEXT DEFAULT ''")
            if "context_sentence" not in cols:
                conn.execute("ALTER TABLE ai_cache ADD COLUMN context_sentence TEXT DEFAULT ''")
            if "image" not in cols:
                conn.execute("ALTER TABLE ai_cache ADD COLUMN image TEXT DEFAULT NULL")
            if "term_lc" not in cols:
                conn.execute("ALTER TABLE ai_cache ADD COLUMN term_lc TEXT DEFAULT ''")
            # Idempotent backfill of term_lc preserving diacritics (ou != où)
            missing = conn.execute(
                "SELECT id, term FROM ai_cache WHERE term_lc IS NULL OR term_lc = ''"
            ).fetchall()
            if missing:
                conn.executemany(
                    "UPDATE ai_cache SET term_lc = ? WHERE id = ?",
                    [(_norm_term_lc(r[1]), r[0]) for r in missing],
                )
            conn.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_ai_cache_termlc_lang
                ON ai_cache (term_lc, lang_id);
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS ai_settings (
                    key TEXT PRIMARY KEY,
                    value TEXT
                );
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS term_sense_prefs (
                    term_lc TEXT NOT NULL,
                    lang_id INTEGER NOT NULL DEFAULT 0,
                    last_sense_id INTEGER NOT NULL,
                    PRIMARY KEY (term_lc, lang_id)
                );
                """
            )
            conn.commit()
        sig = _stat_cache_db(norm_path)
        if sig is not None:
            _INITIALIZED_CACHE_DBS[norm_path] = sig


def _run_cache_db(db_path, op, timeout=10.0):
    """Run an ai_cache.db operation with inode-memoized init and 1 schema-drift retry."""
    norm_path = os.path.abspath(db_path)
    _init_cache_db(db_path)
    for attempt in range(2):
        try:
            with _connect_db(db_path, timeout=timeout) as conn:
                return op(conn)
        except sqlite3.OperationalError as exc:
            msg = str(exc).lower()
            if attempt == 0 and ("no such table" in msg or "no such column" in msg):
                _INITIALIZED_CACHE_DBS.pop(norm_path, None)
                _init_cache_db(db_path, force=True)
                continue
            raise


# ==============================================================================
# SETTINGS MANAGEMENT (Strictly inside ai_cache.db, no os.environ)
# ==============================================================================

def get_setting(key, default=None):
    """Read a setting from ai_settings table."""
    db_path = get_cache_db_path()

    def _op(conn):
        cursor = conn.cursor()
        cursor.execute("SELECT value FROM ai_settings WHERE key = ?", (key,))
        row = cursor.fetchone()
        if row and row[0] is not None:
            return row[0]
        return default

    return _run_cache_db(db_path, _op)


def set_setting(key, value):
    """Write or update a setting in ai_settings table."""
    db_path = get_cache_db_path()

    def _op(conn):
        conn.execute(
            "INSERT OR REPLACE INTO ai_settings (key, value) VALUES (?, ?)",
            (key, str(value) if value is not None else "")
        )
        conn.commit()

    _run_cache_db(db_path, _op)


def _norm_lang_key(language_name):
    """Normalize study language name for case-insensitive map lookups."""
    return " ".join((language_name or "").replace("\u200b", "").split()).casefold()


def get_translation_lang_map():
    """Return normalized mapping of study language -> target translation language."""
    raw = get_setting(TRANSLATION_LANG_MAP_KEY, "{}")
    try:
        parsed = json.loads(raw) if raw else {}
    except Exception:
        return {}
    if not isinstance(parsed, dict):
        return {}
    cleaned = {}
    for k, v in parsed.items():
        nk = _norm_lang_key(str(k or ""))
        nv = str(v or "").replace("\u200b", "").strip()
        if nk and nv:
            cleaned[nk] = nv
    return cleaned


def get_translation_language_for(language_name=None):
    """Resolve target translation language for a study language with global fallback."""
    nk = _norm_lang_key(language_name)
    if nk:
        mapping = get_translation_lang_map()
        val = mapping.get(nk)
        if val:
            return val
    return (get_setting("native_language", DEFAULT_NATIVE_LANGUAGE) or "").strip() or DEFAULT_NATIVE_LANGUAGE


def set_translation_language_for(language_name, target_lang):
    """Persist or clear per-language translation target atomically inside ai_cache.db."""
    nk = _norm_lang_key(language_name)
    if not nk:
        return False
    clean_target = str(target_lang or "").replace("\u200b", "").strip()
    db_path = get_cache_db_path()

    def _op(conn):
        cursor = conn.cursor()
        cursor.execute("SELECT value FROM ai_settings WHERE key = ?", (TRANSLATION_LANG_MAP_KEY,))
        row = cursor.fetchone()
        mapping = {}
        if row and row[0]:
            try:
                parsed = json.loads(row[0])
                if isinstance(parsed, dict):
                    for k, v in parsed.items():
                        ek = _norm_lang_key(str(k or ""))
                        ev = str(v or "").replace("\u200b", "").strip()
                        if ek and ev:
                            mapping[ek] = ev
            except Exception:
                mapping = {}
        if clean_target:
            mapping[nk] = clean_target
        else:
            mapping.pop(nk, None)
        conn.execute(
            "INSERT OR REPLACE INTO ai_settings (key, value) VALUES (?, ?)",
            (TRANSLATION_LANG_MAP_KEY, json.dumps(mapping, ensure_ascii=False)),
        )
        conn.commit()

    _run_cache_db(db_path, _op)
    return True


def get_all_settings():
    """Get all configured settings dictionary with defaults."""
    db_path = get_cache_db_path()
    settings = {
        "gemini_api_key": "",
        "model_name": DEFAULT_MODEL,
        "native_language": DEFAULT_NATIVE_LANGUAGE,
        "system_prompt": DEFAULT_SYSTEM_PROMPT,
    }

    def _op(conn):
        cursor = conn.cursor()
        cursor.execute("SELECT key, value FROM ai_settings")
        for k, v in cursor.fetchall():
            settings[k] = v or ""

    _run_cache_db(db_path, _op)

    # Ensure defaults if empty
    if not settings.get("model_name"):
        settings["model_name"] = DEFAULT_MODEL
    if not settings.get("native_language"):
        settings["native_language"] = DEFAULT_NATIVE_LANGUAGE
    cur_prompt = settings.get("system_prompt", "")
    if (
        not cur_prompt
        or "short_translation" in cur_prompt
        or "LANGUAGE RULES" not in cur_prompt
        or "1-3 concise base-form translation equivalents" in cur_prompt
        or "1 or 2 words AND is <= 24 characters" in cur_prompt
        or "with English translations in parentheses" in cur_prompt
        or ('"ipa"' not in cur_prompt and "Return ONLY a JSON object with this exact schema:" in cur_prompt)
    ):
        # Migrate prompt to include multilingual language rules, structured examples, and IPA schema field
        settings["system_prompt"] = DEFAULT_SYSTEM_PROMPT
        set_setting("system_prompt", DEFAULT_SYSTEM_PROMPT)

    settings[TRANSLATION_LANG_MAP_KEY] = get_translation_lang_map()
    return settings


def get_gemini_api_key():
    """
    Retrieve Gemini API key strictly from user settings.
    Zero probing of system environment variables.
    """
    key = get_setting("gemini_api_key", "").strip()
    return key if key else None


def get_cache_stats():
    """Return count of cached definitions."""
    db_path = get_cache_db_path()

    def _op(conn):
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM ai_cache")
        row = cursor.fetchone()
        return row[0] if row else 0

    return _run_cache_db(db_path, _op)


def get_cache_db_size():
    """Return human-readable formatted file size of ai_cache.db."""
    db_path = get_cache_db_path()
    if os.path.exists(db_path):
        size_bytes = os.path.getsize(db_path)
        if size_bytes < 1024:
            return f"{size_bytes} B"
        elif size_bytes < 1024 * 1024:
            return f"{size_bytes / 1024:.1f} KB"
        else:
            return f"{size_bytes / (1024 * 1024):.2f} MB"
    return "0 B"


def clear_cache():
    """Clear all cached entries from ai_cache and vacuum the database."""
    db_path = get_cache_db_path()

    def _op(conn):
        conn.execute("DELETE FROM ai_cache")
        conn.commit()

    _run_cache_db(db_path, _op)
    # VACUUM must run outside of a transaction block
    conn = sqlite3.connect(db_path, timeout=10.0, isolation_level=None)
    try:
        conn.execute("VACUUM")
    finally:
        conn.close()


# ==============================================================================
# CACHE LOOKUPS
# ==============================================================================

def _has_meaningful_ai_data(data):
    """Return True iff data is a dict with at least one populated AI field."""
    if not isinstance(data, dict):
        return False
    if (data.get("contextual_meaning") or "").strip():
        return True
    for k in ("translations", "synonyms", "examples"):
        val = data.get(k)
        if isinstance(val, list) and any(str(x).strip() for x in val):
            return True
    if (data.get("notes") or "").strip():
        return True
    return False


def get_cached_lookup(term, context_sentence, lang_id=None):
    """
    Look up previous AI response from isolated cache.
    1. Checks exact match by (term_lc, context_hash, lang_id).
    2. Fallback: if term was already defined in this language (even in another sentence/paragraph),
       reuse the cached definition to save quota and latency.
    Empty manual/failed sense stubs ('{}') are ignored.
    """
    clean_term = (term or "").replace("\u200b", "").strip()
    term_lc = _norm_term_lc(clean_term)
    clean_context = (context_sentence or "").replace("\u200b", "").strip()
    context_hash = hashlib.sha256(clean_context.encode("utf-8")).hexdigest()[:16]
    lid = int(lang_id) if (lang_id and int(lang_id) > 0) else 0

    db_path = get_cache_db_path()

    def _op(conn):
        cursor = conn.cursor()
        # 1. Exact match by (term_lc, context_hash, lang_id)
        if lid > 0:
            cursor.execute(
                """
                SELECT response_json FROM ai_cache
                WHERE term_lc = ? AND context_hash = ? AND lang_id = ?
                  AND response_json IS NOT NULL AND TRIM(response_json) NOT IN ('', '{}')
                ORDER BY id DESC LIMIT 1
                """,
                (term_lc, context_hash, lid),
            )
        else:
            cursor.execute(
                """
                SELECT response_json FROM ai_cache
                WHERE term_lc = ? AND context_hash = ?
                  AND response_json IS NOT NULL AND TRIM(response_json) NOT IN ('', '{}')
                ORDER BY id DESC LIMIT 1
                """,
                (term_lc, context_hash),
            )
        row = cursor.fetchone()

        # 2. Fallback: if no exact match for this specific sentence, reuse the most recent
        # cached definition for this term in the same language.
        if not row:
            if lid > 0:
                cursor.execute(
                    """
                    SELECT response_json FROM ai_cache
                    WHERE term_lc = ? AND lang_id = ?
                      AND response_json IS NOT NULL AND TRIM(response_json) NOT IN ('', '{}')
                    ORDER BY id DESC LIMIT 1
                    """,
                    (term_lc, lid),
                )
            else:
                cursor.execute(
                    """
                    SELECT response_json FROM ai_cache
                    WHERE term_lc = ?
                      AND response_json IS NOT NULL AND TRIM(response_json) NOT IN ('', '{}')
                    ORDER BY id DESC LIMIT 1
                    """,
                    (term_lc,),
                )
            row = cursor.fetchone()

        if row:
            try:
                data = json.loads(row[0])
                if not _has_meaningful_ai_data(data):
                    return None
                data["_cached"] = True
                return data
            except Exception:
                return None
        return None

    return _run_cache_db(db_path, _op)


def save_cached_lookup(term, context_sentence, lang_id, response_dict, user_translation="", image=None):
    """Save an AI lookup result to isolated cache."""
    clean_term = (term or "").replace("\u200b", "").strip()
    term_lc = _norm_term_lc(clean_term)
    clean_context = (context_sentence or "").replace("\u200b", "").strip()
    context_hash = hashlib.sha256(clean_context.encode("utf-8")).hexdigest()[:16]
    clean_trans = (user_translation or "").replace("\u200b", "").strip()
    img_val = None if image is None else str(image).replace("\u200b", "").strip()
    lid = int(lang_id or 0)

    db_path = get_cache_db_path()

    # Don't persist temporary metadata flags
    clean_dict = {k: v for k, v in response_dict.items() if not k.startswith("_")}

    def _op(conn):
        cursor = conn.cursor()
        # If saving with empty context, don't create duplicate if any cached entry already exists
        if not clean_context:
            if lid > 0:
                cursor.execute(
                    "SELECT id FROM ai_cache WHERE term_lc = ? AND lang_id = ? LIMIT 1",
                    (term_lc, lid),
                )
            else:
                cursor.execute(
                    "SELECT id FROM ai_cache WHERE term_lc = ? LIMIT 1",
                    (term_lc,),
                )
            existing = cursor.fetchone()
            if existing:
                return existing[0]

        cursor.execute(
            """
            INSERT INTO ai_cache (term, term_lc, context_hash, lang_id, response_json, user_translation, context_sentence, image)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (clean_term, term_lc, context_hash, lid, json.dumps(clean_dict), clean_trans, clean_context, img_val),
        )
        row_id = cursor.lastrowid
        conn.commit()
        return row_id

    return _run_cache_db(db_path, _op)


def _sense_row_to_dict(row, owner=None, owner_term=None):
    """Convert an ai_cache row tuple (9 cols) into a serialized sense dict."""
    try:
        ai_data = json.loads(row[4]) if row[4] else {}
    except Exception:
        ai_data = {}
    lid = row[3]
    raw_img = row[8] if len(row) > 8 else None
    img = (raw_img or "").strip()
    image_url = f"/userimages/{int(lid)}/{img}" if (img and lid and int(lid) > 0) else None
    return {
        "id": row[0],
        "term": row[1],
        "context_hash": row[2],
        "lang_id": lid,
        "ai": ai_data,
        "user_translation": row[5] or "",
        "context_sentence": row[6] or "",
        "created_at": row[7],
        "image": img,
        "image_url": image_url,
        "owner": owner if owner in ("parent", "child") else "child",
        "owner_term": owner_term if owner_term is not None else (row[1] or ""),
    }


def _fetch_sense_rows(cursor, target_lc, lid):
    """Fetch sense rows strictly by (term_lc, lang_id) ordered chronologically."""
    if lid > 0:
        cursor.execute(
            f"""
            SELECT {_SENSE_SELECT_COLS}
            FROM ai_cache
            WHERE term_lc = ? AND lang_id = ?
            ORDER BY id ASC
            """,
            (target_lc, lid),
        )
    else:
        cursor.execute(
            f"""
            SELECT {_SENSE_SELECT_COLS}
            FROM ai_cache
            WHERE term_lc = ?
            ORDER BY id ASC
            """,
            (target_lc,),
        )
    return cursor.fetchall()


def _migrate_legacy_images(cursor, rows, legacy_image):
    """
    One-time migration from NULL -> legacy_image for an owner's senses.
    - If all rows have image IS NULL: first row gets legacy_image (or ''), rest get ''.
    - Otherwise (already migrated/deleted previously): any stray NULL row gets '' (no resurrection).
    Returns (updated_rows, did_mutate).
    """
    if not rows:
        return [], False
    if all(r[8] is not None for r in rows):
        return rows, False
    all_null = all(r[8] is None for r in rows)
    leg = (legacy_image or "").strip()
    updated = []
    did_mutate = False
    for idx, r in enumerate(rows):
        if r[8] is None:
            new_img = leg if (all_null and idx == 0) else ""
            cursor.execute("UPDATE ai_cache SET image = ? WHERE id = ?", (new_img, r[0]))
            updated.append(r[:8] + (new_img,))
            did_mutate = True
        else:
            updated.append(r)
    return updated, did_mutate


def list_term_senses(term, lang_id=None, context_sentence=""):
    """
    Return all cached senses for (term_lc, lang_id) ordered chronologically (id ASC),
    plus match_index if context_sentence matches an existing context_hash.
    """
    clean_term = (term or "").replace("\u200b", "").strip()
    term_lc = _norm_term_lc(clean_term)
    lid = int(lang_id) if (lang_id and int(lang_id) > 0) else 0
    clean_context = (context_sentence or "").replace("\u200b", "").strip()
    target_hash = hashlib.sha256(clean_context.encode("utf-8")).hexdigest()[:16] if clean_context else ""

    db_path = get_cache_db_path()

    def _op(conn):
        cursor = conn.cursor()
        return _fetch_sense_rows(cursor, term_lc, lid)

    rows = _run_cache_db(db_path, _op)

    senses = [_sense_row_to_dict(r, owner="child", owner_term=clean_term) for r in rows]
    match_index = -1
    if target_hash:
        for idx, s in enumerate(senses):
            if s["context_hash"] == target_hash:
                match_index = idx
                break
    return {"senses": senses, "match_index": match_index}


def list_combined_senses(
    term,
    lang_id=None,
    context_sentence="",
    parent_term=None,
    child_legacy_image=None,
    parent_legacy_image=None,
):
    """
    Single-connection 1-hop hybrid sense lookup: [parent..., child...].
    Performs one-time NULL -> legacy_image migration per owner without resurrection.
    """
    clean_term = (term or "").replace("\u200b", "").strip()
    term_lc = _norm_term_lc(clean_term)
    clean_parent = (parent_term or "").replace("\u200b", "").strip()
    parent_lc = _norm_term_lc(clean_parent) if clean_parent else ""
    lid = int(lang_id) if (lang_id and int(lang_id) > 0) else 0
    clean_context = (context_sentence or "").replace("\u200b", "").strip()
    target_hash = hashlib.sha256(clean_context.encode("utf-8")).hexdigest()[:16] if clean_context else ""

    use_parent = bool(parent_lc and parent_lc != term_lc)

    db_path = get_cache_db_path()

    def _op(conn):
        cursor = conn.cursor()
        mutated = False
        parent_rows_local = []
        if use_parent:
            raw_parent = _fetch_sense_rows(cursor, parent_lc, lid)
            parent_rows_local, p_mut = _migrate_legacy_images(cursor, raw_parent, parent_legacy_image)
            mutated = mutated or p_mut
        raw_child = _fetch_sense_rows(cursor, term_lc, lid)
        child_rows_local, c_mut = _migrate_legacy_images(cursor, raw_child, child_legacy_image)
        mutated = mutated or c_mut
        cursor.execute(
            "SELECT last_sense_id FROM term_sense_prefs WHERE term_lc = ? AND lang_id = ?",
            (term_lc, lid),
        )
        pref_row = cursor.fetchone()
        pref_id = int(pref_row[0]) if (pref_row and pref_row[0]) else 0
        if mutated:
            conn.commit()
        return parent_rows_local, child_rows_local, pref_id

    parent_rows, child_rows, pref_sense_id = _run_cache_db(db_path, _op)

    parent_senses = [
        _sense_row_to_dict(r, owner="parent", owner_term=clean_parent) for r in parent_rows
    ]
    child_senses = [
        _sense_row_to_dict(r, owner="child", owner_term=clean_term) for r in child_rows
    ]
    combined = parent_senses + child_senses
    match_index = -1
    if pref_sense_id > 0:
        for idx, s in enumerate(combined):
            if s.get("id") == pref_sense_id:
                match_index = idx
                break
    if match_index < 0 and target_hash:
        for idx, s in enumerate(combined):
            if s["context_hash"] == target_hash:
                match_index = idx
                break
    return {"senses": combined, "match_index": match_index}


def set_term_sense_pref(term, lang_id=None, sense_id=None):
    """Persist or clear last active sense_id for exact (term_lc, lang_id)."""
    term_lc = _norm_term_lc(term)
    if not term_lc:
        return False
    lid = int(lang_id) if (lang_id and int(lang_id) > 0) else 0
    sid = int(sense_id) if sense_id else 0

    db_path = get_cache_db_path()

    def _op(conn):
        if sid > 0:
            conn.execute(
                """
                INSERT INTO term_sense_prefs (term_lc, lang_id, last_sense_id)
                VALUES (?, ?, ?)
                ON CONFLICT(term_lc, lang_id) DO UPDATE SET last_sense_id = excluded.last_sense_id
                """,
                (term_lc, lid, sid),
            )
        else:
            conn.execute(
                "DELETE FROM term_sense_prefs WHERE term_lc = ? AND lang_id = ?",
                (term_lc, lid),
            )
        conn.commit()

    _run_cache_db(db_path, _op)
    return True


def create_term_sense(
    term,
    context_sentence,
    lang_id=0,
    language_name="English",
    skip_ai=False,
    user_translation="",
    image=None,
):
    """
    Always insert a new sense row in ai_cache.db first so the sense is guaranteed
    to persist regardless of AI API availability. If skip_ai is False, query Gemini
    and update the row in-place; on AI failure keep the persisted row and return
    ai_error metadata.
    """
    clean_term = (term or "").replace("\u200b", "").strip()
    term_lc = _norm_term_lc(clean_term)
    clean_context = (context_sentence or "").replace("\u200b", "").strip()
    context_hash = hashlib.sha256(clean_context.encode("utf-8")).hexdigest()[:16]
    clean_trans = (user_translation or "").replace("\u200b", "").strip()
    img_val = None if image is None else str(image).replace("\u200b", "").strip()
    lid = int(lang_id or 0)

    db_path = get_cache_db_path()

    def _insert_op(conn):
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO ai_cache (term, term_lc, context_hash, lang_id, response_json, user_translation, context_sentence, image)
            VALUES (?, ?, ?, ?, '{}', ?, ?, ?)
            """,
            (clean_term, term_lc, context_hash, lid, clean_trans, clean_context, img_val),
        )
        new_id_local = cursor.lastrowid
        cursor.execute(
            f"SELECT {_SENSE_SELECT_COLS} FROM ai_cache WHERE id = ?",
            (new_id_local,),
        )
        row = cursor.fetchone()
        conn.commit()
        return new_id_local, _sense_row_to_dict(row, owner="child", owner_term=clean_term)

    new_id, sense_dict = _run_cache_db(db_path, _insert_op)

    if skip_ai:
        return {"sense": sense_dict, "ai_error": None, "ai_error_message": None}

    if not get_gemini_api_key():
        return {
            "sense": sense_dict,
            "ai_error": "NO_API_KEY",
            "ai_error_message": "No Gemini API key configured. Please enter your API key in Settings.",
        }

    native_language = get_translation_language_for(language_name)
    result = query_gemini_dictionary(
        clean_term,
        clean_context,
        language_name=language_name,
        native_language=native_language,
    )
    if "error" in result:
        return {
            "sense": sense_dict,
            "ai_error": result.get("error"),
            "ai_error_message": result.get("message", ""),
        }

    clean_dict = {k: v for k, v in result.items() if not k.startswith("_")}

    def _update_op(conn):
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE ai_cache SET response_json = ? WHERE id = ?",
            (json.dumps(clean_dict), new_id),
        )
        cursor.execute(
            f"SELECT {_SENSE_SELECT_COLS} FROM ai_cache WHERE id = ?",
            (new_id,),
        )
        row = cursor.fetchone()
        conn.commit()
        return {"sense": _sense_row_to_dict(row, owner="child", owner_term=clean_term), "ai_error": None, "ai_error_message": None}

    return _run_cache_db(db_path, _update_op)


def sync_single_sense_from_lute(term, lang_id, translation, image):
    """
    Sync edits from the PC term form (lute.db) into ai_cache.db:
    - If 1 sense row exists: update both user_translation and image.
    - If >=2 sense rows exist: never overwrite user_translation; only update
      the mirrored image row if the image changed.
    """
    clean_term = " ".join((term or "").replace("\u200b", "").replace("\u00a0", " ").split())
    term_lc = _norm_term_lc(clean_term)
    if not term_lc:
        return False
    lid = int(lang_id) if (lang_id and int(lang_id) > 0) else 0
    clean_trans = (translation or "").replace("\u200b", "").strip()
    clean_img = (image or "").replace("\u200b", "").strip()

    db_path = get_cache_db_path()

    def _op(conn):
        cursor = conn.cursor()
        rows = _fetch_sense_rows(cursor, term_lc, lid)
        if not rows:
            return False
        if len(rows) == 1:
            cursor.execute(
                "UPDATE ai_cache SET user_translation = ?, image = ? WHERE id = ?",
                (clean_trans, clean_img, rows[0][0]),
            )
            conn.commit()
            return True
        first_img_row = next((r for r in rows if (r[8] or "").strip()), None)
        current_mirror_img = (first_img_row[8] or "").strip() if first_img_row else ""
        if clean_img != current_mirror_img:
            target_id = first_img_row[0] if first_img_row else rows[0][0]
            cursor.execute(
                "UPDATE ai_cache SET image = ? WHERE id = ?",
                (clean_img, target_id),
            )
            conn.commit()
            return True
        return False

    return _run_cache_db(db_path, _op)


def delete_all_term_senses(term, lang_id=None):
    """
    Delete all cached senses for (term_lc, lang_id) in ai_cache.db.
    Unicode case-insensitive (.casefold()) and ignores zero-width spaces (\u200b),
    while preserving diacritics/accents so distinct words are never conflated.
    """
    target = _norm_term_lc(term)
    if not target:
        return 0
    lid = int(lang_id) if (lang_id and int(lang_id) > 0) else 0

    db_path = get_cache_db_path()

    def _op(conn):
        cursor = conn.cursor()
        if lid > 0:
            cursor.execute(
                "DELETE FROM ai_cache WHERE term_lc = ? AND lang_id = ?",
                (target, lid),
            )
        else:
            cursor.execute(
                "DELETE FROM ai_cache WHERE term_lc = ?",
                (target,),
            )
        deleted_count = cursor.rowcount
        if lid > 0:
            cursor.execute(
                "DELETE FROM term_sense_prefs WHERE term_lc = ? AND lang_id = ?",
                (target, lid),
            )
        else:
            cursor.execute(
                "DELETE FROM term_sense_prefs WHERE term_lc = ?",
                (target,),
            )
        conn.commit()
        return deleted_count

    return _run_cache_db(db_path, _op)


def regen_term_sense(sense_id, term=None, context_sentence=None, language_name="English"):
    """Regenerate AI output for a single existing sense row in-place (preserving image)."""
    db_path = get_cache_db_path()

    def _read_op(conn):
        cursor = conn.cursor()
        cursor.execute(
            f"SELECT {_SENSE_SELECT_COLS} FROM ai_cache WHERE id = ?",
            (int(sense_id),),
        )
        return cursor.fetchone()

    existing = _run_cache_db(db_path, _read_op)

    if not existing:
        return {"error": "NOT_FOUND", "message": "Sense not found"}

    use_term = (term or existing[1] or "").replace("\u200b", "").strip()
    use_context = (context_sentence if context_sentence is not None else (existing[6] or "")).replace("\u200b", "").strip()
    context_hash = hashlib.sha256(use_context.encode("utf-8")).hexdigest()[:16] if use_context else existing[2]

    native_language = get_translation_language_for(language_name)
    result = query_gemini_dictionary(
        use_term,
        use_context,
        language_name=language_name,
        native_language=native_language,
    )
    if "error" in result:
        return result

    clean_dict = {k: v for k, v in result.items() if not k.startswith("_")}

    def _write_op(conn):
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE ai_cache
            SET response_json = ?, context_hash = ?, context_sentence = ?
            WHERE id = ?
            """,
            (json.dumps(clean_dict), context_hash, use_context, int(sense_id)),
        )
        cursor.execute(
            f"SELECT {_SENSE_SELECT_COLS} FROM ai_cache WHERE id = ?",
            (int(sense_id),),
        )
        row = cursor.fetchone()
        conn.commit()
        return {"sense": _sense_row_to_dict(row)}

    return _run_cache_db(db_path, _write_op)


def update_sense(sense_id, user_translation=_UNSET, image=_UNSET):
    """Update user_translation and/or image for a specific sense row."""
    sets = []
    params = []
    if user_translation is not _UNSET:
        clean_trans = (user_translation or "").replace("\u200b", "").strip()
        sets.append("user_translation = ?")
        params.append(clean_trans)
    if image is not _UNSET:
        clean_img = (image or "").strip()
        sets.append("image = ?")
        params.append(clean_img)
    if not sets:
        return None

    db_path = get_cache_db_path()

    def _op(conn):
        cursor = conn.cursor()
        params_local = list(params) + [int(sense_id)]
        cursor.execute(
            f"UPDATE ai_cache SET {', '.join(sets)} WHERE id = ?",
            params_local,
        )
        if cursor.rowcount == 0:
            return None
        cursor.execute(
            f"SELECT {_SENSE_SELECT_COLS} FROM ai_cache WHERE id = ?",
            (int(sense_id),),
        )
        row = cursor.fetchone()
        conn.commit()
        sd = _sense_row_to_dict(row)
        return {
            "ok": True,
            "id": int(sense_id),
            "user_translation": sd["user_translation"],
            "image": sd["image"],
            "image_url": sd["image_url"],
            "sense": sd,
        }

    return _run_cache_db(db_path, _op)


def update_sense_translation(sense_id, user_translation):
    """Persist user_translation for a specific sense row."""
    return update_sense(sense_id, user_translation=user_translation)


def move_sense_to_term(sense_id, target_term, lang_id=None):
    """Move an existing sense row to target_term (updates term and term_lc)."""
    clean_target = (target_term or "").replace("\u200b", "").strip()
    target_lc = _norm_term_lc(clean_target)
    if not clean_target or not target_lc:
        return {"error": "PARAM_ERROR", "message": "Invalid target_term"}

    db_path = get_cache_db_path()

    def _op(conn):
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM ai_cache WHERE id = ?", (int(sense_id),))
        if not cursor.fetchone():
            return {"error": "NOT_FOUND", "message": "Sense not found"}
        if lang_id is not None and int(lang_id or 0) > 0:
            cursor.execute(
                "UPDATE ai_cache SET term = ?, term_lc = ?, lang_id = ? WHERE id = ?",
                (clean_target, target_lc, int(lang_id), int(sense_id)),
            )
        else:
            cursor.execute(
                "UPDATE ai_cache SET term = ?, term_lc = ? WHERE id = ?",
                (clean_target, target_lc, int(sense_id)),
            )
        cursor.execute(
            f"SELECT {_SENSE_SELECT_COLS} FROM ai_cache WHERE id = ?",
            (int(sense_id),),
        )
        row = cursor.fetchone()
        conn.commit()
        return {
            "ok": True,
            "sense": _sense_row_to_dict(row, owner="parent", owner_term=clean_target),
        }

    return _run_cache_db(db_path, _op)


def delete_term_sense(sense_id):
    """Delete a single sense row and return its full snapshot for Undo (never deletes disk images)."""
    db_path = get_cache_db_path()

    def _op(conn):
        cursor = conn.cursor()
        cursor.execute(
            f"SELECT {_SENSE_SELECT_COLS} FROM ai_cache WHERE id = ?",
            (int(sense_id),),
        )
        row = cursor.fetchone()
        if not row:
            return None
        snapshot = {
            "id": row[0],
            "term": row[1],
            "term_lc": _norm_term_lc(row[1]),
            "context_hash": row[2],
            "lang_id": row[3],
            "response_json": row[4],
            "user_translation": row[5] or "",
            "context_sentence": row[6] or "",
            "created_at": row[7],
            "image": row[8] if row[8] is not None else "",
        }
        cursor.execute("DELETE FROM ai_cache WHERE id = ?", (int(sense_id),))
        conn.commit()
        return {"ok": True, "deleted": snapshot}

    return _run_cache_db(db_path, _op)


def restore_term_sense(snapshot):
    """Restore a previously deleted sense row (preserving id order, term_lc, and image)."""
    if not snapshot or not snapshot.get("term"):
        return {"error": "PARAM_ERROR", "message": "Invalid sense snapshot"}

    db_path = get_cache_db_path()

    resp_json = snapshot.get("response_json")
    if not isinstance(resp_json, str):
        resp_json = json.dumps(snapshot.get("ai") or {})

    snap_term = (snapshot.get("term") or "").replace("\u200b", "").strip()
    snap_term_lc = _norm_term_lc(snapshot.get("term_lc") or snap_term)
    snap_image = snapshot.get("image") if snapshot.get("image") is not None else ""

    orig_id = snapshot.get("id")

    def _op(conn):
        cursor = conn.cursor()
        inserted_id = None
        if orig_id is not None:
            try:
                cursor.execute(
                    """
                    INSERT INTO ai_cache (id, term, term_lc, context_hash, lang_id, response_json, user_translation, context_sentence, created_at, image)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        int(orig_id),
                        snap_term,
                        snap_term_lc,
                        snapshot.get("context_hash", ""),
                        int(snapshot.get("lang_id") or 0),
                        resp_json,
                        snapshot.get("user_translation", ""),
                        snapshot.get("context_sentence", ""),
                        snapshot.get("created_at"),
                        snap_image,
                    ),
                )
                inserted_id = int(orig_id)
            except sqlite3.IntegrityError:
                inserted_id = None
        if inserted_id is None:
            cursor.execute(
                """
                INSERT INTO ai_cache (term, term_lc, context_hash, lang_id, response_json, user_translation, context_sentence, image)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    snap_term,
                    snap_term_lc,
                    snapshot.get("context_hash", ""),
                    int(snapshot.get("lang_id") or 0),
                    resp_json,
                    snapshot.get("user_translation", ""),
                    snapshot.get("context_sentence", ""),
                    snap_image,
                ),
            )
            inserted_id = cursor.lastrowid
        cursor.execute(
            f"SELECT {_SENSE_SELECT_COLS} FROM ai_cache WHERE id = ?",
            (inserted_id,),
        )
        row = cursor.fetchone()
        conn.commit()
        return {"ok": True, "sense": _sense_row_to_dict(row)}

    return _run_cache_db(db_path, _op)


# ==============================================================================
# GEMINI API QUERY
# ==============================================================================

def _cmp_key(text):
    """Strip punctuation and whitespace and casefold for duplicate comparison."""
    cleaned = re.sub(r"[^\w\s]", "", (text or "").replace("\u200b", ""), flags=re.UNICODE)
    return " ".join(cleaned.split()).casefold()


def _split_example_string(raw):
    """Split legacy example strings into (sentence, translation)."""
    s = str(raw or "").replace("\u200b", "").strip()
    if not s:
        return "", ""

    # 1. Scan backwards for balanced trailing (...) group ignoring trailing punctuation/quotes
    end = len(s)
    while end > 0 and s[end - 1] in " \t\r\n.!?;:\"'»”’":
        end -= 1
    if end > 0 and s[end - 1] == ")":
        depth = 0
        open_idx = -1
        for i in range(end - 1, -1, -1):
            ch = s[i]
            if ch == ")":
                depth += 1
            elif ch == "(":
                depth -= 1
                if depth == 0:
                    open_idx = i
                    break
        if open_idx > 0:
            left = s[:open_idx].strip()
            inner = s[open_idx + 1 : end - 1].strip()
            if left and inner:
                return left, inner

    # 2. Newline split
    if "\n" in s:
        parts = [p.strip() for p in s.split("\n") if p.strip()]
        if len(parts) >= 2:
            return parts[0], " ".join(parts[1:])

    # 3. Em/en-dash or pipe separator split
    for sep in (" — ", " – ", " → ", " | "):
        if sep in s:
            left, right = s.split(sep, 1)
            left = left.strip()
            right = right.strip()
            if left and right:
                return left, right

    return s, ""


def _normalize_examples(raw_ex, target_lang, native_lang):
    """Normalize AI examples into (string_list, structured_items) with duplicate suppression."""
    if isinstance(raw_ex, (str, dict)):
        raw_list = [raw_ex]
    elif isinstance(raw_ex, list):
        raw_list = raw_ex
    else:
        raw_list = []

    same_lang = bool(_norm_lang_key(target_lang) and _norm_lang_key(target_lang) == _norm_lang_key(native_lang))
    examples = []
    example_items = []

    for item in raw_list:
        sent = ""
        tr = ""
        if isinstance(item, dict):
            sent = str(item.get("sentence") or item.get("text") or "").replace("\u200b", "").strip()
            tr = str(item.get("translation") or item.get("meaning") or "").replace("\u200b", "").strip()
            if sent:
                split_sent, split_tr = _split_example_string(sent)
                if split_tr:
                    if not tr:
                        sent, tr = split_sent, split_tr
                    elif _cmp_key(split_tr) == _cmp_key(tr) or _cmp_key(split_tr) == _cmp_key(split_sent):
                        sent = split_sent
        else:
            raw_str = str(item or "").strip().strip('"\'').strip()
            sent, tr = _split_example_string(raw_str)

        sent = sent.replace("\u200b", "").strip()
        tr = tr.replace("\u200b", "").strip()
        if not sent:
            continue

        # Never keep a translation identical to the source sentence or when target == native
        if tr and (same_lang or _cmp_key(tr) == _cmp_key(sent)):
            tr = ""

        example_items.append({"sentence": sent, "translation": tr})
        examples.append(f"{sent} ({tr})" if tr else sent)

    return examples, example_items


def query_gemini_dictionary(term, context_sentence, language_name="English", native_language=None):
    """
    Query configured Gemini model for contextual definition and explanation.
    Uses user-configured API key, model name, native language, and system prompt.
    """
    api_key = get_gemini_api_key()
    if not api_key:
        return {
            "error": "NO_API_KEY",
            "message": "No Gemini API key configured. Please enter your API key in Settings."
        }

    clean_term = term.replace("\u200b", "").strip()
    clean_context = context_sentence.replace("\u200b", "").strip()

    if not native_language:
        native_language = get_translation_language_for(language_name)

    model_name = get_setting("model_name", DEFAULT_MODEL).strip() or DEFAULT_MODEL
    system_instruction = get_setting("system_prompt", DEFAULT_SYSTEM_PROMPT).strip() or DEFAULT_SYSTEM_PROMPT
    if (
        "short_translation" in system_instruction
        or "LANGUAGE RULES" not in system_instruction
        or "1-3 concise base-form translation equivalents" in system_instruction
        or "1 or 2 words AND is <= 24 characters" in system_instruction
        or "with English translations in parentheses" in system_instruction
        or ('"ipa"' not in system_instruction and "Return ONLY a JSON object with this exact schema:" in system_instruction)
    ):
        system_instruction = DEFAULT_SYSTEM_PROMPT
        set_setting("system_prompt", DEFAULT_SYSTEM_PROMPT)

    # Safely substitute dynamic language tokens
    system_instruction = (
        system_instruction
        .replace("{target_lang}", language_name)
        .replace("{native_lang}", native_language)
    )

    user_text = (
        f"Target Language: {language_name}\n"
        f"User Native Language: {native_language}\n"
        f"Term: {clean_term}\n"
        f"Context sentence: {clean_context if clean_context else '(No sentence context provided)'}"
    )

    payload = {
        "system_instruction": {"parts": [{"text": system_instruction}]},
        "contents": [{"parts": [{"text": user_text}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.2,
        },
    }

    url = API_URL_TEMPLATE.format(model=model_name, key=api_key)
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )

    try:
        with urllib.request.urlopen(req, timeout=14.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            candidate = data.get("candidates", [])[0]
            text = candidate.get("content", {}).get("parts", [])[0].get("text", "{}")
            result = json.loads(text)
            result["_cached"] = False

            # Normalize translations into clean list
            raw_trans = result.get("translations")
            if raw_trans is None and "short_translation" in result:
                raw_trans = result["short_translation"]
            if isinstance(raw_trans, str):
                raw_trans = [t.strip() for t in raw_trans.split(",") if t.strip()]
            elif not isinstance(raw_trans, list):
                raw_trans = []
            clean_translations = []
            for t in raw_trans:
                clean_t = str(t).strip().strip('"\'').strip()
                if clean_t:
                    clean_translations.append(clean_t)
            result["translations"] = clean_translations

            # Normalize synonyms into clean list with strict POS checks
            raw_syn = result.get("synonyms")
            if isinstance(raw_syn, str):
                raw_syn = [s.strip() for s in raw_syn.split(",") if s.strip()]
            elif not isinstance(raw_syn, list):
                raw_syn = []

            pos = (result.get("part_of_speech") or "").lower()
            is_verb = "verb" in pos and "adverb" not in pos

            clean_synonyms = []
            for s in raw_syn:
                clean_s = str(s).strip().strip('"\'').strip()
                if clean_s:
                    if is_verb:
                        # Ensure verb synonyms start with lowercase 'to '
                        if clean_s.lower().startswith("to "):
                            clean_s = "to " + clean_s[3:].strip()
                        else:
                            clean_s = "to " + clean_s
                    else:
                        # For adjectives, nouns, and adverbs, strip any hallucinated 'to '
                        if clean_s.lower().startswith("to "):
                            clean_s = clean_s[3:].strip()
                    clean_synonyms.append(clean_s)
            result["synonyms"] = clean_synonyms

            # Normalize examples into compatible string list + structured items with duplicate guard
            clean_examples, clean_example_items = _normalize_examples(
                result.get("examples"), language_name, native_language
            )
            result["examples"] = clean_examples
            result["example_items"] = clean_example_items

            # Normalize IPA: ONLY keep for 1-5 word terms <= 40 characters
            word_count = len([w for w in clean_term.split() if w])
            raw_ipa = str(result.get("ipa") or "").strip()
            if 1 <= word_count <= 5 and len(clean_term) <= 40:
                result["ipa"] = raw_ipa
            else:
                result["ipa"] = ""

            return result
    except urllib.error.HTTPError as he:
        try:
            err_body = he.read().decode("utf-8")
            err_json = json.loads(err_body)
            err_msg = err_json.get("error", {}).get("message", str(he))
        except Exception:
            err_msg = str(he)
        return {"error": "API_ERROR", "message": f"Gemini API error ({he.code}): {err_msg}"}
    except Exception as e:
        return {"error": "NETWORK_ERROR", "message": f"Failed to contact Gemini API: {str(e)}"}


# ==============================================================================
# AUDIO (TTS) CACHE & GENERATION (Isolated ai_audio_cache.db)
# ==============================================================================

def get_audio_cache_db_path():
    """Return path to isolated ai_audio_cache.db inside datapath."""
    datapath = current_app.config.get("DATAPATH") if current_app else "."
    return os.path.join(datapath, "ai_audio_cache.db")


def _init_audio_cache_db(db_path):
    """Ensure audio_cache table and index exist."""
    with _connect_db(db_path, timeout=10.0) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS audio_cache (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                term TEXT NOT NULL,
                lang_name TEXT NOT NULL,
                audio_blob BLOB NOT NULL,
                mime_type TEXT NOT NULL DEFAULT 'audio/mpeg',
                provider TEXT NOT NULL DEFAULT 'edge-tts',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_audio_cache_lookup
            ON audio_cache (term, lang_name);
            """
        )
        conn.commit()


def get_cached_audio(term, lang_name):
    """Return (audio_blob, mime_type) if cached, else None."""
    clean_term = term.replace("\u200b", "").strip().lower()
    clean_lang = (lang_name or "English").strip().lower()
    db_path = get_audio_cache_db_path()
    _init_audio_cache_db(db_path)

    with _connect_db(db_path, timeout=10.0) as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT audio_blob, mime_type FROM audio_cache
            WHERE lower(term) = ? AND lower(lang_name) = ?
            ORDER BY id DESC LIMIT 1
            """,
            (clean_term, clean_lang),
        )
        row = cursor.fetchone()
        if row:
            return row[0], row[1]
    return None


def save_cached_audio(term, lang_name, audio_blob, mime_type="audio/mpeg", provider="edge-tts"):
    """Persist generated audio blob into ai_audio_cache.db."""
    clean_term = term.replace("\u200b", "").strip().lower()
    clean_lang = (lang_name or "English").strip().lower()
    db_path = get_audio_cache_db_path()
    _init_audio_cache_db(db_path)

    with _connect_db(db_path, timeout=10.0) as conn:
        conn.execute(
            """
            INSERT INTO audio_cache (term, lang_name, audio_blob, mime_type, provider)
            VALUES (?, ?, ?, ?, ?)
            """,
            (clean_term, clean_lang, audio_blob, mime_type, provider),
        )
        conn.commit()


def get_audio_cache_stats():
    """Return count of cached audios."""
    db_path = get_audio_cache_db_path()
    _init_audio_cache_db(db_path)
    with _connect_db(db_path, timeout=10.0) as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM audio_cache")
        row = cursor.fetchone()
        return row[0] if row else 0


def get_audio_cache_db_size():
    """Return human-readable size of ai_audio_cache.db."""
    db_path = get_audio_cache_db_path()
    if os.path.exists(db_path):
        size_bytes = os.path.getsize(db_path)
        if size_bytes < 1024:
            return f"{size_bytes} B"
        elif size_bytes < 1024 * 1024:
            return f"{size_bytes / 1024:.1f} KB"
        else:
            return f"{size_bytes / (1024 * 1024):.2f} MB"
    return "0 B"


def clear_audio_cache():
    """Delete all records from audio_cache and vacuum ai_audio_cache.db."""
    db_path = get_audio_cache_db_path()
    _init_audio_cache_db(db_path)
    with _connect_db(db_path, timeout=10.0) as conn:
        conn.execute("DELETE FROM audio_cache")
        conn.commit()
    conn = sqlite3.connect(db_path, timeout=10.0, isolation_level=None)
    try:
        conn.execute("VACUUM")
    finally:
        conn.close()


def _generate_edge_tts_audio(text, voice="fr-FR-HenriNeural", rate="-10%"):
    """Synthesize speech using Microsoft Edge Neural TTS."""
    import edge_tts

    async def _synth():
        comm = edge_tts.Communicate(text, voice, rate=rate)
        chunks = []
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                chunks.append(chunk["data"])
        return b"".join(chunks)

    return asyncio.run(_synth())


def _generate_elevenlabs_audio(text, api_key, lang_name):
    """Synthesize speech using ElevenLabs Multilingual v2 API."""
    voice_id = "21m00Tcm4TlvDq8ikWAM"  # Rachel (multilingual)
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    headers = {
        "xi-api-key": api_key,
        "Content-Type": "application/json"
    }
    payload = {
        "text": text,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.75
        }
    }
    req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=headers)
    with urllib.request.urlopen(req, timeout=10) as resp:
        return resp.read()


def get_term_audio_service(term, lang_name):
    """
    Get audio bytes for a term in target language.
    1. Check ai_audio_cache.db.
    2. If miss, generate using Edge-TTS (or ElevenLabs if configured).
    3. Save to ai_audio_cache.db.
    4. Return (audio_bytes, mime_type).
    """
    clean_term = term.replace("\u200b", "").strip()
    clean_lang = (lang_name or "French").strip()

    # 1. Check cache
    cached = get_cached_audio(clean_term, clean_lang)
    if cached:
        return cached

    # 2. Get user preferences
    provider = get_setting("audio_provider", "edge-tts")
    rate = get_setting("audio_rate", "-10%")
    eleven_key = get_setting("elevenlabs_api_key", "").strip()

    # Select voice per language (dynamic setting takes priority over defaults)
    default_edge_voices = {
        "french": "fr-FR-HenriNeural",
        "english": "en-US-GuyNeural",
        "spanish": "es-ES-AlvaroNeural",
        "german": "de-DE-ConradNeural",
        "japanese": "ja-JP-KeitaNeural",
        "italian": "it-IT-DiegoNeural",
        "portuguese": "pt-BR-AntonioNeural",
    }
    lang_lower = clean_lang.lower()
    default_voice = default_edge_voices.get(
        lang_lower,
        "fr-FR-HenriNeural" if "french" in lang_lower else "en-US-GuyNeural",
    )
    voice = (get_setting(f"audio_voice_{clean_lang}", default_voice) or "").strip() or default_voice

    audio_bytes = None
    mime_type = "audio/mpeg"
    used_provider = "edge-tts"

    # Try ElevenLabs if selected and key present
    if provider == "elevenlabs" and eleven_key:
        try:
            audio_bytes = _generate_elevenlabs_audio(clean_term, eleven_key, clean_lang)
            if audio_bytes:
                used_provider = "elevenlabs"
        except Exception as e:
            print(f"Warning: ElevenLabs audio generation failed: {e}. Falling back to Edge-TTS.")

    # Fallback / Default: Edge-TTS
    if not audio_bytes:
        try:
            audio_bytes = _generate_edge_tts_audio(clean_term, voice=voice, rate=rate)
            used_provider = "edge-tts"
        except Exception as e:
            print(f"Error generating Edge-TTS audio: {e}")
            return None, None

    if audio_bytes:
        save_cached_audio(clean_term, clean_lang, audio_bytes, mime_type=mime_type, provider=used_provider)
        return audio_bytes, mime_type

    return None, None

