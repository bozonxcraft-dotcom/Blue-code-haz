# Registro de cambios — Blue Codet

## 0.6.3 — 2026-12-24
- **Rendimiento de archivos — nueva opción «Graficar» (Graficador 3D, carga diferida):**
  - Motor Canvas 2D puro (`src/lib/graficador3d.ts`) sin librerías externas ni APIs: geometría empaquetada en `Float32Array`, precalculo de seno/coseno por cuadro y dibujo por lotes de profundidad (`<= 4 stroke()` por frame).
  - Conserva los 6 modelos integrados (**Hiperauto**, **Deportivo cuña**, **Auto de carreras**, **Cubo**, **Pirámide**, **Esfera**), filtro/resaltado por partes (`Todo`, `Ruedas`, `Carrocería`, `Cabina`, `Alerón`), zoom (`0.5×–2.5×`) y lectura local de archivos `.obj` (incluyendo acceso directo a los `.obj` abiertos en Mis Archivos).
  - Mejoras pro: `ResizeObserver`, `devicePixelRatio <= 2`, `requestAnimationFrame`, arrastre táctil y pellizco (*pinch-to-zoom*), rueda del ratón, control por teclado/TV (`←↑↓→`, `+`/`-`, `R`), **Auto-girar**, **Restablecer**, **Guardar PNG** y tema claro/oscuro automático.
- **Navaja Completa — nuevo apartado «Controladores» v2 / Pro (carga diferida):**
  - **ControladoresPro:** selector de **13 sistemas operativos** con versiones (Windows, Ubuntu, Mint, Debian, Fedora, Arch, macOS, ChromeOS, Android, iOS/iPadOS, Android TV/Google TV, Tizen, webOS), **grafo SVG interactivo de 5 pasos** accesible con teclado/control remoto, generador seguro de **`driver.py`** (`python3-evdev` + `UInput`) con validación estricta `vid:pid` y `KEY_*`, probador **WebHID** con cierre limpio y aviso de transparencia actualizado, manteniendo intacto todo `DriversPanel` debajo.
  - 3 pestañas accesibles con foco visible y flechas para control remoto de TV: **Identificar** (`lsusb` + base `usb.ids` indexada `O(n)`→`O(1)` con descarga opcional, carga manual y respaldo `IndexedDB`), **Reparar teclado (Linux)** (diagnóstico solo lectura, distribución X11/Wayland, F1–F12 `hid_apple`, Bloq Mayús → Ctrl, Alt ↔ Super y plantilla opcional `keyd`, todos con explicación y *Cómo deshacerlo* y validación estricta `VID:PID`) y **Otros dispositivos** (guías 100% offline para Windows, Android, iPad/iPhone y Smart TV).
  - CSP `connect-src` ampliada únicamente con `https://raw.githubusercontent.com` en `public/_headers` y `netlify.toml` para la descarga opcional de `usb.ids`.
