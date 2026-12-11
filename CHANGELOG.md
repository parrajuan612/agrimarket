# Cambios

## v2 · MVP funcional (Actividad 3, Sprint 3)

### Mejoras de usabilidad (hallazgos de la Actividad 2)

| Hallazgo | Pantalla | Cambio | Requisito | Capturas |
|---|---|---|---|---|
| H1 (severidad 2) | R01, C01 | Se reemplaza por el logo | RNF01 | `C01`, `R01` |
| H2 (severidad 2) | R01, R05 | Un solo nombre: "Mis ventas" | RNF01 | `R01`, `R05` |
| H3 (severidad 3) | R04 | Botón "Ya llegué: marcar llegada" | RF05 · HU03 | `R04` |
| H4 (severidad 3) | P02 | Número parcialmente oculto, reenvío con contador de 30 s y aviso "Modo demo" | RF01 | `P02-codigo` |
| H5 (severidad 2) | R02 | Ayuda "Precio sugerido, puedes cambiarlo" | RF02 · HU01 | `R02-precio` |
| H6 (severidad 2) | C04 | "Harás una reserva por cada camión; pagas a cada productor al recibir" | RF03, RF04 | `C04` |
| H7 (severidad 2) | C01–C08 | "Mis reservas" en la barra inferior; perfil en el encabezado | RF04 | `C08` |
| H8 (severidad 1) | C07 | "Reservar" | RF05 | `C07` |

Las capturas de antes están en `capturas/v1/` y las de después en `capturas/v2/`.

### De prototipo a MVP

| Cambio | Pantalla | Requisito |
|---|---|---|
| Datos en el servidor (API REST + SQLite) en lugar de `localStorage` | Todas | RF01–RF05, RNF04, RNF05 |
| Ingreso y registro con código de verificación; el correo ya no pide contraseña | P02, P03 | RF01 |
| QR real generado por el servidor | C06 | RF04 |
| "Marcar entregado" en los pedidos | R03 | HU01 |
| Estados de carga y error con "Reintentar" | Todas las que cargan datos | RNF01 |
| Se quitan la calificación del productor y la hora de cierre de las ofertas (sin datos que las respalden) | C03, C07 | — |

### Artefactos UX

| Artefacto | Cambio |
|---|---|
| D01 Guía de estilos | Sección de componentes nuevos: aviso "Modo demo", contador de reenvío, cargando y error |
| D02 User Flow | Rama de kilos insuficientes (error 409), atajo "Ya llegué", reenvío de código, cancelar reserva y "Mis reservas" desde la barra |
| D03 Journey Map | Pantallas y soluciones de la v2. Emociones y puntos de dolor pendientes de validar con las pruebas del Sprint 3 |
| D04 Mapa del sitio | Nueva navegación del comprador y página D05 |
| D05 Arquitectura | Página nueva: capas, modelo de datos y API |

## v1 · Prototipo navegable (Actividad 2)

21 pantallas en HTML, CSS y JavaScript con datos simulados en `localStorage`.
