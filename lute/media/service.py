"""
Sidecar Media Sync service: manages media_sync.db, parses SRT/VTT subtitles
(including YouTube rolling captions), invokes yt-dlp/ffmpeg when needed,
and creates synced Lute books without altering lute.db schema.
"""

import glob
import html
import http.client
import importlib.util
import io
import json
import os
import posixpath
import re
import shutil
import contextlib
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
import zipfile
import xml.etree.ElementTree as ET

from flask import current_app
from sqlalchemy import text as sa_text
from lute.book.model import Book as DTOBook
from lute.book.service import Service as BookService
from lute.models.language import Language

@contextlib.contextmanager
def _connect_db(db_path, timeout=10.0):
    """Open SQLite connection with transaction handling and guaranteed FD closure."""
    conn = sqlite3.connect(db_path, timeout=timeout)
    try:
        with conn:
            yield conn
    finally:
        conn.close()


ALLOWED_VIDEO_EXTS = {".mp4", ".webm", ".mkv", ".mov", ".m4v"}
ALLOWED_AUDIO_EXTS = {".mp3", ".m4a", ".ogg", ".opus", ".wav", ".flac"}
ALLOWED_MEDIA_EXTS = ALLOWED_VIDEO_EXTS | ALLOWED_AUDIO_EXTS
MAX_COVER_BYTES = 10 * 1024 * 1024
_YOUTUBE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{6,20}$")
_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}

LANG_ISO_MAP = {
    "french": "fr",
    "english": "en",
    "spanish": "es",
    "german": "de",
    "italian": "it",
    "portuguese": "pt",
    "japanese": "ja",
    "korean": "ko",
    "chinese": "zh",
    "russian": "ru",
    "dutch": "nl",
    "arabic": "ar",
    "turkish": "tr",
    "polish": "pl",
    "swedish": "sv",
}

LANG_BCP47_MAP = {
    "french": "fr-FR",
    "english": "en-US",
    "spanish": "es-ES",
    "german": "de-DE",
    "italian": "it-IT",
    "portuguese": "pt-BR",
    "japanese": "ja-JP",
    "korean": "ko-KR",
    "chinese": "zh-CN",
    "russian": "ru-RU",
    "dutch": "nl-NL",
    "arabic": "ar-SA",
    "turkish": "tr-TR",
    "polish": "pl-PL",
    "swedish": "sv-SE",
}

_CJK_PARSER_TYPES = {"japanese", "classicalchinese", "mandarin", "cantonese", "thai", "khmer"}
_CJK_LANG_NAMES = {"japanese", "chinese", "mandarin", "cantonese", "classical chinese", "thai", "khmer"}
_STRONG_END_RE = re.compile(r"[.?!…。？！][\"'”’»)\]]*$")
_SOFT_BREAK_RE = re.compile(r"[,;:、，；：][\"'”’»)\]]*$")
_ASCII_WORD_RE = re.compile(r"^[A-Za-z0-9]")
_ASCII_END_RE = re.compile(r"[A-Za-z0-9]$")
_TRACK_CODE_RE = re.compile(r"^[A-Za-z0-9._-]+$")


def is_cjk_language(lang):
    """Return True if the Language object uses a CJK / non-space-delimited script."""
    if not lang:
        return False
    pt = (getattr(lang, "parser_type", "") or "").strip().lower()
    if pt in _CJK_PARSER_TYPES:
        return True
    name = (getattr(lang, "name", "") or "").strip().lower()
    return name in _CJK_LANG_NAMES


def _sanitize_cue_text(raw_text, is_cjk=False):
    """
    Guarantee 1 cue = 1 paragraph with no newlines or '---' page breaks.
    """
    if not raw_text:
        return ""
    sep = "" if is_cjk else " "
    txt = str(raw_text).replace("\r\n", "\n").replace("\r", "\n").replace("\n", sep)
    txt = re.sub(r"\s+", " ", txt).strip()
    if txt == "---":
        txt = "—"
    return txt


def _join_tokens(tokens, is_cjk=False):
    """Join word tokens cleanly for spaced or CJK (mixed ASCII-aware) scripts."""
    if not is_cjk:
        return " ".join(t for t in tokens if t).strip()
    out = []
    for tok in tokens:
        if not tok:
            continue
        if out and _ASCII_END_RE.search(out[-1]) and _ASCII_WORD_RE.search(tok):
            out.append(" " + tok)
        else:
            out.append(tok)
    return "".join(out).strip()


def get_media_db_path():
    """Return path to isolated media_sync.db inside datapath."""
    datapath = current_app.config.get("DATAPATH") if current_app else "."
    return os.path.join(datapath, "media_sync.db")