- **Diagnóstico y cierre de cabeceras / higiene / documentación:**
  - **Cabeceras de `/bolsa/*`:** añadido override `! X-Frame-Options` + `X-Frame-Options: SAMEORIGIN`, `! Content-Security-Policy` propia y reglas de caché para `/bolsa/index.html`, `/bolsa/sw.js` y `/bolsa/manifest.json` en `public/_headers` y sincronizado todo en `netlify.toml`. Añadido `/^\/bolsa\//` a `navigateFallbackDenylist` en `vite.config.ts`.
  - **Higiene de `dist/`:** movidos los últimos 2 archivos `.md` de `public/assets/aistudio/` a `docs/` para que no queden públicos al desplegar.
  - **Tarjetas y documentación sincronizadas:** actualizadas `HomeView.tsx`, `HowToUseSection.tsx` (tarjeta #11 para Bolsa con icono SVG propio y cuadrícula simétrica), `PROJECT.md`, `README.md` y `delivery-checklist.yml`.
- **Formateador de código lineal `O(n)` sin API:** buffers por partes, caché de sangría, lectura por código de carácter, minificación CSS segura con comillas, `useDeferredValue`, subida local (2 MB), tiempo en `ms` y explicación desplegable.
- **Bolsa de Valores híbrida (`/bolsa/`):** 4 fuentes en orden (*Stooq opcional 6 s* → *Caché `localStorage`/IndexedDB* → *CSV manual OHLCV* → *6 empresas integradas*), Canvas puro sin librerías externas, `sw.js` y `manifest.json` propios.
- **Doctor Legal multipaís + tratados internacionales:** conserva Colombia (Ley 1581) y añade EE. UU., Venezuela, Reino Unido, UE (Web/Juegos), China y tratados filtrables.
- **Sombreros ejecutables y currículos adaptativos reales:** clic directo en los 5 sombreros (Blanco, Gris, Rojo, Azul y Negro defensivo) sobre el archivo cargado; currículos `Básico` / `Normal` / `Avanzado` conectados a `nivelContenido` y `nivelVista` vía Cadenas de Markov.
- **Doctor de Seguridad — Detector de API + Escáner de malware oculto + soporte `.zip`:**
  - **7ª categoría (`Detector de API`):** Blue Codet sigue 100% offline sin llamar a ninguna API; ahora identifica `fetch`, `axios`, `XMLHttpRequest`, `EventSource`, `sendBeacon`, `WebSocket`, rutas `/api/`/`/graphql/`, SDKs externos y webhooks (Discord, Telegram, Slack) y muestra un resumen estructurado (**Externa / Local**, archivo y línea).
  - **8ª categoría (`Malware oculto`):** detecta `eval(atob)`, `String.fromCharCode` largo, bloques `\x..` hexadecimales, caracteres invisibles *Trojan Source* (`\u202E` etc.), ejecución de comandos/droppers (`child_process`, `curl | sh`, `powershell -enc`), mineros (`coinhive`, etc.), robo de teclas/cookies e `iframe` invisible.
  - **Subir archivo mejorado:** ahora revisa archivos sueltos (HTML, CSS, JS, TS, Python, PHP, SQL, YAML, `.env`, etc.), **paquetes `.zip` completos** (sin descomprimir afuera, reutilizando `fflate` diferido) y bloquea ejecutables (`.exe`, `.apk`, `.bat`, `.ps1`, `.vbs`, etc.) con alerta **Rojo · Grave** (*"No se ejecuta por seguridad"*).
  - **Botón `Ejemplo API/Malware`** y filtros rápidos **APIs** / **Malware** en el reporte.

## 0.6.2 — 2026-12-23
- **Integración del Plugin de Seguridad + Calidad/Entrega (20 reglas) en Doctor de Seguridad:**
  - Copia de referencia guardada en `docs/INSTRUCCIONES_AI_STUDIO_seguridad_plugin.md` (fuera de `dist/`).
  - **6ª categoría automática en `src/lib/securityDoctor.ts` (`Plugin IA y control`):** detecta verificaciones críticas en cliente (Regla 1), bloqueo por IP en vez de auditoría (Regla 2), CAPTCHA débil o en navegador (Regla 3), rutas de login/CAPTCHA sin rate limit doble IP+correo (Regla 4), rutas de modificación por IA sin puerta humana HITL (Regla 5), patrones *fail-open* (Regla 6) y ofuscación junto a código de servidor (Reglas 7–8).
  - **Nuevo panel `SecurityPluginGuide` dentro del Doctor:** muestra las 20 reglas en 3 pestañas (*Seguridad 1–8*, *Pruebas 9–15*, *Entrega 16–20*), incluye nota honesta sobre los límites reales de Blue Codet (Regla 8) y botón **Copiar orden rápida para IA**.
  - **Botón `Ejemplo IA/HITL` en el Doctor:** permite probar con un clic las 7 nuevas detecciones.
  - **Tarjetas 3D CSS puro en Aprende:** aplicadas a *Mapa de Progreso* y *Reto Diario*, respetando `prefers-reduced-motion: reduce`.

## 0.6.1 — 2026-12-22
- **Sistemas de Infraestructura, Seguridad y Rendimiento (Guía v7.5):**
  - **Seguridad reforzada (`public/_headers` y `netlify.toml`):** añadidos `Strict-Transport-Security` (HSTS), `Cross-Origin-Opener-Policy: same-origin` (COOP), `Cross-Origin-Resource-Policy: same-origin` (CORP), `X-DNS-Prefetch-Control: off`, `object-src 'none'` en CSP y `Permissions-Policy` ampliada (`payment`, `usb`, `interest-cohort`).
  - **Política de caché (§6.5):** `public, max-age=31536000, immutable` para `/assets/*`, `no-cache` para `/` e `/index.html`, `no-store` para `/health.json`, `no-cache, no-store, must-revalidate` para `/sw.js` y `stale-while-revalidate` para iconos/JS raíz sin hash.
  - **Infraestructura y operación (§13 / §16.3):** endpoint estático `public/health.json` (excluido del fallback SPA en Workbox), `public/robots.txt`, `docs/OPERACION.md` (despliegue, rollback, smoke test, respaldos y checklist mensual), `docs/adr/001-arquitectura-offline-pwa.md` y `delivery-checklist.yml`.
  - **Automatización y presupuesto (DOD6 / DOD15 / SEC17 / ING1):** nuevo script `scripts/check-budget.mjs` (`npm run check:budget`) que valida JS inicial gzip ≤ 200 KB, archivos PWA requeridos, ausencia de marcadores `[[...]]` e higiene de `dist/`, conectado en `.github/workflows/ci.yml` y `netlify.toml`.
  - **Resiliencia en UI (SEC14):** nuevo `ErrorBoundary` sin detalles internos ni trazas con botones **Guardar copia JSON** y **Recargar Blue Codet**.
  - **Rendimiento real (PERF1–PERF3):** nuevo módulo `src/lib/webVitals.ts` (0 dependencias, `PerformanceObserver` nativo) y sección **Salud de esta página (Guía v7.5)** dentro de **Mis Archivos → Rendimiento** (carga diferida, 0 KB añadidos al bundle inicial) mostrando LCP, INP, CLS, TTFB, FCP, perfil offline, HTTPS, Service Worker y persistencia.
  - **Compilación moderna:** `build.target: 'es2022'` y `build.modulePreload.polyfill: false` en `vite.config.ts`.
  - **`.gitignore`:** excluidos `stats.html` y `dev-dist/`.

## 0.6.0 — 2026-12-22
- **Fase 6 — Mis Archivos y Rendimiento (100% offline, sin subir nada):**
  - Nueva pantalla **Mis Archivos y Rendimiento** como noveno botón en **Inicio** (cuadrícula simétrica 3×3), en la barra superior (`Archivos`) y en el menú móvil. Carga diferida con `React.lazy()`.
  - **Parte 1 — Explorador tipo ZArchiver:**
    - **Abrir carpeta** con File System Access API (`showDirectoryPicker`) y respaldo automático (`webkitdirectory`), archivos múltiples y paquetes `.zip` con `fflate` (carga diferida, sin descomprimir afuera, límites anti-bomba zip).
    - Lista lateral con buscador que muestra **nombre, tipo, peso y fecha**, omitiendo carpetas pesadas (`node_modules`, `.git`).
    - **Visor con colores de código (JSX puro, sin `innerHTML`):** `.html`, `.css`, `.js`, `.txt`, `.json`, `.py` y `.md` con números de línea, tema claro/oscuro y botón de copiar.
    - Botones directos **Enviar al Doctor de Seguridad** y **Enviar al Formateador** (sin copiar ni pegar).
    - **Protección contra ejecutables:** `.exe`, `.apk`, `.bat` (y otros ejecutables/guiones) nunca se leen ni se ejecutan; muestran solo nombre, peso, ubicación y el aviso *"No se ejecuta por seguridad"*.
  - **Parte 2 — Rendimiento con gráficas intercambiables (datos reales):**
    - Dashboard que calcula datos reales de los archivos abiertos: **peso total del proyecto**, **peso por tipo** (HTML, CSS, JS, imágenes, fuentes y otros), **tiempo de carga estimado** (4G / Wi-Fi / 3G), **espacio usado en `localStorage`** y **errores pendientes del Doctor**.
    - Gráfica SVG ligera (sin librerías externas) con botón para alternar entre **Circular (dona)** y **Barra**, guardando la preferencia del usuario en `localStorage`.
- **Mejoras visuales previas integradas (5.5):**
  - **Parallax en CSS puro** (3 capas suaves en Inicio, respetando `prefers-reduced-motion`).
  - **Efecto Pinned** en CSS puro en **Aprende** (panel *Mapa de Progreso* fijo en escritorio `>= 1024px`).

## 0.5.2 — 2026-12-22
- **Optimización de bundle (< 200 KB) y limpieza técnica:**
  - **Diagnóstico real con `rollup-plugin-visualizer` (`stats.html` en raíz, fuera de `dist/`):** el contenedor tenía `NODE_ENV=development` (incluyendo `react-dom` de desarrollo: ~178 kB gzip), dejando `index-*.js` en **239.67 kB gzip** (`226.76 kB` vía `npm run build` en dev, `158.47 kB` ya en `NODE_ENV=production`). Además, `dompurify` sumaba **18.3 kB gzip** sin usarse.
  - **Eliminado `dompurify` y `@types/dompurify`:** `ConverterView` solo muestra código como texto (`<textarea readOnly>`) y la vista previa opcional corre aislada en `<iframe sandbox="allow-scripts" />`. Se actualizó la nota informativa del modo *HTML a JS* para reflejarlo con exactitud.
  - **Carga diferida (`React.lazy` + `<Suspense>`):** las 9 vistas secundarias (`ConverterView`, `QrGeneratorView`, `FormatterView`, `SecurityDoctorView`, `LegalDoctorView`, `LearningView`, `ToolboxView`, `ContainmentView`, `CalmModeView`) ahora se dividen en chunks independientes que `sw.js` sigue precacheando para uso 100% offline.
  - **Resultado medido (`NODE_ENV=production`):** `index-*.js` bajó de **158.47 kB gzip** (y **236–239 kB** en dev) a **97.73 kB gzip** (**311.05 kB raw**), sin advertencias de chunks > 500 kB. Precache total de PWA bajó de **1171.89 KiB** a **886.68 KiB**.
  - **Resuelto peer dependency:** `esbuild` actualizado a `^0.28.0` (`0.28.2`), compatible con `vite@8.4.5`; `package-lock.json` regenerado sin `--legacy-peer-deps`.
  - **SEO limpio:** eliminado `<link rel="canonical" href="https://bluecodet.app/" />` placeholder de `index.html` y reemplazado por comentario `TODO` hasta confirmar dominio real.
  - **Barra de comodidad (incluida en esta versión):** botón **Comodidad** en cabecera con barra desplegable para Oscuro/Claro, Sonido suave, Música ambiental sin internet (Web Audio API) y Tamaño de letra (`85%–150%`).

## 0.5.1 — 2026-12-22
- **Parche de seguridad y limpieza para producción:**
  - Movidos los 10 archivos de guía de `public/assets/aistudio/` a `docs/` (fuera del build público) y excluidos `*.md` / `*.py` del precaché de `sw.js`.
  - Añadidos `public/_headers` y `public/_redirects` (sin extensión) para Cloudflare Pages y sincronizadas cabeceras de seguridad y CSP en `netlify.toml`.
  - **Ajustes CSP documentados:** se extrajo el script inicial de modo oscuro a `public/theme-init.js` para mantener `script-src 'self'` sin `'unsafe-inline'`, y se incluyó `blob:` en `img-src` (`img-src 'self' data: blob:`) para que el Lector de QR offline pueda leer imágenes subidas con `URL.createObjectURL`.
  - Eliminadas dependencias sin uso (`@google/genai`, `express`, `dotenv`, `@types/express`) y actualizado `package.json` a `0.5.1`.
  - Fuentes reducidas solo al subconjunto `latin` (`.woff2`), eliminando *cyrillic*, *greek* y *vietnamese* del precaché de la PWA.
  - Nuevo **menú rápido móvil** (`☰`) accesible por teclado (`Tab` / `Escape`) en pantallas `< 768px`.
  - **Aviso de cuota de guardado** en `storage.ts` y `App.tsx`: preventivo al 80% y alerta de `QuotaExceededError` con botón **Exportar**.
  - `src/lib/clipboard.ts`: helper compartido con `navigator.clipboard.writeText()` (HTTPS/localhost) y respaldo `execCommand`.
  - SEO y `manifest` actualizados a la suite completa con `public/og-image.png` (1200×630) y `canonical`.
  - Desactivado `devOptions.enabled` en `vite-plugin-pwa` para no dejar SW pegado en desarrollo.
  - Instalado `dompurify` (`@types/dompurify`), anotados todos los usos de `innerHTML` en `codeConverter.ts` y añadida nota visible en el Convertidor (`textContent / DOMPurify`).

## 0.5.0 — 2026-12-22
- **Fase 5 (final — Contención / Ayuda):**
  - Nuevo botón grande **Contención / Ayuda** en Inicio (par simétrico junto a Navaja Completa) y enlace `Ayuda` en la barra superior.
  - **Caja de contexto para otras IA:** genera un texto completo y listo para copiar (proyecto, fase, nivel, hosting, qué ya hiciste, qué falta, error y qué intentaste).
  - **Contención de errores tipo Cloudflare/Netlify:** selector *¿Qué se dañó?* (*Carpeta vacía*, *Error 404*, *No carga la página*, *No se instala la PWA*, *Otro*) con checklist de emergencia interactivo, botón **Guardar copia de seguridad ahora** (JSON) y **Generar mensaje de ayuda**.
  - **Modo Tranquilo:** pantalla enfocada con el mensaje *"Tranquilo, guarda, respira, no borres nada."* y solo dos botones grandes: **Guardar todo** y **Arreglar lo urgente**.
  - Persistido en `localStorage` e incluido en respaldo JSON retrocompatible.

## 0.4.0 — 2026-12-22
- **Fase 4 (Niveles Adaptativos + Navaja Completa):**
  - Motor adaptativo con **Cadenas de Markov** (matriz 3×3) que aprende de herramientas usadas, aciertos/errores, retos diarios y errores de seguridad corregidos (`Básico` / `Normal` / `Avanzado`, automático con opción manual).
  - **Navaja Completa** offline: Traductor HTML ↔ Texto, Lector de QR desde imagen (`jsqr` diferido y precacheado por `sw.js`), 3 plantillas listas (*Tienda como Don Baratillo*, *Portafolio personal*, *Página de negocio con NIT y Términos*) y Notas rápidas.

## 0.3.5 — 2026-12-22
- **Fase 3.5 (Aprende):** 5 métodos sin afán: Aprende Haciendo en 3 pasos (*Crear mi primer HTML*, *Crear mi primer QR*, *Arreglar mi primer error de seguridad*), Reto Diario con botón *Hacer reto de hoy*, Traductor de Difícil a Fácil inline (incluye *Cadenas de Markov*, *Ley 1581* y *Phishing*), Repetición con Paz (2 → 5 → 10 → 30 días) y Mapa de Progreso.

## 0.3.0 — 2026-12-22
- **Fase 3:** pantalla **Doctor Legal** para Colombia (Ley 1581, Términos, Cookies), checklist de 5 casillas, guía "Sí puedes / Evita" y semáforo legal.

## 0.2.0 — 2026-12-22
- **Fase 2:** pantalla **Doctor de Seguridad** con carga de archivo, semáforo Verde/Amarillo/Rojo, 5 categorías, guía de sombreros/equipos e historial comparativo.

## 0.1.0 — 2026-12-22
- **Fase 1 inicial:** Convertidor HTML/CSS/JS, Generador de QR PNG, Formateador limpio/liviano, PWA instalable y modo claro/oscuro azul.
