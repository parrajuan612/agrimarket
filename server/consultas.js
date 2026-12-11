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
