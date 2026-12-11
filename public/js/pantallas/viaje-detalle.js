import '../ui.js';
import { obtenerViaje, obtenerProductor, obtenerCarrito, agregarAlCarrito, contarCarrito, disponible, totalesViaje, formatoLlegada, PUNTOS_ENCUENTRO } from '../estado.js';
import { datosProducto } from '../vistas.js';
import { tarjetaProducto, icono, insignia, esc, kg, stepperCantidad, initStepper, lineaTiempo, barraProgreso, estadoVacio, toast, urlPagina } from '../componentes.js';

const id = new URLSearchParams(location.search).get('id');
const cont = document.getElementById('detalle');
let steppers = {};

function pintar(foco) {
  const v = obtenerViaje(id);
  if (!v) {
    cont.innerHTML = `<h1 class="solo-lectores">Camión no encontrado</h1>${estadoVacio({ icono: 'camion', titulo: 'No encontramos este camión', texto: 'Puede que ya no esté disponible.', accion: { texto: 'Ver camiones', href: urlPagina('consumidor/viajes.html') } })}`;
    return;
  }
  const p = obtenerProductor(v.productorId), t = totalesViaje(v);
  const punto = PUNTOS_ENCUENTRO.find((x) => x.id === v.puntoEntrega) ?? PUNTOS_ENCUENTRO[0];
  const enCarrito = (pid) => obtenerCarrito().find((l) => l.viajeId === v.id && l.productoId === pid)?.kg ?? 0;
  const calif = p.resenas ? `${icono('estrella', { clase: 'icono--sm' })}<span>${String(p.calificacion).replace('.', ',')} · ${p.resenas} reseñas</span>` : '<span class="texto-suave">Productor nuevo, sin calificaciones</span>';

  cont.innerHTML = `
    <section class="tarjeta cabecera-productor" aria-labelledby="t-prod" data-component="CabeceraProductor">
      <span class="avatar" aria-hidden="true">${esc(p.iniciales)}</span>
      <div class="cabecera-productor__datos">
        <h1 id="t-prod">${esc(p.nombre)}</h1>
        <p class="texto-suave">${esc(p.finca)}</p>
        <div class="fila fila--envolver">${p.verificado ? insignia('verificado') : ''}<span class="fila">${icono('ubicacion', { clase: 'icono--sm' })}${esc(p.municipio)}</span><span class="fila">${calif}</span></div>
      </div></section>

    <section class="tarjeta pila" aria-labelledby="t-estado" data-component="EstadoViaje">
      <h2 id="t-estado">Estado del camión</h2>
      ${lineaTiempo(v.estado)}
      <p class="fila">${icono('reloj')}<span>${v.estado === 'Llegó' ? '<strong>El camión ya llegó.</strong> Puedes recoger tu pedido en el punto de encuentro.' : `Llegada estimada: <strong>${formatoLlegada(v.llegada)}</strong>`}</span></p>
      <p class="fila">${icono('ubicacion')}<span>Punto de encuentro: <strong>${esc(punto.nombre)}</strong> · ${esc(punto.detalle)}</span></p>
      ${barraProgreso(Math.round(t.vendidos), t.totales)}
    </section>

    <section class="pila" aria-labelledby="t-prods">
      <h2 id="t-prods">¿Qué quieres reservar?</h2>
      <div class="rejilla rejilla--auto" id="productos">${v.productos.map((pr) => {
        const max = +(disponible(pr) - enCarrito(pr.id)).toFixed(2);
        const acciones = max > 0
          ? `<div>${stepperCantidad({ id: `st-${pr.id}`, max, producto: pr.nombre.split(' ')[0].toLowerCase() })}${enCarrito(pr.id) ? `<p class="texto-xs texto-suave">En tu carrito: ${kg(enCarrito(pr.id))}</p>` : ''}</div>
             <button type="button" class="btn btn--primario" data-agregar="${pr.id}">${icono('carrito')}Agregar</button>`
          : (disponible(pr) > 0 ? `<p class="aviso aviso--exito">${icono('check-circulo')}Ya tienes en tu carrito todo lo disponible</p>` : insignia('agotado'));
        return tarjetaProducto(datosProducto(pr), { acciones });
      }).join('')}</div>
    </section>
    ${contarCarrito() ? `<a class="btn btn--primario btn--bloque" href="${urlPagina('consumidor/carrito.html')}">${icono('carrito')}Ir al carrito (${contarCarrito()})</a>` : ''}`;

  steppers = {};
  cont.querySelectorAll('.stepper-cantidad').forEach((el) => { steppers[el.querySelector('input').id.slice(3)] = initStepper(el); });
  if (foco) cont.querySelector(`[data-agregar="${foco}"]`)?.focus();
}
cont.addEventListener('click', (e) => {
  const b = e.target.closest('[data-agregar]'); if (!b) return;
  const pid = b.dataset.agregar, kgs = steppers[pid]?.valor ?? 0;
  if (!(kgs > 0)) return toast('Elige cuántos kilos quieres', 'error');
  const r = agregarAlCarrito(id, pid, kgs);
  if (!r.ok) return toast(r.mensaje, 'error');
  toast('Agregado al carrito', 'exito');
  pintar(pid);
});
pintar();
