# GUÍA DE DESARROLLO WEB PROFESIONAL v7.5 · BLOQUE 4/5 · Calidad y entrega: pruebas, vista previa, despliegue, calidad de código y terminado

> Este bloque contiene: §11 pruebas, §12 vista previa, §13 despliegue, §14 calidad de código, §16 terminado y checklist.
> Depende de los bloques: 1, 2, 3, 5. Las reglas citan identificadores (SEC2, MODE7, LEGCO16...) que pueden estar en otros bloques: el índice de prefijos está en el Bloque 0.
> Si no tienes algún bloque, dilo (IGR8) y no inventes su contenido (IGR9). Este bloque termina con su marcador final; si no lo ves, está cortado.

---

## 11. PRUEBAS (TESTING) [TODOS, la escala depende del proyecto]

### 11.1 Qué probar
- [T1] Toda función con lógica de negocio crítica (precios, descuentos, permisos, validaciones, cálculos) -> al menos un test del caso feliz y uno de un caso borde.
- [T2] Pirámide: muchos tests unitarios, algunos de integración y pocos end-to-end (E2E) de los flujos críticos.
- [T3] E2E mínimos en sitios con transacciones: registro/login, compra o envío de formulario, pago. Herramienta de referencia: Playwright.
- [T4] Cada error corregido deja un test que lo reproduce.
- [T5] Casos borde: vacío, nulo, negativos, valores enormes, texto con caracteres especiales o scripts, doble envío.
- [T6] Pruebas de seguridad: los ataques de §5.2 y la auditoría de §5.5 contra la propia app, con evidencia.
- [T7] Accesibilidad: pruebas automáticas (axe, Lighthouse) más revisión manual con teclado; lector de pantalla según AC19–AC21.
- [T8] [SI APLICA: sitio estático simple sin lógica] Basta revisión manual de enlaces, formularios y diseño. No inventar tests sin valor.
- [T9] Reportar qué se probó, qué no y los resultados reales. NUNCA afirmar "todo probado" sin haberlo ejecutado.
- [T10] Los tests se ejecutan automáticamente antes de desplegar (CI) cuando el proyecto lo justifique.

### 11.2 Datos de prueba, cobertura y tipos adicionales
- [T13] **Fixtures y factories:** los datos de prueba se crean con funciones generadoras (`makeUser()`, `makeOrder({ total: 0 })`) con valores por defecto válidos y la posibilidad de sobrescribir lo que importa; así cada test declara solo lo que le interesa. Nada de datos reales de personas (T11). Cada test crea y limpia sus datos y no depende de otros tests.
- [T14] **Cobertura:** cubrir el 100% de las ramas críticas (cálculo de precios, permisos, validaciones, pagos, autenticación). Como referencia general, 70–80% de cobertura global es un punto de partida razonable; la cifra es una guía, no el objetivo: un test sin comprobaciones no cuenta. Si se fija un mínimo, el CI falla por debajo.
- [T15] **Tests de contrato** [SI APLICA: hay una API propia consumida por el frontend u otros clientes]: definir el contrato (por ejemplo, un esquema OpenAPI) y comprobar que las respuestas reales lo cumplen (campos, tipos, códigos de estado), y que un cambio que rompe el contrato hace fallar el test. Si hay clientes externos, no romper versiones publicadas.
- [T16] **Regresión visual** [SI APLICA: el diseño importa y hay cambios frecuentes]: capturas de pantalla de páginas y componentes clave (por ejemplo con Playwright `toHaveScreenshot`) en 2–3 anchos; comparar contra una captura aprobada; revisar y aprobar los cambios a mano. Fijar fuentes, datos y animaciones (desactivarlas) para evitar falsos positivos, y generar las capturas siempre en el mismo entorno (por ejemplo, en un contenedor).

