/* ==========================================================================
   AgriMarket · Datos simulados (SDD §10)
   `semilla()` construye los datos iniciales. Las fechas se calculan relativas
   a "hoy" en el momento de crear o reiniciar los datos de prueba.
   ========================================================================== */

export const PRODUCTORES = {
  p1: { id: 'p1', nombre: 'Don José Ramírez', corto: 'Don José', finca: 'Asociación Agrosiempre', municipio: 'Fusagasugá', verificado: true, calificacion: 4.8, resenas: 126, telefono: '3105550101', iniciales: 'JR' },
  p2: { id: 'p2', nombre: 'Doña Marina Chaparro', corto: 'Doña Marina', finca: 'Finca La Esperanza', municipio: 'Ubaté', verificado: true, calificacion: 4.6, resenas: 84, telefono: '3105550102', iniciales: 'MC' },
  p3: { id: 'p3', nombre: 'Hernán Rojas', corto: 'Hernán', finca: 'Finca El Rosal', municipio: 'Zipaquirá', verificado: false, calificacion: 4.2, resenas: 19, telefono: '3105550103', iniciales: 'HR' },
};

/** Usuarios de demostración (botones rápidos de login). */
export const USUARIOS_DEMO = {
  jose: { id: 'jose', rol: 'productor', nombre: 'Don José Ramírez', corto: 'Don José', productorId: 'p1', telefono: '3105550101', correo: 'jose@agrimarket.co', ubicacion: 'Fusagasugá' },
  laura: { id: 'laura', rol: 'consumidor', nombre: 'Laura Gómez', corto: 'Laura', telefono: '3105551234', correo: 'laura@agrimarket.co', ubicacion: 'Chapinero, Bogotá' },
};

/** Catálogo de productos que un productor puede llevar (R02). precio = sugerido por kg. */
export const CATALOGO = [
  { id: 'papa', nombre: 'Papa pastusa', img: 'papa', precio: 2800 },
  { id: 'tomate', nombre: 'Tomate chonto', img: 'tomate', precio: 3500 },
  { id: 'cebolla', nombre: 'Cebolla cabezona', img: 'cebolla', precio: 3000 },
  { id: 'zanahoria', nombre: 'Zanahoria', img: 'zanahoria', precio: 2200 },
  { id: 'mazorca', nombre: 'Mazorca', img: 'mazorca', precio: 2500 },
  { id: 'aguacate', nombre: 'Aguacate hass', img: 'aguacate', precio: 6500 },
  { id: 'mora', nombre: 'Mora', img: 'mora', precio: 7000 },
  { id: 'lulo', nombre: 'Lulo', img: 'lulo', precio: 6000 },
];

export const PUNTOS_ENCUENTRO = [
  { id: 'norte', nombre: 'Punto Norte', detalle: 'Calle 127 con Autopista' },
  { id: 'centro', nombre: 'Punto Centro', detalle: 'Parque de los Periodistas' },
];

export const DOMICILIO = { costo: 6000, detalle: 'Entrega en tu dirección (costo simulado)' };

export const DATOS_PAGO = {
  transferencia: 'Nequi / Daviplata: 310 555 0101 (a nombre del productor)',
};

/** Fecha relativa a hoy: dias=0 hoy, 1 mañana… a las h:m. */
/** Cierre de las ofertas: hoy a las 6:00 p. m.; si falta menos de 1 h (o ya pasó), 3 h desde ahora para que la demo siempre tenga oferta vigente. */
export function cierreOfertas() {
  const c = new Date(); c.setHours(18, 0, 0, 0);
  if (c - new Date() < 3600000) { const n = new Date(); n.setHours(n.getHours() + 3, 0, 0, 0); return n.toISOString(); }
  return c.toISOString();
}
export function fechaRelativa(dias, h, m = 0) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

const prod = (id, total, vendido, extra = {}) => {
  const c = CATALOGO.find((x) => x.id === id);
  return { id, nombre: c.nombre, img: c.img, precio: c.precio, total, vendido, descuento: null, ...extra };
};

