# Blue Codet

Aplicación web instalable (PWA) de herramientas locales para código, en español, con diseño azul claro y oscuro. Funciona **100% sin internet**, sin API ni CDN, y guarda todo en tu navegador con respaldo JSON.

## Qué incluye (Versión 0.6.3 — completa)
1. **Convertidor de código:** une HTML, CSS y JS en un solo archivo, separa un HTML completo, convierte HTML a JS y transforma CSS entre bloque e inline.
2. **Generador de QR:** crea códigos QR (texto/enlace, Wi-Fi, correo, teléfono, WhatsApp) con descarga PNG e historial local.
3. **Formateador de código:** motor lineal `O(n)` sin API para ordenar o minificar HTML, CSS, JS y JSON (carga de archivo local hasta 2 MB, tiempo en `ms` y respeto de cadenas/comentarios).
4. **Doctor de Seguridad:** 8 categorías (incluye Plugin IA/HITL, Detector de API y Malware oculto), soporte `.zip`, bloqueo de ejecutables y **5 sombreros ejecutables** (`Blanco`, `Gris`, `Rojo`, `Azul` y `Negro` defensivo).
5. **Doctor Legal:** checklist y borradores para **Colombia (Ley 1581)**, EE. UU., Venezuela, Reino Unido, UE (Web/Juegos) y China, más **tratados internacionales** filtrables.
6. **Aprende:** 5 métodos sin afán con currículos diferenciados por nivel (`Básico`, `Normal` y `Avanzado`) y barra de progreso real.
7. **Navaja Completa:** Traductor HTML ↔ Texto, Lector de QR desde foto (offline), 3 plantillas listas y Notas rápidas.
8. **Contención / Ayuda:** Caja de contexto para otras IA, checklist de emergencia tipo Cloudflare/Netlify, copia JSON inmediata y **Modo Tranquilo** con 2 botones (*Guardar todo* y *Arreglar lo urgente*).
9. **Mis Archivos y Rendimiento:** explorador tipo ZArchiver (carpeta, archivos y `.zip` offline con bloqueo de ejecutables), gráficas reales (Circular/Barra) y **Salud de esta página** (LCP, INP, CLS, HTTPS y Service Worker).
10. **Bolsa de Valores (híbrida):** análisis cuantitativo en Canvas puro (4 fuentes: Stooq opcional 6 s, caché local/IndexedDB, CSV manual y 6 empresas integradas), estadísticas, Markov, Monte Carlo, bootstrap, estado de resultados, proyecciones y simulador de aportes.
11. **Cómo usar Blue Codet, Comodidad y Niveles Adaptativos:** guía visual de 11 tarjetas en Inicio, barra de comodidad (Oscuro/Claro, sonido/música offline, tamaño de letra `85%–150%`) y Cadenas de Markov que ajustan `nivelContenido` y `nivelVista`.

## Uso en desarrollo
```bash
npm install
npm run dev
```

## Compilar y verificar presupuesto para producción
```bash
npm run lint
npm run test:doctor
NODE_ENV=production npm run build
npm run check:budget
```

## Publicar en Netlify / Cloudflare Pages
1. Conecta el repositorio a Netlify o Cloudflare Pages (o sube la carpeta `dist/`).
2. Usa `dist` como carpeta de publicación (`netlify.toml`, `public/_headers` y `public/_redirects` ya incluyen CSP, HSTS, COOP, CORP, política de caché y `/health.json`).
3. Revisa `docs/OPERACION.md` para smoke test, rollback y mantenimiento mensual.
4. Abre la URL con `https://` en celular o computador y toca **Instalar**.