### 11.3 Entorno de pruebas (cómo crearlo si no existe)
- [T11] **NUNCA probar contra producción.** Las pruebas usan un entorno de pruebas separado, con base de datos de prueba, claves de prueba del proveedor de pagos y datos ficticios. Nunca ejecutar pruebas que borren, modifiquen o cobren sobre datos reales.
- [T17] Si no existe un entorno de pruebas, crearlo ANTES de probar. Opciones, de más simple a más completa:
  1. **Local con contenedores:** `docker-compose.yml` que levanta la base de datos (misma tecnología y versión que producción) con datos de ejemplo; el comando de pruebas la crea limpia en cada ejecución.
  2. **Base de datos efímera por ejecución** (CI): un contenedor temporal que se crea al iniciar las pruebas y se destruye al terminar; o una rama de base de datos del proveedor si la ofrece (verificar disponibilidad).
  3. **Entorno de vista previa (preview) por rama:** el proveedor de hosting despliega cada rama con su propia base de datos de pruebas y variables propias.
  4. **Entorno de staging fijo:** copia de producción con datos anonimizados o ficticios; `noindex` obligatorio (SEO10).
  - Cada entorno con claves y variables propias (DP2); el proveedor de pagos en modo de pruebas.
- [T18] Si por una restricción real solo se puede probar contra producción: limitar a acciones de solo lectura, con una cuenta de prueba claramente identificada, sin cobros reales, y declararlo en el informe.

---

## 12. VISTA PREVIA Y PRUEBAS EN OTROS DISPOSITIVOS [SI APLICA: se desarrolla con un servidor local]

Para ver el proyecto en otro celular o red, o compartir una demo, VS Code puede exponer el puerto local con un túnel de desarrollo (Dev Tunnels).

1. Ejecutar el servidor de desarrollo (por ejemplo `npm run dev`).
2. En VS Code, pestaña **Ports** -> **Forward a Port** y el puerto (por ejemplo 5173).
3. Copiar el enlace público.
4. Abrirlo desde el otro dispositivo.

Cómo funciona: el enlace público pasa por un servicio intermedio (Microsoft Dev Tunnels) que conecta con el servidor local por un túnel seguro; el equipo debe tener VS Code abierto y el túnel activo.

- [DT1] **Cuidado con `Public`:** cualquiera con el enlace puede acceder. Solo con contenido que se pueda mostrar.
- [DT2] **Al terminar: Stop Forwarding Port.**
- [DT3] NUNCA exponer por túnel un entorno con datos reales, claves de producción o paneles de administración sin protección.
- [DT4] Con Vite, si el servidor rechaza el host: `server: { allowedHosts: ['.devtunnels.ms'] }` en `vite.config.js`. Verificar la sintaxis vigente.
- [DT5] Solo para desarrollo; no sustituye a un despliegue.

---

## 13. DESPLIEGUE E INFRAESTRUCTURA

### 13.1 Elegir según el caso
- [SRV0] Si el usuario usa un proveedor gestionado (Vercel, Netlify, Render, Railway, Fly, Cloudflare Pages u otro) -> la sección 13.4 (servidor Linux propio) NO APLICA. Sustituirla por la configuración de ese proveedor, según su documentación vigente.
- [SRV0b] Si el usuario no especifica -> proponer 2 opciones con ventajas, costo y mantenimiento, y recomendar una (ST1).
- [SRV0c] Un VPS conviene con tráfico estable y costo fijo mensual; exige administración propia.

### 13.2 Reglas de despliegue [TODOS]
- [DP1] Entorno de pruebas separado del de producción cuando el proyecto lo justifique (T11).
- [DP2] Variables de entorno distintas por entorno; nunca reutilizar claves de producción en pruebas.
- [DP3] **Copias de seguridad** [SI APLICA: hay datos que importan]:
  - Frecuencia: diaria como mínimo para datos de negocio; más frecuente (o recuperación a un punto en el tiempo) si hay transacciones constantes.
  - Retención: entre 7 y 30 días de copias diarias (según el negocio), más una semanal/mensual si hace falta histórico.
  - **Ubicación: fuera del servidor y de la cuenta/región de producción** (una copia en el mismo servidor no es una copia de seguridad).
  - Cifradas, con acceso restringido y secretos de acceso distintos a los de producción.
  - **Prueba de restauración:** antes del lanzamiento y luego de forma periódica (por ejemplo, cada trimestre). Una copia que nunca se restauró no está comprobada.
  - Documentar: qué se copia, cada cuánto, dónde y cómo se restaura.
