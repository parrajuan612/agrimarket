import '../ui.js';
import { obtenerViajes, productosEnOferta, misReservas, reservaActiva, cargarViajes, cargarMisReservas } from '../estado.js';
import { tarjetaDeViaje, tarjetaDeProducto, resumenReserva, hrefViaje } from '../vistas.js';
import { estadoVacio, urlPagina, cargarPantalla } from '../componentes.js';

const $ = (id) => document.getElementById(id);

function pintar() {
  /* Camiones que aún no llegan, del más próximo al más lejano */
  const proximos = obtenerViajes().filter((v) => v.estado !== 'Llegó').sort((a, b) => new Date(a.llegada) - new Date(b.llegada));
  $('camiones').innerHTML = proximos.length
    ? proximos.map((v) => `<div class="carrusel__item">${tarjetaDeViaje(v)}</div>`).join('')
    : estadoVacio({ icono: 'camion', titulo: 'No hay camiones en camino', texto: 'Vuelve más tarde o mira las ofertas del día.' });

  /* Ofertas: 3 productos con descuento */
  const ofertas = productosEnOferta().slice(0, 3);
  $('ofertas').innerHTML = ofertas.length
    ? ofertas.map(({ viaje, producto }) => tarjetaDeProducto(producto, { acciones: `<a class="btn btn--acento" href="${hrefViaje(viaje.id)}">Reservar</a>` })).join('')
    : estadoVacio({ icono: 'oferta', titulo: 'Hoy no hay ofertas', texto: 'Cuando un productor liquide su sobrante lo verás aquí.' });

  /* Reservas activas */
  const activas = misReservas().filter(reservaActiva);
  $('reservas').innerHTML = activas.length
    ? `<div class="rejilla rejilla--auto">${activas.map((r) => resumenReserva(r, { acciones: `<a class="btn btn--secundario" href="${urlPagina('consumidor/reservas.html')}">Ver detalle</a>` })).join('')}</div>`
    : estadoVacio({ icono: 'lista', titulo: 'Aún no tienes reservas', texto: 'Reserva kilos de un camión y aparecerán aquí.', accion: { texto: 'Ver camiones', href: urlPagina('consumidor/viajes.html') } });
}

/* Buscador */
$('form-buscar').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('q').value.trim();
  location.href = urlPagina(`consumidor/viajes.html${q ? `?q=${encodeURIComponent(q)}` : ''}`);
});

cargarPantalla([$('camiones'), $('ofertas'), $('reservas')], async () => {
  await cargarViajes();
  await cargarMisReservas();
  pintar();
});
