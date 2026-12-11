import '../ui.js';
import { productosEnOferta, obtenerProductor, formatoHora, formatoLlegada } from '../estado.js';
import { tarjetaDeProducto, hrefViaje } from '../vistas.js';
import { icono, esc, insigniaEstado, estadoVacio, modal, urlPagina } from '../componentes.js';

const $ = (id) => document.getElementById(id);
const lista = productosEnOferta();

/* Agrupadas por camión */
const grupos = new Map();
lista.forEach(({ viaje, producto }) => { const g = grupos.get(viaje.id) ?? { viaje, productos: [] }; g.productos.push(producto); grupos.set(viaje.id, g); });

$('ofertas').innerHTML = grupos.size
  ? [...grupos.values()].map(({ viaje, productos }) => {
      const p = obtenerProductor(viaje.productorId);
      return `<section class="pila" aria-labelledby="o-${viaje.id}" data-component="GrupoOfertas">
        <div class="fila fila--entre fila--envolver"><h2 id="o-${viaje.id}">${esc(p.nombre)} · ${esc(viaje.origen)}</h2>${insigniaEstado(viaje.estado)}</div>
        <div class="rejilla rejilla--auto">${productos.map((pr) => tarjetaDeProducto(pr, { acciones: `<a class="btn btn--acento" href="${hrefViaje(viaje.id)}">Reservar en este camión</a>` })).join('')}</div>
      </section>`;
    }).join('')
  : estadoVacio({ icono: 'oferta', titulo: 'Hoy no hay ofertas', texto: 'Cuando un productor liquide su sobrante lo verás aquí.', accion: { texto: 'Ver camiones', href: urlPagina('consumidor/viajes.html') } });

/* Cuenta regresiva (hasta la hora de cierre de las liquidaciones activas) */
const cierres = [...grupos.values()].map((g) => g.viaje.liquidacionHasta).filter(Boolean).map((x) => new Date(x));
function pintarCuenta() {
  const el = $('cuenta-regresiva');
  if (!cierres.length) { el.textContent = ''; return; }
  const hasta = new Date(Math.min(...cierres)), ms = hasta - new Date();
  const hora = formatoHora(hasta.toISOString());
  if (ms <= 0) { el.innerHTML = `${icono('reloj')}<span>Las ofertas de hoy están por terminar</span>`; return; }
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
  el.innerHTML = `${icono('reloj')}<span>Disponible hasta las <strong>${hora}</strong> · quedan ${h ? `${h} h ` : ''}${m} min</span>`;
}
pintarCuenta();
setInterval(pintarCuenta, 60000);

$('que-significa').addEventListener('click', () => modal({
  titulo: 'Imperfecto pero 100% fresco',
  texto: `<p>Son frutas y verduras recién cosechadas que cambian en <strong>forma, tamaño o color</strong>, pero tienen el mismo sabor y la misma calidad.</p>
    <p>Los productores los venden con descuento al llegar el camión para que <strong>nada se desperdicie</strong>. Tú ahorras y ellos no pierden su cosecha.</p>`,
  confirmar: 'Entendido', cancelar: '',
}));
