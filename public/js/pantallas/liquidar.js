import '../ui.js';
import { viajesActivosDe, liquidar, disponible, precioFinal, cargarMisViajes, marcarLlegado } from '../estado.js';
import { tarjetaProducto, icono, esc, kg, cop, insigniaEstado, estadoVacio, toast, modal, urlPagina, cargarPantalla } from '../componentes.js';

const cont = document.getElementById('liquidar');
let viaje0 = null;
const PORCENTAJES = [10, 20, 30, 50];
const st = { pct: 30, alcance: 'todo', sel: new Set(), imperfecto: false };

const conStock = (v) => v.productos.filter((p) => disponible(p) > 0);
const objetivos = (v) => (st.alcance === 'todo' ? conStock(v) : conStock(v).filter((p) => st.sel.has(p.id)));

function pintar() {
  const v = viaje0;
  if (!v) {
    cont.innerHTML = `<div class="tarjeta">${estadoVacio({ icono: 'camion', titulo: 'No tienes un viaje activo', texto: 'Cuando publiques un viaje podrás liquidar lo que te sobre.', accion: { texto: 'Publicar mi viaje', href: urlPagina('productor/nuevo-viaje.html') } })}</div>`;
    return;
  }
  if (v.estado !== 'Llegó') {
    cont.innerHTML = `<p class="aviso aviso--alerta">${icono('alerta', { clase: 'icono--lg' })}<span><strong>Solo puedes liquidar cuando el camión ya llegó.</strong> Tu viaje está <em>${v.estado.toLowerCase()}</em>.</span></p>
      <button type="button" class="btn btn--primario btn--bloque" id="ya-llegue">${icono('llegada')}Ya llegué: marcar llegada</button>`;
    return;
  }
  const stock = conStock(v);
  if (!stock.length) {
    cont.innerHTML = `<div class="tarjeta">${estadoVacio({ icono: 'check-circulo', titulo: 'No te queda carga por liquidar', texto: '¡Vendiste todo lo que llevabas!', accion: { texto: 'Ver mis ventas', href: urlPagina('productor/reportes.html') } })}</div>`;
    return;
  }
  if (st.alcance === 'elegir' && !st.sel.size && !st.tocado) stock.forEach((p) => st.sel.add(p.id));
  cont.innerHTML = `
    <section class="tarjeta pila" aria-labelledby="t-inv" data-component="InventarioRestante">
      <div class="fila fila--entre fila--envolver"><h2 id="t-inv">Lo que te queda</h2>${insigniaEstado(v.estado)}</div>
      <ul class="pila pila--sm">${stock.map((p) => `<li class="fila fila--entre"><span><strong>${esc(p.nombre)}</strong> · ${kg(disponible(p))}</span><span>${p.descuento ? `<span class="insignia insignia--oferta">Ya tiene -${p.descuento.pct}%</span> ` : ''}${cop(precioFinal(p))}/kg</span></li>`).join('')}</ul>
    </section>

    <section class="tarjeta pila" aria-labelledby="t-desc" data-component="ElegirDescuento">
      <h2 id="t-desc">¿Cuánto descuento?</h2>
      <div class="descuentos" role="group" aria-labelledby="t-desc">${PORCENTAJES.map((p) => `<button type="button" class="btn btn--descuento ${st.pct === p ? 'btn--acento' : 'btn--secundario'}" data-pct="${p}" aria-pressed="${st.pct === p}">${p}%</button>`).join('')}</div>
      <fieldset class="pila pila--sm" style="border:0;padding:0;margin:0"><legend class="campo__label" style="padding:0;margin-bottom:var(--esp-2)">¿A cuáles productos?</legend>
        <label class="opcion-tarjeta"><input type="radio" name="alcance" value="todo" ${st.alcance === 'todo' ? 'checked' : ''}><span class="opcion-tarjeta__cuerpo"><strong>Aplicar a todo</strong><span class="texto-suave">A todo el sobrante</span></span></label>
        <label class="opcion-tarjeta"><input type="radio" name="alcance" value="elegir" ${st.alcance === 'elegir' ? 'checked' : ''}><span class="opcion-tarjeta__cuerpo"><strong>Elegir productos</strong><span class="texto-suave">Solo algunos</span></span></label>
      </fieldset>
      <div class="pila pila--sm ${st.alcance === 'elegir' ? '' : 'oculto'}" id="elegir-prod">${stock.map((p) => `<label class="opcion"><input type="checkbox" data-prod="${p.id}" ${st.sel.has(p.id) ? 'checked' : ''}><span>${esc(p.nombre)}</span></label>`).join('')}</div>
      <label class="opcion"><input type="checkbox" id="imperfecto" ${st.imperfecto ? 'checked' : ''}><span>Marcar como imperfecto (forma o tamaño)</span></label>
    </section>

    <section class="pila" aria-labelledby="t-prev" data-component="VistaPrevia">
      <h2 id="t-prev">Así lo verá el comprador</h2><div class="rejilla rejilla--auto" id="vista-previa" aria-live="polite"></div>
    </section>
    <p class="aviso aviso--alerta oculto" id="aviso-vacio" role="alert">${icono('alerta')}<span>Elige al menos un producto.</span></p>
    <button type="button" class="btn btn--acento btn--bloque" id="activar">${icono('oferta')}Activar liquidación</button>`;
  previa();
}

