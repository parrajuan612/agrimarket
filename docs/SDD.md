# SDD — AgriMarket MVP funcional (Actividad 3)

> **Spec-Driven Design Document** para construir con Claude Code el MVP funcional de AgriMarket.
> Proyecto: Análisis y Diseño de Sistemas — Universidad Iberoamericana — Docente: Tatiana Cabrera.
> Autor: Juan Camilo Parra Mancera. Versión: 3.1 (Sprint 3, ajustada el 11 de diciembre de 2026; ver `docs/decisiones.md`). Entrega: domingo 13 de diciembre de 2026, 23:59.

---

## 0. Cómo usar este documento con Claude Code

1. Crea una carpeta vacía `agrimarket/` y abre Claude Code dentro de ella.
2. Copia este archivo en `agrimarket/docs/SDD.md`.
3. Primer prompt sugerido:

```
Lee docs/SDD.md completo. Es la especificación del proyecto. Trabaja fase por fase (sección 12),
en orden. Al terminar cada fase: ejecuta las verificaciones de esa fase, haz un commit con el
mensaje indicado y muéstrame un resumen corto. No pases a la siguiente fase sin mi confirmación.
Empieza por la Fase 0.
```

4. Reglas para Claude Code (copiar también a `CLAUDE.md` en la raíz):
   - El SDD manda. Si algo no está especificado, elegir lo más simple y anotarlo en `docs/decisiones.md`.
   - **No cambiar el diseño visual** (tokens, componentes, tamaños) salvo lo indicado en la sección 7 (mejoras v2).
   - Sin frameworks de frontend. HTML + CSS + JavaScript (ES modules) como en la Actividad 2.
   - Todo texto visible en español de Colombia.
   - Toda regla de negocio se valida **en el servidor**; el frontend solo ayuda.
   - Un commit por tarea del backlog, con el ID: `feat(HU02): validar kg disponibles en servidor`.

---

## 1. Contexto

AgriMarket conecta pequeños productores agrícolas con consumidores urbanos mediante **preventa logística**: el productor publica la carga de su camión antes de viajar y los consumidores reservan fracciones (kg). Al llegar, el sobrante y los productos con imperfecciones estéticas se liquidan con **descuentos dinámicos** (economía circular, cero desperdicio).

| Fase | Entregable | Resultado | Retroalimentación |
|---|---|---|---|
| Sprint 1 (Act. 1) | Análisis, Design Thinking, ERS | 3,75 / 5 | Estructura de RF/RNF, faltan conclusiones, referencias, APA en figuras |
| Sprint 2 (Act. 2) | UI Kit, wireframes, prototipo de 21 pantallas (HTML/CSS/JS + localStorage), pruebas | 4,75 / 5 | **No se evidencia repositorio de GitHub con el código** |
| **Sprint 3 (Act. 3)** | **MVP funcional con backend, pruebas, video, documentación consolidada** | — | — |

**Objetivo del Sprint 3:** convertir el prototipo v1 en un MVP funcional (v2) con **frontend + API REST + base de datos**, aplicar las mejoras de usabilidad H1–H8, publicarlo en GitHub y en internet, y validarlo.

---

## 2. Alcance

### 2.1 Dentro del alcance (MVP v2)
| ID | Funcionalidad | Historia |
|---|---|---|
| RF01 | Registro e inicio de sesión por rol con celular + código (OTP **simulado**) o correo | — |
| RF02 | Productor publica un viaje (asistente de 3 pasos) que se guarda en la base de datos | HU01 |
| RF03 | Catálogo de viajes y detalle del camión leídos desde la API; carrito por camión | HU02 |
| RF04 | Reserva con validación de kg **en el servidor**, descuento de inventario, código `AGM-2026-NNNN` y QR; Mis reservas; cancelar devuelve kg | HU02 |
| RF05 | Productor marca llegada, aplica descuento 10/20/30/50 % y marca imperfectos; aparecen en Ofertas | HU03 |
| — | Productor ve pedidos por separar y los marca como "Separado" / "Entregado" | HU01 (complemento) |
| — | Mejoras de usabilidad H1–H8 de la Actividad 2 | — |

### 2.2 Opcional (solo si sobra tiempo, Fase 8)
- R05 Mis ventas (reportes) calculado con consultas reales a la base de datos.

