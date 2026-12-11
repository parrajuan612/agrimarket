import '../ui.js';
import { viajesActivosDe, viajesDeProductor, viajeActivo, reservasDeViaje, cambiarEstadoPedido, marcarLlegado, totalesViaje, disponible, formatoLlegada, formatoFecha, pedidosPorSeparar, cargarMisViajes, PUNTOS_ENCUENTRO } from '../estado.js';
import { icono, esc, cop, kg, insigniaEstado, barraProgreso, estadoVacio, toast, modal, urlPagina, cargarPantalla } from '../componentes.js';
import { insigniaReserva } from '../vistas.js';

const cont = document.getElementById('viajes');

const tarjetaPedido = (r) => `<li class="pedido ${r.separado ? 'pedido--separado' : ''}" data-codigo="${r.codigo}" data-component="PedidoSeparar">
  <div class="pedido__datos"><strong>${esc(r.cliente)}</strong><span class="pedido__codigo">${esc(r.codigo)}</span>
    <ul class="pedido__items">${r.items.map((i) => `<li>${esc(i.nombre)} · ${kg(i.kg)}</li>`).join('')}</ul>
    <span class="texto-xs texto-suave">${r.entrega.tipo === 'domicilio' ? 'Domicilio' : esc((PUNTOS_ENCUENTRO.find((p) => p.id === r.entrega.punto) ?? {}).nombre ?? '')} · ${r.pago === 'transferencia' ? 'Transferencia' : 'Contra entrega'}</span></div>
  ${r.estado === 'Entregada' ? insigniaReserva(r.estado) : `<div class="pila pila--sm">
    <label class="opcion pedido__check"><input type="checkbox" data-separar="${r.codigo}" ${r.separado ? 'checked disabled' : ''}><span>Separado ✓</span></label>
    <button type="button" class="btn btn--secundario" data-entregar="${r.codigo}">Marcar entregado</button></div>`}</li>`;

function seccionViaje(v) {
  const t = totalesViaje(v), pedidos = reservasDeViaje(v.id), porSeparar = pedidosPorSeparar(v.id).length;
  const punto = PUNTOS_ENCUENTRO.find((x) => x.id === v.puntoEntrega) ?? PUNTOS_ENCUENTRO[0];
  return `<section class="tarjeta pila viaje-activo" aria-labelledby="v-${v.id}" data-viaje="${v.id}" data-component="ViajeActivo">
    <div class="fila fila--entre fila--envolver"><h2 id="v-${v.id}">Viaje · ${formatoLlegada(v.llegada)}</h2>${insigniaEstado(v.estado)}</div>
    <p class="fila">${icono('ubicacion')}<span>Sales de ${esc(v.origen)} · ${esc(punto.nombre)}</span></p>
    ${barraProgreso(Math.round(t.vendidos), t.totales)}
    <div class="tabla-scroll" tabindex="0" role="region" aria-label="Inventario por producto"><table class="tabla"><caption>Inventario por producto</caption>
      <thead><tr><th scope="col">Producto</th><th scope="col" class="num">Vendido</th><th scope="col" class="num">Disponible</th></tr></thead>
      <tbody>${v.productos.map((p) => `<tr><th scope="row">${esc(p.nombre)}${p.descuento ? ` <span class="insignia insignia--oferta">-${p.descuento.pct}%</span>` : ''}</th><td class="num">${kg(p.vendido)}</td><td class="num">${kg(disponible(p))}</td></tr>`).join('')}</tbody></table></div>
    <h3>Pedidos para separar <span class="chip" data-por-separar="${v.id}">${porSeparar} por separar</span></h3>
    ${pedidos.length ? `<ul class="pila">${pedidos.map(tarjetaPedido).join('')}</ul>` : `<p class="texto-suave">Aún no tienes pedidos. Cuando alguien reserve, aparecerá aquí.</p>`}
    ${v.estado === 'Llegó'
      ? `<p class="aviso aviso--exito">${icono('check-circulo', { clase: 'icono--lg' })}<span>El camión ya llegó.${t.disponibles > 0 ? ` Te quedan ${kg(t.disponibles)} sin vender.` : ''}</span></p>
         ${t.disponibles > 0 ? `<a class="btn btn--acento btn--bloque" href="${urlPagina('productor/liquidar.html')}">${icono('oferta')}Liquidar sobrante</a>` : ''}`
      : `<button type="button" class="btn btn--primario btn--bloque" data-llegado="${v.id}">${icono('llegada')}Marcar como llegado</button>`}
  </section>`;
}