function previa() {
  const t = objetivos(viaje0);
  document.getElementById('vista-previa').innerHTML = t.map((p) => tarjetaProducto({ id: p.id, nombre: p.nombre, img: p.img, precio: p.precio, precioDescuento: Math.round(p.precio * (1 - st.pct / 100)), pct: st.pct, disponible: disponible(p), imperfecto: st.imperfecto })).join('');
  document.getElementById('aviso-vacio').classList.toggle('oculto', t.length > 0);
  document.getElementById('activar').disabled = t.length === 0;
}

cont.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pct]');
  if (b) { st.pct = Number(b.dataset.pct); cont.querySelectorAll('[data-pct]').forEach((x) => { const on = x === b; x.setAttribute('aria-pressed', on); x.classList.toggle('btn--acento', on); x.classList.toggle('btn--secundario', !on); }); previa(); }
  if (e.target.closest('#activar')) activar();
  if (e.target.closest('#ya-llegue')) marcarLlegada();
});
cont.addEventListener('change', (e) => {
  if (e.target.name === 'alcance') { st.alcance = e.target.value; st.tocado = false; if (st.alcance === 'elegir') conStock(viaje0).forEach((p) => st.sel.add(p.id)); document.getElementById('elegir-prod').classList.toggle('oculto', st.alcance !== 'elegir'); cont.querySelectorAll('[data-prod]').forEach((c) => { c.checked = st.sel.has(c.dataset.prod); }); previa(); }
  if (e.target.dataset.prod) { e.target.checked ? st.sel.add(e.target.dataset.prod) : st.sel.delete(e.target.dataset.prod); st.tocado = true; previa(); }
  if (e.target.id === 'imperfecto') { st.imperfecto = e.target.checked; previa(); }
});

/* H3: marcar la llegada sin salir de la pantalla. */
async function marcarLlegada() {
  const ok = await modal({ titulo: '¿Ya llegó tu camión?', texto: '<p>Los compradores verán que ya llegaste y podrás liquidar lo que te sobre.</p>', confirmar: 'Sí, ya llegué', cancelar: 'Todavía no' });
  if (!ok) return;
  const id = viaje0.id;
  try {
    await marcarLlegado(id);
    toast('¡Listo! Marcaste tu camión como llegado', 'exito');
  } catch (err) { toast(err.message, 'error'); }
  await cargar(id);
}

async function activar() {
  const t = objetivos(viaje0);
  const ok = await modal({ titulo: '¿Activar la liquidación?', texto: `<p>Se aplicará <strong>${st.pct}% de descuento</strong> a ${t.length} ${t.length === 1 ? 'producto' : 'productos'}: ${t.map((p) => esc(p.nombre)).join(', ')}.</p><p>Los compradores lo verán de inmediato.</p>`, confirmar: 'Sí, activar', cancelar: 'No, volver', acento: true });
  if (!ok) return;
  try { await liquidar(viaje0, t, st.pct, st.imperfecto); } catch (err) { return toast(err.message, 'error'); }
  toast('¡Liquidación activada!', 'exito');
  cont.innerHTML = `<section class="tarjeta pila texto-centro" aria-labelledby="t-ok" data-component="LiquidacionActivada">
    ${icono('check-circulo', { clase: 'icono--xl confirmacion__icono' })}<h2 id="t-ok">¡Liquidación activada!</h2>
    <p>${t.length} ${t.length === 1 ? 'producto sale' : 'productos salen'} con <strong>${st.pct}% de descuento</strong>${st.imperfecto ? ' y la etiqueta “Imperfecto pero 100% fresco”' : ''}. Los compradores ya los ven en Ofertas y tu viaje muestra “Con ofertas”.</p>
    <a class="btn btn--primario btn--bloque" href="${urlPagina('productor/mis-viajes.html')}">Volver a Mis viajes</a>
    <a class="btn btn--secundario btn--bloque" href="${urlPagina('productor/panel.html')}">Ir al inicio</a></section>`;
  cont.querySelector('h2').setAttribute('tabindex', '-1'); cont.querySelector('h2').focus();
}
/** `preferido`: viaje que se quiere seguir mostrando. */
function cargar(preferido) {
  return cargarPantalla([cont], async () => {
    await cargarMisViajes();
    const activos = viajesActivosDe();
    viaje0 = activos.find((v) => v.id === preferido) ?? activos.find((v) => v.estado === 'Llegó') ?? activos[0] ?? null;
    pintar();
  });
}
cargar();