### 2.3 Fuera del alcance (explícito)
- SMS real (el código se muestra en un aviso "Modo demo"; código fijo `1234` en demo).
- Pasarela de pago (pago contra entrega o transferencia directa, igual que en la Act. 1).
- GPS en tiempo real, notificaciones push, chat, calificaciones.

---

## 3. Requisitos

### 3.1 Requisitos funcionales (formato exigido por la docente)

| ID | Nombre | Descripción | Actor | Prioridad | Entradas | Salidas |
|---|---|---|---|---|---|---|
| RF01 | Autenticación de usuarios | El sistema debe permitir registro e inicio de sesión diferenciado por rol mediante celular o correo, siempre con código de verificación (sin contraseña). | Productor, consumidor | Alta | Rol, nombre, celular/correo, código | Token de sesión; redirección al panel del rol |
| RF02 | Gestión de carga en tránsito | El sistema debe permitir al productor registrar un viaje con origen, punto de entrega, fecha/hora de llegada, productos, kg y precio por kg. | Productor | Alta | Datos del viaje | Viaje persistido y visible en el catálogo; mensaje de éxito |
| RF03 | Catálogo y carrito | El sistema debe listar los viajes activos con su inventario disponible y permitir agregar fracciones (kg) a un carrito agrupado por camión. | Consumidor | Alta | Viaje, producto, kg | Carrito actualizado |
| RF04 | Generación de reservas | El sistema debe validar disponibilidad en el servidor, descontar los kg, generar un comprobante con código único y QR, y mostrar el pedido al productor. | Consumidor, productor | Alta | Carrito, punto de entrega, método de pago | Reserva `AGM-2026-NNNN`; inventario actualizado |
| RF05 | Descuentos dinámicos | El sistema debe permitir al productor, con el camión en estado "Llegó", aplicar un descuento (10/20/30/50 %) al inventario restante y marcar productos imperfectos. | Productor | Media | Viaje, productos, % | Productos visibles en Ofertas con precio rebajado |

### 3.2 Requisitos no funcionales

| ID | Nombre | Categoría | Criterio de aceptación | Prioridad |
|---|---|---|---|---|
| RNF01 | Accesibilidad rural | Usabilidad | Contraste WCAG 2.1 AA (≥ 4,5:1); texto ≥ 16 px (18 px tema productor); áreas táctiles ≥ 48 px (64 px productor); foco visible | Alta |
| RNF02 | Rendimiento | Eficiencia | Catálogo ≤ 3 s en 3G simulado; página ≤ 150 KB sin fuente; respuesta API ≤ 300 ms local | Alta |
| RNF03 | Diseño responsivo | Portabilidad | Sin desplazamiento horizontal a 360, 768 y 1440 px | Alta |
| RNF04 | Integridad de datos | Confiabilidad | Reserva atómica (transacción): nunca kg disponibles < 0, aun con dos reservas simultáneas | Alta |
| RNF05 | Seguridad básica | Seguridad | Validación de entradas en servidor; consultas parametrizadas (sin SQL injection); endpoints protegidos por rol; HTML escapado al renderizar | Alta |
| RNF06 | Mantenibilidad | Mantenibilidad | Código en GitHub; README con instrucciones; pruebas automatizadas ejecutables con `npm test` | Media |

### 3.3 Historias de usuario y criterios de aceptación (Gherkin)

**HU01 — Publicación de viaje (Productor)**
*Como productor agrícola, quiero registrar los kilos que llevo en mi camión antes de salir, para asegurar ventas por anticipado.*
- Dado un productor autenticado, cuando completa los 3 pasos (productos → kg y precio → llegada) y pulsa "Publicar", entonces el viaje se guarda en la base de datos con estado `en_preparacion`.
- Entonces aparece el mensaje de éxito "¡Tu viaje fue publicado!".
- Y el viaje aparece de inmediato en C02 para cualquier consumidor (otro navegador/dispositivo).
- Si falta un campo obligatorio o kg ≤ 0 o precio ≤ 0, el servidor responde 400 y el formulario muestra el error junto al campo.

**HU02 — Reserva de productos (Consumidor)**
*Como consumidor urbano, quiero reservar una cantidad exacta de un camión en ruta, para asegurar mi compra antes de que se agote.*
- El selector permite ingresar kg en pasos de 0,5.
- Si pide más kg de los disponibles, el frontend lo impide y, si se fuerza la petición, el servidor responde 409 con "Solo quedan X kg de papa".
- Al confirmar se genera un recibo con código, QR, punto de encuentro, fecha de llegada y total.
- El inventario del viaje disminuye y el productor ve el pedido en R03.

