"""
/read endpoints.
"""

from flask import Blueprint, flash, request, render_template, redirect, jsonify
from lute.read.service import Service
from lute.read.forms import TextForm
from lute.term.model import Repository, ReferencesRepository
from lute.term.routes import handle_term_form
from lute.settings.current import current_settings
from lute.models.book import Text
from lute.models.term import Term as DBTerm, Status
from lute.models.repositories import BookRepository, LanguageRepository
from lute.media.service import get_book_media_type
from lute.db import db


bp = Blueprint("read", __name__, url_prefix="/read")


def _render_book_page(book, pagenum, track_page_open=True):
    """
    Render a particular book page.
    """
    lang = book.language
    show_highlights = current_settings["show_highlights"]
    lang_repo = LanguageRepository(db.session)
    term_dicts = lang_repo.all_dictionaries()[lang.id]["term"]
    media_type = get_book_media_type(book.id)
    has_media = bool(media_type)
    has_media_video = media_type in ("youtube", "local_video")
    has_media_audio_only = media_type == "local_audio"

    return render_template(
        "read/index.html",
        hide_top_menu=True,
        is_rtl=lang.right_to_left,
        html_title=book.title,
        book=book,
        sentence_dict_uris=lang.sentence_dict_uris,
        page_num=pagenum,
        page_count=book.page_count,
        show_highlights=show_highlights,
        lang_id=lang.id,
        track_page_open=track_page_open,
        term_dicts=term_dicts,
        has_media=has_media,
        media_type=media_type,
        has_media_video=has_media_video,
        has_media_audio_only=has_media_audio_only,
    )


def _find_book(bookid):
    "Find book from db."
    br = BookRepository(db.session)
    return br.find(bookid)


@bp.route("/<int:bookid>", methods=["GET"])
def read(bookid):
    """
    Read a book, opening to its current page.

    This is called from the book listing, on Lute index.
    """
    book = _find_book(bookid)
    if book is None:
        flash(f"No book matching id {bookid}")
        return redirect("/", 302)

    page_num = 1
    text = book.texts[0]
    if book.current_tx_id:
        text = db.session.get(Text, book.current_tx_id)
        page_num = text.order

    return _render_book_page(book, page_num)


@bp.route("/<int:bookid>/page/<int:pagenum>", methods=["GET"])
def read_page(bookid, pagenum):
    """
    Read a particular page of a book.
    """
    book = _find_book(bookid)
    if book is None:
        flash(f"No book matching id {bookid}")
        return redirect("/", 302)

    pagenum = book.page_in_range(pagenum)
    return _render_book_page(book, pagenum)


@bp.route("/<int:bookid>/peek/<int:pagenum>", methods=["GET"])
def peek_page(bookid, pagenum):
    """
    Peek at a page; i.e. render it, but don't set the current text or start date.
    """
    book = _find_book(bookid)
    if book is None:
        flash(f"No book matching id {bookid}")
        return redirect("/", 302)

    pagenum = book.page_in_range(pagenum)
    return _render_book_page(book, pagenum, track_page_open=False)


@bp.route("/page_done", methods=["post"])
def page_done():
    "Handle POST when page is done."
    data = request.json
    bookid = int(data.get("bookid"))
    pagenum = int(data.get("pagenum"))
    restknown = data.get("restknown")

    service = Service(db.session)
    service.mark_page_read(bookid, pagenum, restknown)
    return jsonify("ok")


@bp.route("/delete_page/<int:bookid>/<int:pagenum>", methods=["GET"])
def delete_page(bookid, pagenum):
    """
    Delete page.
    """
    book = _find_book(bookid)
    if book is None:
        flash(f"No book matching id {bookid}")
        return redirect("/", 302)

    if len(book.texts) == 1:
        flash("Cannot delete only page in book.")
    else:
        book.remove_page(pagenum)
        db.session.add(book)
        db.session.commit()

    url = f"/read/{bookid}/page/{pagenum}"
    return redirect(url, 302)