def _init_media_db(db_path):
    """Ensure book_media and book_cues tables and indexes exist."""
    with _connect_db(db_path, timeout=10.0) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS book_media (
                book_id INTEGER PRIMARY KEY,
                media_type TEXT NOT NULL,
                source_ref TEXT NOT NULL,
                source_url TEXT,
                duration_sec REAL DEFAULT 0,
                last_position_sec REAL DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            """
        )
        cols = {r[1] for r in conn.execute("PRAGMA table_info(book_media)").fetchall()}
        if "last_position_sec" not in cols:
            conn.execute("ALTER TABLE book_media ADD COLUMN last_position_sec REAL DEFAULT 0")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS book_cues (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                book_id INTEGER NOT NULL,
                page_num INTEGER NOT NULL,
                para_index INTEGER NOT NULL,
                start_sec REAL NOT NULL,
                end_sec REAL NOT NULL,
                cue_text TEXT NOT NULL,
                word_timings_json TEXT
            );
            """
        )
        cue_cols = {r[1] for r in conn.execute("PRAGMA table_info(book_cues)").fetchall()}
        if "word_timings_json" not in cue_cols:
            conn.execute("ALTER TABLE book_cues ADD COLUMN word_timings_json TEXT")
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_book_cues_lookup
            ON book_cues (book_id, page_num, para_index);
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS book_covers (
                book_id INTEGER PRIMARY KEY,
                filename TEXT NOT NULL,
                aspect_mode TEXT NOT NULL DEFAULT 'contain',
                source_type TEXT NOT NULL DEFAULT 'manual',
                updated_at INTEGER NOT NULL
            );
            """
        )
        conn.commit()


def _parse_timestamp_seconds(ts_str):
    """Convert VTT/SRT timestamp (HH:MM:SS.mmm, HH:MM:SS,mmm, or MM:SS.mmm) to float seconds."""
    ts = ts_str.strip().replace(",", ".")
    parts = ts.split(":")
    if len(parts) == 3:
        h, m, s = float(parts[0]), float(parts[1]), float(parts[2])
        return h * 3600.0 + m * 60.0 + s
    if len(parts) == 2:
        m, s = float(parts[0]), float(parts[1])
        return m * 60.0 + s
    return float(parts[0])


def _clean_cue_text(raw):
    """Strip VTT/SRT inline tags, ASS overrides, and normalize whitespace."""
    # Remove <00:01:02.300>, <c>, <i>, <b>, etc.
    cleaned = re.sub(r"<[^>]+>", "", raw)
    # Remove ASS/SSA tags like {\an8}
    cleaned = re.sub(r"\{\\[^}]+\}", "", cleaned)
    cleaned = html.unescape(cleaned)
    # Collapse newlines and whitespace inside a single cue
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


_TS_LINE_RE = re.compile(
    r"^\s*(?:(\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*(?:(\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})"
)


def parse_subtitle_cues(raw_text):
    """
    Parse SRT or VTT subtitle text into clean list of dicts:
    [{"start_sec": float, "end_sec": float, "text": str}, ...]
    Handles YouTube rolling auto-captions by deduplicating repeated lines.
    """
    if not raw_text:
        return []

    text = raw_text.lstrip("\ufeff").replace("\r\n", "\n").replace("\r", "\n")
    lines = text.split("\n")

    raw_cues = []
    i = 0
    n = len(lines)
    while i < n:
        line = lines[i].strip()
        if not line or line.startswith("WEBVTT") or line.startswith("Kind:") or line.startswith("Language:") or line.startswith("NOTE") or line.startswith("STYLE"):
            i += 1
            continue

        m = _TS_LINE_RE.match(line)
        if not m:
            i += 1
            continue

        # Extract start and end timestamps
        arrow_parts = line.split("-->")
        start_tok = arrow_parts[0].strip()
        end_tok = arrow_parts[1].strip().split()[0]
        try:
            start_sec = _parse_timestamp_seconds(start_tok)
            end_sec = _parse_timestamp_seconds(end_tok)
        except ValueError:
            i += 1
            continue

        i += 1
        cue_lines = []
        while i < n and lines[i].strip() != "":
            cue_lines.append(lines[i].strip())
            i += 1

        # Deduplicate rolling lines inside a single cue block if needed
        cleaned_lines = []
        for cl in cue_lines:
            c_txt = _clean_cue_text(cl)
            if c_txt and (not cleaned_lines or cleaned_lines[-1] != c_txt):
                cleaned_lines.append(c_txt)

        joined = " ".join(cleaned_lines).strip()
        if joined:
            raw_cues.append({
                "start_sec": round(start_sec, 3),
                "end_sec": round(max(end_sec, start_sec + 0.2), 3),
                "text": joined,
                "raw_lines": cleaned_lines,
            })

    # Collapse YouTube rolling captions across consecutive cues:
    # Often cue N has [lineA, lineB] and cue N+1 has [lineB, lineC] or cue N+1 starts with cue N text.
    deduped = []
    prev_last_line = ""
    for cue in raw_cues:
        rl = cue["raw_lines"]
        if len(rl) >= 2 and rl[0] == prev_last_line:
            rl = rl[1:]
        candidate_text = " ".join(rl).strip()
        if not candidate_text:
            continue

        if deduped:
            prev = deduped[-1]
            # Exact duplicate within tiny gap
            if candidate_text == prev["text"]:
                prev["end_sec"] = max(prev["end_sec"], cue["end_sec"])
                prev_last_line = rl[-1]
                continue
            # Rolling prefix expansion (prev.text is strict prefix of candidate_text)
            if candidate_text.startswith(prev["text"] + " "):
                suffix = candidate_text[len(prev["text"]):].strip()
                if suffix:
                    candidate_text = suffix
                else:
                    prev["end_sec"] = max(prev["end_sec"], cue["end_sec"])
                    prev_last_line = rl[-1]
                    continue

        deduped.append({
            "start_sec": cue["start_sec"],
            "end_sec": cue["end_sec"],
            "text": candidate_text,
        })
        prev_last_line = rl[-1]

    # Ensure monotonic, non-overlapping tiny gaps don't break active cue lookup
    for idx in range(len(deduped) - 1):
        if deduped[idx]["end_sec"] > deduped[idx + 1]["start_sec"]:
            deduped[idx]["end_sec"] = deduped[idx + 1]["start_sec"]

    return deduped


def extract_youtube_video_id(url):
    """Extract 11-char YouTube video ID from standard, short, or shorts URLs."""
    if not url:
        return None
    url = url.strip()
    parsed = urllib.parse.urlparse(url)
    host = (parsed.hostname or "").lower()
    if host in ("youtu.be", "www.youtu.be"):
        vid = parsed.path.lstrip("/").split("/")[0]
        return vid or None
    if "youtube.com" in host or "youtube-nocookie.com" in host:
        if parsed.path == "/watch":
            qs = urllib.parse.parse_qs(parsed.query)
            return (qs.get("v") or [None])[0]
        for prefix in ("/shorts/", "/embed/", "/live/"):
            if parsed.path.startswith(prefix):
                return parsed.path[len(prefix):].split("/")[0] or None
    # Fallback regex
    m = re.search(r"(?:v=|youtu\.be/|shorts/)([A-Za-z0-9_-]{11})", url)
    return m.group(1) if m else None


_YT_CACHE_TTL_SEC = 1200  # 20 minutes
_YT_CACHE_LOCK = threading.Lock()
_YT_VTT_URL_CACHE = {}     # (video_id, track_code, is_auto) -> {"url": str, "ts": float}
_YT_TRACK_CUES_CACHE = {}  # (video_id, track_code, is_auto) -> {"cues": list, "ts": float}


def _purge_yt_caches_locked(now=None):
    ts = now if now is not None else time.time()
    for cache in (_YT_VTT_URL_CACHE, _YT_TRACK_CUES_CACHE):
        expired = [k for k, v in cache.items() if ts - v.get("ts", 0) > _YT_CACHE_TTL_SEC]
        for k in expired:
            cache.pop(k, None)


def _cache_put_vtt_url(video_id, track_code, is_auto, vtt_url):
    if not video_id or not track_code or not vtt_url:
        return
    now = time.time()
    with _YT_CACHE_LOCK:
        _purge_yt_caches_locked(now)
        _YT_VTT_URL_CACHE[(str(video_id), str(track_code), bool(is_auto))] = {
            "url": str(vtt_url),
            "ts": now,
        }


def _cache_get_vtt_url(video_id, track_code, is_auto):
    now = time.time()
    with _YT_CACHE_LOCK:
        _purge_yt_caches_locked(now)
        entry = _YT_VTT_URL_CACHE.get((str(video_id), str(track_code), bool(is_auto)))
        if not entry:
            return None
        entry["ts"] = now
        return entry["url"]


def _cache_put_track_cues(video_id, track_code, is_auto, cues):
    if not video_id or not track_code or not cues:
        return
    now = time.time()
    with _YT_CACHE_LOCK:
        _purge_yt_caches_locked(now)
        _YT_TRACK_CUES_CACHE[(str(video_id), str(track_code), bool(is_auto))] = {
            "cues": [dict(c) for c in cues],
            "ts": now,
        }


def _cache_get_track_cues(video_id, track_code, is_auto):
    now = time.time()
    with _YT_CACHE_LOCK:
        _purge_yt_caches_locked(now)
        entry = _YT_TRACK_CUES_CACHE.get((str(video_id), str(track_code), bool(is_auto)))
        if not entry:
            return None
        entry["ts"] = now
        return [dict(c) for c in entry["cues"]]


def resolve_yt_dlp_bin():
    """
    Resolve yt-dlp executable prioritizing the active Python virtualenv:
    1. <dirname(sys.executable)>/yt-dlp
    2. shutil.which("yt-dlp")
    3. /home/axm/.local/bin/yt-dlp
    """
    venv_bin = os.path.join(os.path.dirname(sys.executable), "yt-dlp")
    if os.path.isfile(venv_bin) and os.access(venv_bin, os.X_OK):
        return venv_bin
    return shutil.which("yt-dlp") or "/home/axm/.local/bin/yt-dlp"


def _get_yt_dlp_bin():
    return resolve_yt_dlp_bin()


def build_media_subprocess_env():
    """Return a copy of os.environ with sys.executable's directory prepended to PATH."""
    env = os.environ.copy()
    py_bin_dir = os.path.dirname(sys.executable)
    cur_path = env.get("PATH") or ""
    parts = [p for p in cur_path.split(os.pathsep) if p]
    if not parts or os.path.normpath(parts[0]) != os.path.normpath(py_bin_dir):
        env["PATH"] = os.pathsep.join([py_bin_dir] + [p for p in parts if os.path.normpath(p) != os.path.normpath(py_bin_dir)])
    return env


build_yt_dlp_env = build_media_subprocess_env


def yt_dlp_common_flags(include_ffmpeg=False, impersonate=True):
    """Return common yt-dlp flags without 429 retry loops."""
    flags = []
    if impersonate and importlib.util.find_spec("curl_cffi") is not None:
        flags.extend(["--impersonate", "chrome"])
    flags.extend([
        "--sleep-requests", "1",
        "--retries", "0",
    ])
    if include_ffmpeg:
        ffmpeg_bin = shutil.which("ffmpeg") or "/usr/bin/ffmpeg"
        if ffmpeg_bin and os.path.exists(ffmpeg_bin):
            flags.extend(["--ffmpeg-location", os.path.dirname(ffmpeg_bin)])
    return flags


def extract_yt_dlp_error(stderr_str, stdout_str=""):
    """Extract the real ERROR: line cleanly without cutting words in half."""
    for blob in (stderr_str or "", stdout_str or ""):
        error_lines = [ln.strip() for ln in blob.splitlines() if "ERROR:" in ln]
        if error_lines:
            msg = error_lines[-1]
            break
    else:
        lines = [ln.strip() for ln in ((stderr_str or "") + "\n" + (stdout_str or "")).splitlines() if ln.strip()]
        msg = lines[-1] if lines else "unknown error"

    if len(msg) > 400:
        cut = msg[:400].rsplit(" ", 1)[0]
        msg = (cut if cut else msg[:400]).rstrip(" ,;:") + "..."
    return msg


def fetch_youtube_metadata_and_subtitles(url, language_name="French", sub_lang_override=None):
    """
    Use yt-dlp (--skip-download) to fetch YouTube title, duration, and VTT subtitles.
    Returns dict: {video_id, title, duration, cues, sub_lang_used, is_auto}.
    """
    video_id = extract_youtube_video_id(url)
    if not video_id:
        raise ValueError("Invalid YouTube URL. Could not extract video ID.")

    yt_dlp = resolve_yt_dlp_bin()
    if not os.path.exists(yt_dlp):
        raise RuntimeError(f"yt-dlp not found at {yt_dlp}")

    iso = (sub_lang_override or "").strip().lower()
    if not iso:
        iso = LANG_ISO_MAP.get((language_name or "").strip().lower(), "en")

    yt_env = build_media_subprocess_env()
    with tempfile.TemporaryDirectory() as tmpdir:
        out_tmpl = os.path.join(tmpdir, "%(id)s.%(ext)s")
        cmd = [
            yt_dlp,
            *yt_dlp_common_flags(),
            "--skip-download",
            "--no-simulate",
            "--ignore-errors",
            "--no-playlist",
            "--write-subs",
            "--write-auto-subs",
            "--sub-format", "vtt",
            "--sub-langs", f"{iso},{iso}-orig,{iso}-*",
            "--print", "%(title)s\t%(duration)s",
            "-o", out_tmpl,
            f"https://www.youtube.com/watch?v={video_id}",
        ]
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=45, env=yt_env)
        stdout_str = proc.stdout.decode("utf-8", errors="replace").strip()
        stderr_str = proc.stderr.decode("utf-8", errors="replace").strip()

        vtt_files = sorted(glob.glob(os.path.join(tmpdir, "*.vtt")))
        if proc.returncode != 0 and not vtt_files:
            raise RuntimeError(f"yt-dlp failed: {extract_yt_dlp_error(stderr_str, stdout_str)}")

        title = f"YouTube ({video_id})"
        duration = 0.0
        if stdout_str:
            first_line = stdout_str.splitlines()[0]
            parts = first_line.split("\t")
            if parts[0].strip() and parts[0].strip() != "NA":
                title = parts[0].strip()
            if len(parts) > 1:
                try:
                    duration = float(parts[1])
                except ValueError:
                    duration = 0.0

        if not vtt_files:
            avail_msg = ""
            try:
                info_proc = subprocess.run(
                    [yt_dlp, *yt_dlp_common_flags(), "--skip-download", "--no-playlist", "--dump-single-json", f"https://www.youtube.com/watch?v={video_id}"],
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=25, env=yt_env
                )
                if info_proc.returncode == 0 and info_proc.stdout:
                    info_json = json.loads(info_proc.stdout.decode("utf-8", errors="replace"))
                    manual_langs = sorted((info_json.get("subtitles") or {}).keys())
                    auto_langs = [k for k in sorted((info_json.get("automatic_captions") or {}).keys()) if "-" not in k][:10]
                    avail = sorted(set(manual_langs + auto_langs))
                    if avail:
                        avail_msg = f" Available: {', '.join(avail[:12])}."
            except Exception:
                pass
            raise ValueError(
                f"No '{iso}' subtitles found on YouTube for this video.{avail_msg} "
                "Try entering another subtitle code (e.g. 'fr', 'en', 'es')."
            )

        # Pick best VTT: exact .{iso}.vtt > .{iso}-orig.vtt > .{iso}-*.vtt > first available
        chosen_vtt = vtt_files[0]
        for priority_pattern in (f".{iso}.vtt", f".{iso}-orig.vtt", f".{iso}-"):
            matched = [vf for vf in vtt_files if priority_pattern in os.path.basename(vf)]
            if matched:
                chosen_vtt = matched[0]
                break

        with open(chosen_vtt, "r", encoding="utf-8", errors="replace") as f:
            raw_vtt = f.read()

        cues = parse_subtitle_cues(raw_vtt)
        if not cues:
            raise ValueError("Subtitle file was downloaded but contained no readable text cues.")

        return {
            "video_id": video_id,
            "title": title[:180],
            "duration": duration or (cues[-1]["end_sec"] if cues else 0.0),
            "cues": cues,
            "sub_file": os.path.basename(chosen_vtt),
        }