**HU03 — Aplicación de descuentos (Economía circular)**
*Como productor, quiero liquidar mis sobrantes con un toque al llegar, para no perder la mercancía.*
- Solo es posible si el viaje está en estado `llego`; si no, R04 muestra el botón "Ya llegué: marcar llegada" (mejora H3).
- Al aplicar un %, los productos aparecen en C07 con precio original tachado, nuevo precio y etiqueta "-30 %".
- Los marcados como imperfectos muestran "Imperfecto pero 100 % fresco".

---

## 4. Arquitectura

```
┌─────────────────────────┐      fetch (JSON)      ┌───────────────────────────┐
│  Frontend (public/)      │ ─────────────────────► │  API REST (Express)        │
│  HTML + CSS + JS modules │ ◄───────────────────── │  /api/*  + middleware auth │
│  UI Kit de la Act. 2     │   Authorization:       │  validación de entradas    │
│  localStorage: solo      │   Bearer <token>       └─────────────┬─────────────┘
│  token y carrito         │                                      │ better-sqlite3
└─────────────────────────┘                                      ▼   (transacciones)
       servido por el mismo Express                      ┌───────────────────┐
       (mismo origen, sin CORS)                          │  SQLite           │
                                                         │  data/agrimarket.db│
                                                         └───────────────────┘
```

**Stack**
| Capa | Tecnología | Motivo |
|---|---|---|
| Frontend | HTML5, CSS3 (tokens), JavaScript ES modules | Continuidad con la Act. 2 y coherencia con Figma |
| Backend | Node.js 20 + Express 4 | Simple, explicable en el video |
| Base de datos | SQLite con `better-sqlite3` | Cero configuración, transacciones síncronas |
| Validación | `zod` | Esquemas claros por endpoint |
| QR | `qrcode` (generado en servidor como data URL) | Sin dependencias externas en el cliente |
| Pruebas | `node:test` + `supertest` (API), Playwright (E2E y capturas) | Evidencia automática |
| Despliegue | Render (Web Service gratuito), un solo servicio | Frontend y API en la misma URL |
| Control de versiones | Git + GitHub + GitHub Projects | Requisito de la docente |

> **Nota de despliegue:** en el plan gratuito de Render el disco es efímero: la base se reinicia en cada despliegue o reinicio y se recarga con `seed`. Es aceptable para un MVP académico y se documenta como limitación. El servicio "se duerme" tras inactividad: abrir la URL ~1 minuto antes de grabar el video.

---

## 5. Estructura del proyecto

```
agrimarket/
├── CLAUDE.md
├── README.md                 # qué es, cómo ejecutar, usuarios demo, enlaces
├── CHANGELOG.md              # v1 (Act. 2) → v2 (Act. 3), con H1–H8
├── package.json
├── render.yaml
├── .gitignore                # node_modules, data/*.db, test-results, .env
├── server/
│   ├── app.js                # crea la app Express (exportada para tests)
│   ├── index.js              # arranca el servidor (PORT)
│   ├── db.js                 # conexión, aplica schema.sql, PRAGMA foreign_keys=ON
│   ├── schema.sql
│   ├── seed.js               # datos demo (sección 6.3)
│   ├── middleware/auth.js    # requiereSesion, requiereRol('productor'|'consumidor')
│   ├── validacion.js         # esquemas zod
│   └── routes/
│       ├── auth.js
│       ├── viajes.js
│       ├── reservas.js
│       ├── ofertas.js
│       └── productor.js
├── public/                   # frontend recuperado de Netlify y adaptado
│   ├── index.html, bienvenida.html, login.html, registro.html
│   ├── consumidor/  (C01–C08)
│   ├── productor/   (R01–R05)
│   ├── diseno/      (D01–D04 + D05 arquitectura nueva)
│   ├── css/  tokens.css, base.css, componentes.css, pantallas.css, wireframe.css
│   ├── js/   api.js (NUEVO), sesion.js, carrito.js, componentes.js, pantallas/*.js
│   └── assets/
├── tests/
│   ├── api.test.js
│   └── e2e/  consumidor.spec.js, productor.spec.js, capturas.spec.js
├── capturas/  v1/ (antes)  v2/ (después)
└── docs/
    ├── SDD.md
    ├── decisiones.md
    ├── backlog.md
    ├── retrospectivas.md
    └── pruebas-usabilidad.md
```

