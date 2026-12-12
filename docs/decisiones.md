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

## 2026-12-11 · Fase 3 (API)

- `solicitar-codigo` responde `registrado: true/false` para que el ingreso pueda avisar "no encontramos una cuenta".
- Un código admite 5 intentos fallidos.
- Los kilos se aceptan en pasos de 0,5 (en viajes y reservas) y la llegada de un viaje nuevo debe ser futura.
- El estado del viaje avanza en orden estricto. Para el botón "Ya llegué" (H3) en un viaje en preparación, la pantalla hará los dos cambios seguidos.
- Los pedidos solo avanzan: `activa` → `separada` → `entregada` (también `activa` → `entregada`).
- Ofertas solo muestra camiones en estado `llego`.
- El teléfono del productor no sale en el catálogo público; solo en las reservas propias.
- La prueba de reservas simultáneas pasa porque SQLite atiende las transacciones de una en una; la condición `kg_disponible >= ?` y el `CHECK` quedan como respaldo.

## 2026-12-11 · Fase 4 (integración)

- `public/js/estado.js` es un adaptador: pide a la API y entrega los datos con la forma que usaba el v1, para no reescribir las vistas.
- En el navegador quedan el token, el carrito y la preferencia de modo wireframe.
- Registro: en el paso "Confirmar" se agregan el campo del código y el aviso "Modo demo" (aprobado por Juan Camilo).
- R03: se agrega el botón "Marcar entregado" (SDD §2.1), que el v1 no tenía.
- C03: se quita la calificación del productor, porque las calificaciones están fuera del alcance y no hay datos.
- R03 "Anteriores" muestra viajes reales; empieza vacío.
- Checkout: los datos de transferencia ya no muestran un número fijo; el celular del productor sale en el comprobante.
- El texto de términos se actualizó: los datos ya se guardan en un servidor.
- El carrito se vacía al ingresar o salir, para no mezclar cuentas.
- Las pruebas E2E usan `@playwright/test` con el Chrome instalado, en el puerto 3187.

## 2026-12-11 · Fase 5 (usabilidad H1–H8)

- H1: en escritorio el logo ya está en la barra superior, así que el encabezado del panel conserva el título.
- H3: el botón "Ya llegué" pide confirmación (como en Mis viajes), porque la llegada no se puede deshacer.
- H4: por correo se muestra el mismo aviso con la dirección parcialmente oculta.
- H7: el perfil es un botón en el encabezado que abre nombre, ubicación y "Cerrar sesión"; las opciones de la barra toman el ancho de su texto para que "Mis reservas" quepa en una línea.

## Fases 6 y 7 · Artefactos UX y calidad

- Las emociones y los puntos de dolor del journey map siguen siendo los de la v1 hasta hacer las pruebas del Sprint 3; la página lo indica.
- La tarjeta de viaje agotado ya no usa transparencia (el contraste no cumplía): se distingue con fondo crema y la insignia "Agotado".
- Las tablas con desplazamiento reciben el foco del teclado y tienen nombre accesible.
- axe se ejecuta en todas las pantallas a 360 y 1440 px; el desplazamiento horizontal se revisa además a 768 px (`tests/e2e/calidad.spec.js`).

## Pruebas de usabilidad simuladas

- Sin tiempo para pruebas con personas, se hizo un recorrido cognitivo simulado con tres perfiles (`scripts/simulacion-perfiles.mjs`). No se inventan tiempos, puntajes ni comentarios; el documento lo declara como simulación.
- Hallazgos H9–H13 corregidos con cambios mínimos de CSS. Las etiquetas de la barra inferior no crecen más de 16 px.