def inspect_youtube_video(url, preferred_isos=None):
    """
    Lightweight single yt-dlp --dump-single-json call returning metadata +
    Manual vs Auto-generated subtitle track lists for the 2-step preview UI.
    """
    video_id = extract_youtube_video_id(url)
    if not video_id:
        raise ValueError("Invalid YouTube URL. Could not extract video ID.")

    yt_dlp = resolve_yt_dlp_bin()
    if not os.path.exists(yt_dlp):
        raise RuntimeError(f"yt-dlp not found at {yt_dlp}")

    cmd = [
        yt_dlp,
        *yt_dlp_common_flags(),
        "--skip-download",
        "--no-playlist",
        "--dump-single-json",
        f"https://www.youtube.com/watch?v={video_id}",
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=30, env=build_media_subprocess_env())
    if proc.returncode != 0 or not proc.stdout:
        err = proc.stderr.decode("utf-8", errors="replace").strip()
        out = proc.stdout.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"yt-dlp inspect failed: {extract_yt_dlp_error(err, out)}")

    info = json.loads(proc.stdout.decode("utf-8", errors="replace"))
    title = str(info.get("title") or f"YouTube ({video_id})").strip()[:180]
    try:
        duration = float(info.get("duration") or 0.0)
    except (TypeError, ValueError):
        duration = 0.0
    channel = str(info.get("channel") or info.get("uploader") or "").strip()[:120]
    thumbnail_url = str(info.get("thumbnail") or "").strip()
    if not thumbnail_url:
        thumbnail_url = f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg"

    def _track_label(code, formats):
        if isinstance(formats, list):
            for fmt in formats:
                if isinstance(fmt, dict) and fmt.get("name"):
                    return str(fmt["name"]).strip()
        return code

    def _extract_vtt_url(formats):
        if isinstance(formats, list):
            for fmt in formats:
                if isinstance(fmt, dict) and str(fmt.get("ext") or "").lower() == "vtt" and fmt.get("url"):
                    return str(fmt["url"]).strip()
        return None

    raw_manual = info.get("subtitles") or {}
    manual_tracks = []
    for code, fmts in raw_manual.items():
        if code == "live_chat":
            continue
        vtt_url = _extract_vtt_url(fmts)
        if vtt_url:
            _cache_put_vtt_url(video_id, code, False, vtt_url)
        manual_tracks.append({
            "code": code,
            "name": _track_label(code, fmts),
            "is_auto": False,
        })
    manual_tracks.sort(key=lambda t: (0 if t["code"].endswith("-orig") else 1, t["code"].lower()))

    pref_set = {str(p).strip().lower() for p in (preferred_isos or []) if str(p).strip()}
    known_bases = set(LANG_ISO_MAP.values())

    raw_auto = info.get("automatic_captions") or {}
    all_auto_count = sum(1 for k in raw_auto.keys() if k != "live_chat")
    auto_tracks = []
    for code, fmts in raw_auto.items():
        if code == "live_chat":
            continue
        vtt_url = _extract_vtt_url(fmts)
        if vtt_url:
            _cache_put_vtt_url(video_id, code, True, vtt_url)
        lc = code.lower()
        base = lc.split("-", 1)[0]
        is_orig = lc.endswith("-orig")
        is_pref = base in pref_set
        is_priority = is_orig or is_pref or ("-" not in lc and base in known_bases)
        auto_tracks.append({
            "code": code,
            "name": _track_label(code, fmts),
            "is_auto": True,
            "priority": is_priority,
            "_rank": (0 if is_orig else (1 if is_pref else (2 if is_priority else 3)), lc),
        })
    auto_tracks.sort(key=lambda t: t["_rank"])
    for t in auto_tracks:
        t.pop("_rank", None)

    return {
        "video_id": video_id,
        "title": title,
        "duration": duration,
        "channel": channel,
        "thumbnail_url": thumbnail_url,
        "manual_tracks": manual_tracks,
        "auto_tracks": auto_tracks,
        "all_auto_count": all_auto_count,
    }


def fetch_youtube_subtitle_track(video_id, track_code, is_auto=False):
    """
    Download one exact YouTube VTT subtitle track and parse it into clean cues.
    1. Return cached cues immediately if present (zero network calls).
    2. If a direct .vtt URL was cached by inspect_youtube_video(), fetch it in a single
       request via curl_cffi (fallback to requests). Never retry on HTTP 429.
    3. Otherwise fall back to yt-dlp (--impersonate chrome --sleep-requests 1 --retries 0).
    """
    vid = (video_id or "").strip()
    if not _YOUTUBE_ID_RE.match(vid):
        raise ValueError("Invalid YouTube video ID.")
    code = (track_code or "").strip()
    if not code or not _TRACK_CODE_RE.match(code):
        raise ValueError("Invalid subtitle track code.")
    auto_flag = bool(is_auto)

    # 1. Instant cues cache hit
    cached_cues = _cache_get_track_cues(vid, code, auto_flag)
    if cached_cues:
        return cached_cues

    # 2. Direct single-request fetch using cached .vtt URL from Inspect
    vtt_url = _cache_get_vtt_url(vid, code, auto_flag)
    if vtt_url:
        resp = None
        try:
            try:
                from curl_cffi import requests as cffi_requests
                resp = cffi_requests.get(vtt_url, impersonate="chrome", timeout=20)
            except ImportError:
                import requests as std_requests
                resp = std_requests.get(
                    vtt_url,
                    timeout=20,
                    headers={
                        "User-Agent": (
                            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                            "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
                        )
                    },
                )
        except Exception:
            resp = None

        if resp is not None:
            if resp.status_code != 200:
                reason = getattr(resp, "reason", None) or http.client.responses.get(resp.status_code, "Error")
                raise RuntimeError(f"HTTP Error {resp.status_code}: {reason}")
            if resp.text:
                cues = parse_subtitle_cues(resp.text)
                if cues:
                    _cache_put_track_cues(vid, code, auto_flag, cues)
                    return cues

    # 3. Fallback to yt-dlp only when no cached vtt_url worked
    yt_dlp = resolve_yt_dlp_bin()
    if not os.path.exists(yt_dlp):
        raise RuntimeError(f"yt-dlp not found at {yt_dlp}")

    with tempfile.TemporaryDirectory() as tmpdir:
        out_tmpl = os.path.join(tmpdir, "%(id)s.%(ext)s")
        cmd = [
            yt_dlp,
            *yt_dlp_common_flags(impersonate=True),
            "--skip-download",
            "--no-simulate",
            "--no-playlist",
            "--write-auto-subs" if auto_flag else "--write-subs",
            "--sub-format", "vtt",
            "--sub-langs", code,
            "-o", out_tmpl,
            f"https://www.youtube.com/watch?v={vid}",
        ]
        proc = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=45,
            env=build_media_subprocess_env(),
        )
        vtt_files = sorted(glob.glob(os.path.join(tmpdir, "*.vtt")))
        if not vtt_files:
            err = proc.stderr.decode("utf-8", errors="replace").strip()
            out = proc.stdout.decode("utf-8", errors="replace").strip()
            raise ValueError(f"Could not download track '{code}': {extract_yt_dlp_error(err, out)}")

        chosen = vtt_files[0]
        for vf in vtt_files:
            if f".{code}." in os.path.basename(vf):
                chosen = vf
                break

        with open(chosen, "r", encoding="utf-8", errors="replace") as f:
            raw_vtt = f.read()

        cues = parse_subtitle_cues(raw_vtt)
        if not cues:
            raise ValueError(f"Track '{code}' was downloaded but contained no readable text cues.")
        _cache_put_track_cues(vid, code, auto_flag, cues)
        return cues


