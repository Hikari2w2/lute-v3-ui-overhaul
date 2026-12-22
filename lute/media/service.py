"""
Sidecar Media Sync service: manages media_sync.db, parses SRT/VTT subtitles
(including YouTube rolling captions), invokes yt-dlp/ffmpeg when needed,
and creates synced Lute books without altering lute.db schema.
"""

import glob
import html
import io
import json
import os
import posixpath
import re
import shutil
import sqlite3
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
import xml.etree.ElementTree as ET

from flask import current_app
from lute.book.model import Book as DTOBook
from lute.book.service import Service as BookService
from lute.models.language import Language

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


def get_media_db_path():
    """Return path to isolated media_sync.db inside datapath."""
    datapath = current_app.config.get("DATAPATH") if current_app else "."
    return os.path.join(datapath, "media_sync.db")


def _init_media_db(db_path):
    """Ensure book_media and book_cues tables and indexes exist."""
    with sqlite3.connect(db_path, timeout=10.0) as conn:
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
                cue_text TEXT NOT NULL
            );
            """
        )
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


def _get_yt_dlp_bin():
    return shutil.which("yt-dlp") or "/home/axm/.local/bin/yt-dlp"


def fetch_youtube_metadata_and_subtitles(url, language_name="French", sub_lang_override=None):
    """
    Use yt-dlp (--skip-download) to fetch YouTube title, duration, and VTT subtitles.
    Returns dict: {video_id, title, duration, cues, sub_lang_used, is_auto}.
    """
    video_id = extract_youtube_video_id(url)
    if not video_id:
        raise ValueError("Invalid YouTube URL. Could not extract video ID.")

    yt_dlp = _get_yt_dlp_bin()
    if not os.path.exists(yt_dlp):
        raise RuntimeError(f"yt-dlp not found at {yt_dlp}")

    iso = (sub_lang_override or "").strip().lower()
    if not iso:
        iso = LANG_ISO_MAP.get((language_name or "").strip().lower(), "en")

    with tempfile.TemporaryDirectory() as tmpdir:
        out_tmpl = os.path.join(tmpdir, "%(id)s.%(ext)s")
        cmd = [
            yt_dlp,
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
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=45)
        stdout_str = proc.stdout.decode("utf-8", errors="replace").strip()
        stderr_str = proc.stderr.decode("utf-8", errors="replace").strip()

        vtt_files = sorted(glob.glob(os.path.join(tmpdir, "*.vtt")))
        if proc.returncode != 0 and not vtt_files:
            raise RuntimeError(f"yt-dlp failed: {stderr_str or stdout_str}")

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
                    [yt_dlp, "--skip-download", "--no-playlist", "--dump-single-json", f"https://www.youtube.com/watch?v={video_id}"],
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=25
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

    base, _ = os.path.splitext(media_path)
    for ext in (".srt", ".vtt", ".SRT", ".VTT"):
        candidate = base + ext
        if os.path.exists(candidate):
            with open(candidate, "r", encoding="utf-8-sig", errors="replace") as f:
                cues = parse_subtitle_cues(f.read())
                if cues:
                    return cues

    ffmpeg_bin = shutil.which("ffmpeg") or "/usr/bin/ffmpeg"
    if os.path.exists(ffmpeg_bin):
        cmd = [ffmpeg_bin, "-v", "error", "-i", media_path, "-map", "0:s:0", "-f", "webvtt", "-"]
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=25)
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
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=10)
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

    pages_of_cues = _group_cues_into_pages(
        cues,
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

    with sqlite3.connect(db_path, timeout=10.0) as conn:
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
                cue_rows.append((
                    dbbook.id,
                    page_idx,
                    para_idx,
                    float(c["start_sec"]),
                    float(c["end_sec"]),
                    c["text"],
                ))

        conn.executemany(
            """
            INSERT INTO book_cues (book_id, page_num, para_index, start_sec, end_sec, cue_text)
            VALUES (?, ?, ?, ?, ?, ?)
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


def get_book_media(book_id):
    """Return book_media dict for book_id or None."""
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return None
    _init_media_db(db_path)
    with sqlite3.connect(db_path, timeout=10.0) as conn:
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
        return {
            "has_media": True,
            "book_id": row["book_id"],
            "media_type": row["media_type"],
            "source_ref": row["source_ref"],
            "source_url": row["source_url"],
            "duration_sec": row["duration_sec"],
            "last_position_sec": float(row["last_position_sec"] or 0.0),
            "total_cues": total_cues,
        }


def save_book_media_progress(book_id, position_sec):
    """Persist last playback position (seconds) for a media book."""
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return False
    _init_media_db(db_path)
    pos = max(0.0, float(position_sec or 0.0))
    with sqlite3.connect(db_path, timeout=10.0) as conn:
        conn.execute(
            "UPDATE book_media SET last_position_sec = ? WHERE book_id = ?",
            (pos, int(book_id)),
        )
        conn.commit()
    return True


def get_page_cues(book_id, page_num):
    """Return ordered list of cues for a specific book page."""
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return []
    _init_media_db(db_path)
    with sqlite3.connect(db_path, timeout=10.0) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT para_index, start_sec, end_sec, cue_text
            FROM book_cues
            WHERE book_id = ? AND page_num = ?
            ORDER BY para_index ASC
            """,
            (int(book_id), int(page_num)),
        ).fetchall()
        return [
            {
                "para_index": r["para_index"],
                "start_sec": r["start_sec"],
                "end_sec": r["end_sec"],
            }
            for r in rows
        ]


def get_all_book_cues(book_id):
    """Return dict mapping str(page_num) -> ordered list of cues for the entire book."""
    db_path = get_media_db_path()
    if not os.path.exists(db_path):
        return {}
    _init_media_db(db_path)
    with sqlite3.connect(db_path, timeout=10.0) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT page_num, para_index, start_sec, end_sec
            FROM book_cues
            WHERE book_id = ?
            ORDER BY page_num ASC, para_index ASC
            """,
            (int(book_id),),
        ).fetchall()
        pages = {}
        for r in rows:
            p = str(r["page_num"])
            pages.setdefault(p, []).append(
                {
                    "para_index": r["para_index"],
                    "start_sec": r["start_sec"],
                    "end_sec": r["end_sec"],
                }
            )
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
    with sqlite3.connect(db_path, timeout=10.0) as conn:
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
    with sqlite3.connect(db_path, timeout=10.0) as conn:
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
    with sqlite3.connect(db_path, timeout=10.0) as conn:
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

    with sqlite3.connect(db_path, timeout=10.0) as conn:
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
        with sqlite3.connect(db_path, timeout=10.0) as conn:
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