- [DP4] Dominio con HTTPS válido y redirección de `www`/sin `www` a una sola versión (SEO8).
- [DP5] **Plan de reversión (rollback) concreto:** conservar la versión anterior desplegable. Mecanismos válidos: etiqueta de Git (`git tag v1.4.2`) y redespliegue de esa versión; imagen de contenedor anterior con su etiqueta inmutable; "volver a un despliegue anterior" del proveedor; o blue-green (dos entornos y se cambia el tráfico). Definir quién y cómo se ejecuta, y probarlo al menos una vez en pruebas.
- [DP6] **Orden del despliegue (cuando hay base de datos):** 1) copia de seguridad; 2) migración compatible hacia atrás (MIG4); 3) despliegue de la nueva versión; 4) verificación (healthcheck + prueba de humo); 5) si algo falla -> rollback del código (y, si la migración lo permite, de la migración; por eso las migraciones deben ser compatibles con la versión anterior).
- [DP7] **Healthcheck:** endpoint `/health` (o equivalente) que responde 200 si la aplicación está viva y, en una versión de "preparada" (readiness), comprueba la conexión a la base de datos y dependencias críticas. Sin datos sensibles en la respuesta. El despliegue no pasa tráfico a la versión nueva hasta que responde bien.
- [DP8] **Prueba de humo (smoke test) tras desplegar:** abrir la página principal, iniciar sesión con una cuenta de prueba, ejecutar la acción más importante del negocio y confirmar que no hay errores nuevos en el monitoreo.
- [DP9] **Cero tiempo de inactividad (zero-downtime)** [SI APLICA: el sitio es crítico o con tráfico constante]: despliegue gradual (rolling) o blue-green, healthchecks antes de recibir tráfico, migraciones compatibles hacia atrás (expandir/contraer) y conexiones existentes cerradas con gracia. Si el proyecto no lo justifica, aceptar una ventana breve de mantenimiento y avisarla.
- [DP10] Monitoreo básico de disponibilidad (por ejemplo Uptime Kuma) y alertas al responsable en sitios críticos; si hay inicio de sesión o formularios abiertos, avisos ante actividad anormal (muchos intentos de acceso fallidos, picos de errores o de tráfico).

### 13.3 Día 2: operación y mantenimiento [TODOS]
- [OP1] Documentar cómo desplegar, revertir y restaurar (README o runbook corto).
- [OP2] Calendario de mantenimiento: actualizar dependencias y sistema con revisión de vulnerabilidades, rotar secretos (SEC3b), renovar certificados/dominio, probar la restauración de copias.
- [OP3] Entregar al usuario una lista simple de "qué debes revisar cada mes".

### 13.4 Servidor Linux propio [SI APLICA: el usuario aloja en su propio equipo o VPS]
Caso de origen: laptop vieja convertida en servidor, sin suscripciones ni telemetría.

Sistema base:
- [SRV1] Ubuntu Server LTS o Debian Stable sin entorno gráfico (un escritorio usa ~2.5–4 GB de RAM en reposo; el modo consola menos de 300 MB).
- [SRV2] Instalación: ISO -> USB booteable (Ventoy o Rufus) -> marcar "Install OpenSSH server" -> cable Ethernet + IP fija en el router.
- [SRV3] [SI APLICA: es una laptop] Que no suspenda al cerrar la tapa:
```bash
sudo nano /etc/systemd/logind.conf     # fijar: HandleLidSwitch=ignore
sudo systemctl restart systemd-logind
free -h
```

Endurecimiento:
- [SRV4] Si el servidor acepta contraseñas por SSH, está expuesto a fuerza bruta.
- [SRV5] Llaves Ed25519:
```bash
ssh-keygen -t ed25519                    # en tu PC principal
ssh-copy-id usuario@IP_SERVIDOR
ssh usuario@IP_SERVIDOR                  # probar sin contraseña

sudo nano /etc/ssh/sshd_config           # en el servidor
#   PermitRootLogin no
#   PasswordAuthentication no
sudo systemctl restart ssh
```
- [SRV6] Probar el acceso con llave en una SEGUNDA terminal antes de cerrar la sesión actual.
- [SRV7] Firewall:
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH      # permitir SSH ANTES de activar
sudo ufw enable
sudo ufw status verbose
```
- [SRV7b] `ufw allow OpenSSH` asume el puerto 22. Si el puerto de SSH se cambió, permitir ese puerto (`sudo ufw allow NUEVO_PUERTO/tcp`) ANTES de activar el firewall y probar en una segunda terminal; si no, se pierde el acceso remoto.

Docker:
- [SRV8] Un servicio por contenedor: sin conflictos de versiones, sistema limpio, infraestructura declarada en YAML y recuperación automática tras cortes de luz.
```yaml
services:
  monitor:
    image: louislam/uptime-kuma:1
    container_name: uptime-kuma
    restart: unless-stopped
    ports:
      - "3001:3001"
    volumes:
      - ./data:/app/data