---

## 6. Datos

### 6.1 Esquema (`server/schema.sql`)

```sql
CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rol TEXT NOT NULL CHECK (rol IN ('productor','consumidor')),
  nombre TEXT NOT NULL,
  celular TEXT UNIQUE,            -- 10 dígitos, empieza por 3
  correo TEXT UNIQUE,
  municipio TEXT,
  finca TEXT,                     -- solo productor
  verificado INTEGER NOT NULL DEFAULT 0,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS codigos_verificacion (
  destino TEXT PRIMARY KEY,       -- celular o correo
  codigo TEXT NOT NULL,
  expira_en TEXT NOT NULL,
  intentos INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sesiones (
  token TEXT PRIMARY KEY,         -- crypto.randomBytes(32).toString('hex')
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  expira_en TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS viajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  productor_id INTEGER NOT NULL REFERENCES usuarios(id),
  origen TEXT NOT NULL,
  punto_entrega TEXT NOT NULL,
  fecha_llegada TEXT NOT NULL,    -- ISO 8601
  estado TEXT NOT NULL DEFAULT 'en_preparacion'
    CHECK (estado IN ('en_preparacion','en_ruta','llego','cerrado')),
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS viaje_productos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  viaje_id INTEGER NOT NULL REFERENCES viajes(id) ON DELETE CASCADE,
  producto TEXT NOT NULL,         -- clave del catálogo de productos (papa, tomate…)
  kg_total REAL NOT NULL CHECK (kg_total > 0),
  kg_disponible REAL NOT NULL CHECK (kg_disponible >= 0),
  precio_kg INTEGER NOT NULL CHECK (precio_kg > 0),   -- pesos COP
  descuento_pct INTEGER NOT NULL DEFAULT 0 CHECK (descuento_pct IN (0,10,20,30,50)),
  imperfecto INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reservas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo TEXT NOT NULL UNIQUE,    -- AGM-2026-0001
  consumidor_id INTEGER NOT NULL REFERENCES usuarios(id),
  viaje_id INTEGER NOT NULL REFERENCES viajes(id),
  metodo_pago TEXT NOT NULL CHECK (metodo_pago IN ('contra_entrega','transferencia')),
  estado TEXT NOT NULL DEFAULT 'activa'
    CHECK (estado IN ('activa','separada','entregada','cancelada')),
  entrega_tipo TEXT NOT NULL CHECK (entrega_tipo IN ('punto','domicilio')),
  punto TEXT CHECK (punto IN ('norte','centro')),       -- NULL si es domicilio
  costo_entrega INTEGER NOT NULL DEFAULT 0,             -- domicilio: 6000 por camión
  total INTEGER NOT NULL,          -- productos + costo_entrega
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reserva_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reserva_id INTEGER NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
  viaje_producto_id INTEGER NOT NULL REFERENCES viaje_productos(id),
  kg REAL NOT NULL CHECK (kg > 0),
  precio_kg_aplicado INTEGER NOT NULL,
  subtotal INTEGER NOT NULL
);
```

El catálogo de tipos de producto (nombre, ícono SVG, precio sugerido) se queda como constante en `public/js/productos.js` y se duplica en `server/productos.js` para validar la clave.

### 6.2 Diagrama entidad-relación
Generar en `docs/modelo-datos.md` un diagrama **Mermaid `erDiagram`** con las 7 tablas, para incluirlo en la documentación.

### 6.3 Datos semilla (`npm run seed`, también al arrancar si la base está vacía)
Se usan los datos del prototipo v1 (`public/js/datos.js`) para comparar v1 y v2 con la misma información.
- Productores: **Don José Ramírez** (3105550101, `jose@agrimarket.co`, Fusagasugá, Asociación Agrosiempre, verificado), **Doña Marina Chaparro** (3105550102, Ubaté, Finca La Esperanza, verificada), **Hernán Rojas** (3105550103, Zipaquirá, Finca El Rosal).
- Consumidora: **Laura Gómez** (3105551234, `laura@agrimarket.co`). Clientes adicionales para R03: Camila Torres y Restaurante El Surco.
- Viajes (kg totales / vendidos):
  - `en_ruta`, Don José, llega mañana 6:00: papa 200/130, tomate 150/105, cebolla 150/85 (500 kg en el camión, 320 vendidos).
  - `llego`, Doña Marina: mora 60/40, lulo 40/25, zanahoria 100/70, todos con 30 %; zanahoria imperfecta.
  - `en_preparacion`, Hernán, llega pasado mañana 5:30: mazorca 120/14, aguacate 80/10.