@bp.route("/new_page/<int:bookid>/<position>/<int:pagenum>", methods=["GET", "POST"])
def new_page(bookid, position, pagenum):
    "Create a new page."
    form = TextForm()
    book = _find_book(bookid)
    if book is None:
        return redirect("/", 302)

    if form.validate_on_submit():
        t = None
        if position == "before":
            t = book.add_page_before(pagenum)
        else:
            t = book.add_page_after(pagenum)
        t.book = book
        t.text = form.text.data
        db.session.add(book)
        db.session.commit()

        book.current_tx_id = t.id
        db.session.add(book)
        db.session.commit()

        return redirect(f"/read/{book.id}", 302)

    safe_pagenum = book.page_in_range(pagenum)
    edit_action = "new_before" if position == "before" else "new_after"
    has_media = bool(get_book_media_type(book.id))
    cancel_url = f"/read/{book.id}/page/{safe_pagenum}"
    text_dir = "rtl" if book.language.right_to_left else "ltr"
    return render_template(
        "read/page_edit_form.html",
        hide_top_menu=True,
        form=form,
        text_dir=text_dir,
        book=book,
        pagenum=safe_pagenum,
        page_count=book.page_count,
        edit_action=edit_action,
        has_media=has_media,
        cancel_url=cancel_url,
    )


@bp.route("/save_player_data", methods=["post"])
def save_player_data():
    "Save current player position, bookmarks.  Called on a loop by the player."
    data = request.json
    bookid = int(data.get("bookid"))
    book = _find_book(bookid)
    book.audio_current_pos = float(data.get("position"))
    book.audio_bookmarks = data.get("bookmarks")
    db.session.add(book)
    db.session.commit()
    return jsonify("ok")


@bp.route("/start_reading/<int:bookid>/<int:pagenum>", methods=["GET"])
def start_reading(bookid, pagenum):
    "Called by ajax.  Update the text.start_date, and render page."
    book = _find_book(bookid)
    if book is None:
        flash(f"No book matching id {bookid}")
        return redirect("/", 302)
    service = Service(db.session)
    paragraphs = service.start_reading(book, pagenum)
    return render_template("read/page_content.html", paragraphs=paragraphs, book=book)


@bp.route("/refresh_page/<int:bookid>/<int:pagenum>", methods=["GET"])
def refresh_page(bookid, pagenum):
    "Refreshes the page content, but doesn't set the text's start_date."
    book = _find_book(bookid)
    if book is None:
        flash(f"No book matching id {bookid}")
        return redirect("/", 302)
    service = Service(db.session)
    paragraphs = service.get_paragraphs(book, pagenum)
    return render_template("read/page_content.html", paragraphs=paragraphs, book=book)


@bp.route("/empty", methods=["GET"])
def empty():
    "Show an empty/blank page."
    return ""


@bp.route("/termform/<int:langid>/<text>", methods=["GET", "POST"])
def term_form(langid, text):
    """
    Create a multiword term for the given text, replacing the LUTESLASH hack.
    """
    usetext = text.replace("LUTESLASH", "/")
    repo = Repository(db.session)
    term = repo.find_or_new(langid, usetext)
    if term.status == 0:
        term.status = 1
    return handle_term_form(
        term,
        repo,
        db.session,
        "/read/term_edit_form.html",
        render_template("/read/updated.html", term_text=term.text),
        embedded_in_reading_frame=True,
    )


@bp.route("/edit_term/<int:term_id>", methods=["GET", "POST"])
def edit_term_form(term_id):
    """
    Edit a term.
    """
    repo = Repository(db.session)
    term = repo.load(term_id)
    # print(f"editing term {term_id}", flush=True)
    if term.status == 0:
        term.status = 1
    return handle_term_form(
        term,
        repo,
        db.session,
        "/read/term_edit_form.html",
        render_template("/read/updated.html", term_text=term.text),
        embedded_in_reading_frame=True,
    )


@bp.route("/term_bulk_edit_form", methods=["GET"])
def term_bulk_edit_form():
    """
    show_bulk_form
    """
    repo = Repository(db.session)
    return render_template(
        "read/term_bulk_edit_form.html",
        tags=repo.get_term_tags(),
    )


@bp.route("/termpopup/<int:termid>", methods=["GET"])
def term_popup(termid):
    """
    Get popup html for DBTerm, or None if nothing should be shown.
    """
    service = Service(db.session)
    d = service.get_popup_data(termid)
    if d is None:
        return ""
    return render_template(
        "read/termpopup.html",
        data=d,
    )


