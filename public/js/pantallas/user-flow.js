import '../ui.js';
import { hrefDe, pantalla } from '../pantallas-registro.js';
import { esc, icono } from '../componentes.js';

/* ---- Geometría (unidades del viewBox) ------------------------------------ */
const W = 450, X = { L: 75, C: 225, R: 375 }, DY = 100, Y0 = 44;
const TAM = { rect: [130, 54], oval: [130, 40], rombo: [130, 84], nota: [130, 54] };
const yDe = (fila) => Y0 + fila * DY;

/** n: { id, tipo, col, fila, id_pantalla?, t1, t2? }  (t1 = ID o título; t2 = segunda línea) */
function nodos(lista) {
  return lista.map((n) => ({ ...n, x: X[n.col], y: yDe(n.fila), w: TAM[n.tipo][0], h: TAM[n.tipo][1] }));
}
const anclas = (n) => ({ t: [n.x, n.y - n.h / 2], b: [n.x, n.y + n.h / 2], l: [n.x - n.w / 2, n.y], r: [n.x + n.w / 2, n.y] });

function ruta(a, b, sa, sb, via) {
  const A = anclas(a)[sa], B = anclas(b)[sb];
  if (via) return [A, ...via, B];
  const k = sa + sb;
  if (k === 'bt') return A[0] === B[0] ? [A, B] : [A, [A[0], (A[1] + B[1]) / 2], [B[0], (A[1] + B[1]) / 2], B];
  if (k === 'rt' || k === 'lt') return [A, [B[0], A[1]], B];
  if (k === 'br' || k === 'bl' || k === 'tl' || k === 'tr') return [A, [A[0], B[1]], B];
  return [A, B];
}

let contadorSVG = 0;
function svgFlujo(lista, aristas, titulo) {
  const ns = nodos(lista), por = Object.fromEntries(ns.map((n) => [n.id, n]));
  const alto = yDe(Math.max(...ns.map((n) => n.fila))) + 50;
  const nodoSVG = (n) => {
    const x = n.x - n.w / 2, y = n.y - n.h / 2;
    let forma;
    if (n.tipo === 'oval') forma = `<rect class="flujo__forma" x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="${n.h / 2}"/>`;
    else if (n.tipo === 'rombo') forma = `<polygon class="flujo__forma" points="${n.x},${y} ${x + n.w},${n.y} ${n.x},${y + n.h} ${x},${n.y}"/>`;
    else forma = `<rect class="flujo__forma" x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="8"/>`;
    const texto = n.t2
      ? `<text class="flujo__id" x="${n.x}" y="${n.y - 5}" text-anchor="middle">${esc(n.t1)}</text><text class="flujo__nombre" x="${n.x}" y="${n.y + 14}" text-anchor="middle">${esc(n.t2)}</text>`
      : `<text class="flujo__nombre flujo__nombre--solo" x="${n.x}" y="${n.y + 5}" text-anchor="middle">${esc(n.t1)}</text>`;
    const g = `<g class="flujo__nodo flujo__nodo--${n.tipo}${n.pantalla ? ' flujo__nodo--enlace' : ''}" data-component="${n.pantalla ? 'NodoPantalla' : 'NodoFlujo'}">${forma}${texto}</g>`;
    if (!n.pantalla) return g;
    const p = pantalla(n.pantalla);
    return `<a href="${hrefDe(n.pantalla)}" aria-label="Ir a ${n.pantalla}: ${esc(p.titulo)}"><title>${n.pantalla} · ${esc(p.titulo)}</title>${g}</a>`;
  };
  const idPunta = `punta-${++contadorSVG}`;
  const aristaSVG = ([de, a, sa, sb, op = {}]) => {
    const pts = ruta(por[de], por[a], sa, sb, op.via);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
    const [p0, p1] = pts, mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
    const lab = op.etiqueta ? `<text class="flujo__etiqueta" x="${mx + (op.dx ?? 0)}" y="${my + (op.dy ?? -6)}" text-anchor="middle">${esc(op.etiqueta)}</text>` : '';
    return `<path class="flujo__flecha" d="${d}" marker-end="url(#${idPunta})"/>${lab}`;
  };
  return `<svg class="flujo__svg" viewBox="0 0 ${W} ${alto}" role="group" aria-label="${esc(titulo)}">
    <defs><marker id="${idPunta}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path class="flujo__punta" d="M0 0L10 5L0 10z"/></marker></defs>
    ${aristas.map(aristaSVG).join('')}${ns.map(nodoSVG).join('')}</svg>`;
}

