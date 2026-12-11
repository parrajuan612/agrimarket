/* AgriMarket · Fragmentos de vista del productor */
import { icono, esc, kg, insigniaEstado, barraProgreso } from './componentes.js';
import { totalesViaje, formatoLlegada, PUNTOS_ENCUENTRO, obtenerProductor } from './estado.js';

export const saludoHora = () => { const h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; };

/** Tarjeta grande del viaje (sin elementos interactivos). */
export function tarjetaViajeActual(v) {
  const t = totalesViaje(v), punto = PUNTOS_ENCUENTRO.find((x) => x.id === v.puntoEntrega) ?? PUNTOS_ENCUENTRO[0];
  return `<section class="tarjeta viaje-actual" aria-labelledby="t-actual" data-component="ViajeActual">
    <div class="fila fila--entre fila--envolver"><h2 id="t-actual">Tu viaje a Bogotá</h2>${insigniaEstado(v.estado)}</div>
    <p class="fila">${icono('calendario')}<span>${formatoLlegada(v.llegada)} · sales de ${esc(v.origen)}</span></p>
    <p class="fila">${icono('ubicacion')}<span>${esc(punto.nombre)} · ${esc(punto.detalle)}</span></p>
    ${barraProgreso(Math.round(t.vendidos), t.totales)}</section>`;
}