def _clean_zws(val):
    return (val or "").replace("\u200b", "").strip()


def _serialize_parent_data(dbterm, lang):
    """Return live 1-hop parent metadata iff term has exactly one non-self parent."""
    if dbterm is None or len(dbterm.parents) != 1:
        return None
    p = dbterm.parents[0]
    if p is None or p.id == dbterm.id:
        return None
    p_img = (p.get_current_image() or "").strip()
    p_lid = p.language.id if p.language is not None else lang.id
    p_img_url = f"/userimages/{p_lid}/{p_img}" if p_img else None
    return {
        "id": p.id,
        "text": _clean_zws(p.text),
        "status": int(p.status or 0),
        "translation": _clean_zws(p.translation),
        "romanization": _clean_zws(p.romanization),
        "tags": [tt.text for tt in p.term_tags],
        "image": p_img,
        "image_url": p_img_url,
    }


def _collect_affected_term_ids(dbterm):
    """Collect term IDs whose rendered status may change (self + synced parent/siblings/children)."""
    ids = set()
    if dbterm is None or dbterm.id is None:
        return []
    ids.add(int(dbterm.id))
    if dbterm.sync_status and len(dbterm.parents) == 1:
        p = dbterm.parents[0]
        if p is not None and p.id is not None:
            ids.add(int(p.id))
            for sib in (p.children or []):
                if sib.sync_status and sib.id is not None:
                    ids.add(int(sib.id))
    for ch in (dbterm.children or []):
        if ch.sync_status and ch.id is not None:
            ids.add(int(ch.id))
    return sorted(ids)


def _serialize_term_lookup(term_bo, lang, all_tags=None, dbterm=None):
    img = (term_bo.current_image or "").strip()
    image_url = f"/userimages/{lang.id}/{img}" if img else None
    payload = {
        "id": term_bo.id,
        "text": _clean_zws(term_bo.text),
        "lang_id": lang.id,
        "language_name": lang.name,
        "status": int(term_bo.status or 0),
        "translation": _clean_zws(term_bo.translation),
        "romanization": _clean_zws(term_bo.romanization),
        "show_romanization": bool(lang.show_romanization),
        "tags": list(term_bo.term_tags or []),
        "parents": [_clean_zws(p) for p in (term_bo.parents or [])],
        "sync_status": bool(term_bo.sync_status),
        "image": img,
        "image_url": image_url,
        "parent_data": _serialize_parent_data(dbterm, lang),
    }
    if all_tags is not None:
        payload["all_tags"] = all_tags
    return payload


@bp.route("/term_lookup_json", methods=["GET"])
def term_lookup_json():
    """
    Return structured JSON for an existing term (term_id) OR a new/existing term (lang_id, text).
    """
    repo = Repository(db.session)
    lang_repo = LanguageRepository(db.session)
    include_tags = request.args.get("include_tags", "1").strip() != "0"

    raw_tid = request.args.get("term_id", "").strip()
    if raw_tid:
        try:
            term_id = int(raw_tid)
        except ValueError:
            return jsonify({"error": "Invalid term_id"}), 400
        if term_id <= 0:
            return jsonify({"error": "Invalid term_id"}), 400
        try:
            term_bo = repo.load(term_id)
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 404
        lang = lang_repo.find(term_bo.language_id)
        if lang is None:
            return jsonify({"error": "Language not found"}), 404
        dbt = db.session.get(DBTerm, term_bo.id) if term_bo.id is not None else None
        all_tags = repo.get_term_tags() if include_tags else None
        return jsonify(_serialize_term_lookup(term_bo, lang, all_tags, dbterm=dbt))

    raw_lid = request.args.get("lang_id", "").strip()
    text = _clean_zws(request.args.get("text", "").replace("LUTESLASH", "/"))
    try:
        lang_id = int(raw_lid)
    except ValueError:
        return jsonify({"error": "Missing term_id or valid lang_id/text"}), 400
    if lang_id <= 0 or not text:
        return jsonify({"error": "Missing term_id or valid lang_id/text"}), 400
    lang = lang_repo.find(lang_id)
    if lang is None:
        return jsonify({"error": "Language not found"}), 404
    term_bo = repo.find_or_new(lang_id, text)
    if term_bo.id is None:
        term_bo._status = 0
    dbt = db.session.get(DBTerm, term_bo.id) if term_bo.id is not None else None
    all_tags = repo.get_term_tags() if include_tags else None
    return jsonify(_serialize_term_lookup(term_bo, lang, all_tags, dbterm=dbt))