/* ---- Carril del consumidor ---------------------------------------------- */
const consumidor = svgFlujo([
  { id: 'ini', tipo: 'oval', col: 'C', fila: 0, t1: 'Inicio' },
  { id: 'p01', tipo: 'rect', col: 'C', fila: 1, pantalla: 'P01', t1: 'P01', t2: 'Bienvenida' },
  { id: 'd1', tipo: 'rombo', col: 'C', fila: 2, t1: '¿Tiene cuenta?' },
  { id: 'p02', tipo: 'rect', col: 'L', fila: 3, pantalla: 'P02', t1: 'P02 · reenviar', t2: 'Login con código' },
  { id: 'p03', tipo: 'rect', col: 'R', fila: 3, pantalla: 'P03', t1: 'P03', t2: 'Registro' },
  { id: 'c01', tipo: 'rect', col: 'C', fila: 4, pantalla: 'C01', t1: 'C01', t2: 'Panel' },
  { id: 'c02', tipo: 'rect', col: 'C', fila: 5, pantalla: 'C02', t1: 'C02', t2: 'Catálogo' },
  { id: 'c07', tipo: 'rect', col: 'R', fila: 5, pantalla: 'C07', t1: 'C07', t2: 'Ofertas' },
  { id: 'c03', tipo: 'rect', col: 'C', fila: 6, pantalla: 'C03', t1: 'C03', t2: 'Detalle del camión' },
  { id: 'd2', tipo: 'rombo', col: 'C', fila: 7, t1: '¿Kg disponibles?' },
  { id: 'aj', tipo: 'nota', col: 'L', fila: 8, t1: 'Error 409', t2: 'Ajustar kilos' },
  { id: 'c04', tipo: 'rect', col: 'C', fila: 8, pantalla: 'C04', t1: 'C04', t2: 'Carrito' },
  { id: 'c05', tipo: 'rect', col: 'C', fila: 9, pantalla: 'C05', t1: 'C05', t2: 'Checkout' },
  { id: 'd3', tipo: 'rombo', col: 'C', fila: 10, t1: '¿Aún hay kg?' },
  { id: 'c06', tipo: 'rect', col: 'C', fila: 11, pantalla: 'C06', t1: 'C06', t2: 'Confirmación (QR)' },
  { id: 'c08', tipo: 'rect', col: 'C', fila: 12, pantalla: 'C08', t1: 'C08 · en la barra', t2: 'Mis reservas' },
  { id: 'can', tipo: 'nota', col: 'R', fila: 12, t1: 'Cancelar', t2: 'Vuelven los kg' },
  { id: 'fin', tipo: 'oval', col: 'C', fila: 13, t1: 'Recoger pedido' },
], [
  ['ini', 'p01', 'b', 't'], ['p01', 'd1', 'b', 't'],
  ['d1', 'p02', 'l', 't', { etiqueta: 'sí', dy: -6 }], ['d1', 'p03', 'r', 't', { etiqueta: 'no', dy: -6 }],
  ['p02', 'c01', 'b', 't'], ['p03', 'c01', 'b', 't'],
  ['c01', 'c02', 'b', 't'], ['c01', 'c07', 'r', 't', { etiqueta: 'Ofertas', dy: -6 }],
  ['c02', 'c03', 'b', 't'], ['c07', 'c03', 'b', 'r'],
  ['c03', 'd2', 'b', 't'],
  ['d2', 'c04', 'b', 't', { etiqueta: 'sí', dx: 14, dy: 4 }], ['d2', 'aj', 'l', 't', { etiqueta: 'no', dy: -6 }],
  ['aj', 'c03', 'l', 'l', { via: [[5, yDe(8)], [5, yDe(6)]] }],
  ['c04', 'c05', 'b', 't'], ['c05', 'd3', 'b', 't'],
  ['d3', 'c06', 'b', 't', { etiqueta: 'sí', dx: 14, dy: 4 }],
  ['d3', 'aj', 'l', 'b', { etiqueta: 'no', via: [[75, yDe(10)]] }],
  ['c06', 'c08', 'b', 't'], ['c08', 'can', 'r', 'l'], ['c08', 'fin', 'b', 't'],
], 'Flujo del consumidor');

