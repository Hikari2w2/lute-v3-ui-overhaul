# PROJECT_STATE.md — Mapa vivo del proyecto (`feat/media-sync-prototype`)

## 1. Mapa de módulos y archivos clave

| Archivo | Responsabilidad principal |
|---|---|
| `lute/static/js/media-sync.js` | Motor del reproductor unificado (YouTube + local), subtítulos/karaoke, Modo Podcast, Loop, Fullscreen, `forcePageJump` y dock móvil `#media-mobile-dock`. |
| `lute/templates/media/_video_player.html` | Markup de `#media-sync-dock`, `#media-overlay-bar`, `#media-podcast-bar`, `#media-mobile-dock` y popover `#media-settings-popover` (2 vistas). |
| `lute/templates/read/index.html` | Controladores globales de lectura: `#reading-header`, `LuteGlassPopup`, `LuteQuickTooltip` y hooks de `LuteReadingSheet`. |
| `lute/templates/read/term_form_base.html` | Pre-pintado síncrono (`<head>`) de tema, `data-fs-glass`, `data-fs-mobile` y `data-fs-layout` para eliminar parpadeo blanco. |
| `lute/themes/css/Mantine_Dark.css` | Hoja maestra del lector (Claro/Oscuro): reproductor, Fullscreen, Term Form, `#reading_menu`, `LuteQuickTooltip`, alivio GPU Android y `html.lute-no-blur`. |
| `lute/static/js/dict-tabs.js` | Pestañas de diccionario con claves estables (`ai` por defecto), persistencia en `localStorage` y supresión de `do_lookup()` sin término abierto. |
| `lute/static/js/lute.js` | Selección multi-palabra entre líneas de subtítulos, toque móvil (`_mobile_tap_lookup` / `LuteQuickTooltip`) y hooks de `.lute-frame-loading` en `_show_wordframe_url` / `_hide_term_edit_form`. |
| `lute/static/js/mobile-term-card.js` | Tarjeta de término móvil y vista expandida con carrusel híbrido de *senses* padre/hijo, imágenes por acepción, etiquetas heredadas, `dirtyFields` y sincronización espejo con Lute DB. |
| `lute/static/js/pc-term-card.js` + `lute/static/css/pc_reader_overhaul.css` | Inspector de términos PC unificado Split/Single (`> 980px`), `Card mode`, modo Solo Texto (`\`), Mini-Player unificado Solo Texto/Podcast, video `16:9`, overhaul PC del reproductor clásico (`audio_player.html` + `player.js` con auto-hide dock izquierdo), tooltip dual/hover, guardado manual, *senses* padre/hijo y atajos `Ctrl+S`/`?`/`A`/`\`. |
| `lute/static/js/reader-paged.js` | Motor de lectura paginada horizontal en escritorio (`> 980px`, texto y Media Sync): láminas con rieles, persistencia de posición por ancla, `getVisibleParagraphRange()`, suspensión en Fullscreen, acción de fin de página (`bounce`/`next`/`mark_next`), `End guard` y sincronización con `text-options.js`, barras flotantes y paneles. |
| `lute/templates/read/page_edit_form.html` + `lute/static/css/page_edit.css` + `lute/static/js/page-edit.js` | Editor dedicado de página (`edit_page`/`new_page`, Claro/Oscuro y `html.lute-no-blur`): edición focalizada `Section` / `Full page` desde Modo Paginado PC (`sessionStorage: lute_edit_page_ctx`), estadísticas en vivo, `Ctrl+S` y modal de cambios sin guardar. |
| `lute/ai/routes.py` + `lute/ai/service.py` | API y persistencia de Diccionario IA, *senses* combinados padre/hijo (`list`/`pref`/`create`/`regen`/`update`/`move`/`delete`/`restore`), imágenes por acepción, `term_sense_prefs` y cierre seguro SQLite (`_connect_db`). |
| `lute/templates/read/reading_menu.html` | Menú lateral PC (`> 980px`) y hoja fija expandida móvil (`<= 980px`, `LuteReadingSheet`, switch `Glass blur`, acceso `AI & Audio Settings`, grab-handle de cierre y 3 subvistas). |
| `lute/templates/media/import.html` + `media-import.js` + `lute/media/{routes,service,transcribe}.py` + `manifest.json` + `sw.js` | Importador multimedia (YouTube 2 pasos, `.srt`/`.vtt`, `% Known`, transcripción IA Gemini/Deepgram, Server Library, Upload y PWA `share_target`). |
| `lute/templates/base.html` + `lute/static/js/mobile-back-nav.js` + `lute/static/css/app_ui_overhaul.css` | Doble cortafuegos CSS (`is_reader_view`), `LuteMobileBackNav` global, navbar móvil flotante estilo LingQ (dock cápsula de 5 slots `Home`/`Search`/`+`/`Books`/`More`, barra `#lute-mob-search-bar` y hojas `Books`/`Create`/`More` con `Settings`) y UI móvil fuera del lector (`<= 768px`, `body.lute-app-ui`, Terms overhaul con `#term-new-sheet`, formularios, listados y `colvis`). |
| `lute/static/css/app_ui_desktop.css` | Shell global y rediseño de escritorio fuera del lector (`>= 769px`, `body.lute-app-ui`, Home/Archive, Terms, Settings y Stats). |
| `lute/book/routes.py` + `lute/templates/book/edit.html` | Guard de `Edit book` para libros con `get_book_media(bookid)` (oculta `Audio file` e ignora subidas en `POST`) y limpieza sidecar al borrar libro. |

## 2. Claves principales en `localStorage`

- **Reproductor:** `lute_media_speed`, `lute_media_skip_sec`, `lute_media_skip_mode` (`'sentence' | 'seconds'`), `lute_media_mob_dock_order`, `lute_media_overlay_hide_ms`, `lute_media_autopause`, `lute_media_podcast_mode`, `lute_media_cc_enabled`, `lute_media_autoscroll`, `lute_media_autoscroll_pause_ms`, `lute_media_panel_mode`, `lute_media_ts_mode`, `lute_media_flow_mode`, `lute_media_highlight_mode`, `lute_media_word_hl_style`, `lute_media_word_hl_color`, `lute_media_progress_<bookId>`.
- **Fullscreen y popups:** `lute_media_fs_sub_size`, `lute_media_fs_sub_pos`, `lute_media_fs_hide_colors`, `lute_media_fs_page_mode`, `lute_media_fs_lookup_rect` (PC), `lute_media_fs_lookup_mobile_w` (móvil), `lute_mobile_fs_translation_h` (alto `#translation` compacto).
- **PC Tooltip, Diccionario y Rendimiento:** `lute_media_hover_autopause`, `lute_quick_tooltip_scale`, `lute_active_dict_tab`, `lute_pc_dict_layout_compact`, `lute_pc_dict_layout_tall`, `lute_pc_terms_layout`, `lute_pc_panel_style`, `lute_pc_panels_hidden`, `lute_pc_panels_hidden_video`, `lute_pc_mini_pos`, `lute_pc_audio_autohide`, `lute_pc_read_mode`, `lute_pc_read_mode_video`, `lute_pc_paged_end_action`, `lute_pc_paged_end_btn`, `lute_pc_paged_end_guard`, `lute_pc_paged_pos`, `lute_pc_rm_tab`, `lute_pc_cols_text`, `lute_pc_cols_media`, `lute_pc_text_align`, `lute_mobile_text_align`, `lute_mob_reader_profiles` (`text` | `audio_sync` | `video`), `lute_pc_tooltip_mode`, `lute_pc_dual_sync`, `lute_pc_tooltip_statuses`, `lute_media_video_height_169`, `lute_mobile_blur` (`"1"` por defecto / `"0"` aplica `html.lute-no-blur`), `lute_reader_window_font`, `lute_reader_window_pad_x`, `lute_mobile_topbar_mode` (`compact` | `overlay` | `collapsible`), `lute_mobile_video_width` (`55–100`), `lute_media_sub_spoiler`.

## 3. Trampas técnicas activas (no obvias)

- `#read_pane_right` debe seguir visible (`z-index: 10050`, `display: flex !important`) en PC Fullscreen (`body.media-dock-right`) porque `#media-sync-dock` vive dentro de `#media-right-slot`.
- `.media-settings-popover` necesita `pointer-events: auto !important` explícito en PC Fullscreen para no heredar `pointer-events: none` de `#read_pane_right`.
- `mountPlayer()` debe limpiar `.focus-mode-active` cuando `videoPos === 'right'` para que Focus mode no oculte el reproductor en PC.
- `p[data-media-decorated="1"]` no debe pisar `padding-left` con shorthand; el modo `Col` reserva `58px` (PC) / `54px` (móvil) para timestamps.
- El modo Flow y la selección multi-palabra dependen de `::after { content: " "; }` en el último `span.textitem` de cada `<p>` y de insertar `" "` al cambiar `data-paragraph-id` en `lute.js`.
- `#reading_menu` requiere `height: 100dvh; overflow-y: auto; flex-shrink: 0` en hijos y `display: flex !important` en `.media-menu-section` visible (para vencer el `display: block` inline de `media-sync.js`).
- `#datatables_config_items` y sus ancestros móviles deben evitar `transform`/`filter`/`backdrop-filter` para no atrapar el `position: fixed` de `.dt-button-collection`.
- Las tarjetas móviles de Books y Bookmarks dependen de clases semánticas `.col-book-*` y `.col-bm-*` (nunca `td:nth-child(N)`) para resistir cambios de `colvis`.
- En Home/Archive de PC, `#home-pc-toolbar-meta` abierto usa `z-index: 2002` y `.dt-button-collection` `2003`, con `div.dt-button-background` transparente.
- `dict-tabs.js` persiste la pestaña activa (`ai` por defecto) y suprime el `do_lookup()` inicial sin término abierto para evitar el recuadro blanco roto.
- `#lute-quick-tooltip` en PC mantiene gap de `6px`, `hideHoverTimer` (`220ms`) y guarda `isPointerInside()` en `renderFsSubtitle()` para poder hacer scroll sin cerrarse.
- En `audio_player.html`, cualquier botón exclusivo de PC debe usar `.audio-pc-btn` + `.media-desktop-only` (nunca `.audio-button`, porque `Mantine_Dark.css` móvil fuerza `display: inline-flex !important` sobre `#audio-player-container .audio-button`); los popovers/tooltips frosted glass del reproductor clásico deben portalease a `document.body` para no caer dentro del *Backdrop Root* del contenedor padre.
- En el deslizamiento GPU FLIP de los mini-players PC (`#media-podcast-bar.pc-mp-unified`, `#pc-mini-player`, `#audio-player-container`), usar `offsetHeight` (nunca `getBoundingClientRect().height`) para `--pc-pod-bar-h`/`--pc-classic-audio-h`, evitar `animation:` CSS en `:not(.is-pc-flipping)` (se re-dispara al terminar WAAPI), acotar `transition` a `:not(.is-pc-flipping)` y mantener los `transform` base sin `!important`.

## 4. Foco activo y próximas fases

- **En curso / Siguiente fase inmediata:**
  1. **Hotkeys PC (atajos de teclado):** integrar controles del reproductor y navegación por frase en el panel nativo de Hotkeys de Lute + fix de foco robado por el `<iframe>` de YouTube.
- **Backlog posterior (ver Google Keep):** Traducción paralela tipo spoiler (`book_cues_secondary`), Minado multimedia a AnkiConnect (`{media_audio}`, `{media_snapshot}`), Podcasts (YouTube Playlists + RSS) y `/discover`.
- **UI Escritorio (`> 768px`, Fases 1–6):** Completado — hito `v-pc-ui-overhaul-complete`.
