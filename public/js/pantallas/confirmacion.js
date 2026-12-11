import '../ui.js';
import { obtenerReserva, misReservas, obtenerViaje, obtenerProductor, formatoLlegada, formatoFecha, formatoHora, cargarMisReservas } from '../estado.js';
import { lugarEntrega, nombrePago, insigniaReserva } from '../vistas.js';
import { icono, esc, cop, kg, codigoQR, estadoVacio, urlPagina, cargarPantalla } from '../componentes.js';

const cont = document.getElementById('confirmacion');
const params = new URLSearchParams(location.search);
const nueva = params.get('nueva') === '1';

function pintar() {
let reservas = (params.get('codigos') || '').split(',').map((c) => obtenerReserva(c.trim())).filter(Boolean);
if (!reservas.length) reservas = misReservas().slice(0, 1);

if (!reservas.length) {
  cont.innerHTML = `<h1 class="solo-lectores">Sin reserva</h1>${estadoVacio({ icono: 'lista', titulo: 'No encontramos esa reserva', texto: 'Revisa tus reservas para ver el código y el QR.', accion: { texto: 'Ver mis reservas', href: urlPagina('consumidor/reservas.html') } })}`;
} else {
  const multiple = reservas.length > 1;
  const recibo = (r) => {
    const v = obtenerViaje(r.viajeId), p = obtenerProductor(v?.productorId), lugar = lugarEntrega(r);
    return `<article class="tarjeta recibo pila" aria-labelledby="r-${r.codigo}" data-component="Recibo">
      ${nueva ? `<p class="aviso aviso--exito">${icono('check-circulo')}<span><strong>${esc(p.corto)}</strong> ya recibió tu pedido y lo separará.</span></p>` : ''}
      <div class="fila fila--entre fila--envolver"><h2 id="r-${r.codigo}">Camión de ${esc(p.nombre)}</h2>${insigniaReserva(r.estado)}</div>
      ${codigoQR(r.codigo, r.qr)}
      <p class="texto-xs texto-suave texto-centro">Muestra este código al recoger tu pedido.</p>
      <div class="tabla-scroll" tabindex="0" role="region" aria-label="Productos de la reserva"><table class="tabla"><caption class="solo-lectores">Productos de la reserva ${esc(r.codigo)}</caption>
        <thead><tr><th scope="col">Producto</th><th scope="col" class="num">Kilos</th><th scope="col" class="num">Precio/kg</th><th scope="col" class="num">Total</th></tr></thead>
        <tbody>${r.items.map((i) => `<tr><th scope="row">${esc(i.nombre)}</th><td class="num">${kg(i.kg)}</td><td class="num">${cop(i.precioUnit)}</td><td class="num">${cop(i.kg * i.precioUnit)}</td></tr>`).join('')}
        ${r.entrega.costo ? `<tr><th scope="row">Domicilio</th><td></td><td></td><td class="num">${cop(r.entrega.costo)}</td></tr>` : ''}</tbody>
        <tfoot><tr><th scope="row" colspan="3">Total</th><td class="num"><strong>${cop(r.total)}</strong></td></tr></tfoot></table></div>
      ${r.ahorro ? `<p class="texto-oferta fila">${icono('oferta', { clase: 'icono--sm' })}Ahorraste ${cop(r.ahorro)} con ofertas</p>` : ''}
      <dl class="datos-recibo">
        <div><dt>${icono('ubicacion', { clase: 'icono--sm' })} Punto de entrega</dt><dd>${esc(lugar.titulo)} · ${esc(lugar.detalle)}</dd></div>
        <div><dt>${icono('calendario', { clase: 'icono--sm' })} Fecha y hora</dt><dd>${v ? formatoLlegada(v.llegada) : '—'}</dd></div>
        <div><dt>${icono('dinero', { clase: 'icono--sm' })} Pago</dt><dd>${nombrePago(r.pago)}</dd></div>
        <div><dt>${icono('usuario', { clase: 'icono--sm' })} Productor</dt><dd>${esc(p.nombre)} · ${esc(p.finca)}<br>${esc(p.municipio)} · Cel. ${esc(p.telefono.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3'))}</dd></div>
        <div><dt>${icono('reloj', { clase: 'icono--sm' })} Reservado</dt><dd>${formatoFecha(r.creada)} · ${formatoHora(r.creada)}</dd></div>
      </dl></article>`;
  };
  cont.innerHTML = `
    <header class="confirmacion__titulo">
      ${icono(nueva ? 'check-circulo' : 'qr', { clase: 'icono--xl confirmacion__icono' })}
      <h1>${nueva ? (multiple ? '¡Reservas confirmadas!' : '¡Reserva confirmada!') : (multiple ? 'Tus reservas' : 'Tu reserva')}</h1>
      <p class="texto-suave">${nueva ? (multiple ? `Creamos ${reservas.length} reservas, una por cada camión.` : 'Guarda tu código para recoger.') : 'Código y detalle de tu reserva.'}</p>
    </header>
    ${reservas.map(recibo).join('')}
    <div class="pila pila--sm">
      <a class="btn btn--primario btn--bloque" href="${urlPagina('consumidor/reservas.html')}">Ver mis reservas</a>
      <a class="btn btn--secundario btn--bloque" href="${urlPagina('consumidor/viajes.html')}">Seguir comprando</a>
    </div>`;
}

}

cargarPantalla([cont], async () => { await cargarMisReservas(); pintar(); });