- Reservas: las 4 del v1 (`AGM-2026-0001` a `0004`) más una entregada y una cancelada de Laura.
- Las fechas se calculan relativas al día en que se carga la semilla.
- Código demo para todos: `1234`.

---

## 7. Mejoras de usabilidad v2 (hallazgos de la Actividad 2)

Cada una en su propio commit `fix(Hn): …`, con captura antes (v1) y después (v2) en `capturas/`.

| ID | Pantalla | Cambio | Severidad |
|---|---|---|---|
| H3 | R04 | Si el viaje no ha llegado, mostrar el botón "Ya llegué: marcar llegada" que llama a `PATCH /api/viajes/:id/estado` y habilita la liquidación sin salir de la pantalla | 3 |
| H4 | P02 | Texto "Te enviamos un código por SMS al 310 *** 0101" + enlace "Reenviar código" con contador de 30 s; aviso "Modo demo: tu código es 1234" | 3 |
| H1 | R01, C01 | Quitar la flecha "Atrás" en los paneles principales; mostrar el logo | 2 |
| H2 | R01, R05 | Unificar el nombre "Mis ventas" en botón, pestaña y título | 2 |
| H5 | R02 | El precio por kg es un campo editable prellenado con la ayuda "Precio sugerido, puedes cambiarlo" | 2 |
| H6 | C04 | Mensaje "Harás una reserva por cada camión; pagas a cada productor al recibir" | 2 |
| H7 | C01–C08 | "Mis reservas" en la navegación inferior en lugar de "Perfil" (el perfil pasa al encabezado) | 2 |
| H8 | C07 | Texto del botón: "Reservar" | 1 |

---

## 8. API REST

Prefijo `/api`. JSON. Errores con forma `{ "error": "mensaje para el usuario", "campo": "opcional" }`.
Autenticación: cabecera `Authorization: Bearer <token>`.

| Método | Ruta | Rol | Descripción | Códigos |
|---|---|---|---|---|
| POST | `/auth/solicitar-codigo` | público | `{destino}` → genera código (en demo, `1234`), expira en 10 min | 200, 400 |
| POST | `/auth/registro` | público | `{rol, nombre, celular?, correo?, municipio?, finca?, codigo}` → crea usuario + sesión | 201, 400, 409 (ya existe) |
| POST | `/auth/ingresar` | público | `{destino, codigo}` → sesión | 200, 401 |
| POST | `/auth/salir` | sesión | elimina la sesión | 204 |
| GET | `/auth/yo` | sesión | usuario actual | 200, 401 |
| GET | `/viajes` | público | viajes `en_preparacion`/`en_ruta`/`llego` con productos, productor y % vendido. Filtros `?q=papa&estado=en_ruta` | 200 |
| GET | `/viajes/:id` | público | detalle del camión | 200, 404 |
| POST | `/viajes` | productor | crea viaje + productos (HU01) | 201, 400 |
| PATCH | `/viajes/:id/estado` | productor dueño | `{estado}`; transiciones válidas: preparación→ruta→llegó→cerrado | 200, 403, 409 |
| POST | `/viajes/:id/liquidar` | productor dueño | `{items:[{viaje_producto_id, descuento_pct, imperfecto}]}`; solo si `llego` (HU03) | 200, 403, 409 |
| GET | `/ofertas` | público | productos con descuento > 0 o imperfectos y kg > 0 | 200 |
| POST | `/reservas` | consumidor | `{viaje_id, items:[{viaje_producto_id, kg}], metodo_pago, entrega:{tipo, punto?}}` (el costo lo calcula el servidor); **transacción**: verifica y descuenta kg, aplica precio con descuento, genera código y QR (HU02) | 201, 400, 409 (sin kg) |
| GET | `/reservas/mias` | consumidor | mis reservas con estado, código y QR | 200 |
| PATCH | `/reservas/:id/cancelar` | consumidor dueño | solo si `activa`; devuelve los kg al inventario (transacción) | 200, 403, 409 |
| GET | `/productor/viajes` | productor | mis viajes con kg vendidos/disponibles y pedidos | 200 |
| PATCH | `/productor/reservas/:id/estado` | productor dueño del viaje | `separada` / `entregada` | 200, 403 |
| GET | `/productor/reportes` | productor | *(opcional, Fase 8)* kg en preventa, ingresos, % vendido antes de llegar, kg salvados | 200 |