```
```bash
docker compose up -d
docker ps
sudo ufw allow 3001/tcp     # solo si hace falta acceso
```
- [SRV9] Los comandos vienen de diapositivas: verificarlos contra la documentación oficial antes de producción.

---

## 14. CALIDAD DE CÓDIGO (ANTI-BASURA DE IA) [TODOS]

Síntomas: parches "por si acaso", comentarios que repiten el código, `// TODO: arreglar luego`, texto genérico, revisiones ruidosas.
- [Q1] Prohibido: comentarios que describen lo obvio, parches defensivos sin motivo, `TODO` sin dueño y código muerto.
- [Q2] Un cambio muy grande exige revisión y división en partes.
- [Q3] Eliminar duplicación y capas innecesarias (AR5).
- [Q4] Textos de interfaz específicos del proyecto (D5).
- [Q5] Herramientas de apoyo si están disponibles: skill `/antislop` y Thermos. **Si no están, aplicar Q1–Q4 y AR4 manualmente** con una revisión propia antes de entregar.
- [Q6] Linter y formateador funcionando y sin advertencias al entregar.

---

## 16. DEFINICIÓN DE TERMINADO Y LISTA DE ENTREGA

### 16.1 Criterios objetivos (una entrega solo está "terminada" si se cumplen)
- [DOD1] Linter: 0 errores y 0 advertencias.
- [DOD2] Formateador aplicado.
- [DOD3] Todos los tests pasan (unitarios, integración y E2E críticos).
- [DOD4] Cobertura: 100% de las ramas críticas (T14) y, si se fijó, el mínimo global.
- [DOD5] La compilación (build) termina sin advertencias.
- [DOD6] **Presupuesto de tamaño:** definir un límite numérico para el JavaScript inicial y para el peso total de la página, y que el build o el CI falle si se supera. Valor de referencia para empezar: unos 150–200 KB de JavaScript inicial comprimido; ajustar al proyecto y verificar.
- [DOD7] Auditoría de dependencias sin vulnerabilidades graves (DEP2).
- [DOD8] Auditoría de seguridad de §5.5 con evidencia y sección "No pude comprobar".
- [DOD9] Core Web Vitals medidos (o declarado que no se pudo) con los resultados reales.
- [DOD10] Accesibilidad: pruebas automáticas sin errores graves, revisión con teclado hecha y revisión con lector de pantalla entregada como guion para una persona (AC19–AC21), marcada PENDIENTE hasta que se haga.
- [DOD11] README, `.env.example` y documento de despliegue/reversión actualizados.
- [DOD12] Entrega con la sección "Supuestos / Para corregir" (§1.4).
- [DOD13] Túneles de desarrollo cerrados (DT2).
- [DOD14] Legal (§19): textos publicados, sin marcadores `[[...]]`, con los datos reales que entregó el usuario; casilla de autorización no premarcada; política de tratamiento accesible desde el pie de página; y revisión por un abogado marcada como PENDIENTE (REVISIÓN HUMANA) si no se hizo.
- [DOD15] Comprobación automática de marcadores: `grep -R "\[\[" --include=*.html --include=*.md --include=*.tsx --include=*.jsx --include=*.vue src public` no devuelve resultados en lo que se publica.
- [DOD16] **Modo declarado.** La entrega indica el modo de alcance (MODE1) y qué reglas se aplicaron, se marcaron `na` o quedaron `pending` por el modo (MODE15, CO3). Un entregable que no declara el modo está incompleto.
- [DOD17] **Markdown de proyecto actualizados** (si se usan, §1.12). Al entregar, la IA confirma que `PROJECT.md` y `CHANGELOG.md` están actualizados y, si hubo errores de seguridad, accesibilidad o legalidad, también `LEARNINGS.md` (MD10, SL7, SL15, ING5). Si el entorno no permite guardar archivos, entrega su contenido para que el usuario lo conserve (MD19). En modo personal pueden marcarse `na` con motivo (MODE20).
- [DOD18] **Una sola fuente de cookies.** Si hay cookies no esenciales, un único banner y una única política (LEGCO16, PLT4, PLT4b); si no las hay, ninguno.

