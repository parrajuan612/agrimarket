import { Router } from 'express';
import { ErrorApi } from '../errores.js';
import { requiereRol } from '../middleware/auth.js';
import { formaReserva, formaViaje, idDeRuta } from '../consultas.js';
import { validar, esquemaEstadoPedido } from '../validacion.js';

/* Los pedidos solo avanzan: activa → separada → entregada. */
const PERMITIDO = { separada: ['activa'], entregada: ['activa', 'separada'] };

export default function rutasProductor(db) {
  const rutas = Router();
  rutas.use(requiereRol('productor'));

  const pedidos = (viajeId) => db.prepare(`SELECT r.*, u.nombre AS cliente FROM reservas r
      JOIN usuarios u ON u.id = r.consumidor_id WHERE r.viaje_id = ? AND r.estado <> 'cancelada' ORDER BY r.id`)
    .all(viajeId).map((r) => ({ ...formaReserva(db, r), cliente: r.cliente }));

  rutas.get('/viajes', (req, res) => {
    const viajes = db.prepare('SELECT * FROM viajes WHERE productor_id = ? ORDER BY fecha_llegada, id').all(req.usuario.id)
      .map((v) => ({ ...formaViaje(db, v), pedidos: pedidos(v.id) }));
    res.json({ viajes });
  });

  rutas.patch('/reservas/:id/estado', (req, res) => {
    const r = db.prepare(`SELECT r.*, v.productor_id FROM reservas r JOIN viajes v ON v.id = r.viaje_id WHERE r.id = ?`)
      .get(idDeRuta(req.params.id));
    if (!r) throw new ErrorApi(404, 'No encontramos ese pedido');
    if (r.productor_id !== req.usuario.id) throw new ErrorApi(403, 'Ese pedido no es de tus viajes');
    const { estado } = validar(esquemaEstadoPedido, req.body);
    if (!PERMITIDO[estado].includes(r.estado)) throw new ErrorApi(409, 'El pedido no puede pasar a ese estado');
    db.prepare('UPDATE reservas SET estado = ? WHERE id = ?').run(estado, r.id);
    res.json({ reserva: formaReserva(db, db.prepare('SELECT * FROM reservas WHERE id = ?').get(r.id)) });
  });

  return rutas;
}
