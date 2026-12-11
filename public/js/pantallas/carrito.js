import '../ui.js';
import { carritoDetallado, actualizarCantidadCarrito, quitarDelCarrito, formatoLlegada, cargarViajes } from '../estado.js';
import { icono, insignia, insigniaEstado, esc, cop, kg, stepperCantidad, initStepper, estadoVacio, toast, urlPagina, cargarPantalla } from '../componentes.js';

const cont = document.getElementById('carrito');

const filaItem = (g, i) => `<li class="item-carrito" data-v="${g.viaje.id}" data-p="${i.productoId}">
  <img class="item-carrito__img" src="${urlPagina(`assets/productos/${i.producto.img}.svg`)}" alt="" width="56" height="56">
  <div class="item-carrito__datos">
    <strong>${esc(i.producto.nombre)}</strong>
    <span class="texto-xs texto-suave">${i.precioUnit < i.precioOriginal ? `<s>${cop(i.precioOriginal)}</s> <span class="texto-oferta">${cop(i.precioUnit)}/kg · -${i.producto.descuento.pct}%</span>` : `${cop(i.precioUnit)}/kg`}</span>
  </div>
  ${stepperCantidad({ id: `c-${g.viaje.id}-${i.productoId}`, max: i.disponible, valor: i.kg, producto: i.producto.nombre.split(' ')[0].toLowerCase() })}
  <strong class="item-carrito__linea" data-linea>${cop(i.linea)}</strong>
  <button type="button" class="btn btn--texto item-carrito__quitar" data-quitar>${icono('x', { clase: 'icono--sm' })}Quitar<span class="solo-lectores"> ${esc(i.producto.nombre)}</span></button>
</li>`;

function pintar() {
  const d = carritoDetallado();
  if (!d.grupos.length) {
    cont.innerHTML = estadoVacio({ icono: 'carrito', titulo: 'Tu carrito está vacío', texto: 'Agrega kilos de un camión para empezar.', accion: { texto: 'Ver camiones', href: urlPagina('consumidor/viajes.html') } });
    return;
  }
  cont.innerHTML = `
    ${d.grupos.map((g) => `<section class="tarjeta grupo-carrito" aria-labelledby="g-${g.viaje.id}" data-component="GrupoCarrito">
      <div class="fila fila--entre fila--envolver"><h2 id="g-${g.viaje.id}">Camión de ${esc(g.productor.nombre)}</h2>${insigniaEstado(g.viaje.estado)}</div>
      <p class="texto-suave fila">${icono('reloj', { clase: 'icono--sm' })}${formatoLlegada(g.viaje.llegada)} · ${esc(g.viaje.origen)}</p>
      <ul class="pila">${g.items.map((i) => filaItem(g, i)).join('')}</ul>
      <p class="fila fila--entre"><span>Subtotal del camión</span><strong data-sub="${g.viaje.id}">${cop(g.subtotal)}</strong></p>
    </section>`).join('')}
    <section class="tarjeta pila" aria-labelledby="t-res" data-component="ResumenCarrito">
      <h2 id="t-res">Resumen</h2>
      <p class="fila fila--entre"><span>Subtotal</span><span data-subtotal>${cop(d.subtotal + d.ahorro)}</span></p>
      <p class="fila fila--entre texto-oferta ${d.ahorro ? '' : 'oculto'}" data-fila-ahorro><span class="fila">${icono('oferta', { clase: 'icono--sm' })}Ahorro por ofertas</span><strong class="resumen__ahorro" data-ahorro>- ${cop(d.ahorro)}</strong></p>
      <p class="fila fila--entre texto-lg"><strong>Total</strong><strong data-total>${cop(d.subtotal)}</strong></p>
      ${d.grupos.length > 1 ? `<p class="texto-xs texto-suave">Se genera una reserva por cada camión (${d.grupos.length} en total).</p>` : ''}
      <a class="btn btn--primario btn--bloque" href="${urlPagina('consumidor/checkout.html')}">Continuar</a>
    </section>`;
  cont.querySelectorAll('.item-carrito').forEach((li) => {
    const { v, p } = li.dataset;
    initStepper(li.querySelector('.stepper-cantidad'), (valor) => cambiar(v, p, valor));
  });
}

/** Actualiza cifras sin volver a dibujar (mantiene el foco). */
function actualizar() {
  const d = carritoDetallado();
  d.grupos.forEach((g) => {
    cont.querySelector(`[data-sub="${g.viaje.id}"]`).textContent = cop(g.subtotal);
    g.items.forEach((i) => { cont.querySelector(`[data-v="${g.viaje.id}"][data-p="${i.productoId}"] [data-linea]`).textContent = cop(i.linea); });
  });
  cont.querySelector('[data-subtotal]').textContent = cop(d.subtotal + d.ahorro);
  cont.querySelector('[data-total]').textContent = cop(d.subtotal);
  cont.querySelector('[data-ahorro]').textContent = `- ${cop(d.ahorro)}`;
  cont.querySelector('[data-fila-ahorro]').classList.toggle('oculto', !d.ahorro);
}

function cambiar(v, p, valor) {
  if (valor <= 0) { quitar(v, p); return; }
  const r = actualizarCantidadCarrito(v, p, valor);
  if (!r.ok) return toast(r.mensaje, 'error');
  actualizar();
}
function quitar(v, p) {
  quitarDelCarrito(v, p);
  toast('Quitaste el producto de tu carrito', 'info');
  pintar();
  cont.querySelector('a, button')?.focus();
}
cont.addEventListener('click', (e) => {
  const b = e.target.closest('[data-quitar]'); if (!b) return;
  const li = b.closest('.item-carrito'); quitar(li.dataset.v, li.dataset.p);
});
cargarPantalla([cont], async () => { await cargarViajes(); pintar(); });