@bp.route("/mobile_term_save", methods=["POST"])
def mobile_term_save():
    """
    Create or update a term from the native mobile expanded card using Lute's Repository.
    """
    data = request.get_json(silent=True) or {}
    repo = Repository(db.session)
    lang_repo = LanguageRepository(db.session)

    raw_tid = data.get("term_id")
    term = None
    if raw_tid is not None and str(raw_tid).strip() != "":
        try:
            tid = int(raw_tid)
        except (TypeError, ValueError):
            return jsonify({"ok": False, "error": "Invalid term_id"}), 400
        if tid > 0:
            try:
                term = repo.load(tid)
            except ValueError as exc:
                return jsonify({"ok": False, "error": str(exc)}), 404
            lang = lang_repo.find(term.language_id)
            if "text" in data and data["text"] is not None:
                new_text = _clean_zws(str(data["text"]))
                if new_text and new_text != _clean_zws(term.text):
                    if lang is not None:
                        new_spec = DBTerm(lang, new_text)
                        orig_spec = DBTerm(lang, term.text)
                        if new_spec.text_lc != orig_spec.text_lc:
                            return jsonify({"ok": False, "error": "Can only change term case"}), 400
                        term.text = new_spec.text
                    else:
                        term.text = new_text

    if term is None:
        try:
            lang_id = int(data.get("lang_id", 0))
        except (TypeError, ValueError):
            return jsonify({"ok": False, "error": "Invalid lang_id"}), 400
        text = _clean_zws(str(data.get("text") or "").replace("LUTESLASH", "/"))
        if lang_id <= 0 or not text:
            return jsonify({"ok": False, "error": "lang_id and text are required"}), 400
        term = repo.find_or_new(lang_id, text)

    was_new = term.id is None
    raw_status = data.get("status", 1)
    try:
        sval = int(raw_status)
    except (TypeError, ValueError):
        sval = 1
    if sval == Status.UNKNOWN:
        sval = 1
    if sval not in Status.ALLOWED:
        return jsonify({"ok": False, "error": "Invalid status"}), 400

    # Fix 7A: avoid degrading an existing parent's status when linking without explicit status change
    status_user_changed = data.get("status_user_changed")
    adopt_parent_status = False
    if status_user_changed is False:
        adopt_parent_status = True
    elif (
        status_user_changed is None
        and was_new
        and bool(data.get("sync_status"))
        and isinstance(data.get("parents"), list)
        and len(data.get("parents")) == 1
    ):
        p_txt = _clean_zws(str(data["parents"][0] or ""))
        if p_txt:
            p_existing = repo.find(term.language_id, p_txt)
            if p_existing is not None and int(p_existing.status or 0) > 0:
                adopt_parent_status = True

    if adopt_parent_status:
        term._status = sval  # pylint: disable=protected-access
        term._status_explicitly_set = False  # pylint: disable=protected-access
    else:
        term.status = sval

    if "translation" in data:
        trans = str(data.get("translation") or "").strip()
        term.translation = trans if trans != "" else None

    if "romanization" in data:
        rom = str(data.get("romanization") or "").strip()
        term.romanization = rom if rom != "" else None

    if "tags" in data and isinstance(data["tags"], list):
        existing_tag_map = {t.lower(): t for t in repo.get_term_tags()}
        clean_tags = []
        seen = set()
        for raw_tag in data["tags"]:
            t = str(raw_tag or "").strip()[:20]
            tl = t.lower()
            if t and tl not in seen:
                clean_tags.append(existing_tag_map.get(tl, t))
                seen.add(tl)
        term.term_tags = clean_tags

    if "parents" in data and isinstance(data["parents"], list):
        clean_parents = []
        seen_p = set()
        for raw_p in data["parents"]:
            p = _clean_zws(str(raw_p or ""))
            if p and p.lower() not in seen_p:
                clean_parents.append(p)
                seen_p.add(p.lower())
        term.parents = clean_parents

    if "sync_status" in data:
        term.sync_status = bool(data.get("sync_status")) and len(term.parents) == 1

    if "image" in data:
        img_val = str(data.get("image") or "").strip()
        term.current_image = img_val if img_val else None

    try:
        dbterm = repo.add(term)
        repo.commit()
    except Exception as exc:  # pylint: disable=broad-exception-caught
        db.session.rollback()
        return jsonify({"ok": False, "error": f"{type(exc).__name__}: {exc}"}), 500

    img = (dbterm.get_current_image() or "").strip()
    img_url = f"/userimages/{dbterm.language.id}/{img}" if img else None
    return jsonify(
        {
            "ok": True,
            "term_id": dbterm.id,
            "text": _clean_zws(dbterm.text),
            "status": dbterm.status,
            "translation": _clean_zws(dbterm.translation),
            "tags": [tt.text for tt in dbterm.term_tags],
            "image": img,
            "image_url": img_url,
            "affected_term_ids": _collect_affected_term_ids(dbterm),
            "parent_data": _serialize_parent_data(dbterm, dbterm.language),
        }
    )