def group_words_into_cues(words, is_cjk=False, prefix_speakers=False):
    """
    Group word-level timestamps into comfortable subtitle cues.
    Each word dict: {"w": str, "s": float, "e": float, "spk"?: str}.
    Guarantees no '\\n' and no '---' inside cue text.
    """
    if not words:
        return []

    distinct_speakers = {str(w.get("spk")).strip() for w in words if w.get("spk")}
    use_prefix = bool(prefix_speakers and len(distinct_speakers) > 1)

    max_units = 38 if is_cjk else 16
    soft_units = 26 if is_cjk else 11
    pause_break = 0.85

    cues = []
    buf = []

    def _buf_units():
        if is_cjk:
            return len(_join_tokens([w["w"] for w in buf], is_cjk=True))
        return len(buf)

    def _flush():
        nonlocal buf
        if not buf:
            return
        text = _sanitize_cue_text(_join_tokens([w["w"] for w in buf], is_cjk=is_cjk), is_cjk=is_cjk)
        if not text:
            buf = []
            return
        if use_prefix and buf[0].get("spk"):
            spk = str(buf[0]["spk"]).strip()
            if spk and not text.startswith(f"[{spk}]"):
                text = f"[{spk}] {text}"
        start_sec = round(max(0.0, float(buf[0]["s"])), 3)
        end_sec = round(max(start_sec + 0.2, float(buf[-1]["e"])), 3)
        cues.append({
            "start_sec": start_sec,
            "end_sec": end_sec,
            "text": text,
            "words": list(buf),
        })
        buf = []

    for curr in words:
        w_txt = str(curr.get("w") or "").strip()
        if not w_txt:
            continue
        if buf:
            prev = buf[-1]
            prev_spk = prev.get("spk")
            curr_spk = curr.get("spk")
            if prev_spk and curr_spk and prev_spk != curr_spk:
                _flush()
            elif (float(curr["s"]) - float(prev["e"])) >= pause_break:
                _flush()

        buf.append(curr)
        units = _buf_units()
        if _STRONG_END_RE.search(w_txt):
            _flush()
        elif units >= max_units:
            _flush()
        elif units >= soft_units and _SOFT_BREAK_RE.search(w_txt):
            _flush()

    _flush()

    for idx in range(len(cues) - 1):
        if cues[idx]["end_sec"] > cues[idx + 1]["start_sec"]:
            cues[idx]["end_sec"] = cues[idx + 1]["start_sec"]

    return cues


def merge_short_cues(cues, is_cjk=False, max_words=18, max_chars=40, pause_sec=1.0):
    """
    Smart Sentences grouper: merge broken subtitle cues into natural sentences
    while respecting strong punctuation, pauses, speaker changes, 12s cap, and
    comfortable length limits. Never mutates input cue dicts.
    """
    if not cues:
        return []

    max_dur = 12.0
    soft_limit = 28 if is_cjk else 12
    hard_limit = max_chars if is_cjk else max_words

    def _cue_speaker(c, which="first"):
        ws = c.get("words")
        if isinstance(ws, list) and ws:
            w = ws[0] if which == "first" else ws[-1]
            if isinstance(w, dict) and w.get("spk"):
                return str(w["spk"]).strip()
        return None

    def _measure(txt):
        if is_cjk:
            return len(txt)
        return len(txt.split())

    merged = []
    for raw in cues:
        txt = _sanitize_cue_text(raw.get("text") or "", is_cjk=is_cjk)
        if not txt:
            continue
        start_sec = round(max(0.0, float(raw.get("start_sec", 0.0))), 3)
        end_sec = round(max(start_sec + 0.2, float(raw.get("end_sec", start_sec + 0.2))), 3)
        words = list(raw["words"]) if isinstance(raw.get("words"), list) and raw["words"] else None

        if not merged:
            entry = {"start_sec": start_sec, "end_sec": end_sec, "text": txt}
            if words is not None:
                entry["words"] = words
            merged.append(entry)
            continue

        acc = merged[-1]
        acc_txt = acc["text"]
        acc_len = _measure(acc_txt)
        gap = start_sec - acc["end_sec"]
        acc_spk = _cue_speaker(acc, "last")
        cur_spk = _cue_speaker({"words": words} if words else {}, "first")
        speaker_changed = bool(acc_spk and cur_spk and acc_spk != cur_spk)

        should_break = (
            bool(_STRONG_END_RE.search(acc_txt))
            or (acc_len >= soft_limit and bool(_SOFT_BREAK_RE.search(acc_txt)))
            or gap >= pause_sec
            or speaker_changed
            or (end_sec - acc["start_sec"]) > max_dur
        )

        if not should_break:
            candidate_txt = _sanitize_cue_text(_join_tokens([acc_txt, txt], is_cjk=is_cjk), is_cjk=is_cjk)
            if _measure(candidate_txt) <= hard_limit:
                acc["text"] = candidate_txt
                acc["end_sec"] = round(max(acc["end_sec"], end_sec), 3)
                if words is not None:
                    if "words" in acc and isinstance(acc["words"], list):
                        acc["words"].extend(words)
                    else:
                        acc["words"] = list(words)
                continue

        entry = {"start_sec": start_sec, "end_sec": end_sec, "text": txt}
        if words is not None:
            entry["words"] = words
        merged.append(entry)

    for idx in range(len(merged) - 1):
        if merged[idx]["end_sec"] > merged[idx + 1]["start_sec"]:
            merged[idx]["end_sec"] = merged[idx + 1]["start_sec"]

    return merged


def analyze_cues_difficulty(session, language_id, cues, words_per_page=250):
    """
    Strictly read-only % Known estimator for a list of cues against `words`.
    Never writes to `lute.db`. Supports space-delimited and CJK/Japanese parsers.
    """
    lang = session.get(Language, int(language_id))
    if not lang:
        raise ValueError(f"Language ID {language_id} not found.")
    if not lang.is_supported:
        raise ValueError(f"Language '{lang.name}' parser ({lang.parser_type}) is not supported on this system.")

    if not cues:
        return {
            "known_pct": 0.0,
            "learning_pct": 0.0,
            "new_pct": 0.0,
            "unique_known_pct": 0.0,
            "total_words": 0,
            "unique_total": 0,
            "unique_known": 0,
            "unique_learning": 0,
            "unique_new": 0,
            "unique_ignored": 0,
            "cue_count": 0,
            "estimated_pages": 0,
            "sample_lines": [],
        }

    full_text = "\n".join(str(c.get("text") or "") for c in cues)
    tokens = lang.get_parsed_tokens(full_text)
    word_lcs = [
        lang.get_lowercase(t.token)
        for t in tokens
        if t.is_word and t.token and t.token.strip()
    ]

    unique_lcs = list(set(word_lcs))
    status_map = {}
    chunk_size = 800
    for i in range(0, len(unique_lcs), chunk_size):
        chunk = unique_lcs[i:i + chunk_size]
        params = {"lg_id": int(lang.id)}
        placeholders = []
        for j, term_lc in enumerate(chunk):
            pk = f"w{j}"
            params[pk] = term_lc
            placeholders.append(f":{pk}")
        sql = sa_text(
            f"SELECT WoTextLC, WoStatus FROM words "
            f"WHERE WoLgID = :lg_id AND WoTokenCount = 1 "
            f"AND WoTextLC IN ({','.join(placeholders)})"
        )
        for row in session.execute(sql, params).all():
            status_map[row[0]] = int(row[1] or 0)

    known_tok = learning_tok = ignored_tok = new_tok = 0
    for wlc in word_lcs:
        st = status_map.get(wlc, 0)
        if st in (5, 99):
            known_tok += 1
        elif st in (1, 2, 3, 4):
            learning_tok += 1
        elif st == 98:
            ignored_tok += 1
        else:
            new_tok += 1

    unique_known = unique_learning = unique_ignored = unique_new = 0
    for wlc in unique_lcs:
        st = status_map.get(wlc, 0)
        if st in (5, 99):
            unique_known += 1
        elif st in (1, 2, 3, 4):
            unique_learning += 1
        elif st == 98:
            unique_ignored += 1
        else:
            unique_new += 1

    total_words = len(word_lcs)
    active_tokens = max(1, total_words - ignored_tok)
    if total_words > 0 and (total_words - ignored_tok) > 0:
        known_pct = round(100.0 * known_tok / active_tokens, 1)
        learning_pct = round(100.0 * learning_tok / active_tokens, 1)
        new_pct = round(max(0.0, 100.0 - known_pct - learning_pct), 1)
    else:
        known_pct = learning_pct = new_pct = 0.0

    unique_total = len(unique_lcs)
    active_unique = max(1, unique_total - unique_ignored)
    unique_known_pct = (
        round(100.0 * unique_known / active_unique, 1)
        if unique_total > 0 and (unique_total - unique_ignored) > 0
        else 0.0
    )

    def _count_cue_words(t):
        try:
            toks = lang.get_parsed_tokens(t)
            return sum(1 for tk in toks if tk.is_word)
        except Exception:
            return len(t.split())

    pages = _group_cues_into_pages(cues, max_words_per_page=max(1, int(words_per_page or 250)), word_counter=_count_cue_words)
    sample_lines = [str(c.get("text") or "") for c in cues[:3]]

    return {
        "known_pct": known_pct,
        "learning_pct": learning_pct,
        "new_pct": new_pct,
        "unique_known_pct": unique_known_pct,
        "total_words": total_words,
        "unique_total": unique_total,
        "unique_known": unique_known,
        "unique_learning": unique_learning,
        "unique_new": unique_new,
        "unique_ignored": unique_ignored,
        "cue_count": len(cues),
        "estimated_pages": len(pages),
        "sample_lines": sample_lines,
    }


def find_sibling_subtitle(media_path):
    """Return path to the first sibling .srt/.vtt subtitle next to media_path, or None."""
    if not media_path:
        return None
    base, _ = os.path.splitext(media_path)
    for ext in (".srt", ".vtt", ".SRT", ".VTT"):
        candidate = base + ext
        if os.path.isfile(candidate):
            return candidate
    return None


def get_local_media_root():
    """Return configured local media root (realpath) if it exists and is a directory, else ''."""
    from lute.ai.service import get_setting

    raw = (get_setting("media_local_dir", "") or "").strip().strip('"').strip("'")
    if not raw:
        return ""
    expanded = os.path.expanduser(raw)
    if os.path.isdir(expanded):
        return os.path.realpath(expanded)
    return ""