function pintar() {
  const activos = viajesActivosDe();
  const hist = viajesDeProductor().filter((v) => !viajeActivo(v)).reverse().map((v) => ({
    fecha: v.llegada, ...totalesViaje(v), ingresos: reservasDeViaje(v.id).reduce((a, r) => a + r.total, 0) }));
  cont.innerHTML = `
    <section class="pila" aria-labelledby="t-activo"><h2 id="t-activo">Viaje activo</h2>
      ${activos.length ? activos.map(seccionViaje).join('') : `<div class="tarjeta">${estadoVacio({ icono: 'camion', titulo: 'No tienes un viaje activo', texto: 'Publica la carga de tu próximo camión.', accion: { texto: 'Publicar mi viaje', href: urlPagina('productor/nuevo-viaje.html') } })}</div>`}
    </section>
    <section class="pila" aria-labelledby="t-ant"><h2 id="t-ant">Anteriores</h2>
      ${hist.length ? `<div class="tarjeta"><div class="tabla-scroll" tabindex="0" role="region" aria-label="Viajes anteriores"><table class="tabla"><caption class="solo-lectores">Viajes anteriores</caption>
        <thead><tr><th scope="col">Fecha</th><th scope="col" class="num">Kilos</th><th scope="col" class="num">Ingresos</th></tr></thead>
        <tbody>${hist.map((h) => `<tr><th scope="row">${formatoFecha(h.fecha)}</th><td class="num">${h.vendidos} de ${h.totales}</td><td class="num">${cop(h.ingresos)}</td></tr>`).join('')}</tbody></table></div></div>`
        : '<p class="texto-suave">Todavía no tienes viajes anteriores.</p>'}
    </section>`;
}

const buscarPedido = (codigo) => viajesDeProductor().flatMap((v) => reservasDeViaje(v.id)).find((r) => r.codigo === codigo);

/** Cambia el estado de un pedido y vuelve a dibujar. */
async function avanzar(codigo, estado, mensaje) {
  try {
    await cambiarEstadoPedido(buscarPedido(codigo), estado);
    toast(mensaje, 'info', 2000);
  } catch (err) { toast(err.message, 'error'); }
  pintar();
}

cont.addEventListener('change', (e) => {
  const c = e.target.closest('[data-separar]');
  if (c) { c.disabled = true; avanzar(c.dataset.separar, 'separada', 'Pedido separado'); }
});

cont.addEventListener('click', async (e) => {
  const entregar = e.target.closest('[data-entregar]');
  if (entregar) { entregar.disabled = true; await avanzar(entregar.dataset.entregar, 'entregada', 'Pedido entregado'); return; }
  const b = e.target.closest('[data-llegado]'); if (!b) return;
  const ok = await modal({ titulo: '¿Ya llegó tu camión?', texto: '<p>Los compradores verán que ya llegaste y podrán recoger sus pedidos.</p>', confirmar: 'Sí, ya llegué', cancelar: 'Todavía no' });
  if (!ok) return;
  b.disabled = true;
  try {
    await marcarLlegado(b.dataset.llegado);
    toast('¡Listo! Marcaste tu camión como llegado', 'exito');
  } catch (err) { toast(err.message, 'error'); }
  await cargar();
  const aviso = document.createElement('p');
  aviso.className = 'aviso aviso--oferta'; aviso.setAttribute('role', 'status');
  aviso.innerHTML = `${icono('oferta', { clase: 'icono--lg' })}<span>¿Te sobró carga? <a href="${urlPagina('productor/liquidar.html')}">Véndela con descuento</a> para que no se pierda.</span>`;
  cont.querySelector(`[data-viaje="${b.dataset.llegado}"]`)?.append(aviso);
});

function cargar() {
  return cargarPantalla([cont], async () => { await cargarMisViajes(); pintar(); });
}
cargar();
