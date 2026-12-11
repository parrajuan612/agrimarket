import { Router } from 'express';
import { ErrorApi } from '../errores.js';
import { requiereRol } from '../middleware/auth.js';
import { buscarViaje, formaViaje, idDeRuta, viajePropio } from '../consultas.js';
import { validar, esquemaFiltroViajes, esquemaViaje, esquemaEstadoViaje, esquemaLiquidar } from '../validacion.js';

const SIGUIENTE = { en_preparacion: 'en_ruta', en_ruta: 'llego', llego: 'cerrado' };
const sinTildes = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export default function rutasViajes(db) {
  const rutas = Router();

  rutas.get('/', (req, res) => {
    const { q, estado } = validar(esquemaFiltroViajes, req.query);
    let viajes = db.prepare("SELECT * FROM viajes WHERE estado <> 'cerrado' ORDER BY fecha_llegada, id").all()
      .filter((v) => !estado || v.estado === estado)
      .map((v) => formaViaje(db, v));
    if (q) {
      const buscado = sinTildes(q);
      viajes = viajes.filter((v) => [v.origen, v.productor.nombre, ...v.productos.map((p) => p.nombre)]
        .some((t) => sinTildes(t).includes(buscado)));
    }
    res.json({ viajes });
  });

  rutas.get('/:id', (req, res) => {
    const v = buscarViaje(db, idDeRuta(req.params.id));
    if (!v) throw new ErrorApi(404, 'No encontramos ese viaje');
    res.json({ viaje: formaViaje(db, v) });
  });

  rutas.post('/', requiereRol('productor'), (req, res) => {
    const d = validar(esquemaViaje, req.body);
    const crear = db.transaction(() => {
      const { lastInsertRowid: id } = db.prepare(`INSERT INTO viajes (productor_id, origen, punto_entrega, fecha_llegada)
        VALUES (?, ?, ?, ?)`).run(req.usuario.id, d.origen, d.punto_entrega, new Date(d.fecha_llegada).toISOString());
      const insertar = db.prepare(`INSERT INTO viaje_productos (viaje_id, producto, kg_total, kg_disponible, precio_kg)
        VALUES (?, ?, ?, ?, ?)`);
      d.productos.forEach((p) => insertar.run(id, p.producto, p.kg, p.kg, p.precio_kg));
      return id;
    });
    res.status(201).json({ viaje: formaViaje(db, buscarViaje(db, crear())) });
  });

  rutas.patch('/:id/estado', requiereRol('productor'), (req, res) => {
    const viaje = viajePropio(db, idDeRuta(req.params.id), req.usuario.id);
    const { estado } = validar(esquemaEstadoViaje, req.body);
    if (SIGUIENTE[viaje.estado] !== estado) throw new ErrorApi(409, 'El viaje no puede pasar a ese estado');
    db.prepare('UPDATE viajes SET estado = ? WHERE id = ?').run(estado, viaje.id);
    res.json({ viaje: formaViaje(db, buscarViaje(db, viaje.id)) });
  });

  rutas.post('/:id/liquidar', requiereRol('productor'), (req, res) => {
    const viaje = viajePropio(db, idDeRuta(req.params.id), req.usuario.id);
    const { items } = validar(esquemaLiquidar, req.body);
    if (viaje.estado !== 'llego') throw new ErrorApi(409, 'Solo puedes liquidar cuando el camión ya llegó');
    const aplicar = db.prepare('UPDATE viaje_productos SET descuento_pct = ?, imperfecto = ? WHERE id = ? AND viaje_id = ?');
    db.transaction(() => items.forEach((i) => {
      if (aplicar.run(i.descuento_pct, i.imperfecto ? 1 : 0, i.viaje_producto_id, viaje.id).changes !== 1) {
        throw new ErrorApi(400, 'Ese producto no va en este camión', { campo: 'items' });
      }
    }))();
    res.json({ viaje: formaViaje(db, viaje) });
  });

  return rutas;
}