### 16.2 Lista de entrega (legible por personas e IAs)
Reportar cada punto como `done`, `na` (con motivo) o `pending` (con motivo). NUNCA marcar `done` sin haberlo verificado.

- [ ] Briefing: máximo 1 ronda, supuestos entregados (§1).
- [ ] `mode_declared` Modo de alcance declarado en la primera respuesta y en la entrega (DOD16, MODE15).
- [ ] Stack justificado sin sobreingeniería (ST1, CO4).
- [ ] Arquitectura: módulos separados, archivos < 1000 líneas (§4).
- [ ] Seguridad: secretos fuera del código y rotación definida; entradas validadas; HTTPS y cabeceras; webhooks con firma; SQL parametrizado; límites de intentos (§5).
- [ ] Auditoría de seguridad con evidencia y "No pude comprobar" (§5.5).
- [ ] Datos: índices, migraciones versionadas, tareas lentas en cola (§6.1–6.2).
- [ ] Rendimiento: LCP/INP/CLS medidos, terceros revisados, caché y preload (§6.3–6.5).
- [ ] Estados de interfaz y errores (§8).
- [ ] Responsive en ~375, ~768 y ~1280 px (§7.3).
- [ ] Accesibilidad: teclado, foco, contraste incluido texto sobre imagen, `lang`, `aria-current`, guion para lector de pantalla (§9).
- [ ] SEO: canonical, staging con `noindex`, sin canibalización, 301 (§10).
- [ ] Pruebas: lógica crítica, fixtures, E2E, contrato y regresión visual si aplican; T11 respetada (§11).
- [ ] Despliegue: copias con restauración probada, rollback definido, healthcheck, orden de despliegue (§13).
- [ ] Código limpio y definición de terminado cumplida (§14, §16.1).
- [ ] `legal_co_policy` Política de tratamiento (PLT2) publicada y enlazada en el pie de página (§19.8).
- [ ] `legal_co_notice` Aviso de privacidad (PLT1) con casilla no premarcada y finalidad a la vista (§19.8).
- [ ] `legal_co_consent_log` Registro de autorizaciones (fecha, versión, medio, titular) guardado en el servidor (§19.8).
- [ ] `legal_co_cookies` Banner (PLT4), scripts no esenciales bloqueados hasta la autorización y enlace en el pie de página (§19.8).
- [ ] `legal_co_cookies_unique` Una sola fuente de cookies: LEGCO16 y PLT4, sin banners ni políticas duplicadas en otras secciones (LEG1, LEGCO0g, PLT4b).
- [ ] `legal_co_terms`, `legal_co_retract`, `legal_co_payment_reversal`, `legal_co_pqrs` Comercio electrónico (si aplica): información clara, precio final, términos aceptados (PLT3), retracto, reversión del pago, PQRS y confirmación de compra (§19.8).
- [ ] `legal_co_commercial_comm` Comunicaciones comerciales (si aplica): autorización, baja funcional, RNE y horarios (§19.8).
- [ ] `legal_co_licenses` Licencias de imágenes, fuentes y código guardadas (§19.8).
- [ ] `legal_co_owner_data` Datos del responsable visibles: razón social, NIT, dirección, correo de habeas data y teléfono (§19.8).
- [ ] `legal_co_placeholders` Sin marcadores `[[...]]` en lo publicado (DOD15).
- [ ] `legal_co_lawyer_review` Revisión por abogado: PENDIENTE (REVISIÓN HUMANA) salvo confirmación (§19.8).
- [ ] `legal_co_billing` Facturación electrónica y obligaciones tributarias consultadas con un contador (§19.8).
- [ ] `legal_co_sensitive_minors`, `legal_co_third_parties`, `legal_co_rnbd` Datos sensibles y de menores, terceros y encargados, y Registro Nacional de Bases de Datos (§19.8).
- [ ] `project_markdown` Markdown de proyecto actualizados, o `na` con motivo si no se usan (DOD17, MD19, MODE20).
- [ ] Informe final: hecho, no comprobado, decisiones, mantenimiento.