export function semilla() {
  const hoy18 = cierreOfertas();
  const dto = { pct: 30, imperfecto: false };

  const viajes = [
    // v1 · 500 kg · 320 vendidos (64%) · En ruta
    { id: 'v1', productorId: 'p1', estado: 'En ruta', llegada: fechaRelativa(1, 6), origen: 'Fusagasugá', puntoEntrega: 'norte', liquidacionHasta: null,
      productos: [prod('papa', 200, 130), prod('tomate', 150, 105), prod('cebolla', 150, 85)] },
    // v2 · ya llegó · liquidación activa 30% sobre lo no vendido
    { id: 'v2', productorId: 'p2', estado: 'Llegó', llegada: fechaRelativa(0, 7), origen: 'Ubaté', puntoEntrega: 'centro', liquidacionHasta: hoy18,
      productos: [prod('mora', 60, 40, { descuento: { ...dto } }), prod('lulo', 40, 25, { descuento: { ...dto } }), prod('zanahoria', 100, 70, { descuento: { ...dto, imperfecto: true } })] },
    // v3 · en preparación · 12% vendido (24 de 200 kg)
    { id: 'v3', productorId: 'p3', estado: 'En preparación', llegada: fechaRelativa(2, 5, 30), origen: 'Zipaquirá', puntoEntrega: 'norte', liquidacionHasta: null,
      productos: [prod('mazorca', 120, 14), prod('aguacate', 80, 10)] },
  ];

  const item = (viajeId, productoId, kg) => {
    const p = viajes.find((v) => v.id === viajeId).productos.find((x) => x.id === productoId);
    return { productoId, nombre: p.nombre, img: p.img, kg, precioUnit: p.precio, ahorroUnit: 0 };
  };
  const reserva = (codigo, viajeId, cliente, items, estado, extra = {}) => {
    const total = items.reduce((a, i) => a + i.kg * i.precioUnit, 0);
    return { codigo, viajeId, clienteId: cliente.id, cliente: cliente.nombre, items, total, ahorro: 0,
      entrega: { tipo: 'punto', punto: 'norte', costo: 0 }, pago: 'contra-entrega', estado, separado: false,
      creada: fechaRelativa(-1, 19), ...extra };
  };
  const laura = USUARIOS_DEMO.laura;
  const reservas = [
    reserva('AGM-2026-0001', 'v1', laura, [item('v1', 'papa', 10), item('v1', 'tomate', 5)], 'Reservada'),
    reserva('AGM-2026-0002', 'v2', laura, [item('v2', 'mora', 3), item('v2', 'zanahoria', 5)], 'Separada',
      { separado: true, entrega: { tipo: 'punto', punto: 'centro', costo: 0 } }),
    // Pedidos de otros clientes en v1 (ver R03 y "3 pedidos nuevos" en R01). Añadidos por el prototipo.
    reserva('AGM-2026-0003', 'v1', { id: 'c3', nombre: 'Camila Torres' }, [item('v1', 'papa', 20), item('v1', 'cebolla', 8)], 'Reservada'),
    reserva('AGM-2026-0004', 'v1', { id: 'c4', nombre: 'Restaurante El Surco' }, [item('v1', 'papa', 25), item('v1', 'tomate', 30), item('v1', 'cebolla', 15)], 'Reservada',
      { pago: 'transferencia', entrega: { tipo: 'punto', punto: 'centro', costo: 0 } }),
  ];

  /** Viajes anteriores del productor p1 para el reporte R05 (solo lectura). */
  const historial = [
    { id: 'h1', fecha: fechaRelativa(-7, 6), destino: 'Bogotá', kgTotal: 480, kgPreventa: 400, kgLiquidacion: 60, kgSinVender: 20, ingresos: 1_320_000 },
    { id: 'h2', fecha: fechaRelativa(-14, 6), destino: 'Bogotá', kgTotal: 520, kgPreventa: 360, kgLiquidacion: 110, kgSinVender: 50, ingresos: 1_240_000 },
    { id: 'h3', fecha: fechaRelativa(-21, 6), destino: 'Bogotá', kgTotal: 450, kgPreventa: 340, kgLiquidacion: 80, kgSinVender: 30, ingresos: 1_090_000 },
    { id: 'h4', fecha: fechaRelativa(-28, 6), destino: 'Bogotá', kgTotal: 500, kgPreventa: 280, kgLiquidacion: 140, kgSinVender: 80, ingresos: 1_010_000 },
    { id: 'h5', fecha: fechaRelativa(-35, 6), destino: 'Bogotá', kgTotal: 400, kgPreventa: 220, kgLiquidacion: 130, kgSinVender: 50, ingresos: 830_000 },
  ];

  return { viajes, reservas, historial };
}
