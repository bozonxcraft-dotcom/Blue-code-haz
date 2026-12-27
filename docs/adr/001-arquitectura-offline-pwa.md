# ADR 001 — Arquitectura PWA 100% OFFLINE sin backend ni CDN

- **Estado:** Aceptado
- **Fecha:** 2026-12-22
- **Versión:** 0.6.1

## Contexto
Blue Codet busca ofrecer herramientas de desarrollo, seguridad básica, orientación legal para Colombia, aprendizaje adaptativo, contención y análisis local de archivos en español, de forma gratuita, privada y sin depender de conexión a internet ni de cuentas externas.

## Decisión
- **Frontend estático compilado con Vite + React 19 + TypeScript + Tailwind CSS v4**, empaquetado como **PWA instalable** (`vite-plugin-pwa` / Workbox con precaché completo).
- **Perfil OFFLINE estricto:** cero llamadas a APIs externas, cero CDN, fuentes `latin` auto-alojadas (`@fontsource`), iconos SVG locales (`lucide-react`), gráficas SVG puras y librerías pesadas bajo demanda (`jsqr`, `fflate`, 10 vistas con `React.lazy()`).
- **Persistencia local:** `localStorage` con monitoreo de cuota (alerta preventiva al 80% y ante `QuotaExceededError`), solicitud de `navigator.storage.persist()` y respaldo/restauración manual en JSON retrocompatible.
- **Seguridad sin servidor:** cabeceras HTTP estrictas en `public/_headers` y `netlify.toml` (CSP sin `'unsafe-inline'` en `script-src`, HSTS, COOP, CORP, `object-src 'none'`, `Permissions-Policy`), `ErrorBoundary` sin exposición de trazas, y bloqueo estricto de archivos ejecutables en *Mis Archivos*.
- **Infraestructura y calidad:** endpoint estático `/health.json`, verificación automatizada de presupuesto (`scripts/check-budget.mjs`), flujo de CI (`.github/workflows/ci.yml`) y medición local de Core Web Vitals con `PerformanceObserver` nativo.

## Alternativas consideradas
1. **Backend con base de datos en la nube (Firebase / PostgreSQL):** descartado porque rompería la promesa OFFLINE, añadiría costos, cuentas y manejo de secretos/cookies innecesarios para este alcance personal.
2. **Librería externa de gráficas (Recharts / Chart.js):** descartada para mantener el JS inicial muy por debajo de 200 KB gzip y evitar peso innecesario en precaché.
3. **CDN para fuentes o librerías:** descartado porque falla sin internet y genera fugas de metadatos hacia terceros.

## Consecuencias
- **Positivas:** privacidad total, costo de alojamiento mínimo (Netlify / Cloudflare Pages), arranque rápido (~98 KB gzip inicial), resiliencia sin red.
- **Limitaciones asumidas:** los datos viven en el navegador del usuario y requieren respaldo JSON periódico; las cabeceras HTTP y `/health.json` se verifican realmente tras publicar en HTTPS.
