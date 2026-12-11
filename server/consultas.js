/* Lecturas compartidas entre rutas y forma de las respuestas. */
import { ErrorApi } from './errores.js';
import { PRODUCTOS } from './productos.js';

export const precioFinal = (precio, pct) => Math.round(precio * (1 - pct / 100));

/** Id de la URL: entero positivo o 404. */
export function idDeRuta(valor) {
  if (!/^[1-9]\d{0,8}$/.test(valor)) throw new ErrorApi(404, 'No encontramos lo que buscas');
  return Number(valor);
}

export const formaProducto = (p) => ({
  id: p.id, producto: p.producto, nombre: PRODUCTOS[p.producto].nombre,
  kg_total: p.kg_total, kg_disponible: p.kg_disponible, precio_kg: p.precio_kg,
  descuento_pct: p.descuento_pct, imperfecto: !!p.imperfecto, precio_final: precioFinal(p.precio_kg, p.descuento_pct),
});

/** Viaje con productos, productor (sin datos de contacto) y totales. */
export function formaViaje(db, v) {
  const productos = db.prepare('SELECT * FROM viaje_productos WHERE viaje_id = ? ORDER BY id').all(v.id).map(formaProducto);
  const u = db.prepare('SELECT id, nombre, finca, municipio, verificado FROM usuarios WHERE id = ?').get(v.productor_id);
  const total = productos.reduce((a, p) => a + p.kg_total, 0);
  const disponible = productos.reduce((a, p) => a + p.kg_disponible, 0);
  return {
    id: v.id, origen: v.origen, punto_entrega: v.punto_entrega, fecha_llegada: v.fecha_llegada, estado: v.estado,
    productor: { ...u, verificado: !!u.verificado }, productos,
    kg_total: total, kg_disponible: disponible, kg_vendido: total - disponible,
    pct_vendido: total ? Math.round(((total - disponible) / total) * 100) : 0,
  };
}

export const buscarViaje = (db, id) => db.prepare('SELECT * FROM viajes WHERE id = ?').get(id);

/** El viaje existe y es del productor en sesión. */
export function viajePropio(db, id, productorId) {
  const v = buscarViaje(db, id);
  if (!v) throw new ErrorApi(404, 'No encontramos ese viaje');
  if (v.productor_id !== productorId) throw new ErrorApi(403, 'Ese viaje no es tuyo');
  return v;
}

const itemsDeReserva = (db, reservaId) => db.prepare(`SELECT i.viaje_producto_id, i.kg, i.precio_kg_aplicado, i.subtotal,
    p.producto, p.precio_kg AS precio_kg_original
  FROM reserva_items i JOIN viaje_productos p ON p.id = i.viaje_producto_id WHERE i.reserva_id = ? ORDER BY i.id`)
  .all(reservaId).map((i) => ({ ...i, nombre: PRODUCTOS[i.producto].nombre }));

export const formaReserva = (db, r) => ({
  id: r.id, codigo: r.codigo, viaje_id: r.viaje_id, estado: r.estado, metodo_pago: r.metodo_pago,
  entrega: { tipo: r.entrega_tipo, punto: r.punto, costo: r.costo_entrega }, total: r.total, creado_en: r.creado_en,
  items: itemsDeReserva(db, r.id),
});

/** Reserva como la ve su comprador: incluye el camión y el contacto del productor. */
export function formaReservaConsumidor(db, r) {
  const viaje = db.prepare(`SELECT v.id, v.estado, v.origen, v.fecha_llegada, v.punto_entrega,
      u.nombre, u.finca, u.municipio, u.celular
    FROM viajes v JOIN usuarios u ON u.id = v.productor_id WHERE v.id = ?`).get(r.viaje_id);
  const { nombre, finca, municipio, celular, ...datos } = viaje;
  return { ...formaReserva(db, r), viaje: { ...datos, productor: { nombre, finca, municipio, celular } } };
}
