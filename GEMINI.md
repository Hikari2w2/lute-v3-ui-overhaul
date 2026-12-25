# GEMINI.md — Reglas fijas del proyecto (`lute-v3-experimental`)

## 1. Entorno y límites estrictos
- **Repositorio activo:** `/home/axm/lute-v3-experimental` · Rama: `feat/media-sync-prototype` · Servidor local: `http://localhost:5003`.
- **No tocar jamás:**
  - `/home/axm/Downloads/lute` (instancia de producción en puerto 5001).
  - Esquemas de bases de datos (`lute.db` y `media_sync.db`) ni archivos `.db`.
  - `lute/templates/ai/lookup.html` (su arreglo de scroll y estructura base son intocables; cualquier estilo o layout de la cabecera IA se aplica externamente desde `Mantine_Dark.css` e `index.html`).
- **Aislamiento de libros normales:** Ningún estilo ni script de Media Sync debe fugarse hacia libros normales de texto en escritorio (`> 980px`).
- **Verificación:** No abrir el navegador ni ejecutar pruebas automáticas tras editar; el usuario prueba manualmente en PC y Android (Redmi 10C) recargando con caché limpia. Indicar siempre si un cambio en Python requiere reiniciar Flask en el puerto 5003.
- **Bitácora histórica:** Prohibido leer `docs/ARCHIVE_CHANGELOG.md` por defecto; consúltalo únicamente si el usuario pide investigar una regresión histórica.

## 2. Invariantes técnicas obligatorias (no romper)
1. **Cero reparenting de iframes:** Nunca mover `#wordframeid`, `#dictframes` ni `#media-sync-dock` de contenedor padre al alternar Pantalla Completa o popups (evita recargar `YT.Player` y los iframes).
2. **Nunca modificar `pointer-events` en `<iframe>`:** En Chromium/Android mutar `pointer-events` en `#wordframeid` o `#dictframes` deja el scroll congelado tras gestos táctiles. Usar overlays escudo externos (`.media-fs-drag-shield`, `.lute-open-tap-shield`) y gating visual solo por `opacity`.
3. **Rendimiento GPU en móvil Android (`<= 980px` / `pointer: coarse`):**
   - Mantener `backdrop-filter: none` **sobre/junto al `<iframe>` de YouTube** (`#reading-header`, `.media-center-play-btn`, `.media-seek-feedback`, `.media-fs-subtitle-box`, `#media-mob-video-settings-btn`) y en **cualquier panel cerrado/inactivo** (`#reading_menu:not(.open-menu)`, `#media-settings-popover:not(.is-open)`).
   - Se permite *frosted glass* controlado (`blur(18px) saturate(140%–145%)`) únicamente en **superficies flotantes activas fuera del iframe** (`#media-mobile-dock`, `#media-fs-lookup-shell`, `#media-settings-popover.is-open`, `#media-mob-edit-close`). En `#reading_menu` móvil (`<= 980px`), usar hoja fija expandida (`min(88dvh, calc(100dvh - 44px))`, sin estado `half`, sin arrastre ni píldora superior) con `backdrop-filter` solo cuando está abierto (y `backdrop-filter: none` en `.media-mobile-dock` mientras `body.reading-menu-open` esté activo).
   - **Convención global `html.lute-no-blur` (`localStorage: lute_mobile_blur`, aplicado en `<head>` de `base.html`):** toda nueva superficie flotante móvil (menús, popovers, modales, docks, tooltips o tarjetas) debe definir su regla bajo `@media screen and (max-width: 980px)` para `html.lute-no-blur` con `backdrop-filter: none !important`, fondo **100 % opaco (alpha 1, cero transparencias)** y borde `1px solid` nítido en Modo Oscuro y Modo Claro (manteniendo los velos de fondo intactos).
   - Controles inactivos sobre el video (`.media-center-play-btn` oculto, `.media-seek-feedback:not(.is-visible)`) deben quedar en `display: none`.
   - Mantener padding/borde constantes en `p[data-media-decorated="1"]` (cero reflow al activar `.media-cue-active`).