**Regla crítica (RNF04):** `POST /reservas` usa `db.transaction()`. Dentro: para cada ítem lee `kg_disponible`; si alguno es insuficiente, aborta todo y responde 409 indicando el producto y los kg restantes; si no, ejecuta `UPDATE … SET kg_disponible = kg_disponible - ? WHERE id = ? AND kg_disponible >= ?` y verifica `changes === 1`.

**Código de reserva:** `AGM-` + año + `-` + id con 4 dígitos (`AGM-2026-0007`).

---

## 9. Frontend: integración con la API

1. Crear `public/js/api.js` con funciones `api.get/post/patch` que agregan el token, parsean JSON y lanzan un error con el `error` del servidor. Si se recibe un 401, se borra la sesión y se redirige a `login.html`.
2. Reemplazar en cada pantalla el acceso a los datos simulados de localStorage por llamadas a `api.js`. **localStorage queda solo para `token` y `carrito`**.
3. Estados de interfaz en cada pantalla que carga datos: *cargando* (esqueleto), *vacío* (componente estado vacío del UI Kit), *error* (toast con "Reintentar").
4. Proteger páginas: las de `consumidor/` y `productor/` verifican `/auth/yo` y el rol; si no coinciden, redirigen.
5. Se conservan las plantillas `innerHTML` del v1, pero todo texto que venga de la API pasa por `esc()` (RNF05).
6. Quitar del índice P00 el botón "Reiniciar datos de prueba" o cambiarlo por la llamada a un endpoint `POST /api/demo/reiniciar`, habilitado solo con `DEMO=1`.
7. Conservar el modo wireframe (`?wf=1`).
8. Agregar la página **D05 Arquitectura** en `diseno/` con el diagrama de la sección 4 y el modelo de datos.
9. Ingreso por correo: se quita el campo de contraseña y se usa el mismo código que con celular.
10. R05 (si no se hace la Fase 8): conserva datos fijos con el rótulo "Datos de ejemplo".
11. C07: se quita la hora de cierre de las ofertas (no existe en el modelo).
12. Solo se puede cancelar una reserva `activa`; "Separado" no se puede desmarcar.
13. El v1 enlaza sin `.html` (p. ej. `/consumidor/reservas`): `express.static` debe usar `extensions: ['html']`.
14. Carrito con varios camiones: una petición por camión; si una falla, solo ese camión queda en el carrito.

---

## 10. Artefactos UX que se actualizan (exigido por la actividad)

| Artefacto | Página | Cambios v2 |
|---|---|---|
| User Flow | D02 | Rama "kg insuficientes → error 409 → ajustar cantidad"; atajo H3 "Ya llegué" en R04; "Mis reservas" desde la navegación (H7); cancelar reserva; reenviar código (H4) |
| Customer Journey Map | D03 | Etapas con la pantalla real v2, emociones y puntos de dolor ajustados con las pruebas del Sprint 3 |
| Mapa del sitio | D04 | Nueva navegación inferior del consumidor (H7) y la página D05 |
| Guía de estilos | D01 | Componente nuevo: aviso "Modo demo", contador de reenvío, estados cargando/error |

Cada actualización se documenta en `CHANGELOG.md` con el formato *hallazgo → pantalla → cambio → requisito*.

---

## 11. Pruebas

### 11.1 Automatizadas
- **API (`npm test`):** como mínimo:
  - login con código correcto/incorrecto;
  - consumidor no puede crear viajes (403);
  - crear viaje válido (201) e inválido (400);
  - reservar dentro del stock (201, inventario baja);
  - reservar más del stock (409, inventario intacto);
  - **dos reservas simultáneas por el último kg: solo una pasa**;
  - liquidar antes de `llego` (409) y después (200);
  - cancelar devuelve los kg.
- **E2E (Playwright, `npm run e2e`):** recorrido completo del productor (login → nuevo viaje → aparece en el catálogo) y del consumidor (login → reservar 3 kg → comprobante → Mis reservas). Verifica que no haya errores de consola.
- **Capturas (`npm run capturas`):** todas las pantallas a 390 y 1440 px en `capturas/v2/` para la documentación.
- **Accesibilidad:** `@axe-core/playwright` sobre las pantallas principales; 0 violaciones serias o críticas.

