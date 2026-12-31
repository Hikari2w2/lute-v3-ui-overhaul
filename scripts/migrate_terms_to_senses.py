#!/usr/bin/env python3
"""
Safe, fast, idempotent batch migration of Lute terms to the AI Senses architecture (ai_cache.db).

Design commitments:
- Isolated to DATAPATH/ai_cache.db; lute.db is opened strictly read-only (0 writes).
- Automatic verified SQLite online backup before writing 1 byte.
- SQLite WAL + busy_timeout=15000 + guaranteed FD closure for safe coexistence with Flask :5003.
- Zero-exposure API key loading (mirrors AnkiAI/proxy_aiLute.py: env + ~/.bashrc fallback, x-goog-api-key header).
- Topological ordering (Parents -> Children), avoiding duplicate child senses for 1-parent inherited terms.
- Smart WoTranslation distillation & multi-sense splitting preserving existing curated senses and images.
- Autonomous recovery on 429/5xx/timeouts/malformed batches with auto-split down to 1x1.
- Clean exit codes: 0=OK, 2=all keys/models exhausted or 401/403, 3=contract/validation/DB/disk error, 4=verify failed.
"""

import argparse
import collections
import contextlib
import datetime
import hashlib
import json
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

# Ensure repository root is importable for native lute.ai.service helpers
REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from lute.ai.service import (  # noqa: E402
    DEFAULT_NATIVE_LANGUAGE,
    TRANSLATION_LANG_MAP_KEY,
    _cmp_key,
    _has_meaningful_ai_data,
    _norm_lang_key,
    _norm_term_lc,
    _normalize_examples,
)

# ==============================================================================
# CONSTANTS & SECRET HYGIENE
# ==============================================================================

DEFAULT_MODEL = "gemini-3.5-flash"
MODEL_FALLBACK_CHAIN = [
    "gemini-3.5-flash",
    "gemini-3-flash-preview",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3.6-flash",
]
API_ENDPOINT_TEMPLATE = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

DEFAULT_BATCH_SIZE = 12
DEFAULT_WORKERS = 4
KEY_MIN_INTERVAL_SEC = 4.5
COOLDOWN_429_SEC = 65.0
MODEL_CONGESTION_COOLDOWN_SEC = 300.0
CONGESTION_THRESHOLD = 4
MAX_429_BEFORE_RPD_MARK = 3
MAX_TRANSIENT_RETRIES = 4
CONSECUTIVE_BATCH_FAIL_LIMIT = 3

SECRET_PAT = re.compile(
    r"(AIza[0-9A-Za-z_\-]{20,}|AQ\.[0-9A-Za-z_\-]{20,}|sk_[0-9A-Za-z_\-]{20,}|key=[0-9A-Za-z_\-\.]{16,})"
)

MULTISENSE_HINT_RE = re.compile(
    r"(?:^|\n)\s*(?:\(?[1234]\)|[1234]\s*[:\.\-])\s+",
    re.MULTILINE,
)

DEFINITION_DUMP_RE = re.compile(
    r"(\bEX\s*:|\bexample\s*:|\bto\s+[a-z]+\s+something\b|\bto\s+[a-z]+\s+someone\b|\b\(of\s+|\bthe\s+state\s+of\b|\ba\s+person\s+who\b|\bused\s+to\s+)",
    re.IGNORECASE,
)


def redact_secrets(text: Any) -> str:
    """Scrub any API key-like token before logging or persisting error messages."""
    return SECRET_PAT.sub("<REDACTED_KEY>", str(text or ""))


def clean_zws(text: Optional[str]) -> str:
    return (text or "").replace("\u200b", "").replace("\u00a0", " ").strip()


def norm_ws(text: Optional[str]) -> str:
    return " ".join(clean_zws(text).split())


def context_hash_for(sentence: str) -> str:
    clean_ctx = clean_zws(sentence)
    return hashlib.sha256(clean_ctx.encode("utf-8")).hexdigest()[:16]


def is_clean_short_user_translation(text: str) -> bool:
    """Return True if a translation already looks clean/short (not a legacy definition dump)."""
    t = clean_zws(text)
    if not t:
        return False
    if len(t) > 75 or "\n" in t or "\r" in t:
        return False
    if DEFINITION_DUMP_RE.search(t):
        return False
    if ":" in t and len(t) > 30:
        return False
    if MULTISENSE_HINT_RE.search(t):
        return False
    return True


def looks_like_multisense_notes(text: str) -> bool:
    """Heuristic check for legacy WoTranslation containing multiple numbered meanings."""
    t = clean_zws(text)
    if not t:
        return False
    hits = MULTISENSE_HINT_RE.findall(t)
    if len(hits) >= 2:
        return True
    if re.search(r"\(\s*2\s*\)", t) and len(t) > 60:
        return True
    return False


# ==============================================================================
# LOGGING & DESKTOP NOTIFICATIONS
# ==============================================================================

_LOG_LOCK = threading.Lock()
_LOG_FILE_PATH: Optional[Path] = None


def init_logger(log_path: Optional[Path]) -> None:
    global _LOG_FILE_PATH
    _LOG_FILE_PATH = log_path


def log(msg: str, level: str = "INFO") -> None:
    ts = datetime.datetime.now().strftime("%H:%M:%S")
    safe_msg = redact_secrets(msg)
    line = f"[{ts}] [{level}] {safe_msg}"
    with _LOG_LOCK:
        print(line, flush=True)
        if _LOG_FILE_PATH is not None:
            try:
                with open(_LOG_FILE_PATH, "a", encoding="utf-8") as fh:
                    fh.write(line + "\n")
            except Exception:
                pass