@bp.route("/term_sentences_json", methods=["GET"])
def term_sentences_json():
    """
    Return example sentences for a term (including children/parents) as JSON.
    """
    raw_lid = request.args.get("lang_id", "").strip()
    text = _clean_zws(request.args.get("text", "").replace("LUTESLASH", "/"))
    try:
        lang_id = int(raw_lid)
    except ValueError:
        return jsonify({"sentences": [], "count": 0})
    if lang_id <= 0 or not text:
        return jsonify({"sentences": [], "count": 0})

    repo = Repository(db.session)
    t = repo.find_or_new(lang_id, text)
    refsrepo = ReferencesRepository(db.session)
    refs = refsrepo.find_references(t)

    sentences = []
    for r in refs.get("term", []):
        sentences.append(
            {
                "group": text,
                "book_id": r.book_id,
                "page_number": r.page_number,
                "title": r.title,
                "sentence_html": r.sentence,
            }
        )
    for r in refs.get("children", []):
        sentences.append(
            {
                "group": f"{text} child terms",
                "book_id": r.book_id,
                "page_number": r.page_number,
                "title": r.title,
                "sentence_html": r.sentence,
            }
        )
    for p in refs.get("parents", []):
        for r in p.get("refs", []):
            sentences.append(
                {
                    "group": p.get("term", ""),
                    "book_id": r.book_id,
                    "page_number": r.page_number,
                    "title": r.title,
                    "sentence_html": r.sentence,
                }
            )

    return jsonify({"sentences": sentences, "count": len(sentences)})


@bp.route("/termpopup_json/<int:termid>", methods=["GET"])
def term_popup_json(termid):
    """
    Return structured JSON for a term without rendering HTML.
    """
    term = db.session.get(DBTerm, termid)
    if term is None:
        return jsonify({"error": "Term not found"}), 404

    img = term.get_current_image()
    img_url = f"/userimages/{term.language.id}/{img}" if img else None

    return jsonify(
        {
            "id": term.id,
            "text": _clean_zws(term.text),
            "lang_id": term.language.id,
            "language_name": term.language.name,
            "status": term.status,
            "translation": _clean_zws(term.translation),
            "romanization": _clean_zws(term.romanization),
            "tags": [tt.text for tt in term.term_tags],
            "parents": [_clean_zws(p.text) for p in term.parents],
            "image": img_url,
            "image_url": img_url,
            "show_romanization": bool(term.language.show_romanization),
        }
    )


