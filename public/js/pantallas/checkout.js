import '../ui.js';
import { carritoDetallado, confirmarReserva, PUNTOS_ENCUENTRO, DOMICILIO, cargarViajes } from '../estado.js';
import { DATOS_PAGO } from '../productos.js';
import { hrefConfirmacion } from '../vistas.js';
import { icono, esc, cop, kg, pasosProgreso, estadoVacio, toast, urlPagina, cargarPantalla } from '../componentes.js';

const cont = document.getElementById('checkout');
const pasosEl = document.getElementById('pasos-checkout');
let entrega = null; // { tipo: 'punto'|'domicilio', punto? }
let pago = null;    // 'contra-entrega' | 'transferencia'

function iniciar() {
if (!carritoDetallado().grupos.length) {
  pasosEl.remove();
  cont.innerHTML = estadoVacio({ icono: 'carrito', titulo: 'Tu carrito está vacío', texto: 'Agrega kilos de un camión antes de confirmar.', accion: { texto: 'Ver camiones', href: urlPagina('consumidor/viajes.html') } });
} else {
  const opcion = (name, value, titulo, detalle, extra = '') => `<label class="opcion-tarjeta"><input type="radio" name="${name}" value="${value}"><span class="opcion-tarjeta__cuerpo"><strong>${titulo}</strong><span class="texto-suave">${detalle}</span>${extra}</span></label>`;
  cont.innerHTML = `
    <fieldset class="tarjeta pila" data-component="PasoEntrega"><legend class="paso-titulo"><span class="paso-titulo__num" aria-hidden="true">1</span>¿Dónde recoges tu pedido?</legend>
      ${PUNTOS_ENCUENTRO.map((p) => opcion('entrega', p.id, `${icono('ubicacion', { clase: 'icono--sm' })} ${esc(p.nombre)}`, esc(p.detalle))).join('')}
      ${opcion('entrega', 'domicilio', `${icono('camion', { clase: 'icono--sm' })} Domicilio`, `${DOMICILIO.detalle}`, `<span class="chip">+ ${cop(DOMICILIO.costo)} por camión</span>`)}
    </fieldset>
    <fieldset class="tarjeta pila" data-component="PasoPago"><legend class="paso-titulo"><span class="paso-titulo__num" aria-hidden="true">2</span>¿Cómo vas a pagar?</legend>
      ${opcion('pago', 'contra-entrega', `${icono('dinero', { clase: 'icono--sm' })} Contra entrega`, 'Pagas en efectivo cuando recibes tu pedido')}
      ${opcion('pago', 'transferencia', `${icono('telefono', { clase: 'icono--sm' })} Transferencia directa al productor`, 'Nequi o Daviplata, sin intermediarios')}
      <p class="aviso aviso--info oculto" id="datos-transferencia">${icono('info')}<span>${esc(DATOS_PAGO.transferencia)}. Envía el comprobante al productor.</span></p>
    </fieldset>
    <section class="tarjeta pila" aria-labelledby="t-resumen" data-component="ResumenCheckout"><h2 class="paso-titulo" id="t-resumen"><span class="paso-titulo__num" aria-hidden="true">3</span>Resumen</h2>
      <div id="resumen"></div>
      <p class="aviso aviso--alerta" id="falta" aria-live="polite"></p>
      <button type="button" class="btn btn--primario btn--bloque" id="confirmar" disabled>Confirmar reserva</button>
    </section>`;

  const pintarPasos = () => { pasosEl.innerHTML = pasosProgreso(['Entrega', 'Pago', 'Resumen'], !entrega ? 0 : !pago ? 1 : 2); };
  const pintarResumen = () => {
    const d = carritoDetallado();
    const dom = entrega?.tipo === 'domicilio' ? DOMICILIO.costo * d.grupos.length : 0;
    document.getElementById('resumen').innerHTML = `
      ${d.grupos.map((g) => `<div class="resumen__grupo"><h3>Camión de ${esc(g.productor.nombre)}</h3>
        <ul>${g.items.map((i) => `<li class="fila fila--entre"><span>${esc(i.producto.nombre)} · ${kg(i.kg)}</span><span>${cop(i.linea)}</span></li>`).join('')}</ul></div>`).join('')}
      ${d.ahorro ? `<p class="fila fila--entre texto-oferta"><span class="fila">${icono('oferta', { clase: 'icono--sm' })} Ahorro por ofertas</span><strong>- ${cop(d.ahorro)}</strong></p>` : ''}
      <p class="fila fila--entre"><span>Entrega</span><span>${entrega ? (entrega.tipo === 'domicilio' ? `Domicilio · ${cop(dom)}` : esc(PUNTOS_ENCUENTRO.find((p) => p.id === entrega.punto).nombre)) : '—'}</span></p>
      <p class="fila fila--entre"><span>Pago</span><span>${pago ? (pago === 'transferencia' ? 'Transferencia' : 'Contra entrega') : '—'}</span></p>
      <p class="fila fila--entre texto-lg"><strong>Total</strong><strong>${cop(d.subtotal + dom)}</strong></p>
      ${d.grupos.length > 1 ? `<p class="texto-xs texto-suave">Se crearán ${d.grupos.length} reservas, una por camión.</p>` : ''}`;
    const listo = !!entrega && !!pago;
    document.getElementById('confirmar').disabled = !listo;
    document.getElementById('falta').classList.toggle('oculto', listo);
    document.getElementById('falta').innerHTML = listo ? '' : `${icono('alerta')}<span>Falta elegir: ${[!entrega && 'dónde recoges', !pago && 'cómo pagas'].filter(Boolean).join(' y ')}.</span>`;
  };
  const refrescar = () => { pintarPasos(); pintarResumen(); };

  cont.onchange = (e) => {
    if (e.target.name === 'entrega') entrega = e.target.value === 'domicilio' ? { tipo: 'domicilio' } : { tipo: 'punto', punto: e.target.value };
    if (e.target.name === 'pago') { pago = e.target.value; document.getElementById('datos-transferencia').classList.toggle('oculto', pago !== 'transferencia'); }
    refrescar();
  };
  document.getElementById('confirmar').addEventListener('click', async (e) => {
    const boton = e.currentTarget;
    boton.disabled = true;
    boton.textContent = 'Reservando…';
    const { creadas, errores } = await confirmarReserva({ entrega, pago });
    if (!errores.length) { location.href = hrefConfirmacion(creadas, true); return; }
    errores.forEach((m) => toast(m, 'error', 6000));
    if (creadas.length) {
      toast('Reservamos lo demás. Lo que faltó sigue en tu carrito.', 'info', 6000);
      setTimeout(() => { location.href = hrefConfirmacion(creadas, true); }, 3500);
      return;
    }
    boton.textContent = 'Confirmar reserva';
    await cargarViajes().catch(() => {});
    refrescar();
  });
  refrescar();
}
}

cargarPantalla([cont], async () => { await cargarViajes(); iniciar(); });