def send_notification(title: str, body: str, urgency: str = "normal", enabled: bool = False) -> None:
    if not enabled:
        return
    ns = shutil.which("notify-send")
    if not ns:
        return
    try:
        subprocess.run(
            [ns, "-u", urgency, "-a", "Lute AI Migration", redact_secrets(title), redact_secrets(body)],
            check=False,
            timeout=5,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    except Exception:
        pass


# ==============================================================================
# DATAPATH & API KEY LOADING (ZERO EXPOSURE)
# ==============================================================================

def resolve_datapath(cli_datapath: Optional[str]) -> Path:
    """Resolve DATAPATH safely without touching /home/axm/lute-v3-experimental."""
    if cli_datapath:
        p = Path(cli_datapath).expanduser().resolve()
        if not p.is_dir():
            raise RuntimeError(f"DATAPATH does not exist: {p}")
        return p

    candidates = [
        REPO_ROOT / "config.yml",
        Path("/home/axm/lute-v3-experimental/config.yml"),
    ]
    for cfg_path in candidates:
        if cfg_path.is_file():
            try:
                import yaml
                with open(cfg_path, "r", encoding="utf-8") as fh:
                    cfg = yaml.safe_load(fh) or {}
                dp = cfg.get("DATAPATH")
                if dp and Path(dp).is_dir():
                    return Path(dp).resolve()
            except Exception:
                pass

    fallback = Path.home() / ".local" / "share" / "Lute3_experimental"
    if fallback.is_dir():
        return fallback.resolve()
    raise RuntimeError("Could not resolve DATAPATH. Pass --datapath explicitly.")


def load_gemini_api_keys() -> Tuple[List[str], str]:
    """
    Load Gemini API keys mirroring AnkiAI/proxy_aiLute.py (100% read-only).
    Supports both interactive shells (env) and non-interactive subshells (~/.bashrc fallback).
    NEVER prints or logs key values.
    """
    def _collect_from_mapping(mapping: Dict[str, str]) -> List[str]:
        found: List[str] = []
        orig = (mapping.get("GEMINI_API_KEY") or "").strip()
        if orig:
            found.append(orig)
        for i in range(1, 25):
            val = (mapping.get(f"GEMINI_API_KEY{i}") or "").strip()
            if val and val not in found:
                found.append(val)
        return found

    keys = _collect_from_mapping(dict(os.environ))
    source = "env"

    if not keys:
        parsed: Dict[str, str] = {}
        for rc_name in ("~/.bashrc", "~/.profile", "~/.bash_profile"):
            rc_path = os.path.expanduser(rc_name)
            if not os.path.isfile(rc_path):
                continue
            try:
                with open(rc_path, "r", encoding="utf-8", errors="replace") as fh:
                    for raw_line in fh:
                        line = raw_line.strip()
                        m = re.match(r'^export\s+(GEMINI_API_KEY\d*)=["\']?(.*?)["\']?$', line)
                        if m:
                            var_name, var_val = m.groups()
                            if var_val.strip():
                                parsed[var_name] = var_val.strip()
            except Exception:
                continue
        keys = _collect_from_mapping(parsed)
        source = "~/.bashrc"

    return keys, source


# ==============================================================================
# SAFE SQLITE CONNECTIONS & VERIFIED BACKUP
# ==============================================================================

class FatalMigrationError(Exception):
    """Raised on fatal errors requiring an immediate clean halt with exit_code."""

    def __init__(self, message: str, exit_code: int = 3):
        super().__init__(message)
        self.exit_code = exit_code


@contextlib.contextmanager
def _connect_lute_ro(lute_db_path: Path):
    """Open lute.db strictly read-only with guaranteed FD closure."""
    conn = sqlite3.connect(f"file:{lute_db_path}?mode=ro", uri=True, timeout=15.0)
    try:
        yield conn
    finally:
        conn.close()


@contextlib.contextmanager
def _connect_ai_db(ai_db_path: Path, readonly: bool = False):
    """
    Open ai_cache.db with WAL + busy_timeout=15000 (for writes) and guaranteed FD closure.
    Safe for concurrent use while Flask runs on port 5003.
    """
    if readonly:
        conn = sqlite3.connect(f"file:{ai_db_path}?mode=ro", uri=True, timeout=15.0)
        try:
            yield conn
        finally:
            conn.close()
        return

    conn = sqlite3.connect(str(ai_db_path), timeout=15.0)
    try:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA busy_timeout=15000;")
        conn.execute("PRAGMA synchronous=NORMAL;")
        with conn:
            yield conn
    finally:
        conn.close()


def ensure_ai_cache_schema(ai_db_path: Path) -> None:
    """Ensure ai_cache.db schema matches lute/ai/service.py exactly."""
    with _connect_ai_db(ai_db_path, readonly=False) as conn:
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
        conn.execute("CREATE INDEX IF NOT EXISTS idx_ai_cache_lookup ON ai_cache (term, context_hash);")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_ai_cache_term_lang ON ai_cache (term, lang_id);")
        cols = {row[1] for row in conn.execute("PRAGMA table_info(ai_cache)").fetchall()}
        if "user_translation" not in cols:
            conn.execute("ALTER TABLE ai_cache ADD COLUMN user_translation TEXT DEFAULT ''")
        if "context_sentence" not in cols:
            conn.execute("ALTER TABLE ai_cache ADD COLUMN context_sentence TEXT DEFAULT ''")
        if "image" not in cols:
            conn.execute("ALTER TABLE ai_cache ADD COLUMN image TEXT DEFAULT NULL")
        if "term_lc" not in cols:
            conn.execute("ALTER TABLE ai_cache ADD COLUMN term_lc TEXT DEFAULT ''")
        missing = conn.execute(
            "SELECT id, term FROM ai_cache WHERE term_lc IS NULL OR term_lc = ''"
        ).fetchall()
        if missing:
            conn.executemany(
                "UPDATE ai_cache SET term_lc = ? WHERE id = ?",
                [(_norm_term_lc(r[1]), r[0]) for r in missing],
            )
        conn.execute("CREATE INDEX IF NOT EXISTS idx_ai_cache_termlc_lang ON ai_cache (term_lc, lang_id);")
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


def _sqlite_online_backup(src_path: Path, dst_path: Path) -> Tuple[int, str]:
    """Use SQLite Online Backup API for atomic, WAL-safe snapshots."""
    src_conn = sqlite3.connect(f"file:{src_path}?mode=ro", uri=True, timeout=15.0)
    dst_conn = sqlite3.connect(str(dst_path), timeout=15.0)
    try:
        src_conn.backup(dst_conn)
        dst_conn.commit()
    finally:
        dst_conn.close()
        src_conn.close()

    size_bytes = dst_path.stat().st_size if dst_path.exists() else 0
    ver_conn = sqlite3.connect(f"file:{dst_path}?mode=ro", uri=True, timeout=15.0)
    try:
        chk = ver_conn.execute("PRAGMA integrity_check;").fetchone()
        integrity = chk[0] if chk else "unknown"
    finally:
        ver_conn.close()
    return size_bytes, integrity


def create_verified_backup(datapath: Path, backup_base: Path) -> Path:
    """Create and verify timestamped pre-migration backup of ai_cache.db and lute.db."""
    ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    dest_dir = backup_base / f"pre_migration_{ts}"
    dest_dir.mkdir(parents=True, exist_ok=True)

    lute_src = datapath / "lute.db"
    ai_src = datapath / "ai_cache.db"
    if not lute_src.is_file():
        raise FatalMigrationError(f"lute.db not found at {lute_src}", exit_code=3)
    if not ai_src.is_file():
        raise FatalMigrationError(f"ai_cache.db not found at {ai_src}", exit_code=3)

    manifest: Dict[str, Any] = {"timestamp": ts, "datapath": str(datapath), "files": {}}
    for label, src in (("ai_cache.db", ai_src), ("lute.db", lute_src)):
        dst = dest_dir / label
        try:
            sz, integrity = _sqlite_online_backup(src, dst)
        except Exception as exc:
            raise FatalMigrationError(f"Backup failed for {label}: {exc}", exit_code=3) from exc

        if sz <= 0 or integrity != "ok":
            raise FatalMigrationError(
                f"Backup verification failed for {label}: size={sz}, integrity={integrity}",
                exit_code=3,
            )

        # Verify key table counts match source
        src_c = sqlite3.connect(f"file:{src}?mode=ro", uri=True, timeout=15.0)
        dst_c = sqlite3.connect(f"file:{dst}?mode=ro", uri=True, timeout=15.0)
        try:
            if label == "ai_cache.db":
                s_cnt = src_c.execute("SELECT COUNT(*) FROM ai_cache").fetchone()[0]
                d_cnt = dst_c.execute("SELECT COUNT(*) FROM ai_cache").fetchone()[0]
            else:
                s_cnt = src_c.execute("SELECT COUNT(*) FROM words").fetchone()[0]
                d_cnt = dst_c.execute("SELECT COUNT(*) FROM words").fetchone()[0]
        finally:
            dst_c.close()
            src_c.close()

        if d_cnt < s_cnt:
            raise FatalMigrationError(
                f"Backup row count mismatch for {label}: src={s_cnt}, backup={d_cnt}",
                exit_code=3,
            )

        manifest["files"][label] = {"size_bytes": sz, "integrity": integrity, "rows": d_cnt}

    with open(dest_dir / "manifest.json", "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2)

    log(
        f"Verified pre-migration backup created at {dest_dir} "
        f"(ai_cache={manifest['files']['ai_cache.db']['rows']} rows / "
        f"{manifest['files']['ai_cache.db']['size_bytes'] / 1024:.1f} KB, "
        f"lute={manifest['files']['lute.db']['rows']} words / "
        f"{manifest['files']['lute.db']['size_bytes'] / (1024 * 1024):.1f} MB)"
    )
    return dest_dir


# ==============================================================================
# AI CACHE ROW VALIDATION & QUALITY CLASSIFICATION
# ==============================================================================

def is_sense_row_updated(
    response_json: str,
    image: Optional[str],
    term: str,
    term_lc: Optional[str],
    target_lang: str,
    native_lang: str,
) -> bool:
    """Return True iff an ai_cache row fully conforms to the new AI Senses schema."""
    if image is None:
        return False
    if _norm_term_lc(term_lc or "") != _norm_term_lc(term):
        return False
    try:
        data = json.loads(response_json) if response_json else {}
    except Exception:
        return False
    if not isinstance(data, dict) or not _has_meaningful_ai_data(data):
        return False
    if not (data.get("contextual_meaning") or "").strip():
        return False
    trans = data.get("translations")
    if not isinstance(trans, list) or not any(str(x).strip() for x in trans):
        return False
    if not isinstance(data.get("synonyms"), list):
        return False
    if "ipa" not in data or not isinstance(data.get("ipa"), str):
        return False
    ex_items = data.get("example_items")
    if not isinstance(ex_items, list) or len(ex_items) == 0:
        return False
    same_lang = _norm_lang_key(target_lang) == _norm_lang_key(native_lang)
    valid_ex = 0
    for item in ex_items:
        if not isinstance(item, dict):
            continue
        sent = clean_zws(item.get("sentence"))
        tr = clean_zws(item.get("translation"))
        if not sent:
            continue
        if not same_lang:
            if not tr or _cmp_key(tr) == _cmp_key(sent):
                return False
        valid_ex += 1
    return valid_ex >= 1


def extract_curated_existing_rows(
    ai_rows: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """
    Identify distinct manually-curated existing sense rows that must be preserved in-place
    (e.g., >=2 rows with genuinely distinct clean user_translation or distinct images).
    """
    if len(ai_rows) < 2:
        return []
    distinct_sigs: Set[Tuple[str, str]] = set()
    curated: List[Dict[str, Any]] = []
    for r in ai_rows:
        ut = clean_zws(r["user_translation"])
        img = clean_zws(r["image"] or "")
        if (ut and is_clean_short_user_translation(ut)) or img:
            sig = (ut.casefold(), img)
            if sig not in distinct_sigs:
                distinct_sigs.add(sig)
                curated.append(r)
    if len(curated) >= 2:
        return curated
    return []


# ==============================================================================
# LUTE + AI_CACHE LOADER, UNIVERSE (A1), INHERITANCE (C1), CONTEXT INDEX (B1)
# ==============================================================================

def load_ai_settings(ai_db_path: Path) -> Tuple[str, Dict[str, str]]:
    """Read native_language and translation_lang_by_language from ai_cache.db (read-only)."""
    native_lang = DEFAULT_NATIVE_LANGUAGE
    lang_map: Dict[str, str] = {}
    if not ai_db_path.is_file():
        return native_lang, lang_map
    with _connect_ai_db(ai_db_path, readonly=True) as conn:
        rows = conn.execute("SELECT key, value FROM ai_settings").fetchall()
        kv = dict(rows)
        if (kv.get("native_language") or "").strip():
            native_lang = kv["native_language"].strip()
        raw_map = kv.get(TRANSLATION_LANG_MAP_KEY, "{}")
        try:
            parsed = json.loads(raw_map) if raw_map else {}
            if isinstance(parsed, dict):
                for k, v in parsed.items():
                    nk = _norm_lang_key(str(k or ""))
                    nv = clean_zws(str(v or ""))
                    if nk and nv:
                        lang_map[nk] = nv
        except Exception:
            pass
    return native_lang, lang_map


def resolve_native_lang(study_lang: str, default_native: str, lang_map: Dict[str, str]) -> str:
    nk = _norm_lang_key(study_lang)
    if nk and nk in lang_map:
        return lang_map[nk]
    return default_native or DEFAULT_NATIVE_LANGUAGE


def load_universe_and_cache(
    lute_db_path: Path,
    ai_db_path: Path,
    lang_filter: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Load all terms, parent-child links, images, tags, and current ai_cache state (100% read-only).
    Applies A1 (universe) and C1 (single-parent inheritance deduplication).
    """
    default_native, trans_lang_map = load_ai_settings(ai_db_path)

    with _connect_lute_ro(lute_db_path) as c_lute:
        langs = {int(r[0]): str(r[1]) for r in c_lute.execute("SELECT LgID, LgName FROM languages").fetchall()}

        word_rows = c_lute.execute(
            """
            SELECT w.WoID, w.WoLgID, w.WoText, w.WoTextLC, w.WoStatus,
                   COALESCE(w.WoTranslation, ''), COALESCE(w.WoRomanization, ''),
                   w.WoTokenCount, w.WoSyncStatus,
                   COALESCE(wi.WiSource, ''),
                   CASE WHEN wt.WtWoID IS NOT NULL THEN 1 ELSE 0 END
            FROM words w
            LEFT JOIN (SELECT WiWoID, MAX(WiSource) AS WiSource FROM wordimages GROUP BY WiWoID) wi
                   ON wi.WiWoID = w.WoID
            LEFT JOIN (SELECT DISTINCT WtWoID FROM wordtags) wt
                   ON wt.WtWoID = w.WoID
            """
        ).fetchall()

        parent_links = c_lute.execute("SELECT WpWoID, WpParentWoID FROM wordparents").fetchall()

    parents_of: Dict[int, List[int]] = collections.defaultdict(list)
    children_of: Dict[int, List[int]] = collections.defaultdict(list)
    for cid, pid in parent_links:
        cid_i, pid_i = int(cid), int(pid)
        if cid_i == pid_i:
            continue
        if pid_i not in parents_of[cid_i]:
            parents_of[cid_i].append(pid_i)
        if cid_i not in children_of[pid_i]:
            children_of[pid_i].append(cid_i)

    words_by_id: Dict[int, Dict[str, Any]] = {}
    for r in word_rows:
        wid = int(r[0])
        lid = int(r[1])
        clean_text = norm_ws(r[2])
        tlc = _norm_term_lc(clean_text)
        lname = langs.get(lid, f"Lang{lid}")
        words_by_id[wid] = {
            "id": wid,
            "lang_id": lid,
            "lang_name": lname,
            "native_lang": resolve_native_lang(lname, default_native, trans_lang_map),
            "raw_text": r[2] or "",
            "text": clean_text,
            "term_lc": tlc,
            "status": int(r[4]),
            "translation": clean_zws(r[5]),
            "romanization": clean_zws(r[6]),
            "token_count": int(r[7] or 1),
            "sync_status": bool(r[8]),
            "image": clean_zws(r[9]),
            "has_tag": bool(r[10]),
            "parent_ids": parents_of.get(wid, []),
            "child_ids": children_of.get(wid, []),
        }

    # Build A1 Universe: status 1-5 + status 99 with content + transitive parents of any of those
    universe_ids: Set[int] = set()
    for wid, w in words_by_id.items():
        if not w["term_lc"]:
            continue
        st = w["status"]
        if 1 <= st <= 5:
            universe_ids.add(wid)
        elif st == 99 and (
            w["translation"] or w["image"] or w["parent_ids"] or w["child_ids"] or w["has_tag"]
        ):
            universe_ids.add(wid)

    # Transitively include ancestors of all universe terms
    queue = collections.deque(universe_ids)
    while queue:
        cur = queue.popleft()
        for pid in parents_of.get(cur, []):
            if pid in words_by_id and pid not in universe_ids and words_by_id[pid]["term_lc"]:
                universe_ids.add(pid)
                queue.append(pid)

    # Apply optional --lang filter
    if lang_filter:
        lf_norm = _norm_lang_key(lang_filter)
        matched_lids = {lid for lid, lname in langs.items() if _norm_lang_key(lname) == lf_norm}
        if not matched_lids:
            raise FatalMigrationError(
                f"Language '{lang_filter}' not found in lute.db. Available: {sorted(langs.values())}",
                exit_code=3,
            )
        universe_ids = {wid for wid in universe_ids if words_by_id[wid]["lang_id"] in matched_lids}

    # Load existing ai_cache.db rows and term_sense_prefs
    ai_rows_by_key: Dict[Tuple[str, int], List[Dict[str, Any]]] = collections.defaultdict(list)
    prefs_by_key: Dict[Tuple[str, int], int] = {}
    if ai_db_path.is_file():
        with _connect_ai_db(ai_db_path, readonly=True) as c_ai:
            for r in c_ai.execute(
                """
                SELECT id, term, term_lc, context_hash, lang_id, response_json,
                       COALESCE(user_translation, ''), COALESCE(context_sentence, ''),
                       created_at, image
                FROM ai_cache
                ORDER BY id ASC
                """
            ).fetchall():
                key = (_norm_term_lc(r[2] or r[1]), int(r[4] or 0))
                ai_rows_by_key[key].append(
                    {
                        "id": int(r[0]),
                        "term": r[1] or "",
                        "term_lc": r[2] or "",
                        "context_hash": r[3] or "",
                        "lang_id": int(r[4] or 0),
                        "response_json": r[5] or "",
                        "user_translation": r[6] or "",
                        "context_sentence": r[7] or "",
                        "created_at": r[8],
                        "image": r[9],  # Preserve None vs "" distinction!
                    }
                )
            for r in c_ai.execute("SELECT term_lc, lang_id, last_sense_id FROM term_sense_prefs").fetchall():
                prefs_by_key[(_norm_term_lc(r[0]), int(r[1] or 0))] = int(r[2] or 0)

    # Deduplicate universe by (term_lc, lang_id) if any case variants exist (keep highest-priority WoID)
    by_term_key: Dict[Tuple[str, int], int] = {}
    for wid in sorted(universe_ids):
        w = words_by_id[wid]
        tk = (w["term_lc"], w["lang_id"])
        if tk not in by_term_key:
            by_term_key[tk] = wid

    # Classify each term in universe: INHERITS_PARENT vs SKIP_UPDATED vs MIGRATE
    inherited_ids: Set[int] = set()
    inherited_with_redundant_cache: Set[int] = set()
    already_updated_ids: Set[int] = set()
    migrate_ids: Set[int] = set()

    # Pass 1: Identify single-parent inherited children (C1)
    # Note: a term that is ITSELF a parent of another universe term cannot be skipped,
    # because its own children (1-hop) look up THIS term as their parent!
    for wid in sorted(universe_ids):
        w = words_by_id[wid]
        in_univ_children = [cid for cid in w["child_ids"] if cid in universe_ids]
        if in_univ_children:
            continue
        p_in_univ = [pid for pid in w["parent_ids"] if pid in universe_ids]
        if len(w["parent_ids"]) == 1 and len(p_in_univ) == 1:
            parent = words_by_id[p_in_univ[0]]
            same_or_empty_tr = (not w["translation"]) or (
                norm_ws(w["translation"]).casefold() == norm_ws(parent["translation"]).casefold()
            )
            same_or_empty_img = (not w["image"]) or (w["image"] == parent["image"])

            # Also check if ai_cache.db already holds distinct manual user_translation or image on this child
            tk = (w["term_lc"], w["lang_id"])
            c_rows = ai_rows_by_key.get(tk, [])
            has_distinct_cached_data = False
            for r in c_rows:
                r_ut = clean_zws(r["user_translation"])
                r_img = clean_zws(r["image"] or "")
                if r_ut and norm_ws(r_ut).casefold() != norm_ws(parent["translation"]).casefold():
                    has_distinct_cached_data = True
                if r_img and r_img != parent["image"]:
                    has_distinct_cached_data = True

            if same_or_empty_tr and same_or_empty_img and not has_distinct_cached_data:
                inherited_ids.add(wid)
                if c_rows:
                    inherited_with_redundant_cache.add(wid)

    # Pass 2: For non-inherited terms, check whether ai_cache.db is already 100% updated
    for wid in sorted(universe_ids):
        if wid in inherited_ids:
            continue
        w = words_by_id[wid]
        tk = (w["term_lc"], w["lang_id"])
        existing_rows = ai_rows_by_key.get(tk, [])
        if existing_rows and all(
            is_sense_row_updated(
                r["response_json"],
                r["image"],
                r["term"],
                r["term_lc"],
                w["lang_name"],
                w["native_lang"],
            )
            for r in existing_rows
        ):
            # Also check that if lute.db has an image, at least one sense row carries it (or user set another)
            if w["image"] and not any(clean_zws(r["image"] or "") for r in existing_rows):
                migrate_ids.add(wid)
            else:
                already_updated_ids.add(wid)
        else:
            migrate_ids.add(wid)

    return {
        "langs": langs,
        "default_native": default_native,
        "trans_lang_map": trans_lang_map,
        "words_by_id": words_by_id,
        "universe_ids": universe_ids,
        "inherited_ids": inherited_ids,
        "inherited_with_redundant_cache": inherited_with_redundant_cache,
        "already_updated_ids": already_updated_ids,
        "migrate_ids": migrate_ids,
        "ai_rows_by_key": ai_rows_by_key,
        "prefs_by_key": prefs_by_key,
    }


def build_topological_layers(
    target_ids: Set[int],
    words_by_id: Dict[int, Dict[str, Any]],
) -> List[List[int]]:
    """
    Partition target_ids into topological layers (Parents -> Children) using Kahn's algorithm.
    Handles cycles safely without infinite loops.
    """
    remaining = set(target_ids)
    in_degree: Dict[int, int] = {}
    children_in_target: Dict[int, List[int]] = collections.defaultdict(list)

    for wid in remaining:
        deps = [pid for pid in words_by_id[wid]["parent_ids"] if pid in remaining and pid != wid]
        in_degree[wid] = len(deps)
        for pid in deps:
            children_in_target[pid].append(wid)

    layers: List[List[int]] = []
    while remaining:
        ready = sorted(wid for wid in remaining if in_degree.get(wid, 0) == 0)
        if not ready:
            # Break all disjoint cycle components simultaneously by picking the shortest-text
            # (most lemma-like) node in each weakly connected component of the remaining graph.
            undirected: Dict[int, Set[int]] = collections.defaultdict(set)
            for wid in remaining:
                for pid in words_by_id[wid]["parent_ids"]:
                    if pid in remaining and pid != wid:
                        undirected[wid].add(pid)
                        undirected[pid].add(wid)
            visited: Set[int] = set()
            breakers: List[int] = []
            for wid in sorted(remaining):
                if wid in visited:
                    continue
                comp: List[int] = []
                q = collections.deque([wid])
                visited.add(wid)
                while q:
                    cur = q.popleft()
                    comp.append(cur)
                    for nb in undirected.get(cur, ()):
                        if nb not in visited:
                            visited.add(nb)
                            q.append(nb)
                # Prefer shortest clean text (e.g. 'giggle' over 'giggles', 'cup' over 'cupped')
                best = min(comp, key=lambda x: (len(words_by_id[x]["text"]), x))
                breakers.append(best)
            ready = sorted(breakers)
        layers.append(ready)
        for wid in ready:
            remaining.remove(wid)
            for cid in children_in_target.get(wid, []):
                if cid in remaining:
                    in_degree[cid] = max(0, in_degree[cid] - 1)
    return layers


def build_sentence_context_index(
    lute_db_path: Path,
    target_ids: Set[int],
    words_by_id: Dict[int, Dict[str, Any]],
) -> Dict[int, str]:
    """
    Fast single-pass extraction of a real book sentence per target term from lute.db.sentences.
    Runs in ~1-2 seconds across 80k+ sentences.
    """
    if not target_ids:
        return {}

    needed_lids = {words_by_id[wid]["lang_id"] for wid in target_ids}
    single_word_targets: Dict[int, Dict[str, List[int]]] = collections.defaultdict(lambda: collections.defaultdict(list))
    multi_word_targets: Dict[int, List[Tuple[int, str, str]]] = collections.defaultdict(list)

    for wid in target_ids:
        w = words_by_id[wid]
        lid = w["lang_id"]
        tlc = w["term_lc"]
        parts = [p for p in tlc.split() if p]
        if len(parts) <= 1:
            single_word_targets[lid][tlc].append(wid)
        else:
            # Pick longest token (>=3 chars) as fast prefilter anchor
            anchor = max(parts, key=len)
            multi_word_targets[lid].append((wid, tlc, anchor))

    # Map anchor token -> list of multi-word targets for O(1) trigger
    mw_by_anchor: Dict[int, Dict[str, List[Tuple[int, str]]]] = collections.defaultdict(
        lambda: collections.defaultdict(list)
    )
    for lid, entries in multi_word_targets.items():
        for wid, tlc, anchor in entries:
            mw_by_anchor[lid][anchor].append((wid, tlc))

    best_sentence: Dict[int, Tuple[int, str]] = {}  # wid -> (score, clean_sentence)

    def _score_sentence(s: str) -> int:
        n = len(s)
        if n < 18 or "¶" in s:
            return -1000
        score = 0
        if 40 <= n <= 170:
            score += 50
        elif 20 <= n <= 240:
            score += 25
        else:
            score -= 10
        if s[-1] in ".!?\"'»”":
            score += 15
        if s[0].isupper():
            score += 10
        return score

    placeholders = ",".join("?" for _ in needed_lids)
    sql = f"""
        SELECT b.BkLgID, s.SeText
        FROM sentences s
        JOIN texts t ON t.TxID = s.SeTxID
        JOIN books b ON b.BkID = t.TxBkID
        WHERE b.BkLgID IN ({placeholders})
          AND LENGTH(s.SeText) BETWEEN 18 AND 420
    """

    with _connect_lute_ro(lute_db_path) as conn:
        cur = conn.execute(sql, tuple(needed_lids))
        for lid_raw, se_text in cur:
            if not se_text or "¶" in se_text:
                continue
            lid = int(lid_raw)
            sw_map = single_word_targets.get(lid)
            mw_map = mw_by_anchor.get(lid)
            if not sw_map and not mw_map:
                continue

            # Tokens in Lute sentences are delimited by \u200b
            raw_tokens = se_text.split("\u200b")
            seen_tokens: Set[str] = set()
            clean_sent_cache: Optional[str] = None
            clean_lc_cache: Optional[str] = None
            score_cache: Optional[int] = None

            for tok in raw_tokens:
                if not tok:
                    continue
                tlc = tok.strip().casefold()
                if not tlc or tlc in seen_tokens:
                    continue
                seen_tokens.add(tlc)

                if sw_map and tlc in sw_map:
                    if clean_sent_cache is None:
                        clean_sent_cache = norm_ws(se_text)
                        score_cache = _score_sentence(clean_sent_cache)
                    if score_cache is not None and score_cache > 0:
                        for wid in sw_map[tlc]:
                            prev = best_sentence.get(wid)
                            if prev is None or score_cache > prev[0]:
                                best_sentence[wid] = (score_cache, clean_sent_cache)

                if mw_map and tlc in mw_map:
                    if clean_sent_cache is None:
                        clean_sent_cache = norm_ws(se_text)
                        score_cache = _score_sentence(clean_sent_cache)
                    if score_cache is not None and score_cache > 0:
                        if clean_lc_cache is None:
                            clean_lc_cache = clean_sent_cache.casefold()
                        for wid, full_tlc in mw_map[tlc]:
                            if full_tlc in clean_lc_cache:
                                prev = best_sentence.get(wid)
                                if prev is None or score_cache > prev[0]:
                                    best_sentence[wid] = (score_cache, clean_sent_cache)

    return {wid: val[1] for wid, val in best_sentence.items()}


def select_pilot_subset(
    migrate_ids: Set[int],
    words_by_id: Dict[int, Dict[str, Any]],
    ai_rows_by_key: Dict[Tuple[str, int], List[Dict[str, Any]]],
    limit: int,
) -> Set[int]:
    """
    When --limit N (N <= 50), select a diverse stratified pilot covering:
    - multi-sense legacy translations (numbered senses),
    - long legacy definition dumps with EX: and/or images,
    - parent + distinct-nuance child pairs (maintaining topological closure),
    - multi-word idioms/phrasal verbs,
    - old ai_cache upgrades (including with existing user_translation/image),
    - French and Portuguese terms if present,
    - simple words.
    """
    if limit >= len(migrate_ids):
        return set(migrate_ids)
    if limit > 50:
        layers = build_topological_layers(migrate_ids, words_by_id)
        ordered = [wid for layer in layers for wid in layer]
        return set(ordered[:limit])

    selected: Set[int] = set()

    def _add_with_parents(wid: int) -> bool:
        if wid in selected:
            return True
        needed = []
        stack = [wid]
        seen = set()
        while stack:
            cur = stack.pop()
            if cur in seen or cur in selected or cur not in migrate_ids:
                continue
            seen.add(cur)
            needed.append(cur)
            for pid in words_by_id[cur]["parent_ids"]:
                if pid in migrate_ids and pid not in selected:
                    stack.append(pid)
        if len(selected) + len(needed) > limit:
            return False
        selected.update(needed)
        return True

    # Prefer active learning terms (status 1-5) first in pilot selection so results are easy to inspect in books
    sorted_ids = sorted(
        migrate_ids,
        key=lambda wid: (0 if 1 <= words_by_id[wid]["status"] <= 5 else 1, wid),
    )

    # Bucket 1: Multi-sense legacy translations (e.g. bind, gloat, etc.)
    b_multisense = [
        wid for wid in sorted_ids
        if looks_like_multisense_notes(words_by_id[wid]["translation"])
    ]
    # Bucket 2: Parent + distinct child pair (1 parent with distinct child in migrate_ids)
    b_distinct_child = [
        wid for wid in sorted_ids
        if len(words_by_id[wid]["parent_ids"]) == 1
        and words_by_id[wid]["parent_ids"][0] in migrate_ids
        and words_by_id[wid]["translation"]
    ]
    # Bucket 3: Terms with image + legacy translation
    b_with_image = [
        wid for wid in sorted_ids
        if words_by_id[wid]["image"] and words_by_id[wid]["translation"]
    ]
    # Bucket 4: Multi-word expressions
    b_multiword = [
        wid for wid in sorted_ids
        if words_by_id[wid]["token_count"] > 1 and words_by_id[wid]["translation"]
    ]
    # Bucket 5: Old ai_cache rows (especially ones with clean existing user_translation or image)
    b_old_cache = [
        wid for wid in sorted_ids
        if ai_rows_by_key.get((words_by_id[wid]["term_lc"], words_by_id[wid]["lang_id"]))
    ]
    b_old_cache.sort(
        key=lambda wid: (
            0 if 1 <= words_by_id[wid]["status"] <= 5 else 1,
            0
            if any(
                clean_zws(r["user_translation"]) or clean_zws(r["image"] or "")
                for r in ai_rows_by_key[(words_by_id[wid]["term_lc"], words_by_id[wid]["lang_id"])]
            )
            else 1,
            wid,
        )
    )
    # Bucket 6: French and Portuguese (pick 1 of each when available)
    b_french = [
        wid for wid in sorted_ids
        if _norm_lang_key(words_by_id[wid]["lang_name"]) == "french"
    ]
    b_portuguese = [
        wid for wid in sorted_ids
        if _norm_lang_key(words_by_id[wid]["lang_name"]) == "portuguese"
    ]
    # Bucket 7: Long definition dump (English-only or ES: EN dump)
    b_long_dump = [
        wid for wid in sorted_ids
        if len(words_by_id[wid]["translation"]) > 90
    ]
    # Bucket 8: Simple clean short words
    b_simple = [
        wid for wid in sorted_ids
        if words_by_id[wid]["token_count"] == 1
        and is_clean_short_user_translation(words_by_id[wid]["translation"])
    ]

    quotas = [
        (b_multisense, 2),
        (b_distinct_child, 2),  # Adds child + its parent
        (b_with_image, 2),
        (b_multiword, 2),
        (b_old_cache, 2),
        (b_french, 1),
        (b_portuguese, 1),
        (b_long_dump, 2),
        (b_simple, 2),
    ]
    for bucket, target_n in quotas:
        picked = 0
        for wid in bucket:
            if len(selected) >= limit or picked >= target_n:
                break
            before = len(selected)
            if _add_with_parents(wid) and len(selected) > before:
                picked += 1

    # Fill any remaining slots in topological order
    if len(selected) < limit:
        for layer in build_topological_layers(migrate_ids, words_by_id):
            for wid in layer:
                if len(selected) >= limit:
                    break
                _add_with_parents(wid)

    return selected


# ==============================================================================
# KEY POOL & MULTI-MODEL FALLBACK MANAGER (THREAD-SAFE)
# ==============================================================================

class KeyPoolExhaustedError(FatalMigrationError):
    """Raised when all keys exhausted RPD across all models or returned 401/403."""

    def __init__(self, message: str):
        super().__init__(message, exit_code=2)


class KeyModelPool:
    """
    Thread-safe round-robin pool across N Gemini API keys and fallback model chain.
    - Enforces minimum pacing interval per key.
    - Applies 65s cooldown on transient 429 and rotates immediately to another key.
    - Marks (key, model) as RPD-exhausted if Google reports daily quota or after repeated 429s.
    - Automatically steps down fallback model chain once all keys exhaust RPD on the current model.
    - Raises KeyPoolExhaustedError (exit 2) only when ALL keys & ALL fallback models are exhausted/unauthorized.
    """

    def __init__(self, keys: List[str], models: List[str], min_interval: float = KEY_MIN_INTERVAL_SEC):
        if not keys:
            raise KeyPoolExhaustedError("No Gemini API keys available.")
        self._keys = list(keys)
        self._models = list(models)
        self._min_interval = min_interval
        self._lock = threading.Lock()
        self._cursor = 0
        self._current_model_idx = 0

        n_k = len(self._keys)
        self._last_used: List[float] = [0.0] * n_k
        self._auth_dead: List[bool] = [False] * n_k
        self._cooldown_until: Dict[Tuple[int, str], float] = {}
        self._rpd_exhausted: Dict[Tuple[int, str], bool] = {}
        self._count_429: Dict[Tuple[int, str], int] = collections.defaultdict(int)
        self._requests_ok: Dict[Tuple[int, str], int] = collections.defaultdict(int)
        self._model_unsupported: Set[str] = set()
        self._model_congested_until: Dict[str, float] = {}
        self._model_consecutive_5xx: Dict[str, int] = collections.defaultdict(int)

    @property
    def num_keys(self) -> int:
        return len(self._keys)

    @property
    def models(self) -> List[str]:
        return list(self._models)

    def acquire(self) -> Tuple[int, str, str]:
        """Return (key_idx_0based, key_secret, model_name), sleeping briefly if all keys are pacing/cooling."""
        while True:
            sleep_for = 0.0
            with self._lock:
                # Check if all keys are dead from 401/403
                if all(self._auth_dead):
                    raise KeyPoolExhaustedError(
                        f"All {len(self._keys)} API keys returned 401/403 (unauthorized/invalid)."
                    )

                # Pick the first model in fallback chain that is not unsupported, not RPD-exhausted,
                # and not currently in 503/timeout congestion cooldown.
                now = time.monotonic()
                alive_keys = [i for i in range(len(self._keys)) if not self._auth_dead[i]]
                non_exhausted_models = [
                    idx_m
                    for idx_m, m in enumerate(self._models)
                    if m not in self._model_unsupported
                    and not all(self._rpd_exhausted.get((i, m), False) for i in alive_keys)
                ]
                if not non_exhausted_models:
                    raise KeyPoolExhaustedError(
                        f"All {len(self._keys)} API keys exhausted daily quota (RPD) across all models: {self._models}."
                    )

                healthy_models = [
                    idx_m
                    for idx_m in non_exhausted_models
                    if self._model_congested_until.get(self._models[idx_m], 0.0) <= now
                ]
                if healthy_models:
                    chosen_idx = healthy_models[0]
                    if chosen_idx != self._current_model_idx:
                        prev_m = self._models[self._current_model_idx] if self._current_model_idx < len(self._models) else "none"
                        self._current_model_idx = chosen_idx
                        log(
                            f"Switching active model '{prev_m}' -> '{self._models[chosen_idx]}'",
                            level="WARN",
                        )
                else:
                    # All non-exhausted models are temporarily congested: pick the one whose cooldown ends soonest
                    chosen_idx = min(
                        non_exhausted_models,
                        key=lambda idx_m: self._model_congested_until.get(self._models[idx_m], 0.0),
                    )
                    self._current_model_idx = chosen_idx

                model = self._models[self._current_model_idx]
                best_wait = None

                for offset in range(len(self._keys)):
                    idx = (self._cursor + offset) % len(self._keys)
                    if self._auth_dead[idx] or self._rpd_exhausted.get((idx, model), False):
                        continue
                    cd_until = self._cooldown_until.get((idx, model), 0.0)
                    pace_until = self._last_used[idx] + self._min_interval
                    ready_at = max(cd_until, pace_until)
                    if ready_at <= now:
                        self._last_used[idx] = now
                        self._cursor = (idx + 1) % len(self._keys)
                        return idx, self._keys[idx], model
                    wait_needed = ready_at - now
                    if best_wait is None or wait_needed < best_wait:
                        best_wait = wait_needed

                sleep_for = min(best_wait if best_wait is not None else 1.0, 5.0)

            time.sleep(max(0.15, sleep_for))

    def record_success(self, key_idx: int, model: str) -> None:
        with self._lock:
            self._count_429[(key_idx, model)] = 0
            self._model_consecutive_5xx[model] = 0
            self._requests_ok[(key_idx, model)] += 1

    def record_congestion(self, model: str, reason: str) -> None:
        with self._lock:
            self._model_consecutive_5xx[model] += 1
            cnt = self._model_consecutive_5xx[model]
            if cnt >= CONGESTION_THRESHOLD:
                self._model_congested_until[model] = time.monotonic() + MODEL_CONGESTION_COOLDOWN_SEC
                self._model_consecutive_5xx[model] = 0
                log(
                    f"Model '{model}' hit {cnt} consecutive 5xx/timeouts ({reason}) -> "
                    f"cooling down {int(MODEL_CONGESTION_COOLDOWN_SEC)}s & rotating to fallback model",
                    level="WARN",
                )

    def record_429(self, key_idx: int, model: str, err_body: str) -> None:
        low = (err_body or "").lower()
        is_daily = any(
            tok in low
            for tok in (
                "perday",
                "per_day",
                "requestsperday",
                "daily",
                "rpd",
                "limit: 0",
                "quota exceeded for metric: generativelanguage.googleapis.com/generate_requests_per_model_per_day",
            )
        )
        with self._lock:
            self._count_429[(key_idx, model)] += 1
            cnt = self._count_429[(key_idx, model)]
            if is_daily or cnt >= MAX_429_BEFORE_RPD_MARK:
                self._rpd_exhausted[(key_idx, model)] = True
                log(
                    f"KEY #{key_idx + 1} exhausted RPD on {model} (daily={is_daily}, 429s={cnt}) -> rotating away",
                    level="WARN",
                )
            else:
                self._cooldown_until[(key_idx, model)] = time.monotonic() + COOLDOWN_429_SEC
                log(
                    f"KEY #{key_idx + 1} hit 429 on {model} -> cooldown {int(COOLDOWN_429_SEC)}s + rotating",
                    level="WARN",
                )

    def record_auth_error(self, key_idx: int, code: int) -> None:
        with self._lock:
            self._auth_dead[key_idx] = True
            log(f"KEY #{key_idx + 1} returned HTTP {code} (auth error) -> disabled", level="ERROR")

    def record_model_not_found(self, model: str) -> None:
        with self._lock:
            self._model_unsupported.add(model)
            log(f"Model '{model}' returned 404/unsupported -> marking unavailable", level="WARN")

    def summary(self) -> Dict[str, Any]:
        with self._lock:
            per_model: Dict[str, int] = collections.defaultdict(int)
            for (_, m), c in self._requests_ok.items():
                per_model[m] += c
            return {
                "total_ok_requests": sum(per_model.values()),
                "ok_by_model": dict(per_model),
                "active_model": (
                    self._models[self._current_model_idx]
                    if self._current_model_idx < len(self._models)
                    else None
                ),
                "auth_dead_keys": sum(1 for x in self._auth_dead if x),
            }


# ==============================================================================
# GEMINI STRUCTURED BATCH CALL, PROMPT & STRICT NORMALIZATION/VALIDATION
# ==============================================================================

BATCH_RESPONSE_SCHEMA: Dict[str, Any] = {
    "type": "OBJECT",
    "required": ["items"],
    "properties": {
        "items": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "required": ["id", "term", "senses"],
                "properties": {
                    "id": {"type": "INTEGER"},
                    "term": {"type": "STRING"},
                    "senses": {
                        "type": "ARRAY",
                        "items": {
                            "type": "OBJECT",
                            "required": [
                                "user_translation",
                                "lemma",
                                "part_of_speech",
                                "ipa",
                                "contextual_meaning",
                                "translations",
                                "synonyms",
                                "examples",
                                "notes",
                            ],
                            "properties": {
                                "user_translation": {"type": "STRING"},
                                "lemma": {"type": "STRING"},
                                "part_of_speech": {"type": "STRING"},
                                "ipa": {"type": "STRING"},
                                "contextual_meaning": {"type": "STRING"},
                                "translations": {
                                    "type": "ARRAY",
                                    "items": {"type": "STRING"},
                                },
                                "synonyms": {
                                    "type": "ARRAY",
                                    "items": {"type": "STRING"},
                                },
                                "examples": {
                                    "type": "ARRAY",
                                    "items": {
                                        "type": "OBJECT",
                                        "required": ["sentence", "translation"],
                                        "properties": {
                                            "sentence": {"type": "STRING"},
                                            "translation": {"type": "STRING"},
                                        },
                                    },
                                },
                                "notes": {"type": "STRING"},
                            },
                        },
                    },
                },
            },
        }
    },
}


def build_batch_system_prompt(target_lang: str, native_lang: str) -> str:
    """
    Build system instruction matching lute/ai/service.py DEFAULT_SYSTEM_PROMPT plus
    B1 distillation/multi-sense rules and C1 parent-child anti-duplication guidance.
    """
    is_english = _norm_lang_key(target_lang) == "english"
    verb_syn_rule = (
        "write in the full English infinitive starting with 'to ' (e.g. 'to stare', 'to gaze')."
        if is_english
        else f"write in the base {target_lang} infinitive WITHOUT 'to '."
    )
    return (
        "You are an expert language lexicographer and tutor migrating a learner's vocabulary database "
        "into a structured AI dictionary.\n"
        f"Study / Target Language: {target_lang}\n"
        f"User Translation / Native Language: {native_lang}\n\n"
        "For EVERY input item in the JSON array, output a matching entry in 'items' with the EXACT same 'id' and 'term'.\n\n"
        "CRITICAL LANGUAGE & LEXICOGRAPHY RULES (matching Lute AI Dictionary schema):\n"
        "1. 'contextual_meaning' and 'notes': Write concise, natural dictionary-style definitions and nuance/grammar notes in English (1-2 sentences each). Do NOT narrate a scene (avoid 'the character says...').\n"
        f"2. 'lemma' and 'synonyms': MUST be written strictly in {target_lang}.\n"
        f"3. 'translations': 3-6 concise base-form translation equivalents strictly in {native_lang} (4-6 for single words/short terms, 2-4 for idioms/phrasal verbs; infinitive for verbs, singular for nouns, masculine singular for adjectives).\n"
        "4. PART OF SPEECH & SYNONYMS:\n"
        "   - 'part_of_speech': accurate grammatical category in English (e.g. 'noun', 'verb', 'adjective', 'adverb', 'phrasal verb', 'idiom', 'phrase').\n"
        "   - 'synonyms': 3-5 concise base-form synonyms matching the exact part of speech.\n"
        f"   - For VERBS ONLY: {verb_syn_rule}\n"
        "   - For ADJECTIVES, NOUNS, and ADVERBS: NEVER prefix synonyms with 'to '.\n"
        "5. 'examples': Provide exactly 2 natural example objects:\n"
        f"   - 'sentence': natural example sentence strictly in {target_lang}.\n"
        f"   - 'translation': accurate, natural translation strictly in {native_lang}. "
        f"When {target_lang} and {native_lang} differ, 'translation' MUST be genuinely translated into {native_lang} and NEVER repeat the {target_lang} sentence verbatim. "
        f"If {target_lang} and {native_lang} are identical, set 'translation' to \"\".\n"
        "6. 'ipa': Standard IPA transcription (e.g. '/ˈʃrɪvəl/') ONLY if 'term' has 1 to 5 words AND <= 40 characters; otherwise \"\".\n\n"
        "RULES FOR DISTILLING 'user_translation' AND MULTIPLE SENSES:\n"
        "7. 'user_translation' (the compact Translation box shown in the reader card):\n"
        "   - If 'locked_user_translation' is provided and non-empty: copy it VERBATIM into senses[0].user_translation.\n"
        "   - Else if 'existing_notes' is empty: set 'user_translation' to \"\" (do NOT invent a saved user translation).\n"
        f"   - Else ('existing_notes' is non-empty): distill 'existing_notes' into a CLEAN, CONCISE translation strictly in {native_lang} "
        "(1 to 4 short equivalents separated by '; ' or ', ', max ~60 chars, lowercase unless proper noun — e.g. 'disfrazado', 'apoderado; incautado', 'insidioso; traicionero').\n"
        "   - NEVER put English definitions, 'EX:', example sentences, CEFR tags like '(C2)', outer wrapping parentheses like '(Día)', or numbering like '(1)'/'2:' inside 'user_translation'!\n"
        "   - Instead, use all definitions/nuances from 'existing_notes' + 'context_sentence' to guide 'contextual_meaning', 'translations', 'examples', and 'notes' so the sense matches the exact meaning the learner recorded.\n"
        "8. NUMBER OF SENSES ('senses' array):\n"
        "   - Return EXACTLY 1 sense by default.\n"
        "   - Return 2 to 4 senses ONLY when 'existing_notes' clearly documents multiple distinct numbered/separated meanings (e.g., '(1) TO TIE... (2) VENDAR...'), OR when 'curated_senses_hint' asks to enrich specific existing senses.\n"
        "   - Each split sense must have its own distinct concise 'user_translation', 'contextual_meaning', 'translations', 'synonyms', 'examples', and 'notes'.\n"
        "9. PARENT-CHILD CONTEXT:\n"
        "   - If 'parent_context' is provided, this term is a child/inflection or multi-parent word whose parent already has the listed senses. "
        "Capture this specific term's distinct nuance/form without lazily duplicating the parent's sense verbatim.\n"
        "Return ONLY valid JSON matching the schema."
    )


def normalize_and_validate_sense(
    raw_sense: Dict[str, Any],
    clean_term: str,
    target_lang: str,
    native_lang: str,
    existing_notes: str,
    locked_user_translation: str = "",
) -> Tuple[Optional[Dict[str, Any]], Optional[str], Optional[str]]:
    """
    Normalize a single Gemini sense object using lute/ai/service.py rules.
    Returns (normalized_ai_dict, clean_user_translation, error_reason).
    """
    if not isinstance(raw_sense, dict):
        return None, None, "sense is not an object"

    contextual_meaning = clean_zws(raw_sense.get("contextual_meaning"))
    if not contextual_meaning:
        return None, None, "missing contextual_meaning"

    lemma = clean_zws(raw_sense.get("lemma")) or clean_term
    pos = clean_zws(raw_sense.get("part_of_speech"))
    notes = clean_zws(raw_sense.get("notes"))

    # Translations
    raw_trans = raw_sense.get("translations")
    if isinstance(raw_trans, str):
        raw_trans = [x.strip() for x in re.split(r"[,;]", raw_trans) if x.strip()]
    elif not isinstance(raw_trans, list):
        raw_trans = []
    clean_translations = []
    seen_tr: Set[str] = set()
    for t in raw_trans:
        ct = clean_zws(str(t)).strip("\"'").strip()
        if ct and ct.casefold() not in seen_tr:
            seen_tr.add(ct.casefold())
            clean_translations.append(ct)
    if not clean_translations:
        return None, None, "empty translations list"

    # Synonyms with strict POS check (English-only 'to ' prefix for verbs)
    raw_syn = raw_sense.get("synonyms")
    if isinstance(raw_syn, str):
        raw_syn = [x.strip() for x in raw_syn.split(",") if x.strip()]
    elif not isinstance(raw_syn, list):
        raw_syn = []
    pos_low = pos.lower()
    is_verb = "verb" in pos_low and "adverb" not in pos_low
    is_english = _norm_lang_key(target_lang) == "english"

    clean_synonyms = []
    seen_syn: Set[str] = set()
    for s in raw_syn:
        cs = clean_zws(str(s)).strip("\"'").strip()
        if not cs:
            continue
        if is_verb and is_english:
            if cs.lower().startswith("to "):
                cs = "to " + cs[3:].strip()
            else:
                cs = "to " + cs
        else:
            if cs.lower().startswith("to ") and (not is_verb or not is_english):
                cs = cs[3:].strip()
        if cs and cs.casefold() not in seen_syn:
            seen_syn.add(cs.casefold())
            clean_synonyms.append(cs)

    # Examples via native lute/ai/service.py _normalize_examples
    clean_examples, clean_example_items = _normalize_examples(
        raw_sense.get("examples"), target_lang, native_lang
    )
    if not clean_example_items:
        return None, None, "empty examples"
    same_lang = _norm_lang_key(target_lang) == _norm_lang_key(native_lang)
    if not same_lang:
        valid_pairs = [
            it for it in clean_example_items
            if clean_zws(it.get("sentence")) and clean_zws(it.get("translation"))
            and _cmp_key(it["sentence"]) != _cmp_key(it["translation"])
        ]
        if not valid_pairs:
            return None, None, "examples missing genuine native translation"
        clean_example_items = valid_pairs
        clean_examples = [f"{it['sentence']} ({it['translation']})" for it in valid_pairs]

    # IPA rule: ONLY 1-5 words and <= 40 chars
    word_count = len([w for w in clean_term.split() if w])
    raw_ipa = clean_zws(raw_sense.get("ipa"))
    ipa = raw_ipa if (1 <= word_count <= 5 and len(clean_term) <= 40) else ""

    # User translation (B1 distillation)
    if locked_user_translation:
        user_trans = clean_zws(locked_user_translation)
    elif not existing_notes:
        user_trans = ""
    else:
        ut = clean_zws(raw_sense.get("user_translation"))
        # Strip accidental trailing colons, outer wrapping parens like '(Día)', or numbering prefixes
        ut = re.sub(r"^\s*(?:\([A-C][12]\)|\(\d+\)|\d+[\.\):])\s*", "", ut).strip().rstrip(":").strip()
        if ut.startswith("(") and ut.endswith(")") and ut.count("(") == 1 and ut.count(")") == 1:
            ut = ut[1:-1].strip()
        if not ut:
            # Deterministic fallback to top 2 AI translations if model left it blank despite existing_notes
            ut = "; ".join(clean_translations[:2])
        if "\n" in ut or "\r" in ut:
            ut = " ".join(ut.split())
        if re.search(r"\bEX\s*:", ut, re.IGNORECASE) or len(ut) > 140:
            return None, None, f"user_translation not properly distilled (len={len(ut)})"
        user_trans = ut

    ai_dict = {
        "term": clean_term,
        "lemma": lemma,
        "part_of_speech": pos,
        "ipa": ipa,
        "contextual_meaning": contextual_meaning,
        "translations": clean_translations,
        "synonyms": clean_synonyms,
        "examples": clean_examples,
        "example_items": clean_example_items,
        "notes": notes,
    }
    return ai_dict, user_trans, None


def call_gemini_batch(
    pool: KeyModelPool,
    target_lang: str,
    native_lang: str,
    batch_payload_items: List[Dict[str, Any]],
) -> Tuple[Optional[Dict[str, Any]], Optional[str], Optional[int]]:
    """
    Execute one structured JSON batch call to Gemini with automatic key rotation,
    429 cooldown/RPD tracking, and 5xx/timeout exponential backoff.
    Returns (parsed_json_dict, error_message, fatal_exit_code_or_None).
    """
    sys_prompt = build_batch_system_prompt(target_lang, native_lang)
    user_text = (
        f"Analyze the following {len(batch_payload_items)} {target_lang} vocabulary items "
        f"(native/translation language: {native_lang}) and return JSON matching the schema:\n\n"
        + json.dumps(batch_payload_items, ensure_ascii=False)
    )
    def _build_body(model_name: str, use_thinking_cfg: bool) -> bytes:
        gen_cfg: Dict[str, Any] = {
            "responseMimeType": "application/json",
            "responseSchema": BATCH_RESPONSE_SCHEMA,
            "temperature": 0.2,
        }
        if use_thinking_cfg and model_name.startswith("gemini-3"):
            lvl = (
                "MINIMAL"
                if ("flash-lite" in model_name or model_name == "gemini-3-flash-preview")
                else "LOW"
            )
            gen_cfg["thinkingConfig"] = {"thinkingLevel": lvl}
        return json.dumps(
            {
                "system_instruction": {"parts": [{"text": sys_prompt}]},
                "contents": [{"parts": [{"text": user_text}]}],
                "generationConfig": gen_cfg,
            },
            ensure_ascii=False,
        ).encode("utf-8")

    timeout_sec = 45.0 if len(batch_payload_items) <= 2 else 65.0
    transient_attempts = 0
    contract_400_count = 0
    use_thinking_cfg = True

    while True:
        key_idx, key_secret, model = pool.acquire()
        url = API_ENDPOINT_TEMPLATE.format(model=model)
        req = urllib.request.Request(
            url,
            data=_build_body(model, use_thinking_cfg),
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": key_secret,
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                raw_resp = resp.read().decode("utf-8", errors="replace")
            pool.record_success(key_idx, model)
            envelope = json.loads(raw_resp)
            candidates = envelope.get("candidates") or []
            if not candidates:
                transient_attempts += 1
                if transient_attempts > MAX_TRANSIENT_RETRIES:
                    return None, "Empty candidates in Gemini response", None
                time.sleep(min(2.0 ** transient_attempts, 16.0))
                continue
            parts = (candidates[0].get("content") or {}).get("parts") or []
            text_out = ""
            for p in parts:
                if isinstance(p, dict) and p.get("text"):
                    text_out += p["text"]
            if not text_out.strip():
                transient_attempts += 1
                if transient_attempts > MAX_TRANSIENT_RETRIES:
                    return None, "Empty text in Gemini candidate", None
                time.sleep(min(2.0 ** transient_attempts, 16.0))
                continue
            try:
                parsed = json.loads(text_out)
                return parsed, None, None
            except json.JSONDecodeError as je:
                return None, f"Malformed JSON from {model} (KEY #{key_idx + 1}): {je}", None

        except urllib.error.HTTPError as he:
            err_body = ""
            try:
                err_body = redact_secrets(he.read().decode("utf-8", errors="replace"))
            except Exception:
                pass
            code = he.code
            if code == 429 or "quota" in err_body.lower() or "resource_exhausted" in err_body.lower():
                pool.record_429(key_idx, model, err_body)
                continue
            if code in (401, 403):
                pool.record_auth_error(key_idx, code)
                continue
            if code == 404:
                pool.record_model_not_found(model)
                continue
            if code == 400:
                if use_thinking_cfg and "thinking" in err_body.lower():
                    use_thinking_cfg = False
                    log(f"Model '{model}' rejected thinkingConfig -> retrying without it", level="WARN")
                    continue
                contract_400_count += 1
                log(
                    f"HTTP 400 Bad Request on {model} (KEY #{key_idx + 1}): {err_body[:260]}",
                    level="ERROR",
                )
                if contract_400_count >= 2:
                    return None, f"HTTP 400 contract error on {model}: {err_body[:260]}", 3
                continue
            if code >= 500:
                pool.record_congestion(model, f"HTTP {code}")
                transient_attempts += 1
                wait_s = min(2.0 ** transient_attempts, 12.0)
                log(
                    f"HTTP {code} on {model} (KEY #{key_idx + 1}), retry {transient_attempts}/{MAX_TRANSIENT_RETRIES} in {wait_s:.0f}s",
                    level="WARN",
                )
                if transient_attempts > MAX_TRANSIENT_RETRIES:
                    return None, f"Persistent HTTP {code} on {model}: {err_body[:200]}", None
                time.sleep(wait_s)
                continue
            return None, f"Unexpected HTTP {code} on {model}: {err_body[:200]}", None

        except (urllib.error.URLError, TimeoutError, OSError) as ne:
            pool.record_congestion(model, "timeout/net")
            transient_attempts += 1
            wait_s = min(2.0 ** transient_attempts, 12.0)
            log(
                f"Network/timeout error on {model} (KEY #{key_idx + 1}): {redact_secrets(ne)} "
                f"(retry {transient_attempts}/{MAX_TRANSIENT_RETRIES} in {wait_s:.0f}s)",
                level="WARN",
            )
            if transient_attempts > MAX_TRANSIENT_RETRIES:
                return None, f"Network/timeout failure: {redact_secrets(ne)}", None
            time.sleep(wait_s)


# ==============================================================================
# DB PERSISTENCE ENGINE (ATOMIC PER TERM/BATCH, WAL + LOCKED)
# ==============================================================================

def persist_term_senses(
    ai_db_path: Path,
    db_lock: threading.Lock,
    word: Dict[str, Any],
    senses_to_save: List[Tuple[Dict[str, Any], str, str, str]],
    existing_rows: List[Dict[str, Any]],
    pref_sense_id: int,
    preserve_curated_row_ids: Optional[List[int]] = None,
) -> List[int]:
    """
    Persist migrated senses for a term atomically into ai_cache.db.
    Each tuple in senses_to_save is: (ai_dict, user_translation, context_sentence, image_str).
    Preserves anchor row ID (for term_sense_prefs integrity) and never leaves image as NULL.
    """
    clean_term = word["text"]
    term_lc = word["term_lc"]
    lid = word["lang_id"]
    saved_ids: List[int] = []

    with db_lock:
        with _connect_ai_db(ai_db_path, readonly=False) as conn:
            cur = conn.cursor()

            if preserve_curated_row_ids and len(preserve_curated_row_ids) == len(senses_to_save):
                # Upgrade each curated row strictly in-place by its original ID
                keep_set = set(preserve_curated_row_ids)
                for rid, (ai_d, ut, ctx, img) in zip(preserve_curated_row_ids, senses_to_save):
                    ch = context_hash_for(ctx)
                    cur.execute(
                        """
                        UPDATE ai_cache
                        SET term = ?, term_lc = ?, context_hash = ?, lang_id = ?,
                            response_json = ?, user_translation = ?, context_sentence = ?, image = ?
                        WHERE id = ?
                        """,
                        (
                            clean_term,
                            term_lc,
                            ch,
                            lid,
                            json.dumps(ai_d, ensure_ascii=False),
                            ut,
                            ctx,
                            img if img is not None else "",
                            int(rid),
                        ),
                    )
                    saved_ids.append(int(rid))
                # Delete only non-curated duplicate rows
                extra_ids = [r["id"] for r in existing_rows if r["id"] not in keep_set]
                if extra_ids:
                    cur.executemany("DELETE FROM ai_cache WHERE id = ?", [(x,) for x in extra_ids])
                    if pref_sense_id in extra_ids and saved_ids:
                        cur.execute(
                            """
                            INSERT INTO term_sense_prefs (term_lc, lang_id, last_sense_id)
                            VALUES (?, ?, ?)
                            ON CONFLICT(term_lc, lang_id) DO UPDATE SET last_sense_id = excluded.last_sense_id
                            """,
                            (term_lc, lid, saved_ids[0]),
                        )
                return saved_ids

            # Standard upgrade / fresh insert path:
            # Choose anchor row ordering: prefer pref_sense_id first, then rows with image/user_translation, then id ASC
            ordered_existing = sorted(
                existing_rows,
                key=lambda r: (
                    0 if r["id"] == pref_sense_id else 1,
                    0 if (clean_zws(r["image"] or "") or clean_zws(r["user_translation"])) else 1,
                    r["id"],
                ),
            )
            reusable_ids = [r["id"] for r in ordered_existing]

            for idx, (ai_d, ut, ctx, img) in enumerate(senses_to_save):
                ch = context_hash_for(ctx)
                safe_img = img if img is not None else ""
                if idx < len(reusable_ids):
                    rid = reusable_ids[idx]
                    cur.execute(
                        """
                        UPDATE ai_cache
                        SET term = ?, term_lc = ?, context_hash = ?, lang_id = ?,
                            response_json = ?, user_translation = ?, context_sentence = ?, image = ?
                        WHERE id = ?
                        """,
                        (
                            clean_term,
                            term_lc,
                            ch,
                            lid,
                            json.dumps(ai_d, ensure_ascii=False),
                            ut,
                            ctx,
                            safe_img,
                            int(rid),
                        ),
                    )
                    saved_ids.append(int(rid))
                else:
                    cur.execute(
                        """
                        INSERT INTO ai_cache (term, term_lc, context_hash, lang_id, response_json, user_translation, context_sentence, image)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            clean_term,
                            term_lc,
                            ch,
                            lid,
                            json.dumps(ai_d, ensure_ascii=False),
                            ut,
                            ctx,
                            safe_img,
                        ),
                    )
                    saved_ids.append(int(cur.lastrowid))

            # Clean up any surplus legacy duplicate rows beyond len(senses_to_save)
            surplus_ids = reusable_ids[len(senses_to_save):]
            if surplus_ids:
                cur.executemany("DELETE FROM ai_cache WHERE id = ?", [(x,) for x in surplus_ids])
                if pref_sense_id in surplus_ids and saved_ids:
                    cur.execute(
                        """
                        INSERT INTO term_sense_prefs (term_lc, lang_id, last_sense_id)
                        VALUES (?, ?, ?)
                        ON CONFLICT(term_lc, lang_id) DO UPDATE SET last_sense_id = excluded.last_sense_id
                        """,
                        (term_lc, lid, saved_ids[0]),
                    )

    return saved_ids


def prune_redundant_inherited_child_rows(
    ai_db_path: Path,
    db_lock: threading.Lock,
    inherited_ids_to_check: Set[int],
    words_by_id: Dict[int, Dict[str, Any]],
) -> int:
    """
    For 1-parent inherited children (C1) whose parent IS confirmed updated in ai_cache.db,
    remove redundant legacy child rows (which had empty/identical translation and no distinct image)
    so opening the child displays the parent's updated sense(s) cleanly without duplicate legacy pages.
    """
    if not inherited_ids_to_check:
        return 0
    pruned_rows = 0
    with db_lock:
        with _connect_ai_db(ai_db_path, readonly=False) as conn:
            cur = conn.cursor()
            for cid in sorted(inherited_ids_to_check):
                child = words_by_id[cid]
                pid = child["parent_ids"][0]
                parent = words_by_id[pid]
                # Confirm parent actually has at least 1 updated sense in ai_cache.db!
                p_rows = cur.execute(
                    "SELECT id, response_json, image, term, term_lc FROM ai_cache WHERE term_lc = ? AND lang_id = ? ORDER BY id ASC",
                    (parent["term_lc"], parent["lang_id"]),
                ).fetchall()
                if not p_rows or not any(
                    is_sense_row_updated(pr[1], pr[2], pr[3], pr[4], parent["lang_name"], parent["native_lang"])
                    for pr in p_rows
                ):
                    continue
                parent_first_id = int(p_rows[0][0])
                c_rows = cur.execute(
                    "SELECT id FROM ai_cache WHERE term_lc = ? AND lang_id = ?",
                    (child["term_lc"], child["lang_id"]),
                ).fetchall()
                if not c_rows:
                    continue
                c_ids = [int(r[0]) for r in c_rows]
                cur.executemany("DELETE FROM ai_cache WHERE id = ?", [(x,) for x in c_ids])
                pruned_rows += len(c_ids)
                # Point child's term_sense_prefs to parent's primary sense if it pointed to a deleted row
                pref = cur.execute(
                    "SELECT last_sense_id FROM term_sense_prefs WHERE term_lc = ? AND lang_id = ?",
                    (child["term_lc"], child["lang_id"]),
                ).fetchone()
                if pref and int(pref[0]) in c_ids:
                    cur.execute(
                        "UPDATE term_sense_prefs SET last_sense_id = ? WHERE term_lc = ? AND lang_id = ?",
                        (parent_first_id, child["term_lc"], child["lang_id"]),
                    )
    return pruned_rows


def repair_stale_sense_prefs(ai_db_path: Path, db_lock: threading.Lock) -> Tuple[int, int]:
    """
    Repair any pre-existing dangling term_sense_prefs pointers (where last_sense_id no longer exists in ai_cache):
    - If another row exists for (term_lc, lang_id), repoint last_sense_id to its lowest id.
    - Otherwise remove the orphaned pref row so list_combined_senses falls back cleanly.
    Returns (repointed_count, deleted_count).
    """
    repointed = 0
    deleted = 0
    with db_lock:
        with _connect_ai_db(ai_db_path, readonly=False) as conn:
            cur = conn.cursor()
            stale = cur.execute(
                """
                SELECT p.term_lc, p.lang_id, p.last_sense_id
                FROM term_sense_prefs p
                LEFT JOIN ai_cache a ON a.id = p.last_sense_id
                WHERE a.id IS NULL
                """
            ).fetchall()
            for tlc, lid, _ in stale:
                cand = cur.execute(
                    "SELECT id FROM ai_cache WHERE term_lc = ? AND lang_id = ? ORDER BY id ASC LIMIT 1",
                    (tlc, lid),
                ).fetchone()
                if cand:
                    cur.execute(
                        "UPDATE term_sense_prefs SET last_sense_id = ? WHERE term_lc = ? AND lang_id = ?",
                        (int(cand[0]), tlc, lid),
                    )
                    repointed += 1
                else:
                    cur.execute(
                        "DELETE FROM term_sense_prefs WHERE term_lc = ? AND lang_id = ?",
                        (tlc, lid),
                    )
                    deleted += 1
    return repointed, deleted


def fetch_parent_context_summary(
    ai_db_path: Path,
    db_lock: threading.Lock,
    parent_words: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Read already-migrated parent senses from ai_cache.db to inject as prompt context for children."""
    if not parent_words:
        return []
    summaries = []
    with db_lock:
        with _connect_ai_db(ai_db_path, readonly=True) as conn:
            for pw in parent_words:
                rows = conn.execute(
                    "SELECT response_json, COALESCE(user_translation, '') FROM ai_cache WHERE term_lc = ? AND lang_id = ? ORDER BY id ASC LIMIT 3",
                    (pw["term_lc"], pw["lang_id"]),
                ).fetchall()
                psenses = []
                for rj, ut in rows:
                    try:
                        d = json.loads(rj) if rj else {}
                    except Exception:
                        d = {}
                    cm = clean_zws(d.get("contextual_meaning"))
                    tr = clean_zws(ut) or "; ".join((d.get("translations") or [])[:3])
                    if cm or tr:
                        psenses.append({"translation": tr[:80], "meaning": cm[:140]})
                summaries.append({"parent_term": pw["text"], "senses": psenses})
    return summaries


# ==============================================================================
# BATCH PROCESSOR WITH AUTO-SPLIT / 1x1 FALLBACK & CHECKPOINTING
# ==============================================================================

class MigrationRunner:
    def __init__(
        self,
        ai_db_path: Path,
        state: Dict[str, Any],
        context_map: Dict[int, str],
        pool: KeyModelPool,
        failed_path: Path,
        batch_size: int,
        workers: int,
        is_pilot: bool,
    ):
        self.ai_db_path = ai_db_path
        self.state = state
        self.words_by_id = state["words_by_id"]
        self.ai_rows_by_key = state["ai_rows_by_key"]
        self.prefs_by_key = state["prefs_by_key"]
        self.context_map = context_map
        self.pool = pool
        self.failed_path = failed_path
        self.batch_size = max(1, batch_size)
        self.workers = max(1, workers)
        self.is_pilot = is_pilot

        self.db_lock = threading.Lock()
        self.stats_lock = threading.Lock()
        self.stop_event = threading.Event()
        self.fatal_error: Optional[FatalMigrationError] = None

        self.migrated_terms = 0
        self.migrated_senses = 0
        self.failed_terms: List[Dict[str, Any]] = []
        self.consecutive_full_batch_failures = 0
        self.sample_outputs: List[Dict[str, Any]] = []

    def _prepare_item_spec(self, wid: int) -> Dict[str, Any]:
        w = self.words_by_id[wid]
        tk = (w["term_lc"], w["lang_id"])
        existing_rows = self.ai_rows_by_key.get(tk, [])
        pref_id = self.prefs_by_key.get(tk, 0)

        # Preserve existing clean user_translation if present in ai_cache.db
        curated_rows = extract_curated_existing_rows(existing_rows)
        locked_ut = ""
        existing_img = ""
        existing_ctx = ""

        for r in existing_rows:
            if not existing_img and clean_zws(r["image"] or ""):
                existing_img = clean_zws(r["image"] or "")
            if not existing_ctx and clean_zws(r["context_sentence"]):
                existing_ctx = clean_zws(r["context_sentence"])
            r_ut = clean_zws(r["user_translation"])
            if not locked_ut and r_ut and is_clean_short_user_translation(r_ut):
                locked_ut = r_ut

        # Image priority: ai_cache existing image > lute.db wordimages > ""
        primary_img = existing_img or w["image"] or ""
        context_sent = self.context_map.get(wid) or existing_ctx or ""

        # Parent context for distinct children / multi-parents
        parent_words = [self.words_by_id[pid] for pid in w["parent_ids"] if pid in self.words_by_id]
        parent_ctx = fetch_parent_context_summary(self.ai_db_path, self.db_lock, parent_words) if parent_words else []

        payload_item: Dict[str, Any] = {
            "id": wid,
            "term": w["text"],
            "existing_notes": w["translation"][:900] if w["translation"] else "",
            "locked_user_translation": locked_ut,
            "context_sentence": context_sent[:350] if context_sent else "",
        }
        if parent_ctx:
            payload_item["parent_context"] = parent_ctx
        if curated_rows:
            payload_item["curated_senses_hint"] = [
                {
                    "sense_index": i + 1,
                    "locked_user_translation": clean_zws(r["user_translation"]),
                    "context_sentence": clean_zws(r["context_sentence"])[:250],
                }
                for i, r in enumerate(curated_rows)
            ]

        return {
            "wid": wid,
            "word": w,
            "existing_rows": existing_rows,
            "curated_rows": curated_rows,
            "pref_id": pref_id,
            "locked_ut": locked_ut,
            "primary_img": primary_img,
            "context_sent": context_sent,
            "payload_item": payload_item,
        }

    def _record_failed_term(self, wid: int, reason: str) -> None:
        w = self.words_by_id[wid]
        entry = {
            "id": wid,
            "term": w["text"],
            "lang_id": w["lang_id"],
            "lang_name": w["lang_name"],
            "reason": redact_secrets(reason),
            "timestamp": datetime.datetime.now().isoformat(timespec="seconds"),
        }
        with self.stats_lock:
            self.failed_terms.append(entry)
            try:
                with open(self.failed_path, "a", encoding="utf-8") as fh:
                    fh.write(json.dumps(entry, ensure_ascii=False) + "\n")
            except Exception as exc:
                raise FatalMigrationError(f"Failed writing {self.failed_path}: {exc}", exit_code=3) from exc

    def _process_group_recursive(
        self,
        specs: List[Dict[str, Any]],
        target_lang: str,
        native_lang: str,
        depth: int = 0,
    ) -> None:
        """Process a batch of specs; save valid items immediately and auto-split failures down to 1x1."""
        if self.stop_event.is_set() or not specs:
            return

        payload_items = [s["payload_item"] for s in specs]
        try:
            parsed, err_msg, fatal_code = call_gemini_batch(self.pool, target_lang, native_lang, payload_items)
        except KeyPoolExhaustedError as kpe:
            self.fatal_error = kpe
            self.stop_event.set()
            return

        if fatal_code is not None:
            self.fatal_error = FatalMigrationError(err_msg or "Fatal Gemini contract error", exit_code=fatal_code)
            self.stop_event.set()
            return

        spec_by_id = {s["wid"]: s for s in specs}
        spec_by_lc = {s["word"]["term_lc"]: s for s in specs}
        succeeded_ids: Set[int] = set()
        failed_reasons: Dict[int, str] = {}

        if parsed and isinstance(parsed, dict) and isinstance(parsed.get("items"), list):
            for raw_item in parsed["items"]:
                if not isinstance(raw_item, dict):
                    continue
                rid = raw_item.get("id")
                spec = spec_by_id.get(int(rid)) if isinstance(rid, int) else None
                if spec is None:
                    tlc = _norm_term_lc(str(raw_item.get("term") or ""))
                    spec = spec_by_lc.get(tlc)
                if spec is None or spec["wid"] in succeeded_ids:
                    continue

                w = spec["word"]
                raw_senses = raw_item.get("senses")
                if not isinstance(raw_senses, list) or not raw_senses:
                    failed_reasons[spec["wid"]] = "empty senses array"
                    continue

                # Cap senses: allow up to 4 if multi-sense or curated, else clamp to 1-2
                curated_rows = spec["curated_rows"]
                max_senses = len(curated_rows) if curated_rows else (4 if looks_like_multisense_notes(w["translation"]) else 2)
                raw_senses = raw_senses[:max_senses]

                validated_tuples: List[Tuple[Dict[str, Any], str, str, str]] = []
                sense_err: Optional[str] = None
                for s_idx, rs in enumerate(raw_senses):
                    lock_ut = ""
                    ctx_s = spec["context_sent"]
                    img_s = spec["primary_img"] if s_idx == 0 else ""

                    if curated_rows and s_idx < len(curated_rows):
                        lock_ut = clean_zws(curated_rows[s_idx]["user_translation"])
                        ctx_s = clean_zws(curated_rows[s_idx]["context_sentence"]) or spec["context_sent"]
                        img_s = clean_zws(curated_rows[s_idx]["image"] or "")
                    elif s_idx == 0 and spec["locked_ut"]:
                        lock_ut = spec["locked_ut"]

                    ai_d, ut, verr = normalize_and_validate_sense(
                        rs,
                        clean_term=w["text"],
                        target_lang=target_lang,
                        native_lang=native_lang,
                        existing_notes=w["translation"],
                        locked_user_translation=lock_ut,
                    )
                    if verr or ai_d is None or ut is None:
                        sense_err = verr or "validation failed"
                        break
                    validated_tuples.append((ai_d, ut, ctx_s, img_s))

                if sense_err or not validated_tuples:
                    failed_reasons[spec["wid"]] = sense_err or "no valid senses"
                    continue

                # Persist immediately!
                try:
                    preserve_ids = (
                        [r["id"] for r in curated_rows]
                        if (curated_rows and len(curated_rows) == len(validated_tuples))
                        else None
                    )
                    saved_ids = persist_term_senses(
                        self.ai_db_path,
                        self.db_lock,
                        w,
                        validated_tuples,
                        spec["existing_rows"],
                        spec["pref_id"],
                        preserve_curated_row_ids=preserve_ids,
                    )
                except Exception as db_exc:
                    self.fatal_error = FatalMigrationError(f"SQLite write error: {db_exc}", exit_code=3)
                    self.stop_event.set()
                    return

                succeeded_ids.add(spec["wid"])
                with self.stats_lock:
                    self.migrated_terms += 1
                    self.migrated_senses += len(saved_ids)
                    self.consecutive_full_batch_failures = 0
                    if self.is_pilot or len(self.sample_outputs) < 10:
                        self.sample_outputs.append(
                            {
                                "id": w["id"],
                                "term": w["text"],
                                "lang": w["lang_name"],
                                "status": w["status"],
                                "old_translation": w["translation"][:120],
                                "image": spec["primary_img"],
                                "has_parent": bool(w["parent_ids"]),
                                "senses_count": len(validated_tuples),
                                "senses": [
                                    {
                                        "row_id": rid,
                                        "user_translation": ut,
                                        "ipa": ai_d.get("ipa", ""),
                                        "pos": ai_d.get("part_of_speech", ""),
                                        "meaning": ai_d.get("contextual_meaning", ""),
                                        "translations": ai_d.get("translations", [])[:4],
                                        "example_1": ai_d.get("example_items", [{}])[0],
                                        "image": img_s,
                                    }
                                    for rid, (ai_d, ut, _, img_s) in zip(saved_ids, validated_tuples)
                                ],
                            }
                        )
        else:
            for s in specs:
                failed_reasons[s["wid"]] = err_msg or "invalid response structure"

        missing_specs = [s for s in specs if s["wid"] not in succeeded_ids]
        if not missing_specs:
            return

        # Track consecutive full-batch failures at top level (depth == 0)
        if depth == 0 and len(succeeded_ids) == 0 and len(specs) > 1:
            log(
                f"Batch of {len(specs)} ({target_lang}) returned 0 valid items ({err_msg or 'validation'}) -> auto-splitting",
                level="WARN",
            )

        if len(missing_specs) == 1:
            # Final 1x1 retry if we arrived here from a larger batch; if already depth > 0 and single item failed, record it
            if len(specs) == 1 and depth >= 1:
                wid = missing_specs[0]["wid"]
                reason = failed_reasons.get(wid, err_msg or "1x1 validation failed")
                log(f"Term failed after 1x1 fallback: id={wid} '{missing_specs[0]['word']['text']}' ({reason})", level="WARN")
                self._record_failed_term(wid, reason)
                with self.stats_lock:
                    self.consecutive_full_batch_failures += 1
                    if self.consecutive_full_batch_failures >= CONSECUTIVE_BATCH_FAIL_LIMIT:
                        self.fatal_error = FatalMigrationError(
                            f"{self.consecutive_full_batch_failures} consecutive validation failures even after 1x1 fallback. Last: {reason}",
                            exit_code=3,
                        )
                        self.stop_event.set()
                return
            # Retry the single remaining term individually
            self._process_group_recursive(missing_specs, target_lang, native_lang, depth=depth + 1)
            return

        # Auto-split missing items in half
        mid = len(missing_specs) // 2
        self._process_group_recursive(missing_specs[:mid], target_lang, native_lang, depth=depth + 1)
        if not self.stop_event.is_set():
            self._process_group_recursive(missing_specs[mid:], target_lang, native_lang, depth=depth + 1)

    def run(self, target_ids: Set[int]) -> None:
        layers = build_topological_layers(target_ids, self.words_by_id)
        total_terms = len(target_ids)
        t_start = time.monotonic()

        log(
            f"Starting migration: {total_terms} terms across {len(layers)} topological layers "
            f"(batch_size={self.batch_size}, workers={self.workers}, models={self.pool.models})"
        )

        for layer_idx, layer_wids in enumerate(layers):
            if self.stop_event.is_set():
                break

            # Group layer strictly by language so every batch is single-language
            by_lang: Dict[int, List[int]] = collections.defaultdict(list)
            for wid in layer_wids:
                by_lang[self.words_by_id[wid]["lang_id"]].append(wid)

            batches: List[Tuple[str, str, List[int]]] = []
            for lid, wids in sorted(by_lang.items()):
                lname = self.state["langs"].get(lid, f"Lang{lid}")
                nlang = resolve_native_lang(lname, self.state["default_native"], self.state["trans_lang_map"])
                for i in range(0, len(wids), self.batch_size):
                    batches.append((lname, nlang, wids[i : i + self.batch_size]))

            log(f"Layer {layer_idx}: {len(layer_wids)} terms -> {len(batches)} batches")

            def _run_batch(job: Tuple[str, str, List[int]]) -> None:
                if self.stop_event.is_set():
                    return
                t_lang, n_lang, wids_chunk = job
                specs = [self._prepare_item_spec(wid) for wid in wids_chunk]
                self._process_group_recursive(specs, t_lang, n_lang, depth=0)

            with ThreadPoolExecutor(max_workers=self.workers) as ex:
                futs = [ex.submit(_run_batch, b) for b in batches]
                done_batches = 0
                for fut in as_completed(futs):
                    try:
                        fut.result()
                    except FatalMigrationError as fme:
                        self.fatal_error = fme
                        self.stop_event.set()
                    except Exception as exc:
                        self.fatal_error = FatalMigrationError(f"Unhandled worker error: {exc}", exit_code=3)
                        self.stop_event.set()
                    done_batches += 1
                    if done_batches % 5 == 0 or done_batches == len(batches):
                        elapsed = time.monotonic() - t_start
                        rate = (self.migrated_terms / elapsed * 60.0) if elapsed > 1.0 else 0.0
                        log(
                            f"Progress [L{layer_idx} {done_batches}/{len(batches)}]: "
                            f"{self.migrated_terms}/{total_terms} terms migrated "
                            f"({self.migrated_senses} senses, {len(self.failed_terms)} failed, {rate:.0f} terms/min)"
                        )

        if self.fatal_error is not None:
            raise self.fatal_error


# ==============================================================================
# VERIFICATION (--verify)
# ==============================================================================

def run_verification(
    lute_db_path: Path,
    ai_db_path: Path,
    lang_filter: Optional[str] = None,
) -> int:
    """
    Comprehensive read-only verification of ai_cache.db against lute.db.
    Returns 0 if 100% clean, 4 if any inconsistency is found.
    """
    state = load_universe_and_cache(lute_db_path, ai_db_path, lang_filter=lang_filter)
    words_by_id = state["words_by_id"]
    universe_ids = state["universe_ids"]
    inherited_ids = state["inherited_ids"]
    ai_rows_by_key = state["ai_rows_by_key"]

    issues: List[str] = []

    # 1. Global JSON integrity and term_sense_prefs integrity in ai_cache.db
    with _connect_ai_db(ai_db_path, readonly=True) as conn:
        all_rows = conn.execute(
            "SELECT id, term, term_lc, lang_id, response_json, COALESCE(user_translation,''), image FROM ai_cache"
        ).fetchall()
        all_ids = {int(r[0]) for r in all_rows}
        corrupt_json = 0
        for r in all_rows:
            try:
                d = json.loads(r[4]) if r[4] else {}
                if not isinstance(d, dict):
                    corrupt_json += 1
            except Exception:
                corrupt_json += 1
        if corrupt_json > 0:
            issues.append(f"Corrupt JSON rows in ai_cache.db: {corrupt_json}")

        broken_prefs = 0
        for tlc, lid, sid in conn.execute("SELECT term_lc, lang_id, last_sense_id FROM term_sense_prefs").fetchall():
            if int(sid or 0) not in all_ids:
                broken_prefs += 1
        if broken_prefs > 0:
            issues.append(f"Broken term_sense_prefs pointers: {broken_prefs}")

    # 2. Target universe coverage, schema freshness, non-NULL image, preserved wordimages, clean user_translation
    missing_terms = []
    outdated_terms = []
    null_image_terms = []
    lost_image_terms = []
    dirty_ut_terms = []
    broken_inheritance = []
    covered_direct = 0
    covered_inherited = 0

    for wid in sorted(universe_ids):
        w = words_by_id[wid]
        tk = (w["term_lc"], w["lang_id"])
        if wid in inherited_ids:
            pid = w["parent_ids"][0]
            parent = words_by_id[pid]
            ptk = (parent["term_lc"], parent["lang_id"])
            prows = ai_rows_by_key.get(ptk, [])
            if not prows or not all(
                is_sense_row_updated(
                    r["response_json"], r["image"], r["term"], r["term_lc"], parent["lang_name"], parent["native_lang"]
                )
                for r in prows
            ):
                broken_inheritance.append(f"{w['text']} -> parent {parent['text']}")
            else:
                covered_inherited += 1
            continue

        rows = ai_rows_by_key.get(tk, [])
        if not rows:
            missing_terms.append(f"{w['lang_name']}:{w['text']}(st={w['status']})")
            continue

        if any(r["image"] is None for r in rows):
            null_image_terms.append(w["text"])

        if not all(
            is_sense_row_updated(
                r["response_json"], r["image"], r["term"], r["term_lc"], w["lang_name"], w["native_lang"]
            )
            for r in rows
        ):
            outdated_terms.append(w["text"])
            continue

        if w["image"] and not any(clean_zws(r["image"] or "") for r in rows):
            lost_image_terms.append(w["text"])

        for r in rows:
            ut = clean_zws(r["user_translation"])
            if ut and (re.search(r"\bEX\s*:", ut, re.IGNORECASE) or len(ut) > 150):
                dirty_ut_terms.append(f"{w['text']} (len={len(ut)})")

        covered_direct += 1

    if missing_terms:
        issues.append(f"Missing target terms ({len(missing_terms)}): {missing_terms[:10]}")
    if outdated_terms:
        issues.append(f"Outdated/incomplete rows ({len(outdated_terms)}): {outdated_terms[:10]}")
    if null_image_terms:
        issues.append(f"Rows with image IS NULL ({len(null_image_terms)}): {null_image_terms[:10]}")
    if lost_image_terms:
        issues.append(f"Terms with lute.db image missing in ai_cache ({len(lost_image_terms)}): {lost_image_terms[:10]}")
    if dirty_ut_terms:
        issues.append(f"Terms with undistilled/EX: user_translation ({len(dirty_ut_terms)}): {dirty_ut_terms[:10]}")
    if broken_inheritance:
        issues.append(f"Inherited children whose parent lacks updated sense ({len(broken_inheritance)}): {broken_inheritance[:10]}")

    total_u = len(universe_ids)
    total_cov = covered_direct + covered_inherited
    pct = (total_cov / total_u * 100.0) if total_u else 100.0

    log("=== VERIFICATION REPORT ===")
    log(f"Target universe terms: {total_u} (lang_filter={lang_filter or 'ALL'})")
    log(f"  Covered directly in ai_cache.db : {covered_direct}")
    log(f"  Covered via 1-parent inheritance: {covered_inherited}")
    log(f"  Total coverage                  : {total_cov}/{total_u} ({pct:.2f}%)")
    log(f"  Total rows in ai_cache.db       : {len(all_rows)} (corrupt JSON: {corrupt_json}, broken prefs: {broken_prefs})")

    if issues:
        for iss in issues:
            log(f"  [ISSUE] {iss}", level="ERROR")
        return 4

    log("VERIFICATION PASSED: 0 corrupt JSON, 0 lost images, 0 broken prefs, 100.00% coverage!")
    return 0


# ==============================================================================
# FAILED QUEUE LOADER (--retry-failed)
# ==============================================================================

def load_failed_ids(failed_path: Path) -> Set[int]:
    if not failed_path.is_file():
        return set()
    ids: Set[int] = set()
    with open(failed_path, "r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
                if isinstance(obj.get("id"), int):
                    ids.add(obj["id"])
            except Exception:
                continue
    return ids


def rewrite_failed_file(failed_path: Path, remaining_entries: List[Dict[str, Any]]) -> None:
    if not remaining_entries:
        if failed_path.exists():
            failed_path.unlink()
        return
    with open(failed_path, "w", encoding="utf-8") as fh:
        for e in remaining_entries:
            fh.write(json.dumps(e, ensure_ascii=False) + "\n")


# ==============================================================================
# CLI ENTRYPOINT
# ==============================================================================

def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(
        description="Batch migrate Lute terms into ai_cache.db AI Senses architecture (lute.db strictly read-only)."
    )
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--dry-run", action="store_true", help="Plan and estimate migration without API calls or DB writes.")
    mode.add_argument("--run", action="store_true", help="Execute migration (idempotent; skips already updated terms).")
    mode.add_argument("--retry-failed", action="store_true", help="Retry only terms recorded in migration_failed.jsonl.")
    mode.add_argument("--verify", action="store_true", help="Verify ai_cache.db consistency and 100%% coverage.")

    p.add_argument("--limit", type=int, default=0, help="Process at most N terms (N<=50 picks a diverse stratified pilot).")
    p.add_argument("--lang", type=str, default=None, help="Filter by study language name (e.g. English, French, Portuguese).")
    p.add_argument("--batch-size", type=int, default=DEFAULT_BATCH_SIZE, help=f"Terms per Gemini request (default {DEFAULT_BATCH_SIZE}).")
    p.add_argument("--workers", type=int, default=DEFAULT_WORKERS, help=f"Concurrent worker threads (default {DEFAULT_WORKERS}).")
    p.add_argument("--model", type=str, default=DEFAULT_MODEL, help=f"Primary Gemini model (default {DEFAULT_MODEL}).")
    p.add_argument("--notify", action="store_true", help="Send notify-send alert on completion or fatal error.")
    p.add_argument("--datapath", type=str, default=None, help="Override Lute DATAPATH directory.")
    return p.parse_args()


def main() -> int:
    args = parse_args()
    failed_path = REPO_ROOT / "migration_failed.jsonl"
    log_path = None if (args.dry_run or args.verify) else (REPO_ROOT / "migration_run.log")
    init_logger(log_path)

    try:
        datapath = resolve_datapath(args.datapath)
    except Exception as exc:
        log(str(exc), level="ERROR")
        send_notification("Lute Migration Error", str(exc), urgency="critical", enabled=args.notify)
        return 3

    lute_db_path = datapath / "lute.db"
    ai_db_path = datapath / "ai_cache.db"
    log(f"DATAPATH={datapath} | lute.db=READ-ONLY | ai_cache.db={'READ-ONLY' if (args.dry_run or args.verify) else 'WAL-RW'}")

    if args.verify:
        code = run_verification(lute_db_path, ai_db_path, lang_filter=args.lang)
        if code == 0:
            send_notification("Lute AI Migration Verified", "100% coverage, 0 corrupt JSON, 0 lost data.", enabled=args.notify)
        else:
            send_notification("Lute AI Verification Failed", "Inconsistencies found (exit 4). Check terminal output.", urgency="critical", enabled=args.notify)
        return code

    # Load API keys securely (never logged)
    keys, key_src = load_gemini_api_keys()
    log(f"Loaded {len(keys)} unique Gemini API keys from {key_src} [KEY #1..#{len(keys)}]")
    if not keys and not args.dry_run:
        msg = "No Gemini API keys detected in env or ~/.bashrc."
        log(msg, level="ERROR")
        send_notification("Lute Migration Halted", msg, urgency="critical", enabled=args.notify)
        return 2

    # Build fallback model chain starting with requested --model
    models = [args.model] + [m for m in MODEL_FALLBACK_CHAIN if m != args.model]

    # Load universe & current cache state (read-only)
    state = load_universe_and_cache(lute_db_path, ai_db_path, lang_filter=args.lang)
    words_by_id = state["words_by_id"]

    if args.retry_failed:
        failed_ids = load_failed_ids(failed_path)
        if not failed_ids:
            log("No failed terms found in migration_failed.jsonl. Nothing to retry.")
            return 0
        # Intersect with still-unmigrated terms (and ensure parents are already done or included)
        target_ids = {wid for wid in failed_ids if wid in state["migrate_ids"]}
        log(f"Retry-failed mode: {len(failed_ids)} recorded -> {len(target_ids)} still pending.")
    else:
        target_ids = set(state["migrate_ids"])

    is_pilot = bool(args.limit and args.limit > 0)
    if is_pilot:
        target_ids = select_pilot_subset(target_ids, words_by_id, state["ai_rows_by_key"], args.limit)

    layers = build_topological_layers(target_ids, words_by_id)
    by_lang_counts: Dict[str, int] = collections.Counter(words_by_id[wid]["lang_name"] for wid in target_ids)
    total_batches = 0
    for layer in layers:
        lcounts: Dict[int, int] = collections.Counter(words_by_id[wid]["lang_id"] for wid in layer)
        for c in lcounts.values():
            total_batches += (c + args.batch_size - 1) // args.batch_size

    reqs_per_key = (total_batches / len(keys)) if keys else 0.0
    est_min_low = max(0.3, total_batches * 1.4 / 60.0)
    est_min_high = max(0.6, total_batches * 2.8 / 60.0)

    log("=== MIGRATION PLAN ===")
    log(f"  Target universe (A1)         : {len(state['universe_ids'])} terms")
    log(f"  Already updated (skipped)    : {len(state['already_updated_ids'])} terms")
    log(f"  1-parent inherited (C1 skip) : {len(state['inherited_ids'])} terms ({len(state['inherited_with_redundant_cache'])} with legacy child rows to prune once parent is updated)")
    log(f"  Pending to migrate now       : {len(target_ids)} terms (by lang: {dict(by_lang_counts)})")
    log(f"  Topological layers           : {len(layers)} ({[len(l) for l in layers]})")
    log(f"  Batches (size={args.batch_size}, workers={args.workers}): {total_batches} requests (~{reqs_per_key:.1f} reqs/key)")
    log(f"  Model chain (D2)             : {' -> '.join(models)}")
    log(f"  Estimated runtime            : ~{est_min_low:.1f}–{est_min_high:.1f} min")

    if args.dry_run:
        log("=== DRY-RUN SAMPLE (first 15 planned terms in topological order) ===")
        ordered_preview = [wid for layer in layers for wid in layer][:15]
        for idx, wid in enumerate(ordered_preview, 1):
            w = words_by_id[wid]
            tk = (w["term_lc"], w["lang_id"])
            c_rows = state["ai_rows_by_key"].get(tk, [])
            flags = []
            if w["token_count"] > 1:
                flags.append("multi-word")
            if w["image"]:
                flags.append("has-img")
            if w["parent_ids"]:
                flags.append(f"parents={len(w['parent_ids'])}")
            if w["child_ids"]:
                flags.append(f"is-parent({len(w['child_ids'])})")
            if looks_like_multisense_notes(w["translation"]):
                flags.append("multi-sense-notes")
            if c_rows:
                flags.append(f"upgrade({len(c_rows)} old)")
            log(
                f"  {idx:02d}. [{w['lang_name']}] '{w['text']}' (st={w['status']}) "
                f"{flags} | WoTr={w['translation'][:55]!r}"
            )
        log("Dry-run complete. Zero API calls and zero DB writes performed.")
        return 0

    if not target_ids:
        # Even if 0 terms need Gemini, prune redundant inherited child rows or repair stale prefs if full run
        if not is_pilot:
            lock = threading.Lock()
            with _connect_ai_db(ai_db_path, readonly=True) as conn:
                stale_cnt = conn.execute(
                    "SELECT COUNT(*) FROM term_sense_prefs p LEFT JOIN ai_cache a ON a.id = p.last_sense_id WHERE a.id IS NULL"
                ).fetchone()[0]
            if state["inherited_with_redundant_cache"] or stale_cnt > 0:
                create_verified_backup(datapath, REPO_ROOT / "backup")
                ensure_ai_cache_schema(ai_db_path)
                if state["inherited_with_redundant_cache"]:
                    pruned = prune_redundant_inherited_child_rows(
                        ai_db_path, lock, state["inherited_with_redundant_cache"], words_by_id
                    )
                    if pruned:
                        log(f"Pruned {pruned} redundant legacy rows on 1-parent inherited children.")
                if stale_cnt > 0:
                    rep, dlt = repair_stale_sense_prefs(ai_db_path, lock)
                    log(f"Repaired pre-existing stale term_sense_prefs (repointed={rep}, deleted={dlt}).")
        log("Nothing left to migrate! All target terms are up to date.")
        send_notification("Lute AI Migration", "All target terms are already migrated.", enabled=args.notify)
        return 0

    # Mandatory verified pre-migration backup BEFORE writing 1 byte!
    try:
        create_verified_backup(datapath, REPO_ROOT / "backup")
        ensure_ai_cache_schema(ai_db_path)
    except FatalMigrationError as fme:
        log(str(fme), level="ERROR")
        send_notification("Lute Migration Backup Failed", str(fme), urgency="critical", enabled=args.notify)
        return fme.exit_code

    # Fast single-pass book sentence extraction (read-only)
    log("Indexing book context sentences from lute.db (read-only)...")
    t_idx = time.monotonic()
    context_map = build_sentence_context_index(lute_db_path, target_ids, words_by_id)
    log(f"Found book sentences for {len(context_map)}/{len(target_ids)} terms in {time.monotonic() - t_idx:.2f}s.")

    # Reset failed file if --retry-failed so only still-failing items remain
    if args.retry_failed and failed_path.exists():
        failed_path.unlink()

    pool = KeyModelPool(keys=keys, models=models)
    runner = MigrationRunner(
        ai_db_path=ai_db_path,
        state=state,
        context_map=context_map,
        pool=pool,
        failed_path=failed_path,
        batch_size=args.batch_size,
        workers=args.workers,
        is_pilot=is_pilot,
    )

    t0 = time.monotonic()
    try:
        runner.run(target_ids)
    except FatalMigrationError as fme:
        elapsed = time.monotonic() - t0
        log(f"HALTED (exit {fme.exit_code}) after {elapsed:.1f}s: {fme}", level="ERROR")
        log(f"Checkpointed so far: {runner.migrated_terms} terms / {runner.migrated_senses} senses. Pool: {pool.summary()}")
        send_notification(
            f"Lute Migration Stopped (exit {fme.exit_code})",
            f"{runner.migrated_terms}/{len(target_ids)} migrated. {str(fme)[:140]}",
            urgency="critical",
            enabled=args.notify,
        )
        return fme.exit_code

    # Prune redundant legacy rows on 1-parent inherited children whose parent is now updated
    if state["inherited_with_redundant_cache"]:
        to_prune = (
            state["inherited_with_redundant_cache"]
            if not is_pilot
            else {
                cid for cid in state["inherited_with_redundant_cache"]
                if words_by_id[cid]["parent_ids"][0] in target_ids
            }
        )
        if to_prune:
            pruned = prune_redundant_inherited_child_rows(ai_db_path, runner.db_lock, to_prune, words_by_id)
            if pruned:
                log(f"Pruned {pruned} redundant legacy rows on 1-parent inherited children (now served 0ms by parent).")
    if not is_pilot:
        rep, dlt = repair_stale_sense_prefs(ai_db_path, runner.db_lock)
        if rep or dlt:
            log(f"Repaired stale term_sense_prefs pointers (repointed={rep}, deleted={dlt}).")

    elapsed = time.monotonic() - t0
    pool_sum = pool.summary()
    log("=== MIGRATION SUMMARY ===")
    log(
        f"  Completed in {elapsed:.1f}s | Migrated: {runner.migrated_terms}/{len(target_ids)} terms "
        f"({runner.migrated_senses} senses) | Failed: {len(runner.failed_terms)} | Pool: {pool_sum}"
    )

    if is_pilot and runner.sample_outputs:
        print("\n=== PILOT RESULTS PREVIEW ===")
        for item in runner.sample_outputs:
            print(json.dumps(item, ensure_ascii=False, indent=2))

    if runner.failed_terms:
        log(f"Some terms failed validation and were saved to {failed_path}. Run --retry-failed to retry.", level="WARN")
        send_notification(
            "Lute Migration Finished With Warnings",
            f"{runner.migrated_terms}/{len(target_ids)} migrated, {len(runner.failed_terms)} failed (see migration_failed.jsonl).",
            urgency="normal",
            enabled=args.notify,
        )
        return 0

    send_notification(
        "Lute AI Migration Complete",
        f"Migrated {runner.migrated_terms} terms ({runner.migrated_senses} senses) in {elapsed/60:.1f} min.",
        enabled=args.notify,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