@bp.route("/quick_term_update", methods=["POST"])
def quick_term_update():
    """
    Atomically update quick term fields (status, translation, add_tags, remove_tags)
    by term_id OR (lang_id, text) for multi-word support from the mobile Mini Tooltip.
    """
    data = request.get_json(silent=True) or {}
    repo = Repository(db.session)
    term = None
    was_new = False

    raw_tid = data.get("term_id")
    if raw_tid is not None and str(raw_tid).strip() != "":
        try:
            term_id = int(raw_tid)
        except (TypeError, ValueError):
            return jsonify({"ok": False, "error": "Invalid term_id"}), 400
        if term_id > 0:
            try:
                term = repo.load(term_id)
            except ValueError as exc:
                return jsonify({"ok": False, "error": str(exc)}), 404

    if term is None:
        try:
            lang_id = int(data.get("lang_id", 0))
        except (TypeError, ValueError):
            return jsonify({"ok": False, "error": "Invalid term_id or lang_id"}), 400
        text = _clean_zws(str(data.get("text") or "").replace("LUTESLASH", "/"))
        if lang_id <= 0 or not text:
            return jsonify({"ok": False, "error": "Missing term_id or lang_id/text"}), 400
        term = repo.find_or_new(lang_id, text)
        was_new = term.id is None

    if "status" in data and data["status"] is not None:
        try:
            sval = int(data["status"])
        except (TypeError, ValueError):
            return jsonify({"ok": False, "error": "Invalid status"}), 400
        if sval not in Status.ALLOWED or sval == Status.UNKNOWN:
            return jsonify({"ok": False, "error": "Status must be 1..5, 98, or 99"}), 400
        term.status = sval
    elif was_new:
        term.status = 1

    if "translation" in data and data["translation"] is not None:
        trans = str(data["translation"]).strip()
        term.translation = trans if trans != "" else None

    if "add_tags" in data and isinstance(data["add_tags"], list):
        existing_tag_map = {t.lower(): t for t in repo.get_term_tags()}
        existing_lower = {t.lower() for t in term.term_tags}
        for raw_tag in data["add_tags"]:
            tag = str(raw_tag or "").strip()[:20]
            tl = tag.lower()
            if tag and tl not in existing_lower:
                term.term_tags.append(existing_tag_map.get(tl, tag))
                existing_lower.add(tl)

    if "remove_tags" in data and isinstance(data["remove_tags"], list):
        remove_lower = {str(t or "").strip().lower() for t in data["remove_tags"] if str(t or "").strip()}
        if remove_lower:
            term.term_tags = [t for t in term.term_tags if t.lower() not in remove_lower]

    if "image" in data and data["image"] is not None:
        img_val = str(data.get("image") or "").strip()
        term.current_image = img_val if img_val else None

    try:
        dbterm = repo.add(term)
        repo.commit()
    except Exception as exc:  # pylint: disable=broad-exception-caught
        db.session.rollback()
        return jsonify({"ok": False, "error": f"{type(exc).__name__}: {exc}"}), 500

    img = (dbterm.get_current_image() or "").strip()
    img_url = f"/userimages/{dbterm.language.id}/{img}" if img else None
    return jsonify(
        {
            "ok": True,
            "term_id": dbterm.id,
            "status": dbterm.status,
            "translation": _clean_zws(dbterm.translation),
            "tags": [tt.text for tt in dbterm.term_tags],
            "image": img,
            "image_url": img_url,
            "affected_term_ids": _collect_affected_term_ids(dbterm),
            "created": was_new,
        }
    )


@bp.route("/flashcopied", methods=["GET"])
def flashcopied():
    return render_template("read/flashcopied.html")


@bp.route("/editpage/<int:bookid>/<int:pagenum>", methods=["GET", "POST"])
def edit_page(bookid, pagenum):
    "Edit the text on a page."
    book = _find_book(bookid)
    if book is None:
        return redirect("/", 302)
    text = book.text_at_page(pagenum)
    if text is None:
        return redirect("/", 302)
    safe_pagenum = book.page_in_range(pagenum)
    form = TextForm(obj=text)

    if form.validate_on_submit():
        form.populate_obj(text)
        db.session.add(text)
        db.session.commit()
        return redirect(f"/read/{book.id}/page/{safe_pagenum}", 302)

    has_media = bool(get_book_media_type(book.id))
    cancel_url = f"/read/{book.id}/page/{safe_pagenum}"
    text_dir = "rtl" if book.language.right_to_left else "ltr"
    return render_template(
        "read/page_edit_form.html",
        hide_top_menu=True,
        form=form,
        text_dir=text_dir,
        book=book,
        pagenum=safe_pagenum,
        page_count=book.page_count,
        edit_action="edit",
        has_media=has_media,
        cancel_url=cancel_url,
    )