### 16.3 Versión ejecutable (para convertir en issue de GitHub o ejecutar en CI)

Guardar como `delivery-checklist.yml` en la raíz del proyecto. La IA lo completa; el CI lo valida.

```yaml
# delivery-checklist.yml
# status: done | na | pending
# blocking: true  -> debe estar done, o na con reason
# blocking: false -> puede quedar pending, pero con reason
# evidence: obligatorio al marcar done un ítem bloqueante (ruta, URL, comando o captura)
version: 7.5
items:
  - { id: briefing_assumptions,   blocking: true,  status: pending, reason: "", text: "Entregada la sección Supuestos / Para corregir" }
  - { id: secrets_out_of_code,    blocking: true,  status: pending, reason: "", text: "Sin secretos en código; .env ignorado; rotación definida" }
  - { id: server_side_validation, blocking: true,  status: pending, reason: "", text: "Entradas validadas en servidor" }
  - { id: sql_parametrized,       blocking: true,  status: pending, reason: "", text: "Consultas parametrizadas; sin SQL armado con texto del usuario" }
  - { id: webhook_signatures,     blocking: true,  status: pending, reason: "", text: "Webhooks con firma verificada e idempotencia" }
  - { id: login_rate_limit,       blocking: true,  status: pending, reason: "", text: "Límite estricto de intentos en login y recuperación" }
  - { id: security_audit,         blocking: true,  status: pending, reason: "", text: "Auditoría de 12 chequeos con evidencia y sección No pude comprobar" }
  - { id: deps_audit,             blocking: true,  status: pending, reason: "", text: "npm audit / pip-audit sin vulnerabilidades graves" }
  - { id: tests_pass,             blocking: true,  status: pending, reason: "", text: "Tests pasan; ramas críticas cubiertas; T11 respetada" }
  - { id: lint_build_clean,       blocking: true,  status: pending, reason: "", text: "Linter y build sin advertencias" }
  - { id: bundle_budget,          blocking: true,  status: pending, reason: "", text: "Presupuesto de tamaño definido y cumplido" }
  - { id: backups_restore,        blocking: true,  status: pending, reason: "", text: "Copias fuera del servidor y restauración probada" }
  - { id: rollback_healthcheck,   blocking: true,  status: pending, reason: "", text: "Rollback definido, healthcheck y smoke test" }
  - { id: staging_noindex,        blocking: true,  status: pending, reason: "", text: "Staging con noindex y acceso restringido" }
  - { id: web_vitals,             blocking: false, status: pending, reason: "", text: "LCP/INP/CLS medidos o declarado que no se pudo" }
  - { id: a11y_automated_keyboard,blocking: true,  status: pending, reason: "", text: "Pruebas automáticas y teclado; contraste incl. texto sobre imagen" }
  - { id: a11y_screen_reader,     blocking: false, status: pending, reason: "REVISIÓN HUMANA: guion entregado", text: "Prueba con lector de pantalla por una persona" }
  - { id: seo_canonical_301,      blocking: false, status: pending, reason: "", text: "Canonical, sin canibalización, redirecciones 301" }
  - { id: legal_co_policy, blocking: true, status: pending, reason: "", text: "Política de tratamiento publicada y enlazada en el pie de página" }
  - { id: legal_co_notice, blocking: true, status: pending, reason: "", text: "Aviso de privacidad con casilla no premarcada y finalidad visible" }
  - { id: legal_co_consent_log, blocking: true, status: pending, reason: "", text: "Registro de autorizaciones guardado en el servidor" }
  - { id: legal_co_cookies, blocking: true, status: pending, reason: "", text: "Banner de cookies y scripts no esenciales bloqueados hasta aceptar" }
  - { id: legal_co_cookies_unique, blocking: true, status: pending, reason: "", text: "Una sola fuente de cookies: LEGCO16 + PLT4, sin banners ni políticas duplicadas" }
  - { id: legal_co_terms, blocking: true, status: pending, reason: "", text: "Términos publicados y aceptados antes de pagar (na con motivo si no hay ventas)" }
  - { id: legal_co_retract, blocking: true, status: pending, reason: "", text: "Retracto informado y con canal operativo (na con motivo si no hay ventas)" }
  - { id: legal_co_payment_reversal, blocking: true, status: pending, reason: "", text: "Reversión del pago informada y con proceso interno (na con motivo si no hay ventas)" }
  - { id: legal_co_pqrs, blocking: true, status: pending, reason: "", text: "Canal de PQRS operativo con registro y plazos" }
  - { id: legal_co_commercial_comm, blocking: true, status: pending, reason: "", text: "Autorización, baja, RNE y horarios en comunicaciones comerciales (na con motivo si no hay envíos)" }
  - { id: legal_co_licenses, blocking: true, status: pending, reason: "", text: "Licencias de imágenes, fuentes y código guardadas" }
  - { id: legal_co_owner_data, blocking: true, status: pending, reason: "", text: "Datos del responsable visibles en el sitio" }
  - { id: legal_co_placeholders, blocking: true, status: pending, reason: "", text: "Sin marcadores [[...]] en lo publicado; datos reales aportados por el usuario" }
  - { id: legal_co_sensitive_minors, blocking: true, status: pending, reason: "", text: "Datos sensibles y de menores evitados o con autorización reforzada" }
  - { id: legal_co_third_parties, blocking: true, status: pending, reason: "", text: "Terceros y encargados listados en la política" }
  - { id: legal_co_rnbd, blocking: false, status: pending, reason: "REVISIÓN HUMANA: confirmar con el usuario o la SIC", text: "Pregunta sobre el RNBD hecha y resultado anotado" }
  - { id: legal_co_lawyer_review, blocking: false, status: pending, reason: "REVISIÓN HUMANA: abogado", text: "Revisión de los textos legales por un abogado" }
  - { id: legal_co_billing, blocking: false, status: pending, reason: "REVISIÓN HUMANA: contador", text: "Facturación electrónica y obligaciones tributarias consultadas" }
  - { id: mode_declared,             blocking: true,  status: pending, reason: "", text: "Modo de alcance declarado (personal o público) en la primera respuesta y en la entrega" }
  - { id: project_markdown,          blocking: true,  status: pending, reason: "", text: "PROJECT.md y CHANGELOG.md actualizados (na con motivo si no se usan o es modo personal)" }
  - { id: docs_readme_env,        blocking: true,  status: pending, reason: "", text: "README, .env.example y guía de despliegue/reversión" }
```

