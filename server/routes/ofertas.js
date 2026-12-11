import { Router } from 'express';
import { buscarViaje, formaProducto, formaViaje } from '../consultas.js';

export default function rutasOfertas(db) {
  const rutas = Router();

  rutas.get('/', (req, res) => {
    const filas = db.prepare(`SELECT p.* FROM viaje_productos p JOIN viajes v ON v.id = p.viaje_id
      WHERE v.estado = 'llego' AND p.kg_disponible > 0 AND (p.descuento_pct > 0 OR p.imperfecto = 1)
      ORDER BY v.id, p.id`).all();
    const viajes = new Map();
    const ofertas = filas.map((p) => {
      if (!viajes.has(p.viaje_id)) {
        const { productos, ...viaje } = formaViaje(db, buscarViaje(db, p.viaje_id));
        viajes.set(p.viaje_id, viaje);
      }
      return { ...formaProducto(p), viaje: viajes.get(p.viaje_id) };
    });
    res.json({ ofertas });
  });

  return rutas;
}
