# Agente local de Blue Codet en el computador de casa

Este agente funciona **únicamente** en tu computador (por ejemplo, 8 GB de RAM, sin tarjeta gráfica, ~200 GB libres). En Google AI Studio solo se guarda el código y la vista previa muestra **«Agente disponible solo en casa»** sin fallar.

## 1. Instalar lo necesario (una sola vez)
1. **Node.js 22 o superior** (incluye `node:sqlite` con búsqueda FTS5, sin compilar librerías nativas).
2. **Ollama** (se queda escuchando solo en `127.0.0.1:11434`, nunca expuesto a internet).
3. Descarga el modelo liviano:
   ```bash
   ollama pull nemotron-3-nano:4b
   ```

## 2. Compilar y arrancar Blue Codet en casa
Desde la carpeta del repositorio completo:
```bash
npm install
npm run build
npm run agent
```
*(Opcional)* Si quieres fijar tu contraseña por variable de entorno antes de arrancar:
```bash
AGENT_ADMIN_PASSWORD="tu-clave-segura-aqui" npm run agent
```
Si no la defines, la primera vez que abras **Ajustes → Administración → Agente** te pedirá crear tu contraseña inicial (mínimo 8 caracteres) y la guardará cifrada con `scrypt` en `data/agent.db` (excluido de Git).

## 3. Activar en la app
1. Abre `http://127.0.0.1:4173` en tu computador.
2. Pulsa el ícono de **Ajustes** (arriba a la derecha).
3. Activa **Repositorio completo** y entra con tu contraseña de Administración.

## 4. Usar desde el celular por el Wi-Fi de casa
1. Al ejecutar `npm run agent`, la consola imprime la dirección de tu red local (ejemplo: `http://192.168.1.25:4173`).
2. Conecta tu celular al **mismo Wi-Fi de casa** y abre esa dirección en el navegador.
3. **No abras puertos del router hacia internet.** Ollama solo acepta llamadas del propio computador a través del servidor local de Node.

## Etapas incluidas
1. Servidor local y chat en tiempo real (streaming) con Ollama (`nemotron-3-nano:4b`, cola de 1 tarea a la vez, descarga tras inactividad).
2. Memoria SQLite + búsqueda FTS5 + Administración protegida con contraseña.
3. Detección de errores (`tsc --noEmit` y `npm test` sin usar shell).
4. Predicciones incrementales (cadenas de Markov + frecuencias con aceptar/descartar).
5. Propuestas de cambios con vista previa de diferencias, punto de respaldo y botón **Deshacer**.
6. Acceso por Wi-Fi de casa desde el celular.
