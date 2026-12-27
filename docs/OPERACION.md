# Operación, despliegue y mantenimiento — Blue Codet

Guía corta de Día 2 basada en la Guía v7.5 (§13.2 y §13.3). Blue Codet es una **PWA estática 100% OFFLINE** (sin base de datos, sin backend ni secretos).

## 1. Cómo desplegar

### Opción A: Netlify (recomendada con Git)
- `netlify.toml` ya define comando (`npm run build && npm run check:budget`), carpeta (`dist`), cabeceras de seguridad (CSP, HSTS, COOP, CORP, `Permissions-Policy`), política de caché (§6.5) y redirección SPA (`/* -> /index.html 200`).
- Conectar el repositorio a Netlify y activar despliegues automáticos desde `main`.

### Opción B: Cloudflare Pages
- Comando de compilación: `NODE_ENV=production npm run build && npm run check:budget`.
- Carpeta de salida: `dist`.
- `public/_headers` y `public/_redirects` se copian automáticamente a `dist/` sin extensión.

## 2. Comprobación rápida tras desplegar (smoke test — DP8)
1. Abrir `https://TU_DOMINIO/health.json` y confirmar HTTP `200` con `"status": "ok"`.
2. Abrir `https://TU_DOMINIO/` en incógnito y revisar en **DevTools → Network** que las cabeceras `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Cross-Origin-Opener-Policy` y `Cross-Origin-Resource-Policy` estén presentes.
3. Probar la navegación entre vistas (**Inicio**, **Convertidor**, **Doctor**, **Mis Archivos y Rendimiento → Rendimiento → Salud de esta página**).
4. Activar **modo avión** en el teléfono y confirmar que abre, navega y guarda datos sin peticiones externas (OFF8).
5. Probar **Exportar copia JSON** y **Restaurar copia JSON** en un dispositivo o perfil de prueba.

## 3. Plan de reversión (rollback — DP5)
- **Con Git:** etiquetar cada versión estable (`git tag v0.6.1 && git push --tags`). Si un despliegue falla, volver al tag anterior o ejecutar `git revert <commit>` y publicar de nuevo.
- **Desde Netlify / Cloudflare Pages:** abrir el historial de despliegues → elegir el despliegue anterior estable → pulsar **Publish deploy / Rollback**.
- **Regla de oro:** nunca forzar `git push --force` sobre `main`.

## 4. Copias de seguridad de datos del usuario (DP3 / OFF4)
- **Qué se guarda:** borradores del Convertidor, historial de QR, Formateador, Doctor de Seguridad, Doctor Legal, progreso de Aprende, nivel adaptativo, notas de Navaja y Contención. Todo vive en `localStorage` del navegador.
- **Dónde respaldar:** exportar el archivo `.json` desde **Inicio → Exportar copia** o **Contención / Ayuda → Guardar copia de seguridad ahora**, y guardarlo fuera del navegador (carpeta de documentos, memoria USB o nube personal cifrada).
- **Prueba de restauración:** una vez por trimestre, importar el `.json` en una ventana o perfil limpio y verificar que los borradores e historial reaparecen completos.

## 5. Qué revisar cada mes (OP2 / OP3)
- [ ] Ejecutar `npm audit --audit-level=high` y actualizar paquetes si aparece una vulnerabilidad grave.
- [ ] Confirmar que `NODE_ENV=production npm run build && npm run check:budget` pasa con 0 errores y JS inicial gzip ≤ 200 KB.
- [ ] Revisar en `https://TU_DOMINIO/health.json` (o en un monitor como **Uptime Kuma**) que el sitio responde `200 OK` con HTTPS válido.
- [ ] Exportar una copia JSON nueva de tus datos locales y comprobar al menos una restauración trimestral.
- [ ] Confirmar que `sw.js` no queda atrapado en caché (`Cache-Control: no-cache, no-store, must-revalidate`).
- [ ] Cuando se asigne dominio definitivo, completar `<link rel="canonical">` en `index.html` y verificar redirección de `www` a una sola versión.