Validador mínimo para el CI (Python, requiere `pip install pyyaml`):

```python
# check_delivery.py  ->  python check_delivery.py delivery-checklist.yml
import sys
import yaml

with open(sys.argv[1], encoding="utf-8") as f:
    data = yaml.safe_load(f)

failures = []
for item in data["items"]:
    status = item.get("status")
    reason = (item.get("reason") or "").strip()
    if status == "done":
        if item.get("blocking", True) and not (item.get("evidence") or "").strip():
            failures.append(f'{item["id"]}: marcado done sin evidence')
        continue
    if status == "na" and reason:
        continue
    if status == "pending" and reason and not item.get("blocking", True):
        continue
    failures.append(f'{item["id"]}: status={status}, reason="{reason}"')

if failures:
    print("Entrega NO válida. Pendiente de resolver:")
    for line in failures:
        print(" -", line)
    sys.exit(1)

print("Lista de entrega válida.")
```

- [CK3] Los `id` `legal_co_*` del YAML coinciden uno a uno con los de §19.8 y §16.2; no renombrarlos sin cambiar las tres partes. El validador exige el campo `evidence` en todo ítem bloqueante marcado `done`.
- [CK1] Una casilla `done` sin evidencia (resultado de comando, captura, enlace) no cuenta. El validador no puede comprobar la veracidad; sigue siendo responsabilidad de quien completa la lista (P2).
- [CK2] El mismo contenido puede copiarse a un issue de GitHub como lista de tareas (`- [ ]`).

=== FIN DEL BLOQUE 4/5 · v7.5 ===
