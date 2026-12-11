import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import QRCode from 'qrcode';
import { ErrorApi } from '../errores.js';
import { requiereRol } from '../middleware/auth.js';
import { buscarViaje, formaReservaConsumidor, idDeRuta, precioFinal } from '../consultas.js';
import { PRODUCTOS } from '../productos.js';
import { validar, esquemaReserva } from '../validacion.js';

export const COSTO_DOMICILIO = 6000;

const conQR = async (reserva) => ({ ...reserva, qr: await QRCode.toDataURL(reserva.codigo, { margin: 1, width: 320 }) });
const anioColombia = () => new Date(Date.now() - 5 * 3600_000).getUTCFullYear();
const enKilos = (n) => n.toLocaleString('es-CO', { maximumFractionDigits: 1 });

export default function rutasReservas(db) {
  const rutas = Router();
  const buscar = (id) => db.prepare('SELECT * FROM reservas WHERE id = ?').get(id);

  /* RNF04: todo ocurre en una transacción; si un producto no alcanza, no se descuenta nada. */
  const reservar = db.transaction((consumidorId, d) => {
    const viaje = buscarViaje(db, d.viaje_id);
    if (!viaje) throw new ErrorApi(404, 'No encontramos ese camión');
    if (viaje.estado === 'cerrado') throw new ErrorApi(409, 'Ese viaje ya cerró');

    const leer = db.prepare('SELECT * FROM viaje_productos WHERE id = ? AND viaje_id = ?');
    const descontar = db.prepare(`UPDATE viaje_productos SET kg_disponible = kg_disponible - ?
      WHERE id = ? AND kg_disponible >= ?`);

    const lineas = d.items.map(({ viaje_producto_id: id, kg }) => {
      const p = leer.get(id, viaje.id);
      if (!p) throw new ErrorApi(400, 'Ese producto no va en este camión', { campo: 'items' });
      const nombre = PRODUCTOS[p.producto].nombre.split(' ')[0].toLowerCase();
      const sinKilos = () => new ErrorApi(409, `Solo quedan ${enKilos(p.kg_disponible)} kg de ${nombre}`,
        { campo: 'items', viaje_producto_id: id, disponible: p.kg_disponible });
      if (p.kg_disponible < kg) throw sinKilos();
      if (descontar.run(kg, id, kg).changes !== 1) throw sinKilos();
      const precio = precioFinal(p.precio_kg, p.descuento_pct);
      return { id, kg, precio, subtotal: Math.round(kg * precio) };
    });

    const costo = d.entrega.tipo === 'domicilio' ? COSTO_DOMICILIO : 0;
    const total = lineas.reduce((a, l) => a + l.subtotal, costo);
    // El código depende del id, así que primero se inserta uno temporal.
    const { lastInsertRowid: reservaId } = db.prepare(`INSERT INTO reservas
      (codigo, consumidor_id, viaje_id, metodo_pago, entrega_tipo, punto, costo_entrega, total)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(`tmp-${randomUUID()}`, consumidorId, viaje.id, d.metodo_pago,
      d.entrega.tipo, d.entrega.tipo === 'punto' ? d.entrega.punto : null, costo, total);
    db.prepare('UPDATE reservas SET codigo = ? WHERE id = ?')
      .run(`AGM-${anioColombia()}-${String(reservaId).padStart(4, '0')}`, reservaId);
    const insertarItem = db.prepare(`INSERT INTO reserva_items (reserva_id, viaje_producto_id, kg, precio_kg_aplicado, subtotal)
      VALUES (?, ?, ?, ?, ?)`);
    lineas.forEach((l) => insertarItem.run(reservaId, l.id, l.kg, l.precio, l.subtotal));
    return reservaId;
  });

  /* Solo se cancela una reserva activa; sus kilos vuelven al camión. */
  const cancelar = db.transaction((id) => {
    const { changes } = db.prepare("UPDATE reservas SET estado = 'cancelada' WHERE id = ? AND estado = 'activa'").run(id);
    if (changes !== 1) throw new ErrorApi(409, 'Esta reserva ya no se puede cancelar');
    const devolver = db.prepare('UPDATE viaje_productos SET kg_disponible = kg_disponible + ? WHERE id = ?');
    db.prepare('SELECT viaje_producto_id, kg FROM reserva_items WHERE reserva_id = ?').all(id)
      .forEach((i) => devolver.run(i.kg, i.viaje_producto_id));
  });

  rutas.post('/', requiereRol('consumidor'), async (req, res, next) => {
    try {
      const id = reservar.immediate(req.usuario.id, validar(esquemaReserva, req.body));
      res.status(201).json({ reserva: await conQR(formaReservaConsumidor(db, buscar(id))) });
    } catch (e) { next(e); }
  });

  rutas.get('/mias', requiereRol('consumidor'), async (req, res, next) => {
    try {
      const filas = db.prepare('SELECT * FROM reservas WHERE consumidor_id = ? ORDER BY id DESC').all(req.usuario.id);
      res.json({ reservas: await Promise.all(filas.map((r) => conQR(formaReservaConsumidor(db, r)))) });
    } catch (e) { next(e); }
  });

  rutas.patch('/:id/cancelar', requiereRol('consumidor'), (req, res) => {
    const r = buscar(idDeRuta(req.params.id));
    if (!r) throw new ErrorApi(404, 'No encontramos esa reserva');
    if (r.consumidor_id !== req.usuario.id) throw new ErrorApi(403, 'Esa reserva no es tuya');
    cancelar.immediate(r.id);
    res.json({ reserva: formaReservaConsumidor(db, buscar(r.id)) });
  });

  return rutas;
}