def set_local_media_root(raw_path):
    """Validate and save media_local_dir in ai_settings (empty string clears it)."""
    from lute.ai.service import set_setting

    cleaned = (raw_path or "").strip().strip('"').strip("'")
    if not cleaned:
        set_setting("media_local_dir", "")
        return ""
    expanded = os.path.expanduser(cleaned)
    if not os.path.isdir(expanded):
        raise ValueError(f"Directory not found: {expanded}")
    real = os.path.realpath(expanded)
    set_setting("media_local_dir", real)
    return real


def get_suggested_local_dirs():
    """Return existing common media directories under the user's home directory."""
    home = os.path.expanduser("~")
    suggestions = []
    seen = set()
    for name in ("Videos", "Music", "Downloads", "Media"):
        candidate = os.path.join(home, name)
        if os.path.isdir(candidate):
            real = os.path.realpath(candidate)
            if real not in seen:
                seen.add(real)
                suggestions.append(real)
    return suggestions


def resolve_safe_local_path(rel_path=""):
    """
    Resolve a relative path strictly inside the configured local media root.
    Raises ValueError if no root is configured, or PermissionError on traversal/external symlink.
    """
    root = get_local_media_root()
    if not root:
        raise ValueError("No local media folder configured.")
    root_real = os.path.realpath(root)
    rel = (rel_path or "").replace("\\", "/").lstrip("/")
    target_real = os.path.realpath(os.path.join(root_real, rel)) if rel else root_real
    try:
        common = os.path.commonpath([root_real, target_real])
    except ValueError as e:
        raise PermissionError("Path escapes configured local media root.") from e
    if common != root_real:
        raise PermissionError("Path escapes configured local media root.")
    return target_real


def browse_local_media_dir(sub_path="", query=""):
    """
    List visible subdirectories and supported media files under the configured local root.
    Detects sibling .srt/.vtt subtitles for each media file.
    """
    root_real = get_local_media_root()
    if not root_real:
        return {
            "root_dir": "",
            "current_rel": "",
            "parent_rel_path": None,
            "breadcrumbs": [],
            "items": [],
        }

    dir_real = resolve_safe_local_path(sub_path)
    if not os.path.isdir(dir_real):
        raise ValueError(f"Directory not found: {sub_path or root_real}")

    current_rel = "" if dir_real == root_real else os.path.relpath(dir_real, root_real).replace(os.sep, "/")
    if not current_rel:
        parent_rel_path = None
    else:
        parent = os.path.dirname(current_rel)
        parent_rel_path = "" if parent in ("", ".") else parent.replace(os.sep, "/")

    root_label = os.path.basename(root_real) or root_real
    breadcrumbs = [{"label": root_label, "rel_path": ""}]
    if current_rel:
        acc = []
        for part in current_rel.split("/"):
            acc.append(part)
            breadcrumbs.append({"label": part, "rel_path": "/".join(acc)})

    q = (query or "").strip().lower()
    dirs = []
    files = []

    with os.scandir(dir_real) as entries:
        for entry in entries:
            name = entry.name
            if name.startswith("."):
                continue
            if q and q not in name.lower():
                continue
            try:
                entry_real = os.path.realpath(entry.path)
                if os.path.commonpath([root_real, entry_real]) != root_real:
                    continue
                is_dir = os.path.isdir(entry_real)
            except (OSError, ValueError):
                continue

            item_rel = os.path.relpath(os.path.join(dir_real, name), root_real).replace(os.sep, "/")
            if is_dir:
                dirs.append({
                    "name": name,
                    "rel_path": item_rel,
                    "abs_path": entry_real,
                    "is_dir": True,
                })
                continue

            _, ext = os.path.splitext(name)
            ext_lower = ext.lower()
            if ext_lower not in ALLOWED_MEDIA_EXTS:
                continue

            try:
                st = os.stat(entry_real)
                size_bytes = int(st.st_size)
                mtime = float(st.st_mtime)
            except OSError:
                continue

            sib_path = find_sibling_subtitle(entry_real)
            sib_name = os.path.basename(sib_path) if sib_path else None
            sib_ext = os.path.splitext(sib_name)[1].lstrip(".").upper() if sib_name else None
            files.append({
                "name": name,
                "rel_path": item_rel,
                "abs_path": entry_real,
                "is_dir": False,
                "media_type": "local_video" if ext_lower in ALLOWED_VIDEO_EXTS else "local_audio",
                "size_bytes": size_bytes,
                "mtime": mtime,
                "has_sibling_sub": bool(sib_path),
                "sibling_sub_name": sib_name,
                "sibling_sub_ext": sib_ext,
            })

    dirs.sort(key=lambda d: d["name"].lower())
    files.sort(key=lambda f: (-f["mtime"], f["name"].lower()))

    return {
        "root_dir": root_real,
        "current_rel": current_rel,
        "parent_rel_path": parent_rel_path,
        "breadcrumbs": breadcrumbs,
        "items": dirs + files,
    }


_UPLOAD_TOKEN_RE = re.compile(r"^[0-9a-f]{32}$")
_UPLOAD_STAGING_LOCK = threading.Lock()
_UPLOAD_STAGING = {}


def get_media_uploads_dir():
    """Return absolute path to DATAPATH/media_uploads directory."""
    datapath = current_app.config.get("DATAPATH") if current_app else "."
    return os.path.join(datapath, "media_uploads")


def get_media_uploads_tmp_dir():
    """Return absolute path to DATAPATH/media_uploads/_tmp staging directory."""
    return os.path.join(get_media_uploads_dir(), "_tmp")


def cleanup_stale_upload_staging(max_age_hours=24):
    """Remove staged upload files older than max_age_hours from media_uploads/_tmp/."""
    tmp_dir = get_media_uploads_tmp_dir()
    if not os.path.isdir(tmp_dir):
        return 0
    cutoff = time.time() - (max(1, int(max_age_hours)) * 3600)
    removed = 0
    try:
        names = list(os.listdir(tmp_dir))
    except OSError:
        return 0

    removed_tokens = set()
    for name in names:
        path = os.path.join(tmp_dir, name)
        if not os.path.isfile(path):
            continue
        try:
            if os.path.getmtime(path) < cutoff:
                os.remove(path)
                removed += 1
                stem = os.path.splitext(name)[0]
                if _UPLOAD_TOKEN_RE.match(stem):
                    removed_tokens.add(stem)
        except OSError:
            pass

    if removed_tokens:
        with _UPLOAD_STAGING_LOCK:
            for tok in removed_tokens:
                _UPLOAD_STAGING.pop(tok, None)
    return removed


def save_staged_media_upload(file_storage):
    """
    Validate and save an uploaded audio/video file into DATAPATH/media_uploads/_tmp/.
    Returns metadata dict with upload_token.
    """
    if file_storage is None or not (getattr(file_storage, "filename", "") or "").strip():
        raise ValueError("Please select an audio or video file to upload.")

    orig_filename = os.path.basename(file_storage.filename.strip())
    stem, ext = os.path.splitext(orig_filename)
    ext_lower = ext.lower()
    if ext_lower not in ALLOWED_MEDIA_EXTS:
        raise ValueError(
            f"Unsupported file extension '{ext_lower}'. Allowed: {', '.join(sorted(ALLOWED_MEDIA_EXTS))}"
        )

    tmp_dir = get_media_uploads_tmp_dir()
    os.makedirs(tmp_dir, exist_ok=True)
    upload_token = uuid.uuid4().hex
    staged_path = os.path.join(tmp_dir, f"{upload_token}{ext_lower}")

    try:
        file_storage.save(staged_path)
        size_bytes = os.path.getsize(staged_path)
        if size_bytes <= 0:
            raise ValueError("Uploaded media file is empty.")
    except Exception:
        if os.path.isfile(staged_path):
            try:
                os.remove(staged_path)
            except OSError:
                pass
        raise

    media_type = "local_video" if ext_lower in ALLOWED_VIDEO_EXTS else "local_audio"
    duration_sec = float(get_media_duration(staged_path) or 0.0)
    suggested_title = stem.replace("_", " ").strip()[:180] or orig_filename[:180]

    entry = {
        "upload_token": upload_token,
        "staged_path": os.path.abspath(staged_path),
        "ext": ext_lower,
        "filename": orig_filename,
        "suggested_title": suggested_title,
        "media_type": media_type,
        "size_bytes": int(size_bytes),
        "duration_sec": duration_sec,
        "created_at": time.time(),
    }
    with _UPLOAD_STAGING_LOCK:
        _UPLOAD_STAGING[upload_token] = entry

    return {
        "upload_token": upload_token,
        "filename": orig_filename,
        "suggested_title": suggested_title,
        "media_type": media_type,
        "size_bytes": int(size_bytes),
        "duration_sec": duration_sec,
    }


def get_staged_media_upload(upload_token):
    """Look up a staged upload entry by token (with disk fallback after reload)."""
    tok = (upload_token or "").strip().lower()
    if not _UPLOAD_TOKEN_RE.match(tok):
        return None

    with _UPLOAD_STAGING_LOCK:
        entry = _UPLOAD_STAGING.get(tok)
        if entry:
            if os.path.isfile(entry["staged_path"]):
                return dict(entry)
            _UPLOAD_STAGING.pop(tok, None)

    tmp_dir = get_media_uploads_tmp_dir()
    if not os.path.isdir(tmp_dir):
        return None
    for candidate in glob.glob(os.path.join(tmp_dir, f"{tok}.*")):
        if not os.path.isfile(candidate):
            continue
        ext_lower = os.path.splitext(candidate)[1].lower()
        if ext_lower not in ALLOWED_MEDIA_EXTS:
            continue
        try:
            size_bytes = int(os.path.getsize(candidate))
        except OSError:
            continue
        media_type = "local_video" if ext_lower in ALLOWED_VIDEO_EXTS else "local_audio"
        duration_sec = float(get_media_duration(candidate) or 0.0)
        reconstructed = {
            "upload_token": tok,
            "staged_path": os.path.abspath(candidate),
            "ext": ext_lower,
            "filename": os.path.basename(candidate),
            "suggested_title": "Uploaded media",
            "media_type": media_type,
            "size_bytes": size_bytes,
            "duration_sec": duration_sec,
            "created_at": time.time(),
        }
        with _UPLOAD_STAGING_LOCK:
            _UPLOAD_STAGING[tok] = reconstructed
        return dict(reconstructed)
    return None


