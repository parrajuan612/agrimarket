import '../ui.js';
import { hrefDe, pantalla } from '../pantallas-registro.js';
import { esc, icono } from '../componentes.js';

const FILAS = [['acciones', 'Acciones'], ['pantallas', 'Pantalla de la versión 2'], ['touchpoints', 'Touchpoints'], ['emocion', 'Emociones'], ['dolor', 'Puntos de dolor'], ['solucion', 'Solución en la versión 2']];
const ETIQ_EMOCION = { 1: 'Muy frustrado', 2: 'Frustrado', 3: 'Con dudas', 4: 'Contento', 5: 'Muy contento' };

const MAPAS = {
  consumidor: { titulo: 'Consumidor · Laura Gómez', etapas: [
    { nombre: 'Descubrimiento', acciones: 'Se entera de AgriMarket y busca frutas y verduras frescas a buen precio.', pantallas: ['P01'], touchpoints: 'Recomendaciones, redes sociales, celular', emocion: 3, dolor: 'Duda de que sea confiable comprar sin ver el producto.', solucion: 'Propuesta clara “Del campo a tu mesa, sin intermediarios” y dos accesos grandes (P01).' },
    { nombre: 'Exploración', acciones: 'Mira los camiones en ruta, filtra por producto o fecha y abre el detalle.', pantallas: ['C01', 'C02', 'C03'], touchpoints: 'Aplicación web en el celular', emocion: 4, dolor: 'No sabe si el productor es de fiar ni cuánto queda disponible.', solucion: 'Insignia “Productor verificado”, kg disponibles en tiempo de consulta y barra de % vendido (C02, C03).' },
    { nombre: 'Preventa', acciones: 'Elige kilos exactos, arma el carrito y confirma la reserva.', pantallas: ['C03', 'C04', 'C05', 'C06'], touchpoints: 'Carrito, comprobante con QR, datos del productor', emocion: 3, dolor: 'Miedo a una interfaz complicada o a pedir más kilos de los que hay.', solucion: 'Stepper que limita los kg, el servidor vuelve a validar (“Solo quedan X kg”), aviso de una reserva por camión y recibo con QR (C03–C06).' },
    { nombre: 'Ofertas', acciones: 'Descubre productos imperfectos con descuento y los reserva.', pantallas: ['C07'], touchpoints: 'Sección Ofertas, insignias de descuento', emocion: 5, dolor: 'Duda de la calidad de lo que tiene descuento.', solucion: 'Etiqueta “Imperfecto pero 100% fresco” y modal que explica qué significa (C07).' },
    { nombre: 'Recepción', acciones: 'Sigue al camión y recoge su pedido con el código.', pantallas: ['C08', 'C06'], touchpoints: 'Seguimiento del viaje, punto de encuentro, productor', emocion: 4, dolor: 'Demoras del camión e incertidumbre sobre la hora de llegada.', solucion: '“Mis reservas” en la barra inferior, seguimiento del camión, QR y opción de cancelar (C08, C06).' },
  ] },
  productor: { titulo: 'Productor · Don José Ramírez', etapas: [
    { nombre: 'Preparar cosecha', acciones: 'Cosecha y carga el camión; decide qué llevar a Bogotá.', pantallas: ['R01'], touchpoints: 'Finca, WhatsApp, celular básico', emocion: 3, dolor: 'Teme viajar sin ventas aseguradas.', solucion: 'El panel muestra primero cuánto lleva vendido, con barra de progreso (R01).' },
    { nombre: 'Publicar viaje', acciones: 'Elige productos, kilos, precio y hora de llegada.', pantallas: ['R02'], touchpoints: 'Celular, asistente paso a paso', emocion: 4, dolor: 'Baja alfabetización digital: teme equivocarse.', solucion: 'Asistente de 3 pasos, botones grandes con ícono y texto, precio sugerido que se puede cambiar y aviso de éxito (R02).' },
    { nombre: 'Viajar con ventas aseguradas', acciones: 'Viaja mientras recibe reservas y separa los pedidos.', pantallas: ['R01', 'R03'], touchpoints: 'Aviso de pedidos nuevos, lista de pedidos', emocion: 5, dolor: 'No sabe cuánto lleva vendido mientras viaja.', solucion: 'Aviso de pedidos nuevos con datos reales y lista con casilla “Separado ✓” (R01, R03).' },
    { nombre: 'Entregar', acciones: 'Llega, marca el camión como llegado y entrega con el código.', pantallas: ['R03', 'R04'], touchpoints: 'Punto de encuentro, código QR del comprador', emocion: 4, dolor: 'Confusión sobre qué pedido es de quién.', solucion: 'Pedidos con nombre del cliente, código único y botón “Marcar entregado” (R03).' },
    { nombre: 'Liquidar sobrante', acciones: 'Aplica un descuento a lo que le sobró para no perderlo.', pantallas: ['R04', 'C07'], touchpoints: 'Botones de descuento, vista previa', emocion: 3, dolor: 'Miedo de perder la carga que no se vendió.', solucion: 'Atajo “Ya llegué” en la misma pantalla, botones 10–50%, vista previa y ofertas publicadas al instante (R04, C07).' },
    { nombre: 'Revisar ganancias', acciones: 'Mira kilos vendidos, ingresos y desperdicio evitado.', pantallas: ['R05'], touchpoints: 'Reportes con gráficos y tablas', emocion: 5, dolor: 'No tiene cuentas claras de cuánto ganó.', solucion: '“Mis ventas” con indicadores grandes y gráficos; en el MVP usa datos de ejemplo (R05).' },
  ] },
};

