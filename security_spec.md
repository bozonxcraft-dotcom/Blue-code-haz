# Security Specification — Blue Codet Firestore (`usuarios/{uid}/elementos/{elementoId}`)

## 1. Data Invariants
- Solo los usuarios autenticados con correo verificado (`request.auth.token.email_verified == true`) pueden leer o escribir sus propios documentos.
- `uid` y `elementoId` deben cumplir `^[a-zA-Z0-9_\-]+$` y `<= 128` caracteres.
- `ownerUid` debe coincidir exactamente con el segmento `{uid}` de la ruta y con `request.auth.uid`, y es inmutable tras la creación.
- `tipo` solo acepta `ficha_agente`, `nota` o `elemento`.
- `titulo` (`1..120`), `contenido` (`1..4000`) y `categoria` (`1..60`) tienen límites estrictos.
- `createdAt` y `updatedAt` solo aceptan `request.time` (nunca reloj del cliente); `createdAt` es inmutable.
- No se permiten campos sombra (`keys().hasOnly(...)` en creación y `affectedKeys().hasOnly(...)` en actualización).
- No se almacena correo, teléfono ni imágenes/blobs en Firestore (cero PII en base de datos).
- Las consultas `list` requieren `isValidId(uid)` y `request.query.limit != null && request.query.limit <= 50` para acotar lecturas y cuota.

## 2. "Dirty Dozen" Payloads (all MUST return PERMISSION_DENIED)
1. **Unauthenticated read/write**: `{}` sin `request.auth`.
2. **Unverified email**: `request.auth.token.email_verified == false`.
3. **Cross-user access**: usuario `alice` intentando leer/escribir `/usuarios/bob/elementos/e1`.
4. **Owner spoofing**: `alice` creando en `/usuarios/alice/elementos/e1` con `{ ownerUid: "bob" }`.
5. **Shadow / ghost field on create**: payload válido + `{ isAdmin: true }`.
6. **Shadow / ghost field on update**: actualización válida + `{ role: "admin" }`.
7. **Invalid `tipo` enum**: `{ tipo: "ejecutable" }`.
8. **Oversized `contenido`**: cadena de `4001` caracteres.
9. **Oversized `titulo`**: cadena de `121` caracteres (o vacío `""`).
10. **Forged timestamp**: `createdAt: "2020-01-01T00:00:00Z"` distinto de `request.time`.
11. **Mutated immutable field**: actualización intentando cambiar `ownerUid` o `createdAt`.
12. **Poisoned document ID**: `elementoId` de `200` caracteres o con espacios/símbolos (`"../admin"`).
