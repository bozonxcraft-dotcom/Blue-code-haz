# Respaldo local seguro (solo para tu PC)

Esta carpeta **NO forma parte de la app web** ni se publica en `dist/`.

## ¿Por qué no incluye `clave.json` ni `firebase-admin`?
1. Nunca se deben guardar claves privadas de cuenta de servicio (`clave.json`) dentro del repositorio ni en carpetas públicas.
2. El proyecto actual de Firebase (`peppy-saga-63zd3`) está alojado en **Starter Tier** administrado por Google Cloud / AI Studio, donde el acceso de lectura/escritura con el SDK de servidor (`firebase-admin`) mediante IAM no está disponible.

## Cómo respaldar tus datos de forma segura hoy (sin `clave.json` ni cambiar de plan)
1. En **Blue Codet**, exporta tu copia JSON desde:
   - **Inicio / Escritorio → Exportar** (datos locales),
   - **Ajustes → 4. Biblioteca → Exportar** (apuntes locales del agente), o
   - **Ajustes → 6. Nube → Exportar nube (JSON)** (elementos guardados en Firestore `usuarios/{uid}/elementos`, protegido por tus reglas de seguridad).
2. En tu PC (Node.js 22+), ejecuta:

```bash
node tools/respaldo/respaldo.mjs ruta/al/respaldo.json
```

El script:
- Revisa que el JSON sea válido y bloquea la copia si detecta posibles claves o tokens privados.
- Impide escribir dentro de `src/`, `public/` o `dist/`.
- Guarda la copia en `.blue-codet-backups/` (ya ignorada por `.gitignore`) con permisos privados (`0600`) y escritura atómica.
- Genera un archivo `.sha256` para comprobar integridad después:

```bash
node tools/respaldo/respaldo.mjs --check .blue-codet-backups/<archivo>.json
```

## Si en el futuro pasas a un proyecto propio en Google Cloud
Si decides actualizar (*upgrade*) tu proyecto a un proyecto estándar bajo tu propia facturación e IAM (ver [Starter Tier](https://docs.cloud.google.com/docs/starter-tier) y [Google Cloud Console](https://console.cloud.google.com/welcome)), usa credenciales temporales o **Application Default Credentials** fuera del repositorio (nunca subas `clave.json` a Git ni dentro del proyecto web).
