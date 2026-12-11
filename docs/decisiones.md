# Decisiones de diseño y desarrollo

## 2026-12-11 · Revisión del SDD contra el prototipo v1 (aprobadas por Juan Camilo)

| # | Hallazgo | Decisión |
|---|---|---|
| 1 | El checkout v1 tiene puntos de encuentro y domicilio, y el esquema no los guardaba | Columnas `entrega_tipo`, `punto`, `costo_entrega` en `reservas` |
| 2 | El ingreso por correo del v1 pedía contraseña | Se quita; se usa código `1234` |
| 3 | La semilla del SDD no coincidía con la del v1 | Se usan los datos del v1 |
| 4 | Prohibir `innerHTML` obligaba a reescribir las pantallas | `innerHTML` + `esc()` |
| 5 | R05 dependía del `localStorage` que se elimina | Datos fijos rotulados "de ejemplo" |
| 6 | La hora de cierre de las ofertas no está en el modelo | Se quita |
| 7 | El v1 permitía cancelar reservas separadas | Solo se cancelan las `activa` |
| 8 | Plazo de menos de tres días | Sin Fase 8, E2E reducido, despliegue temprano (SDD §12.1) |

## 2026-12-11 · Fase 0 (recuperación del prototipo)

- `wget` solo descargó 7 archivos (no sigue los `import` de módulos); el resto se bajó siguiendo las rutas del código, incluidas las imágenes de `assets/productos/`, que se arman en JavaScript.
- Netlify había publicado 19 enlaces como `href='/ruta'` sin `.html`; se devolvieron a rutas relativas con `.html`.
- La verificación usa `python3 -m http.server` y no `npx serve`, porque este último pierde los parámetros (`?id=`) al redirigir.

## 2026-12-11 · Fase 1

- Se agrega `GET /api/salud` (no está en la tabla del SDD §8) como verificación de estado para Render.
- `render.yaml` se crea desde ya para hacer el despliegue temprano (SDD §12.1).

## 2026-12-11 · Fase 2 (datos)

- `better-sqlite3` se queda en la versión 12: la 13 exige Node 22 y el proyecto usa Node 20.
- Las fechas `creado_en` usan ISO 8601 con zona (`...Z`) en lugar de `datetime('now')`, para que el navegador no las lea como hora local.
- La semilla calcula "hoy/mañana" en hora de Colombia, aunque el servidor (Render) esté en UTC.
- `viajes.punto_entrega` solo admite `norte` o `centro`, los puntos que ofrece el prototipo.
- `npm run seed` borra y recarga todo; al arrancar el servidor solo se siembra si la base está vacía.
