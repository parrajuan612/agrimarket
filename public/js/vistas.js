/* AgriMarket · Fragmentos de vista compartidos entre pantallas (une estado + componentes) */
import { tarjetaViaje, tarjetaProducto, insignia, icono, esc, cop, kg, urlPagina } from './componentes.js';
import { resumenViaje, estadoTarjeta, disponible, precioFinal, obtenerViaje, obtenerProductor, formatoLlegada, PUNTOS_ENCUENTRO } from './estado.js';

export const hrefViaje = (id) => urlPagina(`consumidor/viaje-detalle.html?id=${id}`);
export const hrefConfirmacion = (codigos, nueva = false) => urlPagina(`consumidor/confirmacion.html?codigos=${[].concat(codigos).join(',')}${nueva ? '&nueva=1' : ''}`);

export const tarjetaDeViaje = (v) => tarjetaViaje(resumenViaje(v), { href: hrefViaje(v.id), estadoTarjeta: estadoTarjeta(v) });

/** Producto de un viaje → datos de TarjetaProducto. */
export function datosProducto(p) {
  const d = !!p.descuento;
  return { id: p.id, nombre: p.nombre, img: p.img, precio: p.precio, precioDescuento: d ? precioFinal(p) : null, pct: p.descuento?.pct, disponible: disponible(p), imperfecto: p.descuento?.imperfecto };
}
export const tarjetaDeProducto = (p, opciones) => tarjetaProducto(datosProducto(p), opciones);

export function insigniaReserva(estado) {
  return insignia({ Reservada: 'reservada', Separada: 'separada', Entregada: 'entregada', Cancelada: 'cancelada' }[estado] ?? 'reservada', estado);
}

/** Texto del lugar de entrega de una reserva. */
export function lugarEntrega(r) {
  if (r.entrega.tipo === 'domicilio') return { titulo: 'Domicilio', detalle: 'En tu dirección' };
  const v = obtenerViaje(r.viajeId);
  const pt = PUNTOS_ENCUENTRO.find((x) => x.id === (r.entrega.punto ?? v?.puntoEntrega)) ?? PUNTOS_ENCUENTRO[0];
  return { titulo: pt.nombre, detalle: pt.detalle };
}
export const nombrePago = (p) => (p === 'transferencia' ? 'Transferencia directa al productor' : 'Contra entrega');

/** Tarjeta compacta de reserva (panel y listado). */
export function resumenReserva(r, { acciones = '', seguimiento = '' } = {}) {
  const v = obtenerViaje(r.viajeId), p = obtenerProductor(v?.productorId);
  return `<article class="tarjeta reserva" data-component="TarjetaReserva">
    <div class="fila fila--entre fila--envolver"><h3 class="reserva__codigo">${esc(r.codigo)}</h3>${insigniaReserva(r.estado)}</div>
    <p class="reserva__meta"><span class="fila">${icono('camion', { clase: 'icono--sm' })}Camión de ${esc(p.nombre)}</span>
      <span class="fila">${icono('reloj', { clase: 'icono--sm' })}${v ? formatoLlegada(v.llegada) : ''}</span></p>
    <ul class="reserva__items">${r.items.map((i) => `<li>${esc(i.nombre)} · ${kg(i.kg)}</li>`).join('')}</ul>
    <p class="reserva__total"><strong>${cop(r.total)}</strong></p>
    ${seguimiento}${acciones ? `<div class="fila fila--envolver">${acciones}</div>` : ''}</article>`;
}