4. **Defensa anti-tap-through en 3 capas (móvil):**
   - Vaciar `#wordframeid` a `/read/empty` al cerrar (`closeFsLookup` / `_hide_term_edit_form`).
   - Suprimir click sintético en `touchend` (`{ passive: false }`) sobre `#media-fs-subtitle-box`.
   - Escudo temporal `#lute-open-tap-shield` (~350 ms) al abrir el popup en móvil/táctil (sin tocar `pointer-events` de iframes).
5. **Controles exclusivos de escritorio:** Ocultar siempre en móvil con `.media-desktop-only` / `.media-menu-desktop-only` (cubre `max-width: 980px` y `(hover: none) and (pointer: coarse)`).
6. **Arrastre táctil continuo (cero mutación DOM en `pointermove`):** Todo reordenamiento táctil por pulsación larga debe operar 100 % con `transform` escuchando en `window` y enlazar el arrastre en el mismo `pointerId` del hold (aplicando el cambio real al DOM solo en `pointerup`, evitando romper `setPointerCapture` en Chromium Android).
7. **Cierre obligatorio de conexiones SQLite sidecar:** Nunca confiar en `with sqlite3.connect(...) as conn:` para cerrar el descriptor de archivo (en Python solo hace commit/rollback). Usar siempre un helper `@contextlib.contextmanager` (`_connect_db`) con `try: with conn: yield conn; finally: conn.close()` para prevenir `OSError: [Errno 24] Too many open files` en Waitress.
8. **Navegación nativa Atrás de Android (`window.LuteMobileBackNav`):** Pila por profundidad basada en gestos reales (`SESSION_ID` + `luteBackDepth` en `history.state`, rewind diferido `80ms` acotado a `actualDepth > 0 && delta > 0`, cero `history.pushState` dentro de `popstate`, y `clearForNavigation()` para enlaces reales `<a href>`). Usar `LuteMobileBackNav.push`/`popManual` en cualquier capa/modal/subvista móvil del lector para evitar saltos accidentales a Home y la *History Manipulation Intervention* de Chrome/Brave.

## 3. Guía de diseño vigente (Claro y Oscuro)
- **Estética base:** Frosted glass sobrio de alto contraste en ambos temas (`html[data-color-scheme="dark" | "light"]`), bordes finos de `1px`, tipografía `Poppins`, cero adornos innecesarios.
- **Píldoras segmentadas unificadas:** Botones unidos con `gap: 0; margin-left: -1px`, esquinas exteriores `6px` (`6px 0 0 6px` / `0 6px 6px 0`), interiores `0`, y `z-index: 2` en estado activo/hover:
  - Estados `[1|2|3|4|5]`, `[✓|⊘]`, acciones `[🗑|💾]` (mismo tamaño cuadrado que `[✓|⊘]`).
  - Cabecera Diccionario IA: `.ai-badges` unificadas + `[✦|↻|⚙]` a la misma altura (`28px` PC / `30px` móvil).
- **Cabecera del Diccionario IA (PC y móvil):** Flujo inteligente en 1 línea si cabe todo, o 2 líneas (`.ai-header-stacked`: línea 1 solo término + audio; línea 2 `.ai-badges` izquierda + `[✦|↻|⚙]` derecha), gestionado por `wireAiHeader` en `index.html`.
- **Term Form en móvil (`data-fs-mobile="1"`):**
  - 4 campos (`#text`, `Parents` Tagify, `#romanization`, `#translation`) fusionados en un único bloque rectangular (`border-radius: 8px` solo en extremos, divisores horizontales `1px`).
  - Dos variantes: `data-fs-layout="compact"` (Fullscreen móvil, con tirador táctil persistente en `#translation`) y `data-fs-layout="vertical"` (tarjeta flotante glossy global).
  - Pestañas `#dicttabs`: diccionarios externos a la izquierda; píldora `[Sentences | (Split) | IA | Imágenes]` a la derecha.
