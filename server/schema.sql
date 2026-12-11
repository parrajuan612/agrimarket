-- AgriMarket · esquema (SDD §6.1). Las fechas se guardan en ISO 8601 UTC.
CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rol TEXT NOT NULL CHECK (rol IN ('productor','consumidor')),
  nombre TEXT NOT NULL,
  celular TEXT UNIQUE,            -- 10 dígitos, empieza por 3
  correo TEXT UNIQUE,
  municipio TEXT,
  finca TEXT,                     -- solo productor
  verificado INTEGER NOT NULL DEFAULT 0,
  creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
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
  punto_entrega TEXT NOT NULL CHECK (punto_entrega IN ('norte','centro')),
  fecha_llegada TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'en_preparacion'
    CHECK (estado IN ('en_preparacion','en_ruta','llego','cerrado')),
  creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS viaje_productos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  viaje_id INTEGER NOT NULL REFERENCES viajes(id) ON DELETE CASCADE,
  producto TEXT NOT NULL,         -- clave del catálogo (server/productos.js)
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
  costo_entrega INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,         -- productos + costo_entrega
  creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS reserva_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reserva_id INTEGER NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
  viaje_producto_id INTEGER NOT NULL REFERENCES viaje_productos(id),
  kg REAL NOT NULL CHECK (kg > 0),
  precio_kg_aplicado INTEGER NOT NULL,
  subtotal INTEGER NOT NULL
);