### 11.2 Pruebas de usabilidad del MVP
Protocolo en `docs/pruebas-usabilidad.md`:
- **Tareas:** T1–T7 de la Actividad 2 (mismas tareas, para comparar v1 frente a v2), ahora sobre el MVP desplegado.
- **Métricas por tarea:** éxito (sí / con ayuda / no), tiempo, errores, dificultad percibida (SEQ 1–7) y comentario literal.
- **Cierre:** SUS de 10 preguntas (opcional) y una pregunta abierta: "¿Qué cambiarías?".
- **Plantilla de resultados:** tabla por participante; tabla de hallazgos nuevos (H9…) con heurística de Nielsen y severidad; tabla de mejoras implementadas en el Sprint 3 con su commit.
- **Método y participantes:** registrar con honestidad cómo se hizo cada prueba (persona real presencial/remota, o recorrido cognitivo con perfil representativo) para que el documento declare el método real.

---

## 12. Plan de trabajo por fases (Sprint 3 — orden de ejecución)

| Fase | Contenido | Verificación | Commit |
|---|---|---|---|
| **0. Recuperación** | Descargar el prototipo v1 desde `https://exquisite-pasca-ae305b.netlify.app` a `public/`: `wget --mirror --page-requisites --no-parent --convert-links=off`; luego revisar los `.js` y `.html` en busca de rutas referenciadas que wget no siguió (imports de módulos, `fetch`, rutas armadas en JS, sprite SVG, páginas de la Tabla 9: `consumidor/`, `productor/`, `diseno/`, `css/`, `js/`, `assets/`) y descargarlas una por una. Generar las capturas v1 en `capturas/v1/`. | Las 21 pantallas abren localmente con `npx serve public` sin 404 en la consola | `chore: recuperar prototipo v1 desde Netlify` |
| **1. Base** | `git init`, estructura, `package.json`, Express sirviendo `public/`, `.gitignore`, README inicial, CLAUDE.md. Crear el repo en GitHub y hacer push | `npm start` → el prototipo se ve igual que en Netlify | `chore: estructura del proyecto y servidor Express` |
| **2. Datos** | schema.sql, db.js, seed.js, diagrama ER | `npm run seed` crea la base con los datos demo | `feat(datos): esquema SQLite y datos semilla` |
| **3. API** | Rutas de la sección 8, middleware, validación con zod, pruebas de API | `npm test` en verde | un commit por grupo de rutas (`feat(RF01)…`, `feat(HU01)…`, `feat(HU02)…`, `feat(HU03)…`) |
| **4. Integración** | api.js, pantallas conectadas (sección 9) | Flujo HU01 → HU02 → HU03 funciona en dos navegadores distintos (productor y consumidor) | `feat(front): conectar pantallas a la API` |
| **5. Mejoras v2** | H1–H8 (sección 7) + capturas antes/después | Cada H verificable en pantalla | `fix(H3): …` etc. |
| **6. Artefactos UX** | D01–D05 actualizados, CHANGELOG | Páginas de diseño sin errores | `docs(ux): user flow y journey map v2` |
| **7. Calidad y despliegue** | E2E, axe, responsive, render.yaml, despliegue en Render, URL en el README | Tests en verde; la URL pública funciona en un celular | `ci: despliegue en Render` |
| **8. Opcional** | R05 Mis ventas con datos reales | — | `feat(R05): reportes con datos reales` |
| **9. Documentación de apoyo** | `docs/backlog.md`, `docs/retrospectivas.md` (borradores), `docs/pruebas-usabilidad.md` (plantilla), resumen de commits para el documento final | — | `docs: backlog, retrospectivas y protocolo de pruebas` |

---

### 12.1 Calendario y recortes (entrega: domingo 13, 23:59)
- **Viernes 11:** Fases 0 a 3 y un primer despliegue en Render.
- **Sábado 12:** Fases 4, 5 y 7. Código congelado en la noche.
- **Domingo 13:** pruebas de usabilidad, video y documento.
- **Recortes:** sin Fase 8; E2E solo con los dos recorridos de 11.1; cambios mínimos en D01–D05.

---

## 13. Backlog del producto (para GitHub Projects)

Columnas: **Backlog · Sprint 3 · En progreso · En revisión · Hecho**. Etiquetas: `HU01`, `HU02`, `HU03`, `usabilidad`, `infra`, `docs`.