def delete_staged_media_upload(upload_token):
    """Delete a staged upload file from media_uploads/_tmp/ and remove its registry entry."""
    tok = (upload_token or "").strip().lower()
    if not _UPLOAD_TOKEN_RE.match(tok):
        return False

    entry = None
    with _UPLOAD_STAGING_LOCK:
        entry = _UPLOAD_STAGING.pop(tok, None)

    deleted = False
    paths = set()
    if entry and entry.get("staged_path"):
        paths.add(entry["staged_path"])
    tmp_dir = get_media_uploads_tmp_dir()
    if os.path.isdir(tmp_dir):
        for candidate in glob.glob(os.path.join(tmp_dir, f"{tok}.*")):
            paths.add(candidate)

    for p in paths:
        if os.path.isfile(p):
            try:
                os.remove(p)
                deleted = True
            except OSError:
                pass
    return deleted


def promote_staged_media_upload(upload_token):
    """
    Atomically move a staged upload from _tmp/<token><ext> to media_uploads/<uuid><ext>.
    Returns (permanent_abs_path, meta_dict).
    """
    staged = get_staged_media_upload(upload_token)
    if not staged or not os.path.isfile(staged["staged_path"]):
        raise ValueError("Uploaded media file expired or was not found. Please upload it again.")

    uploads_dir = get_media_uploads_dir()
    os.makedirs(uploads_dir, exist_ok=True)
    permanent_path = os.path.join(uploads_dir, f"{uuid.uuid4().hex}{staged['ext']}")

    try:
        os.replace(staged["staged_path"], permanent_path)
    except OSError:
        shutil.move(staged["staged_path"], permanent_path)

    with _UPLOAD_STAGING_LOCK:
        _UPLOAD_STAGING.pop(staged["upload_token"], None)

    return os.path.abspath(permanent_path), dict(staged)


def extract_local_subtitles(media_path, uploaded_subtitle_stream=None, uploaded_filename=None):
    """
    Resolve subtitle cues for a local media file:
    1. Explicit uploaded .srt/.vtt file
    2. Sidecar .srt or .vtt next to the media file (same base name)
    3. Embedded subtitle track via ffmpeg (for .mkv/.mp4)
    """
    if uploaded_subtitle_stream and uploaded_filename:
        raw_bytes = uploaded_subtitle_stream.read()
        if raw_bytes:
            raw_text = raw_bytes.decode("utf-8-sig", errors="replace")
            cues = parse_subtitle_cues(raw_text)
            if cues:
                return cues

    sib_path = find_sibling_subtitle(media_path)
    if sib_path:
        with open(sib_path, "r", encoding="utf-8-sig", errors="replace") as f:
            cues = parse_subtitle_cues(f.read())
            if cues:
                return cues

    ffmpeg_bin = shutil.which("ffmpeg") or "/usr/bin/ffmpeg"
    if os.path.exists(ffmpeg_bin):
        cmd = [ffmpeg_bin, "-v", "error", "-i", media_path, "-map", "0:s:0", "-f", "webvtt", "-"]
        proc = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=25,
            env=build_media_subprocess_env(),
        )
        if proc.returncode == 0 and proc.stdout:
            cues = parse_subtitle_cues(proc.stdout.decode("utf-8", errors="replace"))
            if cues:
                return cues

    raise ValueError(
        "No subtitles found. Please upload a .srt/.vtt file or place one next to the video."
    )


def get_media_duration(media_path):
    """Probe duration in seconds using ffprobe if available."""
    ffprobe = shutil.which("ffprobe") or "/usr/bin/ffprobe"
    if not os.path.exists(ffprobe):
        return 0.0
    try:
        cmd = [
            ffprobe, "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", media_path
        ]
        proc = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=10,
            env=build_media_subprocess_env(),
        )
        if proc.returncode == 0:
            return float(proc.stdout.decode("utf-8").strip() or 0.0)
    except Exception:
        pass
    return 0.0


def _group_cues_into_pages(cues, max_words_per_page=250, word_counter=None):
    """Group cues into balanced reading pages, preserving 1 cue per line."""
    limit = max(1, int(max_words_per_page or 250))
    pages = []
    current = []
    word_acc = 0
    for cue in cues:
        words = word_counter(cue["text"]) if word_counter else len(cue["text"].split())
        if current and (word_acc + words > limit):
            pages.append(current)
            current = []
            word_acc = 0
        current.append(cue)
        word_acc += words
    if current:
        pages.append(current)
    return pages


