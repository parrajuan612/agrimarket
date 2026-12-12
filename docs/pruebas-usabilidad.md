# Pruebas de usabilidad del MVP (Sprint 3)

## Método declarado

**No se hicieron pruebas con personas.** Por falta de tiempo antes de la entrega se hizo un **recorrido cognitivo simulado con tres perfiles representativos**, ejecutado sobre la aplicación real con el script `scripts/simulacion-perfiles.mjs`. Un navegador automatizado, en un celular de 390 px y con toques táctiles, hizo las siete tareas con la letra agrandada según el perfil, y midió si la tarea se completa, cuántos toques y textos exige, el tamaño de los botones, el desplazamiento horizontal y los textos cortados.

Por eso **no se registran tiempos, puntajes SEQ/SUS ni comentarios**: no hubo personas que los dieran. Las tablas de resultados con participantes reales (más abajo) siguen vacías para llenarlas si se hacen esas pruebas.

| Perfil | Quién representa | Condición simulada |
|---|---|---|
| A | Adulto mayor (63 años), ve poco y es poco ágil con el celular | Letra ×2 |
| B | Adulta (56 años), usa bien el celular pero ve poco | Letra ×1,5 |
| C | Adulta joven (35 años), nativa digital | Letra ×1 (sin cambios) |

## Qué puede y qué no puede detectar

- **Puede:** controles tapados o imposibles de tocar, texto que se sale de la pantalla, botones demasiado pequeños, tareas que no se pueden completar, cantidad de pasos.
- **No puede:** si el texto se entiende, si la persona duda o se equivoca de camino, cuánto tarda, qué siente. Esos hallazgos solo salen con personas.

## Tareas

Son siete tareas sobre los recorridos principales. **Pendiente:** cruzarlas con las T1–T7 de la Actividad 2 para poder comparar la v1 con la v2.

| Tarea | Enunciado |
|---|---|
| T1 | Ingresar como comprador con el celular y el código |
| T2 | Encontrar un viaje y abrir su detalle |
| T3 | Reservar 3 kg de papa y obtener el código |
| T4 | Encontrar la reserva en "Mis reservas" |
| T5 | Pedir más kilos de los que quedan y entender el aviso |
| T6 | Productor: ingresar y publicar un viaje |
| T7 | Productor: marcar la llegada y activar una liquidación |

## Resultados de la simulación

**Primera ejecución** (antes de corregir), perfil A: T6 **falla** porque la barra inferior tapa el botón "Continuar", y hay desplazamiento horizontal en el panel (16 px), el detalle del viaje (11 px) y Nuevo viaje (16 px). Perfiles B y C: todas las tareas se completan; el enlace "Ver todos / Ver todas" mide 70×24 px (perfil C) y 105×36 px (perfil B), por debajo de los 44 px recomendados.

**Segunda ejecución** (después de corregir, commit `28923f4`):

| Tarea | Toques | Textos escritos (caracteres) | Perfil A (×2) | Perfil B (×1,5) | Perfil C (×1) |
|---|---|---|---|---|---|
| T1 | 2 | 14 | Completa | Completa | Completa |
| T2 | 1 | 0 | Completa | Completa | Completa |
| T3 | 4 | 1 | Completa | Completa | Completa |
| T4 | 1 | 0 | Completa | Completa | Completa |
| T5 | 4 | 2 | Completa | Completa | Completa |
| T6 | 6 | 21 | Completa | Completa | Completa |
| T7 | 4 | 0 | Completa | Completa | Completa |

Los toques son un mínimo: el script salta de una pantalla a otra por dirección en algunos pasos. En las tres ejecuciones no hubo desplazamiento horizontal ni botones por debajo de 44 px. Los datos completos están en `docs/evidencia/simulacion-perfiles.json` y una captura del perfil A en `docs/evidencia/simulacion-perfil-A.png`.

## Hallazgos de la simulación

La severidad (0 a 4, escala de Nielsen) es una estimación del autor, no una medición con usuarios.

