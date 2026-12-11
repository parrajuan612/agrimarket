import '../ui.js';
import { cargarOfertas, obtenerProductor } from '../estado.js';
import { tarjetaDeProducto, hrefViaje } from '../vistas.js';
import { esc, insigniaEstado, estadoVacio, modal, urlPagina, cargarPantalla } from '../componentes.js';

const $ = (id) => document.getElementById(id);

function pintar(lista) {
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

}

cargarPantalla([$('ofertas')], async () => pintar(await cargarOfertas()));

$('que-significa').addEventListener('click', () => modal({
  titulo: 'Imperfecto pero 100% fresco',
  texto: `<p>Son frutas y verduras recién cosechadas que cambian en <strong>forma, tamaño o color</strong>, pero tienen el mismo sabor y la misma calidad.</p>
    <p>Los productores los venden con descuento al llegar el camión para que <strong>nada se desperdicie</strong>. Tú ahorras y ellos no pierden su cosecha.</p>`,
  confirmar: 'Entendido', cancelar: '',
}));
