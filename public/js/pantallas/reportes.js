import '../ui.js';
import { sesion } from '../ui.js';
import { reporteProductor, formatoFecha } from '../estado.js';
import { icono, esc, cop, kg, graficoBarras, graficoDona, insigniaEstado, estadoVacio, urlPagina } from '../componentes.js';

const cont = document.getElementById('reportes');
const r = reporteProductor(sesion.productorId);

if (!r.filas.length) {
  cont.innerHTML = `<div class="tarjeta">${estadoVacio({ icono: 'grafico', titulo: 'Aún no tienes ventas', texto: 'Cuando publiques y vendas tu primer viaje verás aquí tus cifras.', accion: { texto: 'Publicar mi viaje', href: urlPagina('productor/nuevo-viaje.html') } })}</div>`;
} else {
  const k = r.kpis;
  const kpi = (ic, cifra, etiqueta) => `<div class="tarjeta kpi" data-component="KPI">${icono(ic, { clase: 'icono--lg' })}<span class="kpi__cifra">${cifra}</span><span class="kpi__etiqueta">${etiqueta}</span></div>`;
  cont.innerHTML = `
    <p class="texto-suave">Resumen de tus últimos ${r.filas.length} ${r.filas.length === 1 ? 'viaje' : 'viajes'}.</p>
    <section class="rejilla rejilla--kpi" aria-label="Indicadores principales">
      ${kpi('balanza', `${k.kgPreventa.toLocaleString('es-CO')} kg`, 'Vendidos en preventa')}
      ${kpi('dinero', cop(k.ingresos), 'Ingresos estimados')}
      ${kpi('camion', `${k.pctPreventa}%`, 'De la carga vendida antes de llegar')}
      ${kpi('reciclaje', `${k.kgSalvados.toLocaleString('es-CO')} kg`, 'Salvados del desperdicio')}
    </section>
    <div class="rejilla rejilla--graficos">
      ${r.ventasPorProducto.length ? `<section class="tarjeta" aria-labelledby="t-barras" data-component="Grafico"><h2 id="t-barras">Ventas por producto</h2><p class="texto-xs texto-suave">Kilos vendidos en tu viaje actual</p>${graficoBarras(r.ventasPorProducto, { titulo: 'Kilos vendidos por producto', unidad: 'kg' })}</section>` : ''}
      <section class="tarjeta" aria-labelledby="t-dona" data-component="Grafico"><h2 id="t-dona">¿Qué pasó con tu carga?</h2>${graficoDona([{ etiqueta: 'Preventa', valor: r.dona.preventa }, { etiqueta: 'Liquidación', valor: r.dona.liquidacion }, { etiqueta: 'Sin vender', valor: r.dona.sinVender }], { titulo: 'Destino de la carga', unidad: 'kg' })}</section>
    </div>
    <section class="tarjeta" aria-labelledby="t-tabla" data-component="TablaViajes"><h2 id="t-tabla">Últimos ${r.filas.length} viajes</h2>
      <div class="tabla-scroll"><table class="tabla"><caption class="solo-lectores">Últimos viajes con kilos e ingresos</caption>
        <thead><tr><th scope="col">Fecha</th><th scope="col">Estado</th><th scope="col" class="num">Total</th><th scope="col" class="num">Preventa</th><th scope="col" class="num">Liquidación</th><th scope="col" class="num">Sin vender</th><th scope="col" class="num">Ingresos</th></tr></thead>
        <tbody>${r.filas.map((f) => `<tr><th scope="row">${formatoFecha(f.fecha)}</th><td>${esc(f.estado)}</td><td class="num">${kg(f.kgTotal)}</td><td class="num">${kg(f.kgPreventa)}</td><td class="num">${kg(f.kgLiquidacion)}</td><td class="num">${kg(f.kgSinVender)}</td><td class="num">${cop(f.ingresos)}</td></tr>`).join('')}</tbody></table></div></section>`;
}