| ID | Ítem | Sprint | Estado esperado al entregar |
|---|---|---|---|
| S1-* | Design Thinking, ERS, CVDS, User Flow, CJM (Act. 1) | 1 | Hecho |
| S2-* | UI Kit, wireframes, prototipo v1, pruebas (Act. 2) | 2 | Hecho |
| S3-01 | Recuperar el prototipo y crear el repositorio | 3 | Hecho |
| S3-02 | Modelo de datos y semilla | 3 | Hecho |
| S3-03 | API de autenticación (RF01) | 3 | Hecho |
| S3-04 | API de viajes (RF02 / HU01) | 3 | Hecho |
| S3-05 | API de reservas transaccional (RF04 / HU02) | 3 | Hecho |
| S3-06 | API de liquidación y ofertas (RF05 / HU03) | 3 | Hecho |
| S3-07 | Integración frontend–API | 3 | Hecho |
| S3-08 | Mejoras H1–H8 | 3 | Hecho |
| S3-09 | Pruebas automatizadas y accesibilidad | 3 | Hecho |
| S3-10 | Despliegue en Render | 3 | Hecho |
| S3-11 | Pruebas de usabilidad del MVP | 3 | Hecho |
| S3-12 | Artefactos UX v2 | 3 | Hecho |
| S3-13 | Video y documentación consolidada | 3 | Hecho |
| B-01 | SMS real (Twilio u operador local) | Futuro | Backlog |
| B-02 | Pasarela de pago (PSE / Nequi) | Futuro | Backlog |
| B-03 | Seguimiento GPS del camión | Futuro | Backlog |
| B-04 | Notificaciones por WhatsApp | Futuro | Backlog |
| B-05 | Calificaciones de productores | Futuro | Backlog |
| B-06 | Reportes avanzados (si R05 no se hace) | Futuro | Backlog |

---

## 14. Retrospectivas (borrador; formato: qué salió bien / qué mejorar / acciones)

- **Sprint 1 (Act. 1):** bien: problema real y propuesta diferenciada (preventa + economía circular). Mejorar: estructura de requisitos, APA, conclusiones y referencias. Acción: plantilla de requisitos en tabla y revisión APA antes de entregar.
- **Sprint 2 (Act. 2):** bien: se atendió el 100 % de la retroalimentación, enfoque design-as-code, 21 pantallas coherentes. Mejorar: no hubo repositorio en GitHub; las pruebas no fueron con usuarios reales; el código solo existía en local (se perdió). Acción: GitHub desde el primer día y pruebas con personas.
- **Sprint 3 (Act. 3):** completar al cierre con lo que realmente pase (qué funcionó del flujo SDD + Claude Code, problemas encontrados y aprendizajes).

---

## 15. Definición de "Terminado" (DoD) del MVP

- [ ] Repositorio público en GitHub con historial de commits por HU y README completo.
- [ ] URL pública funcionando en celular y en computador.
- [ ] HU01, HU02 y HU03 operativas con datos persistidos en SQLite y visibles entre usuarios distintos.
- [ ] Validaciones del servidor probadas (`npm test` en verde, incluida la concurrencia).
- [ ] H1–H8 implementadas, con capturas antes/después.
- [ ] D02 User Flow, D03 Journey Map y D04 mapa del sitio actualizados; D05 arquitectura nueva.
- [ ] Sin desplazamiento horizontal a 360/768/1440 px; axe sin violaciones serias.
- [ ] Protocolo y resultados de pruebas de usabilidad en `docs/pruebas-usabilidad.md`.
- [ ] Backlog en GitHub Projects y retrospectivas de los 3 sprints.

---

## 16. Insumos para los otros dos entregables

**Video (8–10 min):** grabarlo con la URL de Render y los usuarios demo (Don José / Laura, código 1234). Recorrido sugerido: problema y Design Thinking → decisiones de diseño → demo del productor (publicar) → demo del consumidor en otra ventana (reservar, error de kg insuficientes, QR) → productor marca llegada y liquida → Ofertas → pruebas y mejoras v2 → arquitectura y GitHub → valor agregado y cierre. El guion se escribe aparte.

**Documento final consolidado (PDF APA 7):** integra las Act. 1 y 2 corregidas + arquitectura, modelo de datos, API, evidencia de GitHub (repo, commits, Projects), capturas v2, pruebas de usabilidad del MVP, artefactos UX v2, retrospectivas, backlog, enlaces (repo, URL, video), conclusiones y referencias.