| ID | Hallazgo | Pantalla | Heurística de Nielsen | Severidad | Corrección |
|---|---|---|---|---|---|
| H9 | Con letra grande, la barra inferior se ensancha y tapa el botón "Continuar"; no se puede publicar el viaje | Nuevo viaje | Flexibilidad y eficiencia de uso | 3 | Etiquetas de la barra con tamaño máximo de 16 px, espacio inferior que crece con la letra |
| H10 | Con letra grande, la pantalla se desplaza hacia los lados | Panel, detalle del viaje, Nuevo viaje | Estética y diseño minimalista | 2 | Cabeceras de sección que pasan a otra línea; insignias y selector de productos que se encogen |
| H11 | El enlace "Ver todos / Ver todas" mide menos de 44 px de alto | Panel del comprador | Prevención de errores | 2 | Altura táctil de 44 px |
| H12 | Los botones 10 %, 20 %, 30 % y 50 % se cortan con letra grande | Liquidar | Estética y diseño minimalista | 2 | Tamaño de letra máximo de 24 px |
| H13 | A 390 px, la vista previa de un producto imperfecto ensanchaba la pantalla y los botones de descuento no cabían; el botón "Activar liquidación" no se podía tocar | Liquidar | Prevención de errores | 3 | Insignia que parte el texto y botones que se encogen (`fix(S3-09)`) |

H13 salió de probar la aplicación ya publicada en Render, no de la simulación por perfiles.

**Limitación que queda:** con letra ×2, las etiquetas de la barra inferior se quedan en 16 px, más pequeñas que el resto del texto. Es el máximo que cabe en una barra de cinco opciones.

## Siguiente paso recomendado

Hacer al menos una prueba real corta con alguien de cada perfil, con el protocolo de abajo, y agregar lo encontrado como H14 en adelante. Hasta entonces, el documento final debe decir que las pruebas fueron simuladas.

# Protocolo para pruebas con personas

## Preparación

- Aplicación publicada en Render, abierta en el celular del participante o en uno prestado.
- Usuarios de demostración: Don José (3105550101) y Laura (3105551234), código 1234.
- Antes de cada participante, reiniciar los datos de demostración.
- Pedir permiso para anotar o grabar. No registrar nombres completos ni datos personales.
- Explicar que se evalúa la aplicación y no a la persona, y pedirle que piense en voz alta.

## Tareas

Son las mismas T1–T7 de la Actividad 2, para comparar la v1 con la v2.

| Tarea | Enunciado (copiarlo de la Actividad 2) |
|---|---|
| T1 | |
| T2 | |
| T3 | |
| T4 | |
| T5 | |
| T6 | |
| T7 | |

## Método y participantes

| Participante | Perfil | Método (presencial, remoto o recorrido cognitivo) | Fecha | Dispositivo |
|---|---|---|---|---|
| P1 | | | | |
| P2 | | | | |
| P3 | | | | |

## Resultados por participante

Éxito: sí, con ayuda o no. Dificultad percibida (SEQ): de 1 (muy difícil) a 7 (muy fácil). Copiar la tabla por cada participante.

### P1

| Tarea | Éxito | Tiempo (s) | Errores | SEQ (1–7) | Comentario literal |
|---|---|---|---|---|---|
| T1 | | | | | |
| T2 | | | | | |
| T3 | | | | | |
| T4 | | | | | |
| T5 | | | | | |
| T6 | | | | | |
| T7 | | | | | |

**¿Qué cambiarías?**

SUS (opcional): puntaje ___

## Hallazgos nuevos

Severidad de Nielsen: 0 (no es problema) a 4 (catástrofe).

| ID | Hallazgo | Pantalla | Heurística de Nielsen | Severidad | Participantes |
|---|---|---|---|---|---|
| H9 | | | | | |

## Mejoras implementadas en el Sprint 3

| Hallazgo | Cambio | Commit |
|---|---|---|
| H1 | Logo en lugar de "Atrás" en los paneles | `f8afed3` |
| H2 | Un solo nombre: "Mis ventas" | `b074952` |
| H3 | Marcar la llegada desde Liquidar | `84d9ea3` |
| H4 | Aviso de modo demo y reenvío con contador | `06f95c3` |
| H5 | El precio sugerido se puede cambiar | `244368b` |
| H6 | Explicación de la reserva y el pago por camión | `ee843c6` |
| H7 | "Mis reservas" en la navegación y perfil en el encabezado | `0e603fb`, `4b3e9bb` |
| H8 | Botón "Reservar" en Ofertas | `5c86bcc` |