- **Term Form en PC (`html:not([data-fs-mobile="1"])`):** 3 niveles adaptativos según ancho del iframe `#wordframeid`:
  - Estrecho (`<= 299px`), Medio (`300px–440px`), Ancho (`>= 441px`).
- **Reproductor de video:** Barra inferior siempre oscura monocromática (`#media-overlay-bar`), iconos curvos `↺`/`↻` (sin texto `-5s`/`+5s`), popover `#media-settings-popover` de 2 vistas (`Main` y `‹ Subtitles`), Modo Podcast High-Contrast (arriba/abajo) y doble clic / tecla `F` para Pantalla Completa en PC.
- **Estándar de iconografía y docks flotantes (referencia para todo el rediseño del libro):**
  - Iconos SVG monocromáticos limpios (`stroke-width: 2`, trazos uniformes, sin etiquetas de texto sobrantes); acción principal circular de alto contraste (blanco sobre oscuro / oscuro sobre claro) y áreas táctiles `>= 38–46px` en móvil.
  - Docks y barras flotantes **centrados y ajustados exactamente al contenido** (`width: fit-content`, `border-radius: 20px`, sin padding lateral muerto), expandiéndose orgánicamente si se añaden controles; controles de salida de modos secundarios (`✕`) flotando fuera de la fila principal.
  - Adaptación obligatoria a **Modo Oscuro y Modo Claro** (incluyendo `.media-podcast-bar` en PC y `#media-mobile-dock` en móvil).
- **Estándar oficial de movimiento ("Snappy Spring"):**
  - Tokens obligatorios en `:root`:
    - `--lute-motion-enter: 215ms`
    - `--lute-motion-exit: 145ms`
    - `--lute-motion-tap: 210ms`
    - `--lute-ease-spring: cubic-bezier(0.32, 1.30, 0.56, 1)`
    - `--lute-ease-tap: cubic-bezier(0.34, 1.38, 0.64, 1)`
    - `--lute-ease-exit: cubic-bezier(0.4, 0, 1, 1)`
  - **Popovers y menús emergentes:** entrada con **pop geométrico limpio** (`scale` + micro-desplazamiento desde el origen de disparo, `@keyframes media-pop-snap-down` / `media-pop-snap-up`) y cierre seco inmediato — **sin efecto fade de opacidad**.
  - **Botones y acciones táctiles:** `:active { transform: scale(0.92); }`, pulso rápido `.is-popping` (`220ms`, `1 -> 1.09 -> 1`) y giros elásticos breves (`240ms`).
  - Solo propiedades GPU (`transform`) y soporte obligatorio a `@media (prefers-reduced-motion: reduce)`.
## 4. Flujo automático de Git (gestionado por el agente)
- **Rama base estable:** `feat/media-sync-prototype`.
- **Antes de editar código en cualquier tarea nueva:** Verifica `git status`. Si el árbol está limpio y estamos en la rama base, crea y cambia automáticamente a una rama temporal descriptiva (ej. `feat/nombre-corto` o `fix/nombre-corto`) antes de modificar archivos.
- **Cierre cuando el usuario aprueba la prueba:** Haz commit claro, registra el detalle técnico de lo implementado en `docs/ARCHIVE_CHANGELOG.md`, y en `PROJECT_STATE.md` actualiza únicamente el mapa de archivos, claves `localStorage` o el foco activo (reemplazando estado viejo por nuevo, manteniendo `PROJECT_STATE.md` siempre por debajo de 120 líneas). Luego fusiona la rama temporal en `feat/media-sync-prototype` y elimina la rama temporal local.
- **Si el usuario pide descartar o revertir:** Descarta los cambios locales, regresa a `feat/media-sync-prototype` y borra la rama temporal.
- **Límites estrictos:** Nunca ejecutes `git push`, `git push --force`, ni borres tags o commits previos sin orden explícita del usuario. Nunca incluyas archivos `.db`, `.sqlite` ni credenciales en un commit.
