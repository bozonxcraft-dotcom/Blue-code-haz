# Blue Codet — Memoria del proyecto

- **Tipo:** PWA instalable (celular y computador)
- **Modo de alcance:** Personal / OFFLINE sin API ni CDN (excepción opcional: **Bolsa de Valores** admite consulta pública en línea a `stooq.com` con respaldo en caché local, CSV manual y datos integrados)
- **Versión actual:** `0.6.3` (Suite completa: 10 herramientas + currículos adaptativos + Bolsa híbrida + formateador `O(n)`)
- **Idioma:** Español

## Objetivo
Herramientas locales, rápidas, limpias y relajantes en tono azul (modo claro y oscuro) que funcionan sin internet y guardan datos en el dispositivo.

## Módulos completos
- `inicio` — Cuadrícula simétrica de **10 botones grandes** (3×3 + tarjeta destacada para **Bolsa de Valores** en escritorio) con efecto **Parallax** puro CSS, sección **Cómo usar Blue Codet** (11 tarjetas con iconos SVG propios), respaldo local JSON, barra superior de nivel adaptativo y **Barra de comodidad** (Oscuro/Claro, Sonido suave, Música ambiental offline y Tamaño de letra `85%–150%`).
- `convertidor` — Fase 1: HTML, CSS y JS (unir, separar, HTML↔JS, CSS↔inline) con carga diferida y vista previa en `iframe` aislado (`sandbox="allow-scripts"`).
- `qr` — Fase 1: Generador de QR con descarga PNG e historial local.
- `formateador` — Fase 1 (optimizado): Formateador lineal `O(n)` para HTML, CSS, JS y JSON (limpio y minificado respetando cadenas y comentarios), `useDeferredValue`, subida local (hasta 2 MB), tiempo en `ms` y explicación sin API.
- `doctor` — Fase 2 (+ `0.6.2`/`0.6.3`): Doctor de Seguridad local con semáforo Verde/Amarillo/Rojo, **8 categorías** (incluye **Plugin IA y control**, **Detector de API** y alertas de **Malware oculto**), soporte para archivos sueltos, **`.zip` completos**, bloqueo de ejecutables, **5 sombreros ejecutables** (`Blanco`, `Gris`, `Rojo`, `Azul` y `Negro` defensivo sobre el archivo cargado), panel de 20 reglas (`SecurityPluginGuide`) e historial comparativo.
- `legal` — Fase 3 (ampliado): Doctor Legal multipaís (**Colombia Ley 1581**, EE. UU., Venezuela, Reino Unido, UE Web/Juegos y China) + **tratados internacionales** filtrables (*Ciberseguridad*, *Datos y Web*, *Juegos*), checklist y semáforo legal.
- `aprende` — Fase 3.5 (ampliado): 5 métodos sin afán con **currículos diferenciados reales** (`curriculum.ts`: Básico 1 paso, Normal 2–3 pasos, Avanzado 4+ pasos sin pistas), filtro por nivel actual y barra de progreso para subir automáticamente.
- `navaja` + `adaptativo` — Fase 4: Niveles Adaptativos con **Cadenas de Markov** que actualizan `nivelContenido` y `nivelVista` (`Básico` / `Normal` / `Avanzado`, automático o manual) + Navaja Completa (Traductor HTML↔Texto, Lector de QR offline con `jsqr`, 3 plantillas listas y Notas rápidas).
- `contencion` — Fase 5: Contención / Ayuda con Caja de contexto para otras IA, checklists tipo Cloudflare/Netlify, copia JSON inmediata, generador de mensaje de ayuda y **Modo Tranquilo** de 2 botones.
- `archivos` — Fase 6: **Mis Archivos y Rendimiento** offline. Explorador tipo ZArchiver (carpeta, archivos múltiples y `.zip` con `fflate` diferido, visor JSX sin `innerHTML`, bloqueo de ejecutables, envíos al Doctor y al Formateador) + panel **Rendimiento** con gráfica SVG intercambiable (Circular/Barra) y **Salud de esta página** (`webVitals.ts`).
- `bolsa` — **Bolsa de Valores híbrida** (`/bolsa/index.html`, `/bolsa/sw.js`, `/bolsa/manifest.json`): Canvas puro sin librerías externas, 4 fuentes en orden (*En línea Stooq 6s* → *Caché `localStorage`/IndexedDB* → *CSV manual OHLCV* → *6 empresas integradas*), estadísticas, Markov, Monte Carlo, bootstrap, estado de resultados, proyecciones y simulador de aportes.
- `pwa` — Manifest, iconos PNG (192, 512, maskable, apple-touch-icon), service worker precaché (excluye `/bolsa/` del fallback SPA) y botón de instalación.