/* ---- Carril del productor ----------------------------------------------- */
const productor = svgFlujo([
  { id: 'ini', tipo: 'oval', col: 'C', fila: 0, t1: 'Inicio' },
  { id: 'p02', tipo: 'rect', col: 'C', fila: 1, pantalla: 'P02', t1: 'P02 · reenviar', t2: 'Login con código' },
  { id: 'r01', tipo: 'rect', col: 'C', fila: 2, pantalla: 'R01', t1: 'R01', t2: 'Panel' },
  { id: 'r02', tipo: 'rect', col: 'C', fila: 3, pantalla: 'R02', t1: 'R02 · 3 pasos', t2: 'Nuevo viaje' },
  { id: 'pub', tipo: 'nota', col: 'C', fila: 4, t1: 'Viaje publicado', t2: 'Aviso de éxito' },
  { id: 'r03', tipo: 'rect', col: 'C', fila: 5, pantalla: 'R03', t1: 'R03 · pedidos', t2: 'Separar y entregar' },
  { id: 'ya', tipo: 'rect', col: 'L', fila: 6, pantalla: 'R04', t1: 'R04 · atajo', t2: '“Ya llegué”' },
  { id: 'lleg', tipo: 'rect', col: 'C', fila: 6, pantalla: 'R03', t1: 'R03 · llegada', t2: 'Marcar llegado' },
  { id: 'd', tipo: 'rombo', col: 'C', fila: 7, t1: '¿Hay sobrante?' },
  { id: 'r04', tipo: 'rect', col: 'C', fila: 8, pantalla: 'R04', t1: 'R04', t2: 'Liquidar sobrante' },
  { id: 'of', tipo: 'rect', col: 'C', fila: 9, pantalla: 'C07', t1: 'C07', t2: 'Ofertas publicadas' },
  { id: 'r05', tipo: 'rect', col: 'C', fila: 10, pantalla: 'R05', t1: 'R05', t2: 'Mis ventas' },
  { id: 'fin', tipo: 'oval', col: 'C', fila: 11, t1: 'Fin del viaje' },
], [
  ['ini', 'p02', 'b', 't'], ['p02', 'r01', 'b', 't'], ['r01', 'r02', 'b', 't'], ['r02', 'pub', 'b', 't'], ['pub', 'r03', 'b', 't'],
  ['r03', 'lleg', 'b', 't'], ['lleg', 'd', 'b', 't'],
  ['r03', 'ya', 'l', 't'], ['ya', 'r04', 'b', 'l'],
  ['d', 'r04', 'b', 't', { etiqueta: 'sí', dx: 14, dy: 4 }],
  ['d', 'r05', 'r', 'r', { etiqueta: 'no', via: [[400, yDe(7)], [400, yDe(10)]], dx: 18, dy: -6 }],
  ['r04', 'of', 'b', 't'], ['of', 'r05', 'b', 't'], ['r05', 'fin', 'b', 't'],
], 'Flujo del productor');

document.getElementById('flujos').innerHTML = `
  <section class="tarjeta flujo" aria-labelledby="l-consumidor" data-component="CarrilFlujo"><h2 id="l-consumidor" class="fila">${icono('carrito')}Consumidor</h2>${consumidor}</section>
  <section class="tarjeta flujo" aria-labelledby="l-productor" data-component="CarrilFlujo"><h2 id="l-productor" class="fila">${icono('camion')}Productor</h2>${productor}</section>`;

/* ---- Leyenda ------------------------------------------------------------ */
const sim = (forma, texto) => `<li class="fila">${forma}<span>${texto}</span></li>`;
document.getElementById('leyenda-flujo').innerHTML = [
  sim('<svg width="44" height="24" viewBox="0 0 44 24" aria-hidden="true"><rect class="flujo__forma" x="2" y="2" width="40" height="20" rx="10"/></svg>', 'Óvalo: inicio o fin'),
  sim('<svg width="44" height="24" viewBox="0 0 44 24" aria-hidden="true"><rect class="flujo__forma" x="2" y="2" width="40" height="20" rx="4"/></svg>', 'Rectángulo: pantalla (enlace)'),
  sim('<svg width="44" height="24" viewBox="0 0 44 24" aria-hidden="true"><polygon class="flujo__forma" points="22,1 43,12 22,23 1,12"/></svg>', 'Rombo: decisión'),
  sim('<svg width="44" height="24" viewBox="0 0 44 24" aria-hidden="true"><rect class="flujo__forma flujo__forma--nota" x="2" y="2" width="40" height="20" rx="4"/></svg>', 'Recuadro punteado: estado o aviso'),
  sim('<svg width="44" height="24" viewBox="0 0 44 24" aria-hidden="true"><defs><marker id="p2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path class="flujo__punta" d="M0 0L10 5L0 10z"/></marker></defs><path class="flujo__flecha" d="M2 12H40" marker-end="url(#p2)"/></svg>', 'Flecha con etiqueta: camino'),
].join('');