const chipPantalla = (id) => `<a class="chip jm__pantalla" href="${hrefDe(id)}" aria-label="Ir a ${id}: ${esc(pantalla(id).titulo)}"><strong>${id}</strong> ${esc(pantalla(id).titulo)}</a>`;

/** Celda de emoción: curva SVG (por tramo) + punto + etiqueta. v = 1…5 */
function celdaEmocion(etapas, i) {
  const y = (v) => 100 - ((v - 1) / 4) * 80 - 10;      // 1 → 90, 5 → 10
  const v = etapas[i].emocion, pv = etapas[i - 1]?.emocion ?? v, nv = etapas[i + 1]?.emocion ?? v;
  const izq = (y(pv) + y(v)) / 2, der = (y(nv) + y(v)) / 2;
  return `<div class="jm__emocion"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line class="jm__guia" x1="0" y1="50" x2="100" y2="50"/><polyline class="jm__curva" points="0,${izq} 50,${y(v)} 100,${der}" vector-effect="non-scaling-stroke"/></svg>
    <span class="jm__punto" style="top:${y(v)}%"></span></div>
    <p class="jm__emocion-texto"><strong>${v}/5</strong> · ${ETIQ_EMOCION[v]}</p>`;
}

function tabla(mapa) {
  const { etapas } = mapa;
  const celda = (clave, e, i) => ({
    acciones: () => esc(e.acciones),
    pantallas: () => `<div class="jm__chips">${e.pantallas.map(chipPantalla).join('')}</div>`,
    touchpoints: () => esc(e.touchpoints),
    emocion: () => celdaEmocion(etapas, i),
    dolor: () => `<span class="jm__dolor">${icono('alerta', { clase: 'icono--sm' })}${esc(e.dolor)}</span>`,
    solucion: () => `<span class="jm__solucion">${icono('check-circulo', { clase: 'icono--sm' })}${esc(e.solucion)}</span>`,
  })[clave]();
  return `<div class="tabla-scroll jm" data-component="JourneyMap" tabindex="0" role="region" aria-label="${esc(mapa.titulo)} (se desplaza horizontalmente)">
    <table class="jm__tabla"><caption class="solo-lectores">${esc(mapa.titulo)}</caption>
      <thead><tr><td class="jm__esquina"></td>${etapas.map((e, i) => `<th scope="col" class="jm__etapa"><span class="jm__num">${i + 1}</span>${esc(e.nombre)}</th>`).join('')}</tr></thead>
      <tbody>${FILAS.map(([clave, titulo]) => `<tr class="jm__fila jm__fila--${clave}"><th scope="row">${titulo}</th>${etapas.map((e, i) => `<td>${celda(clave, e, i)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ---- Pestañas ------------------------------------------------------------ */
const tabs = [document.getElementById('tab-consumidor'), document.getElementById('tab-productor')];
const panel = document.getElementById('mapa');
function elegir(tab, enfocar) {
  const clave = tab.id.replace('tab-', '');
  tabs.forEach((t) => { t.setAttribute('aria-selected', t === tab); t.tabIndex = t === tab ? 0 : -1; });
  panel.setAttribute('aria-labelledby', tab.id);
  panel.innerHTML = tabla(MAPAS[clave]);
  if (enfocar) tab.focus();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => elegir(t));
  t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); elegir(tabs[(i + 1) % 2], true); } });
});
elegir(tabs[0]);
