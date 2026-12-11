import '../ui.js';
import { obtenerViajes, obtenerProductor, liquidacionActiva, cargarViajes } from '../estado.js';
import { tarjetaDeViaje } from '../vistas.js';
import { estadoVacio, cargarPantalla } from '../componentes.js';

const $ = (id) => document.getElementById(id);
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const dia0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const difDias = (iso) => Math.round((dia0(new Date(iso)) - dia0(new Date())) / 86400000);
const tiene = (v, ids) => v.productos.some((p) => ids.includes(p.id));

const FILTROS = [
  ['todos', 'Todos', () => true],
  ['hoy', 'Hoy', (v) => difDias(v.llegada) === 0],
  ['manana', 'Mañana', (v) => difDias(v.llegada) === 1],
  ['papa', 'Papa', (v) => tiene(v, ['papa'])],
  ['tomate', 'Tomate', (v) => tiene(v, ['tomate'])],
  ['frutas', 'Frutas', (v) => tiene(v, ['mora', 'lulo', 'aguacate'])],
  ['ofertas', 'Con ofertas', (v) => liquidacionActiva(v)],
];
let filtro = 'todos';
let q = new URLSearchParams(location.search).get('q') || '';
$('q').value = q;

$('filtros').innerHTML = FILTROS.map(([id, t]) => `<button type="button" class="chip" data-filtro="${id}" aria-pressed="${id === filtro}">${t}</button>`).join('');

let cargado = false;
function pintar() {
  if (!cargado) return;
  const pred = FILTROS.find(([id]) => id === filtro)[2];
  const nq = norm(q);
  const lista = obtenerViajes().filter(pred).filter((v) => !nq || norm([obtenerProductor(v.productorId).nombre, v.origen, ...v.productos.map((p) => p.nombre)].join(' ')).includes(nq))
    .sort((a, b) => new Date(a.llegada) - new Date(b.llegada));
  $('resumen-filtro').textContent = `${lista.length} ${lista.length === 1 ? 'camión' : 'camiones'}${q ? ` para “${q}”` : ''}`;
  $('lista').innerHTML = lista.length ? lista.map(tarjetaDeViaje).join('')
    : `<div class="rejilla__completa">${estadoVacio({ icono: 'camion', titulo: 'No encontramos camiones', texto: 'Prueba con otro filtro o quita la búsqueda.' })}</div>`;
}
$('filtros').addEventListener('click', (e) => {
  const b = e.target.closest('[data-filtro]'); if (!b) return;
  filtro = b.dataset.filtro;
  $('filtros').querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === b));
  pintar();
});
$('form-buscar').addEventListener('submit', (e) => { e.preventDefault(); q = $('q').value.trim(); pintar(); });
cargarPantalla([$('lista')], async () => { await cargarViajes(); cargado = true; pintar(); });
