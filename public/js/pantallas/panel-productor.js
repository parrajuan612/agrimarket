import '../ui.js';
import { sesion } from '../ui.js';
import { viajeActual, viajesActivosDe, pedidosPorSeparar, cargarMisViajes } from '../estado.js';
import { tarjetaViajeActual, saludoHora } from '../vistas-productor.js';
import { estadoVacio, icono, urlPagina, cargarPantalla } from '../componentes.js';

document.getElementById('saludo').textContent = `${saludoHora()}, ${sesion.corto}`;
const cont = document.getElementById('viaje-actual');

function pintar() {
const v = viajeActual();
if (!v) {
  cont.innerHTML = `<div class="tarjeta">${estadoVacio({ icono: 'camion', titulo: 'Aún no has publicado un viaje', texto: 'Publica la carga de tu camión y empieza a vender antes de salir.', accion: { texto: 'Publicar mi viaje', href: urlPagina('productor/nuevo-viaje.html') } })}</div>`;
} else {
  cont.innerHTML = tarjetaViajeActual(v);
  const n = viajesActivosDe().reduce((a, x) => a + pedidosPorSeparar(x.id).length, 0);
  document.getElementById('aviso-pedidos').innerHTML = n
    ? `<a class="aviso aviso--alerta aviso--enlace" href="${urlPagina('productor/mis-viajes.html')}">${icono('caja', { clase: 'icono--lg' })}<span>Tienes <strong>${n} ${n === 1 ? 'pedido nuevo' : 'pedidos nuevos'}</strong> para separar</span>${icono('derecha')}</a>`
    : `<p class="aviso aviso--exito">${icono('check-circulo', { clase: 'icono--lg' })}<span>No tienes pedidos pendientes por separar</span></p>`;
}
}

cargarPantalla([cont], async () => { await cargarMisViajes(); pintar(); });