## Mapa compacto de archivos
- `src/lib/storage.ts` — `localStorage` y respaldo JSON retrocompatible (incluye validación de los 6 países legales).
- `src/lib/codeFormatter.ts` — motor lineal `O(n)` de formateo/minificación HTML, CSS, JS y JSON con medición `elapsedMs`.
- `src/lib/myFiles.ts`, `src/lib/syntaxHighlight.tsx`, `src/lib/performanceMetrics.ts`, `src/components/MyFilesView.tsx`, `src/components/PerformancePanel.tsx` — explorador local/`.zip`, filtro de ejecutables, resaltado JSX sin `innerHTML` y métricas/gráficas SVG reales.
- `src/lib/comfort.ts` — preferencias de comodidad y motor de sonido/música ambiental 100% offline (Web Audio API).
- `src/lib/securityDoctor.ts`, `src/lib/securityRoles.ts`, `src/lib/legalDoctor.ts`, `src/lib/learning.ts`, `src/lib/curriculum.ts`, `src/lib/adaptive.ts`, `src/lib/toolbox.ts`, `src/lib/containment.ts` — motores 100% locales sin API.
- `src/components/ErrorBoundary.tsx`, `src/lib/webVitals.ts`, `src/components/SiteHealthSection.tsx`, `src/components/SecurityPluginGuide.tsx`, `src/components/SecurityRolesPanel.tsx`, `src/components/HowToUseSection.tsx`, `src/components/BolsaView.tsx` — resiliencia, Web Vitals, 20 reglas, sombreros ejecutables, guía de 11 tarjetas y vista embebida de Bolsa.
- `public/bolsa/` — app autónoma híbrida de Bolsa de Valores (`index.html`, `sw.js`, `manifest.json`, `icon.svg`).
- `public/_headers`, `netlify.toml`, `public/health.json`, `public/robots.txt`, `scripts/check-budget.mjs`, `scripts/test-security-doctor.ts`, `.github/workflows/ci.yml`, `delivery-checklist.yml`, `docs/OPERACION.md`, `docs/adr/001-arquitectura-offline-pwa.md` — cabeceras reforzadas (incluido override `SAMEORIGIN` y CSP propia para `/bolsa/*`), política de caché §6.5, pruebas unitarias y presupuesto automático.

## Decisiones vigentes
- Cero llamadas externas en la suite principal; Bolsa solo intenta `https://stooq.com` cuando hay internet y se solicita/actualiza.
- Sin guías `.md` dentro de `public/` ni de `dist/`: todas las referencias viven en `docs/`.
- Sin regaños ni rachas punitivas; en momentos de bloqueo el Modo Tranquilo reduce la pantalla a **Guardar todo** y **Arreglar lo urgente**.

## Notas técnicas
- **Bundle < 200 KB:** las vistas secundarias cargan con `React.lazy()` + `<Suspense>`. `index-*.js` se mantiene en **~106 KB gzip** en producción (`NODE_ENV=production`) y el precache estático bajo el límite de `1536 KB`.
- **DOMPurify eliminado:** `ConverterView` muestra el resultado como texto en `<textarea readOnly>` y su vista previa opcional usa un `<iframe>` aislado sin `allow-same-origin`.
- **Auditoría npm:** 0 vulnerabilidades altas/críticas; 4 moderadas solo en herramientas de build (`workbox-build` → `glob` / `minimatch` dentro de `vite-plugin-pwa`).
- **Canonical pendiente:** comentario `TODO` en `index.html` para agregar el dominio definitivo al publicar.
- **Diagnóstico visual de bundle:** `rollup-plugin-visualizer` genera `stats.html` en la raíz (fuera de `dist/`) con `open: false`.