def create_synced_book(
    session,
    language_id,
    title,
    media_type,
    source_ref,
    cues,
    source_url=None,
    duration_sec=0.0,
    tags=None,
    words_per_page=250,
):
    """
    Create a standard Lute Book via BookService (untouched lute.db schema) and
    save exact (page_num, para_index, start_sec, end_sec) mappings into media_sync.db.
    """
    lang = session.get(Language, int(language_id))
    if not lang:
        raise ValueError(f"Language ID {language_id} not found.")

    max_words = max(1, int(words_per_page or 250))

    def _count_cue_words(text):
        try:
            toks = lang.parser.get_parsed_tokens(text, lang)
            return sum(1 for t in toks if t.is_word)
        except Exception:
            return len(text.split())

    cjk = is_cjk_language(lang)
    clean_cues = []
    for c in cues:
        ctext = _sanitize_cue_text(c.get("text") or "", is_cjk=cjk)
        if not ctext:
            continue
        item = {
            "start_sec": float(c["start_sec"]),
            "end_sec": float(c["end_sec"]),
            "text": ctext,
        }
        if isinstance(c.get("words"), list) and c["words"]:
            item["words"] = c["words"]
        clean_cues.append(item)

    pages_of_cues = _group_cues_into_pages(
        clean_cues,
        max_words_per_page=max_words,
        word_counter=_count_cue_words,
    )
    if not pages_of_cues:
        raise ValueError("No subtitle cues to import.")

    page_texts = []
    for p_cues in pages_of_cues:
        page_texts.append("\n".join(c["text"] for c in p_cues))

    full_text = "\n---\n".join(page_texts)

    b = DTOBook()
    b.language_id = lang.id
    b.title = (title or "Synced Media").strip()[:200]
    b.text = full_text
    b.source_uri = source_url or (source_ref if media_type == "youtube" else None)
    # High threshold so Lute preserves our explicit '---' page boundaries
    b.threshold_page_tokens = max(100000, max_words * 10)
    for t in (tags or []):
        cleaned = str(t).strip()
        if cleaned:
            b.add_tag(cleaned[:20])

    svc = BookService()
    dbbook = svc.import_book(b, session)

    # Save media metadata & 1-to-1 cues into isolated media_sync.db
    db_path = get_media_db_path()
    _init_media_db(db_path)

    with _connect_db(db_path, timeout=10.0) as conn:
        conn.execute("DELETE FROM book_media WHERE book_id = ?", (dbbook.id,))
        conn.execute("DELETE FROM book_cues WHERE book_id = ?", (dbbook.id,))
        conn.execute(
            """
            INSERT INTO book_media (book_id, media_type, source_ref, source_url, duration_sec)
            VALUES (?, ?, ?, ?, ?)
            """,
            (dbbook.id, media_type, source_ref, source_url, float(duration_sec or 0.0)),
        )

        cue_rows = []
        for page_idx, p_cues in enumerate(pages_of_cues, start=1):
            for para_idx, c in enumerate(p_cues):
                wt_json = (
                    json.dumps(c["words"], ensure_ascii=False, separators=(",", ":"))
                    if isinstance(c.get("words"), list) and c["words"]
                    else None
                )
                cue_rows.append((
                    dbbook.id,
                    page_idx,
                    para_idx,
                    float(c["start_sec"]),
                    float(c["end_sec"]),
                    c["text"],
                    wt_json,
                ))

        conn.executemany(
            """
            INSERT INTO book_cues (book_id, page_num, para_index, start_sec, end_sec, cue_text, word_timings_json)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            cue_rows,
        )
        conn.commit()

    if media_type == "youtube" and source_ref:
        try:
            ensure_youtube_cover(dbbook.id, source_ref)
        except Exception:
            pass

    return dbbook


def has_book_media(book_id):
    """Lightweight check whether book_id has a row in media_sync.db without touching lute.db."""
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return False
    try:
        with _connect_db(db_path, timeout=5.0) as conn:
            row = conn.execute(
                "SELECT 1 FROM book_media WHERE book_id = ? LIMIT 1",
                (int(book_id),),
            ).fetchone()
            return bool(row)
    except sqlite3.OperationalError:
        return False


def get_book_media_type(book_id):
    """Return media_type string for book_id or None using lightweight sidecar lookup."""
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return None
    try:
        with _connect_db(db_path, timeout=5.0) as conn:
            row = conn.execute(
                "SELECT media_type FROM book_media WHERE book_id = ? LIMIT 1",
                (int(book_id),),
            ).fetchone()
            return row[0] if row else None
    except (FileNotFoundError, sqlite3.OperationalError):
        return None


def get_book_media(book_id):
    """Return book_media dict for book_id or None."""
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return None
    _init_media_db(db_path)
    with _connect_db(db_path, timeout=10.0) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT book_id, media_type, source_ref, source_url, duration_sec, COALESCE(last_position_sec, 0) AS last_position_sec FROM book_media WHERE book_id = ?",
            (int(book_id),),
        ).fetchone()
        if not row:
            return None
        total_cues = conn.execute(
            "SELECT COUNT(*) FROM book_cues WHERE book_id = ?",
            (int(book_id),),
        ).fetchone()[0]
        has_word_timings = bool(
            conn.execute(
                "SELECT 1 FROM book_cues WHERE book_id = ? AND word_timings_json IS NOT NULL LIMIT 1",
                (int(book_id),),
            ).fetchone()
        )
        return {
            "has_media": True,
            "book_id": row["book_id"],
            "media_type": row["media_type"],
            "source_ref": row["source_ref"],
            "source_url": row["source_url"],
            "duration_sec": row["duration_sec"],
            "last_position_sec": float(row["last_position_sec"] or 0.0),
            "total_cues": total_cues,
            "has_word_timings": has_word_timings,
        }


def save_book_media_progress(book_id, position_sec):
    """Persist last playback position (seconds) for a media book."""
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return False
    _init_media_db(db_path)
    pos = max(0.0, float(position_sec or 0.0))
    with _connect_db(db_path, timeout=10.0) as conn:
        conn.execute(
            "UPDATE book_media SET last_position_sec = ? WHERE book_id = ?",
            (pos, int(book_id)),
        )
        conn.commit()
    return True


def get_page_cues(book_id, page_num, include_words=False):
    """Return ordered list of cues for a specific book page."""
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return []
    _init_media_db(db_path)
    cols = "para_index, start_sec, end_sec, cue_text" + (", word_timings_json" if include_words else "")
    with _connect_db(db_path, timeout=10.0) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            f"""
            SELECT {cols}
            FROM book_cues
            WHERE book_id = ? AND page_num = ?
            ORDER BY para_index ASC
            """,
            (int(book_id), int(page_num)),
        ).fetchall()
        out = []
        for r in rows:
            item = {
                "para_index": r["para_index"],
                "start_sec": r["start_sec"],
                "end_sec": r["end_sec"],
            }
            if include_words and r["word_timings_json"]:
                try:
                    item["words"] = json.loads(r["word_timings_json"])
                except Exception:
                    pass
            out.append(item)
        return out


def get_all_book_cues(book_id, include_words=False):
    """Return dict mapping str(page_num) -> ordered list of cues for the entire book."""
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return {}
    _init_media_db(db_path)
    cols = "page_num, para_index, start_sec, end_sec" + (", word_timings_json" if include_words else "")
    with _connect_db(db_path, timeout=10.0) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            f"""
            SELECT {cols}
            FROM book_cues
            WHERE book_id = ?
            ORDER BY page_num ASC, para_index ASC
            """,
            (int(book_id),),
        ).fetchall()
        pages = {}
        for r in rows:
            p = str(r["page_num"])
            item = {
                "para_index": r["para_index"],
                "start_sec": r["start_sec"],
                "end_sec": r["end_sec"],
            }
            if include_words and r["word_timings_json"]:
                try:
                    item["words"] = json.loads(r["word_timings_json"])
                except Exception:
                    pass
            pages.setdefault(p, []).append(item)
        return pages


def _detect_image_ext(raw_bytes):
    """Detect image file extension from magic bytes, or return None."""
    if not raw_bytes or len(raw_bytes) < 6:
        return None
    data = bytes(raw_bytes[:12])
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return ".gif"
    return None


def get_covers_dir():
    """Return absolute path to DATAPATH/book_covers directory."""
    datapath = current_app.config.get("DATAPATH") if current_app else "."
    return os.path.join(datapath, "book_covers")


def save_book_cover_bytes(book_id, raw_bytes, source_type="manual", original_ext=None):
    """
    Validate and store a book cover image in DATAPATH/book_covers/ and media_sync.db.
    Uses Pillow (WebP <= 640px) when installed, falling back to magic-bytes storage.
    """
    bid = int(book_id)
    if not raw_bytes or not isinstance(raw_bytes, (bytes, bytearray)):
        raise ValueError("Image content is empty.")
    raw = bytes(raw_bytes)
    if len(raw) > MAX_COVER_BYTES:
        raise ValueError("Image exceeds the 10 MB size limit.")

    src = (source_type or "manual").strip().lower() or "manual"
    covers_dir = get_covers_dir()
    os.makedirs(covers_dir, exist_ok=True)

    filename = None
    aspect_mode = "cover" if src == "youtube" else "contain"

    try:
        from PIL import Image, ImageOps
    except ImportError:
        ext = _detect_image_ext(raw)
        if not ext:
            raise ValueError("Unsupported or invalid image format. Use JPEG, PNG, WEBP, or GIF.")
        filename = f"cover_{bid}{ext}"
        dest = os.path.join(covers_dir, filename)
        tmp_path = f"{dest}.tmp"
        try:
            with open(tmp_path, "wb") as f:
                f.write(raw)
            os.replace(tmp_path, dest)
        except Exception:
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass
            raise
    else:
        try:
            with Image.open(io.BytesIO(raw)) as img:
                img = ImageOps.exif_transpose(img)
                if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
                    rgba = img.convert("RGBA")
                    bg = Image.new("RGB", rgba.size, (255, 255, 255))
                    bg.paste(rgba, mask=rgba.split()[-1])
                    rgb = bg
                else:
                    rgb = img.convert("RGB")
                rgb.thumbnail((640, 640))
                w, h = rgb.size
                aspect_mode = "cover" if (h > 0 and (w / h) >= 1.25) else "contain"
                filename = f"cover_{bid}.webp"
                dest = os.path.join(covers_dir, filename)
                tmp_path = f"{dest}.tmp"
                try:
                    rgb.save(tmp_path, format="WEBP", quality=82, method=4)
                    os.replace(tmp_path, dest)
                except Exception:
                    if os.path.exists(tmp_path):
                        try:
                            os.remove(tmp_path)
                        except OSError:
                            pass
                    raise
        except ValueError:
            raise
        except Exception as e:
            raise ValueError(f"Invalid or corrupted image file: {e}") from e

    db_path = get_media_db_path()
    _init_media_db(db_path)

    prev_filename = None
    with _connect_db(db_path, timeout=10.0) as conn:
        row = conn.execute(
            "SELECT filename FROM book_covers WHERE book_id = ?",
            (bid,),
        ).fetchone()
        if row:
            prev_filename = row[0]

    # Remove any previous cover file with a different name/extension
    candidates = set(glob.glob(os.path.join(covers_dir, f"cover_{bid}.*")))
    if prev_filename:
        candidates.add(os.path.join(covers_dir, os.path.basename(prev_filename)))
    for old_path in candidates:
        if os.path.basename(old_path) != filename and os.path.isfile(old_path):
            try:
                os.remove(old_path)
            except OSError:
                pass

    updated_at = int(time.time())
    with _connect_db(db_path, timeout=10.0) as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO book_covers (book_id, filename, aspect_mode, source_type, updated_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (bid, filename, aspect_mode, src, updated_at),
        )
        conn.commit()

    return {
        "book_id": bid,
        "filename": filename,
        "aspect_mode": aspect_mode,
        "source_type": src,
        "updated_at": updated_at,
        "cover_url": f"/media/cover/{bid}?v={updated_at}",
    }


def fetch_image_bytes_from_url(url, timeout=8):
    """Download image bytes from an HTTP/HTTPS URL with strict size and type checks."""
    cleaned = (url or "").strip()
    if not cleaned:
        raise ValueError("Image URL is empty.")
    parsed = urllib.parse.urlparse(cleaned)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ValueError("Only valid http:// or https:// image URLs are allowed.")

    req = urllib.request.Request(
        cleaned,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            )
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            content_type = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            raw = resp.read(MAX_COVER_BYTES + 1)
    except urllib.error.HTTPError as e:
        raise ValueError(f"Could not download image (HTTP {e.code}).") from e
    except Exception as e:
        raise ValueError(f"Could not download image: {e}") from e

    if not raw:
        raise ValueError("Downloaded image is empty.")
    if len(raw) > MAX_COVER_BYTES:
        raise ValueError("Downloaded image exceeds the 10 MB size limit.")
    if not (content_type.startswith("image/") or _detect_image_ext(raw) is not None):
        raise ValueError("URL did not return a valid image.")
    return raw


def ensure_youtube_cover(book_id, video_id):
    """Download and cache YouTube thumbnail for a synced video book. Never raises."""
    vid = (video_id or "").strip()
    if not _YOUTUBE_ID_RE.match(vid):
        return None
    for variant in ("maxresdefault.jpg", "hqdefault.jpg"):
        url = f"https://i.ytimg.com/vi/{vid}/{variant}"
        try:
            raw = fetch_image_bytes_from_url(url, timeout=5)
            return save_book_cover_bytes(book_id, raw, source_type="youtube")
        except Exception:
            continue
    return None


def extract_epub_cover_bytes(epub_bytes_or_stream):
    """
    Extract cover image bytes from an EPUB (zip archive) using stdlib zipfile + ElementTree.
    Returns raw image bytes or None if no cover is found or archive is invalid.
    """
    if epub_bytes_or_stream is None:
        return None

    is_seekable = hasattr(epub_bytes_or_stream, "seek")
    try:
        if isinstance(epub_bytes_or_stream, (bytes, bytearray)):
            stream = io.BytesIO(epub_bytes_or_stream)
        elif is_seekable:
            epub_bytes_or_stream.seek(0)
            stream = epub_bytes_or_stream
        else:
            stream = io.BytesIO(epub_bytes_or_stream.read())

        if not zipfile.is_zipfile(stream):
            return None
        stream.seek(0)

        with zipfile.ZipFile(stream, "r") as z:
            names_set = set(z.namelist())
            names_lower = {n.lower(): n for n in names_set}

            def _read_member(member_path):
                if not member_path:
                    return None
                norm = posixpath.normpath(member_path).lstrip("/")
                actual = norm if norm in names_set else names_lower.get(norm.lower())
                if not actual:
                    return None
                data = z.read(actual)
                if data and len(data) <= MAX_COVER_BYTES:
                    return data
                return None

            container_xml = _read_member("META-INF/container.xml")
            if not container_xml:
                return None
            container_tree = ET.fromstring(container_xml)
            opf_path = None
            for elem in container_tree.iter():
                if elem.tag.rsplit("}", 1)[-1] == "rootfile":
                    fp = elem.attrib.get("full-path")
                    if fp:
                        opf_path = fp.strip()
                        break
            if not opf_path:
                return None

            opf_xml = _read_member(opf_path)
            if not opf_xml:
                return None
            opf_dir = posixpath.dirname(opf_path)
            opf_tree = ET.fromstring(opf_xml)

            items = []
            items_by_id = {}
            meta_cover_id = None
            for elem in opf_tree.iter():
                tag = elem.tag.rsplit("}", 1)[-1]
                if tag == "item":
                    item = {
                        "id": (elem.attrib.get("id") or "").strip(),
                        "href": (elem.attrib.get("href") or "").strip(),
                        "media_type": (elem.attrib.get("media-type") or "").strip().lower(),
                        "properties": (elem.attrib.get("properties") or "").strip().lower().split(),
                    }
                    items.append(item)
                    if item["id"]:
                        items_by_id[item["id"]] = item
                elif tag == "meta" and (elem.attrib.get("name") or "").strip().lower() == "cover":
                    content = (elem.attrib.get("content") or "").strip()
                    if content:
                        meta_cover_id = content

            def _resolve_href(href):
                if not href:
                    return None
                clean = urllib.parse.unquote(href.split("#", 1)[0].split("?", 1)[0])
                if clean.startswith("/"):
                    return clean.lstrip("/")
                return posixpath.normpath(posixpath.join(opf_dir, clean))

            def _is_image_item(item):
                if item["media_type"].startswith("image/"):
                    return True
                _, ext = posixpath.splitext(item["href"].lower())
                return ext in _IMAGE_EXTS

            # Priority 1: EPUB 3 properties="cover-image"
            for item in items:
                if "cover-image" in item["properties"] and item["href"]:
                    data = _read_member(_resolve_href(item["href"]))
                    if data:
                        return data

            # Priority 2: EPUB 2 <meta name="cover" content="ID">
            if meta_cover_id:
                target = items_by_id.get(meta_cover_id)
                if target and target["href"]:
                    data = _read_member(_resolve_href(target["href"]))
                    if data:
                        return data
                data = _read_member(_resolve_href(meta_cover_id))
                if data:
                    return data

            # Priority 3: Fallback image item whose id or href mentions "cover"
            for item in items:
                if not _is_image_item(item):
                    continue
                if "cover" in item["id"].lower() or "cover" in item["href"].lower():
                    data = _read_member(_resolve_href(item["href"]))
                    if data:
                        return data

            return None
    except Exception:
        return None
    finally:
        if is_seekable:
            try:
                epub_bytes_or_stream.seek(0)
            except Exception:
                pass


def get_book_cover_info(book_id):
    """
    Return cover row + abs_path if stored file exists on disk.
    Lazily fetches YouTube thumbnail once if book has media_type == 'youtube'.
    """
    bid = int(book_id)
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return None
    _init_media_db(db_path)

    covers_dir = get_covers_dir()
    yt_source_ref = None
    with _connect_db(db_path, timeout=10.0) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT book_id, filename, aspect_mode, source_type, updated_at FROM book_covers WHERE book_id = ?",
            (bid,),
        ).fetchone()
        if row:
            abs_path = os.path.join(covers_dir, os.path.basename(row["filename"]))
            if os.path.isfile(abs_path):
                return {
                    "book_id": row["book_id"],
                    "filename": row["filename"],
                    "aspect_mode": row["aspect_mode"],
                    "source_type": row["source_type"],
                    "updated_at": row["updated_at"],
                    "abs_path": abs_path,
                    "cover_url": f"/media/cover/{bid}?v={row['updated_at']}",
                }
        media_row = conn.execute(
            "SELECT media_type, source_ref FROM book_media WHERE book_id = ?",
            (bid,),
        ).fetchone()
        if media_row and media_row["media_type"] == "youtube" and media_row["source_ref"]:
            yt_source_ref = media_row["source_ref"]

    if yt_source_ref:
        saved = ensure_youtube_cover(bid, yt_source_ref)
        if saved:
            abs_path = os.path.join(covers_dir, os.path.basename(saved["filename"]))
            if os.path.isfile(abs_path):
                saved["abs_path"] = abs_path
                return saved
    return None


def get_books_cover_meta(book_ids):
    """
    Batch-fetch cover URL, cover mode, and media_type for a list of book IDs.
    Returns {int(book_id): {"cover_url": str, "cover_mode": "cover"|"contain", "media_type": str}}.
    """
    clean_ids = []
    for raw_id in (book_ids or []):
        try:
            clean_ids.append(int(raw_id))
        except (TypeError, ValueError):
            continue
    if not clean_ids:
        return {}

    unique_ids = list(dict.fromkeys(clean_ids))
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return {}
    _init_media_db(db_path)

    covers_dir = get_covers_dir()
    placeholders = ",".join("?" for _ in unique_ids)
    cover_rows = {}
    media_rows = {}

    with _connect_db(db_path, timeout=10.0) as conn:
        conn.row_factory = sqlite3.Row
        for r in conn.execute(
            f"SELECT book_id, filename, aspect_mode, updated_at FROM book_covers WHERE book_id IN ({placeholders})",
            unique_ids,
        ).fetchall():
            cover_rows[int(r["book_id"])] = r
        for r in conn.execute(
            f"SELECT book_id, media_type, source_ref FROM book_media WHERE book_id IN ({placeholders})",
            unique_ids,
        ).fetchall():
            media_rows[int(r["book_id"])] = r

    result = {}
    for bid in unique_ids:
        c_row = cover_rows.get(bid)
        m_row = media_rows.get(bid)
        media_type = m_row["media_type"] if m_row and m_row["media_type"] else ""

        cover_url = ""
        cover_mode = "contain"
        if c_row:
            abs_path = os.path.join(covers_dir, os.path.basename(c_row["filename"]))
            if os.path.isfile(abs_path):
                cover_url = f"/media/cover/{bid}?v={c_row['updated_at']}"
                cover_mode = "cover" if c_row["aspect_mode"] == "cover" else "contain"

        if not cover_url and media_type == "youtube" and m_row and m_row["source_ref"]:
            cover_url = f"/media/cover/{bid}?v=yt"
            cover_mode = "cover"

        if cover_url or media_type:
            result[bid] = {
                "cover_url": cover_url,
                "cover_mode": cover_mode,
                "media_type": media_type,
            }
    return result


def delete_book_cover(book_id):
    """Remove cover image file(s) from disk and row from book_covers table."""
    bid = int(book_id)
    covers_dir = get_covers_dir()
    db_path = get_media_db_path()
    candidates = set(glob.glob(os.path.join(covers_dir, f"cover_{bid}.*")))

    if os.path.exists(db_path):
        _init_media_db(db_path)
        with _connect_db(db_path, timeout=10.0) as conn:
            row = conn.execute(
                "SELECT filename FROM book_covers WHERE book_id = ?",
                (bid,),
            ).fetchone()
            if row and row[0]:
                candidates.add(os.path.join(covers_dir, os.path.basename(row[0])))
            conn.execute("DELETE FROM book_covers WHERE book_id = ?", (bid,))
            conn.commit()

    for path in candidates:
        if os.path.isfile(path):
            try:
                os.remove(path)
            except OSError:
                pass
    return True


def delete_book_media_sidecar(book_id):
    """
    Purge all sidecar data (book_media, book_cues incl. word timings, and cover) for a book.
    Deletes the physical media file ONLY if it resides strictly inside DATAPATH/media_uploads/
    and no other book references the same source_ref.
    """
    bid = int(book_id)
    db_path = get_media_db_path()
    source_ref = None
    ref_count = 0
    if os.path.exists(db_path):
        _init_media_db(db_path)
        with _connect_db(db_path, timeout=10.0) as conn:
            row = conn.execute(
                "SELECT source_ref FROM book_media WHERE book_id = ?",
                (bid,),
            ).fetchone()
            if row and row[0]:
                source_ref = str(row[0])
            conn.execute("DELETE FROM book_cues WHERE book_id = ?", (bid,))
            conn.execute("DELETE FROM book_media WHERE book_id = ?", (bid,))
            if source_ref:
                ref_count = int(
                    conn.execute(
                        "SELECT COUNT(*) FROM book_media WHERE source_ref = ?",
                        (source_ref,),
                    ).fetchone()[0]
                    or 0
                )
            conn.commit()

    if source_ref and ref_count == 0 and os.path.isfile(source_ref):
        try:
            uploads_root = os.path.realpath(get_media_uploads_dir())
            real_file = os.path.realpath(source_ref)
            if (
                os.path.commonpath([uploads_root, real_file]) == uploads_root
                and real_file != uploads_root
                and os.path.isfile(real_file)
            ):
                os.remove(real_file)
        except (OSError, ValueError):
            pass

    delete_book_cover(bid)
    return True
