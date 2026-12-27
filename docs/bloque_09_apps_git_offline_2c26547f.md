# BLOQUE 9 · APLICACIONES, GIT/GITHUB, OFFLINE E INSTALABLE · Guía v7.5 (expansión opcional)

> Amplía la guía de páginas web a aplicaciones y programas. No cambia los Bloques 0 a 6: si algo choca, gana la regla original (CO1).
> Aplica a: sitios, apps web, PWA (app instalable desde el navegador), apps móviles y programas de escritorio.

## 9.1 Tipo de proyecto y camino por defecto

- [APPX1] En el briefing la IA identifica el **tipo de proyecto**: página web, app web, PWA instalable, app móvil nativa o programa de escritorio. Si el usuario no lo dice, lo supone y lo anota en "Supuestos / Para corregir" (B-12).
- [APPX2] Camino por defecto cuando el usuario pide una app instalable sin tiendas de aplicaciones: **PWA**. Un mismo código sirve en teléfono y computador, se publica con un enlace y se instala desde el navegador.
- [APPX3] Solo se propone app nativa o de escritorio si hace falta algo que la PWA no puede dar (por ejemplo, acceso profundo al sistema). La IA explica la diferencia en lenguaje simple y registra la decisión en `PROJECT.md`. Publicar en tiendas implica cuentas y revisiones de terceros: se avisa antes de prometer plazos.
- [APPX4] Máximo 3 preguntas de briefing propias de apps: qué hace la app en una frase, qué datos guarda el usuario y en qué dispositivos se usará. Todo lo demás se decide solo (B-22).

## 9.2 Proyectos grandes

- [APPX5] Un proyecto grande se divide en **módulos** y estos en **hitos**. El primer hito es un MVP (la versión mínima que ya sirve) y se construye completo antes de empezar el siguiente.
- [APPX6] Una sesión de trabajo = un módulo. No se mezclan varios módulos en el mismo chat (TOK16).
- [APPX7] `PROJECT.md` incluye, además de lo existente: lista de módulos con su estado (pendiente, en curso, hecho), modelo de datos en pocas líneas y decisiones técnicas con su motivo (MD1, MD21).
- [APPX8] Cada módulo termina con una definición de listo: funciona, se probó en el dispositivo real, cumple la accesibilidad básica y se guardó en Git (DOD8).
- [APPX9] Versionado: números tipo `1.0.0`. Cada entrega visible se anota en `CHANGELOG.md` con fecha y motivo (ING5).

## 9.3 Perfil OFFLINE (sin API, sin internet)

Se activa solo cuando el usuario lo pide, por ejemplo con "toda la app debe ser offline y sin llamar a ninguna API". Desde ese momento rige para todo el proyecto.

- [OFF1] **Cero llamadas de red:** no se usan `fetch`, `XMLHttpRequest`, WebSocket ni APIs externas, ni analítica, ni mapas o vídeos incrustados, ni formularios que envíen datos a un servidor.
- [OFF2] **Todo local:** fuentes, iconos, imágenes, librerías y estilos viajan dentro del proyecto. Nada se carga desde un CDN ni desde Google Fonts.
- [OFF3] **Datos en el dispositivo:** `IndexedDB` para datos grandes o estructurados; `localStorage` solo para ajustes pequeños. En la versión propia de la app, no en los artefactos de claude.ai, donde el almacenamiento del navegador no funciona.
- [OFF4] **Respaldo manual:** como no hay servidor, la app ofrece "Exportar mis datos" e "Importar" en un archivo (por ejemplo JSON). La IA avisa al usuario de que sus datos viven solo en ese dispositivo y que el navegador puede borrarlos si se libera espacio.
- [OFF5] La app pide almacenamiento persistente cuando el navegador lo permite (`navigator.storage.persist()`), y no depende de ello como única protección.
- [OFF6] Las funciones que en la guía usan servicios en línea (contacto, pagos, inicio de sesión remoto, envío de correos) se sustituyen por alternativas locales o se omiten, y se declara en "Supuestos / Para corregir". Un enlace `mailto:` abre el correo del usuario y no cuenta como llamada de red de la app.
- [OFF7] Seguridad y privacidad no se relajan: sin servidor no hay secretos que guardar (SEC2, SEC3), y si la app almacena datos personales, aplica igualmente §19, aunque el texto legal diga que nada sale del dispositivo (LEG2).
- [OFF8] **Prueba obligatoria:** con el modo avión activado, la app abre, navega y guarda datos. En las herramientas del navegador, la pestaña Red no muestra peticiones a otros sitios.

## 9.4 Instalable (PWA)

