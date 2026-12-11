import '../ui.js';
import { PANTALLAS, GRUPOS, pantalla } from '../pantallas-registro.js';
import { esc, icono } from '../componentes.js';

/* Árbol de arquitectura de la información (id → hijos) */
const ARBOL = { id: 'P00', hijos: [
  { grupo: 'acceso', hijos: [{ id: 'P01' }, { id: 'P02' }, { id: 'P03' }] },
  { grupo: 'consumidor', hijos: [{ id: 'C01', hijos: [
    { id: 'C02', hijos: [{ id: 'C03', hijos: [{ id: 'C04', hijos: [{ id: 'C05', hijos: [{ id: 'C06' }] }] }] }] },
    { id: 'C07' }, { id: 'C08' }] }] },
  { grupo: 'productor', hijos: [{ id: 'R01', hijos: [{ id: 'R02' }, { id: 'R03' }, { id: 'R04' }, { id: 'R05' }] }] },
  { grupo: 'diseno', hijos: [{ id: 'D01' }, { id: 'D02' }, { id: 'D03' }, { id: 'D04' }, { id: 'D05' }] },
] };

const nodo = (id) => { const p = pantalla(id); return `<a class="nodo-mapa" href="${p.href}" data-component="NodoMapa"><span class="nodo-mapa__id">${id}</span><span class="nodo-mapa__titulo">${esc(p.titulo)}</span>${p.req ? `<span class="chip">${esc(p.req)}</span>` : ''}</a>`; };
function lista(hijos) {
  return `<ul>${hijos.map((h) => {
    if (h.grupo) { const g = GRUPOS.find((x) => x.id === h.grupo); return `<li><span class="nodo-mapa nodo-mapa--grupo">${icono(g.icono, { clase: 'icono--sm' })}${esc(g.titulo)}</span>${lista(h.hijos)}</li>`; }
    return `<li>${nodo(h.id)}${h.hijos ? lista(h.hijos) : ''}</li>`;
  }).join('')}</ul>`;
}
document.getElementById('arbol').innerHTML = `<div class="arbol" data-component="ArbolSitio"><ul><li>${nodo(ARBOL.id)}${lista(ARBOL.hijos)}</li></ul></div>`;
document.getElementById('resumen-mapa').textContent = `${PANTALLAS.length} pantallas en ${GRUPOS.length} grupos. Cada nodo abre su pantalla. En el comprador, la barra inferior lleva a Inicio, Viajes, Ofertas, Carrito y Mis reservas; el perfil se abre desde el encabezado.`;
