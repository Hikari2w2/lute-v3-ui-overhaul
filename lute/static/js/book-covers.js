/* Quick Set Cover modal for Home (/) and Book Archive (/book/archived). */
(function() {
  'use strict';

  var backdrop = null;
  var modal = null;
  var titleEl = null;
  var previewImg = null;
  var previewEmpty = null;
  var fileInput = null;
  var urlInput = null;
  var errorEl = null;
  var saveBtn = null;
  var removeBtn = null;
  var cancelBtn = null;

  var activeBookId = null;
  var activeCoverUrl = '';
  var activeObjectUrl = null;
  var isSubmitting = false;

  function revokePreviewObjectUrl() {
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = null;
    }
  }

  function setError(msg) {
    if (!errorEl) return;
    if (msg) {
      errorEl.textContent = msg;
      errorEl.style.display = 'block';
    } else {
      errorEl.textContent = '';
      errorEl.style.display = 'none';
    }
  }

  function setPreviewSrc(src) {
    if (!previewImg || !previewEmpty) return;
    if (src) {
      previewImg.src = src;
      previewImg.style.display = 'block';
      previewEmpty.style.display = 'none';
    } else {
      previewImg.removeAttribute('src');
      previewImg.style.display = 'none';
      previewEmpty.style.display = 'flex';
    }
  }

  function setBusy(busy) {
    isSubmitting = busy;
    if (saveBtn) {
      saveBtn.disabled = busy;
      saveBtn.textContent = busy ? 'Saving...' : 'Save cover';
    }
    if (removeBtn) {
      removeBtn.disabled = busy;
    }
    if (cancelBtn) {
      cancelBtn.disabled = busy;
    }
    if (fileInput) {
      fileInput.disabled = busy;
    }
    if (urlInput) {
      urlInput.disabled = busy;
    }
  }

  function closeModal() {
    if (!backdrop) return;
    backdrop.classList.remove('is-open');
    revokePreviewObjectUrl();
    setError('');
    setBusy(false);
    activeBookId = null;
    activeCoverUrl = '';
  }

  function reloadBookTable() {
    if (window.book_listing_table && window.book_listing_table.ajax) {
      window.book_listing_table.ajax.reload(null, false);
    }
  }

  function handleSave() {
    if (isSubmitting || !activeBookId) return;
    setError('');

    var file = fileInput && fileInput.files && fileInput.files[0];
    var url = urlInput ? urlInput.value.trim() : '';

    if (!file && !url) {
      setError('Please choose an image file or enter an image URL.');
      return;
    }

    var formData = new FormData();
    if (file) {
      formData.append('cover_file', file);
    } else {
      formData.append('cover_url', url);
    }

    setBusy(true);
    fetch('/media/api/book/' + encodeURIComponent(activeBookId) + '/cover', {
      method: 'POST',
      body: formData
    })
      .then(function(resp) {
        return resp.json().catch(function() {
          return { ok: false, error: 'Unexpected server response.' };
        }).then(function(data) {
          return { ok: resp.ok && data.ok, data: data };
        });
      })
      .then(function(res) {
        if (!res.ok) {
          setBusy(false);
          setError((res.data && res.data.error) || 'Could not save cover image.');
          return;
        }
        closeModal();
        reloadBookTable();
      })
      .catch(function() {
        setBusy(false);
        setError('Network error while saving cover.');
      });
  }

  function handleRemove() {
    if (isSubmitting || !activeBookId) return;
    setError('');
    setBusy(true);
    fetch('/media/api/book/' + encodeURIComponent(activeBookId) + '/cover', {
      method: 'DELETE'
    })
      .then(function(resp) {
        return resp.json().catch(function() {
          return { ok: resp.ok };
        }).then(function(data) {
          return { ok: resp.ok && data.ok !== false, data: data };
        });
      })
      .then(function(res) {
        if (!res.ok) {
          setBusy(false);
          setError((res.data && res.data.error) || 'Could not remove cover image.');
          return;
        }
        closeModal();
        reloadBookTable();
      })
      .catch(function() {
        setBusy(false);
        setError('Network error while removing cover.');
      });
  }

  function ensureModal() {
    if (backdrop) return;

    backdrop = document.createElement('div');
    backdrop.id = 'book-cover-modal-backdrop';
    backdrop.setAttribute('role', 'presentation');

    modal = document.createElement('div');
    modal.id = 'book-cover-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'book-cover-modal-title');

    modal.innerHTML =
      '<div class="book-cover-modal-header">' +
        '<div class="book-cover-modal-heading">' +
          '<span class="book-cover-modal-kicker">Book cover</span>' +
          '<h3 id="book-cover-modal-title">Set cover</h3>' +
        '</div>' +
        '<button type="button" class="book-cover-modal-close" aria-label="Close">&times;</button>' +
      '</div>' +
      '<div class="book-cover-modal-body">' +
        '<div class="book-cover-modal-preview">' +
          '<img class="book-cover-modal-preview-img" alt="Cover preview" style="display: none;" />' +
          '<div class="book-cover-modal-preview-empty">No cover selected</div>' +
        '</div>' +
        '<div class="book-cover-modal-field">' +
          '<label for="book-cover-file-input">Upload image</label>' +
          '<input id="book-cover-file-input" type="file" accept="image/*" />' +
        '</div>' +
        '<div class="book-cover-modal-field">' +
          '<label for="book-cover-url-input">Image URL</label>' +
          '<input id="book-cover-url-input" type="url" placeholder="https://... (optional)" autocomplete="off" />' +
        '</div>' +
        '<div class="book-cover-modal-error" role="alert" style="display: none;"></div>' +
      '</div>' +
      '<div class="book-cover-modal-footer">' +
        '<button type="button" class="book-cover-modal-btn is-danger" data-action="remove" style="display: none;">Remove cover</button>' +
        '<div class="book-cover-modal-actions-right">' +
          '<button type="button" class="book-cover-modal-btn is-secondary" data-action="cancel">Cancel</button>' +
          '<button type="button" class="book-cover-modal-btn is-primary" data-action="save">Save cover</button>' +
        '</div>' +
      '</div>';

    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);

    titleEl = modal.querySelector('#book-cover-modal-title');
    previewImg = modal.querySelector('.book-cover-modal-preview-img');
    previewEmpty = modal.querySelector('.book-cover-modal-preview-empty');
    fileInput = modal.querySelector('#book-cover-file-input');
    urlInput = modal.querySelector('#book-cover-url-input');
    errorEl = modal.querySelector('.book-cover-modal-error');
    saveBtn = modal.querySelector('[data-action="save"]');
    removeBtn = modal.querySelector('[data-action="remove"]');
    cancelBtn = modal.querySelector('[data-action="cancel"]');

    var closeBtn = modal.querySelector('.book-cover-modal-close');
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    saveBtn.addEventListener('click', handleSave);
    removeBtn.addEventListener('click', handleRemove);

    backdrop.addEventListener('click', function(e) {
      if (e.target === backdrop && !isSubmitting) {
        closeModal();
      }
    });

    previewImg.addEventListener('error', function() {
      setPreviewSrc('');
    });

    fileInput.addEventListener('change', function() {
      setError('');
      revokePreviewObjectUrl();
      var file = fileInput.files && fileInput.files[0];
      if (file) {
        activeObjectUrl = URL.createObjectURL(file);
        setPreviewSrc(activeObjectUrl);
      } else if (urlInput.value.trim()) {
        setPreviewSrc(urlInput.value.trim());
      } else {
        setPreviewSrc(activeCoverUrl);
      }
    });

    urlInput.addEventListener('input', function() {
      setError('');
      if (fileInput.files && fileInput.files.length > 0) {
        return;
      }
      var val = urlInput.value.trim();
      setPreviewSrc(val || activeCoverUrl);
    });

    urlInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSave();
      }
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && backdrop && backdrop.classList.contains('is-open') && !isSubmitting) {
        closeModal();
      }
    });
  }

  function openModal(bookId, bookTitle, coverUrl) {
    ensureModal();
    revokePreviewObjectUrl();

    activeBookId = bookId;
    activeCoverUrl = coverUrl || '';

    titleEl.textContent = bookTitle || 'Set cover';
    fileInput.value = '';
    urlInput.value = '';
    setError('');
    setBusy(false);
    setPreviewSrc(activeCoverUrl);

    removeBtn.style.display = activeCoverUrl ? 'inline-flex' : 'none';
    backdrop.classList.add('is-open');
  }

  function closeOpenDropdowns() {
    var dropdowns = document.querySelectorAll('.book-action-dropdown');
    var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    dropdowns.forEach(function(dd) {
      dd.classList.remove('dropdown-open');
      if (canHover) {
        dd.classList.add('dropdown-hover-dismissed');
      }
    });
  }

  document.addEventListener('click', function(e) {
    var btn = e.target && e.target.closest ? e.target.closest('.book-set-cover-btn') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    closeOpenDropdowns();
    openModal(
      btn.getAttribute('data-book-id'),
      btn.getAttribute('data-book-title'),
      btn.getAttribute('data-cover-url')
    );
  });
})();