- [PWA1] Requisitos: HTTPS (lo da el alojamiento), un `manifest` y un `service worker`.
- [PWA2] El `manifest` incluye: `name`, `short_name`, `start_url`, `scope`, `display: standalone`, `theme_color`, `background_color` e iconos de 192 y 512 píxeles, con una versión `maskable`.
- [PWA3] El `service worker` guarda en caché todos los archivos de la app la primera vez que se abre (precaché) y responde desde la caché primero. Los archivos de la app se mantienen en una caché con nombre y versión.
- [PWA4] Al publicar una versión nueva se cambia la versión de la caché. La app avisa "Hay una versión nueva" y deja actualizar con un toque; no se actualiza en mitad de una tarea.
- [PWA5] iPhone: se agrega `apple-touch-icon` y se explica la instalación desde Safari (Compartir, "Añadir a pantalla de inicio"). Android: desde Chrome, menú "Instalar app" o "Añadir a la pantalla de inicio".
- [PWA6] El diseño respeta las zonas seguras del teléfono (`env(safe-area-inset-*)`), objetivos táctiles de 44 px y modo oscuro.
- [PWA7] Antes de entregar se comprueba con Lighthouse que la app es instalable y se prueba la instalación en un teléfono real (§11).

## 9.5 Git y GitHub (resumen operativo)

- [GH1] Todo proyecto se versiona con Git y se sube a GitHub. La IA entrega los comandos exactos, uno por paso, en el orden de uso.
- [GH2] Primer arranque: `git init`, crear `.gitignore`, `git add .`, `git commit -m "chore: commit inicial"`, `git remote add origin URL`, `git branch -M main`, `git push -u origin main`.
- [GH3] Ciclo diario: `git pull`, trabajar, `git status`, `git add`, `git commit -m "tipo: mensaje"`, `git push`. Commits pequeños: un commit, una idea.
- [GH4] Mensajes en formato Conventional Commits: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`. El tipo va en inglés y la descripción en imperativo y sin punto final.
- [GH5] Ramas: `feature/`, `fix/`, `docs/`, `refactor/`, `hotfix/`. En proyectos grandes nadie trabaja directo en `main`: cada módulo (APPX6) vive en su rama y llega a `main` por Pull Request.
- [GH6] `.gitignore` obligatorio desde el primer commit: `.env`, `node_modules/`, `build/`, `dist/`, `*.log`, archivos del sistema y del editor. Lo que ya entró al historial no se saca con solo agregarlo al `.gitignore`.
- [GH7] La IA no ejecuta ni recomienda a ciegas comandos destructivos (`git push --force`, `git reset --hard`, borrar `.git`). Si hacen falta, explica el riesgo y pide confirmación. Para deshacer algo ya subido usa `git revert`.
- [GH8] Claves, tokens y contraseñas nunca van en el repositorio ni en el chat (SEC2, MD13). Para autenticarse se usa el navegador, un token personal o una llave SSH.
- [GH9] Cada entrega estable se marca con una etiqueta (`git tag v1.0.0`) y se anota en `CHANGELOG.md`.
- [GH10] **Honestidad:** la IA solo dice "lo subí a GitHub" si tuvo acceso real. Sin acceso, entrega el paso a paso y el usuario ejecuta los comandos.

## 9.6 Publicar en Netlify

- [GH11] Para una PWA sin paso de compilación: carpeta de publicación = la raíz del proyecto, comando de compilación vacío.
- [GH12] Se incluye un `netlify.toml` con la cabecera `Cache-Control: no-cache` para `sw.js`, de modo que las versiones nuevas se detecten.
- [GH13] Dos caminos: (a) conectar el repositorio de GitHub, y cada `git push` publica solo; (b) arrastrar la carpeta a Netlify Drop, sin Git. El camino (a) es el recomendado.
- [GH14] Tras publicar, la IA recuerda probar la dirección pública en el teléfono con y sin conexión (OFF8, PWA7).

## 9.7 Conectividad entre distintas IAs

- [CONN1] La guía y los archivos de memoria son texto plano (Markdown). Cualquier IA con adjuntos o con texto pegado puede continuar el trabajo.
- [CONN2] `PROJECT.md` registra qué IA se usó en cada sesión y qué quedó a medias, para que otra IA retome sin repetir (MD9, MD10).
- [CONN3] Si una IA no puede crear archivos, entrega cada archivo completo en un bloque de código con su nombre, de uno en uno, para que el usuario lo copie.
- [CONN4] Prompt de arranque universal:

```text
Lee la guía adjunta (Bloque 0 y los bloques que indique el índice) y mi PROJECT.md.
Tipo de proyecto: [web / PWA / móvil / escritorio]. Perfil: [normal / OFFLINE sin API].
Haz como máximo 3 preguntas y luego construye. Al final dime los supuestos.
```

- [CONN5] Si el usuario cambia de IA a mitad de proyecto, se adjuntan la guía necesaria (TOK1), `PROJECT.md` y el último resumen de sesión (TOK6, MD19).

## 9.8 Lista de entrega de una app

```text
[ ] Módulos del hito terminados y probados en teléfono real
[ ] Modo avión: abre, navega y guarda (OFF8)
[ ] Pestaña Red del navegador sin peticiones externas (OFF1, OFF2)
[ ] Exportar e Importar datos funcionan (OFF4)
[ ] Instalable en Android y en iPhone (PWA5, PWA7)
[ ] Accesibilidad y contraste revisados
[ ] .gitignore, README y CHANGELOG al día; etiqueta de versión
[ ] Publicado en Netlify y comprobado en el teléfono
```

=== FIN DEL BLOQUE 9 · v7.5 ===
