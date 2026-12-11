import '../ui.js';
import { sesion } from '../ui.js';
import { CATALOGO, PUNTOS_ENCUENTRO, crearViaje } from '../estado.js';
import { icono, esc, cop, miles, kg, pasosProgreso, stepperCantidad, initStepper, toast, urlPagina } from '../componentes.js';
import { ponerError, quitarError, validar, soloDigitos } from '../validacion.js';

const $ = (id) => document.getElementById(id);
const ETIQUETAS = ['¿Qué llevas?', 'Kilos y precio', '¿Cuándo llegas?'];
const horas = Array.from({ length: 17 }, (_, i) => i + 4); // 4:00 a. m. … 8:00 p. m.
const etiquetaHora = (h) => `${h % 12 || 12}:00 ${h < 12 ? 'a. m.' : 'p. m.'}`;
const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const estado = {
  paso: 0, sel: [], kg: {}, precio: {},
  dia: 'manana', fechaOtro: '', hora: 6,
  origen: sesion.ubicacion || '', punto: PUNTOS_ENCUENTRO[0].id,
};
const cat = (id) => CATALOGO.find((c) => c.id === id);

/* Fecha elegida como Date (o null si falta) */
function fechaElegida() {
  const base = new Date();
  if (estado.dia === 'otro') {
    if (!estado.fechaOtro) return null;
    const [y, m, d] = estado.fechaOtro.split('-').map(Number);
    return new Date(y, m - 1, d, estado.hora, 0, 0, 0);
  }
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + (estado.dia === 'manana' ? 1 : 0), estado.hora, 0, 0, 0);
}

/* ---- Pintar cada paso ---------------------------------------------------- */
function pintarPaso() {
  $('pasos').innerHTML = pasosProgreso(ETIQUETAS, estado.paso);
  $('btn-anterior').classList.toggle('oculto', estado.paso === 0);
  $('btn-siguiente').textContent = estado.paso === 2 ? 'Publicar mi viaje' : 'Continuar';
  $('errores').classList.add('oculto');
  const c = $('contenido-paso');

  if (estado.paso === 0) {
    c.innerHTML = `<h1 tabindex="-1">¿Qué llevas en el camión?</h1><p class="texto-suave">Toca cada producto que llevas.</p>
      <fieldset class="rejilla rejilla--productos" data-component="SelectorProductos"><legend class="solo-lectores">Productos que llevas</legend>
      ${CATALOGO.map((p) => `<label class="producto-selector"><input type="checkbox" value="${p.id}" ${estado.sel.includes(p.id) ? 'checked' : ''}>
        <span class="producto-selector__tarjeta"><img src="${urlPagina(`assets/productos/${p.img}.svg`)}" alt="" width="96" height="96"><span>${esc(p.nombre)}</span>
        <span class="producto-selector__check">${icono('check-circulo', { clase: 'icono--sm' })}Elegido</span></span></label>`).join('')}</fieldset>
      <p class="fila" id="conteo" aria-live="polite"></p>`;
    const conteo = () => { $('conteo').innerHTML = estado.sel.length ? `${icono('check-circulo')}<strong>${estado.sel.length}</strong> ${estado.sel.length === 1 ? 'producto elegido' : 'productos elegidos'}` : ''; };
    conteo();
    c.querySelectorAll('input[type=checkbox]').forEach((i) => i.addEventListener('change', () => {
      estado.sel = CATALOGO.map((x) => x.id).filter((id) => c.querySelector(`input[value="${id}"]`).checked);
      estado.sel.forEach((id) => { estado.kg[id] ??= 50; estado.precio[id] ??= cat(id).precio; });
      conteo(); $('errores').classList.add('oculto');
    }));
  }

  if (estado.paso === 1) {
    c.innerHTML = `<h1 tabindex="-1">¿Cuántos kilos y a qué precio?</h1><p class="texto-suave">Sube o baja los kilos de 10 en 10.</p>
      ${estado.sel.map((id) => { const p = cat(id); return `<section class="tarjeta pila" aria-labelledby="k-${id}" data-component="ProductoViaje">
        <div class="fila"><img class="item-carrito__img" src="${urlPagina(`assets/productos/${p.img}.svg`)}" alt="" width="56" height="56"><h2 id="k-${id}">${esc(p.nombre)}</h2></div>
        <div class="campo"><span class="campo__label" id="kl-${id}">Kilos que llevas</span>
          ${stepperCantidad({ id: `st-${id}`, max: 5000, paso: 10, valor: estado.kg[id], producto: p.nombre.split(' ')[0].toLowerCase() })}</div>
        <div class="campo" data-component="CampoTexto"><label class="campo__label" for="pr-${id}">Precio por kilo</label>
          <div class="campo__control"><span class="campo__prefijo" aria-hidden="true">$</span><input class="campo__input" id="pr-${id}" inputmode="numeric" autocomplete="off" value="${miles(estado.precio[id])}"></div>
          <p class="campo__ayuda">Precio sugerido: ${cop(p.precio)} por kilo</p></div></section>`; }).join('')}
      <p class="aviso aviso--exito" id="total-kg" aria-live="polite"></p>`;
    const total = () => { const k = estado.sel.reduce((a, id) => a + estado.kg[id], 0); $('total-kg').innerHTML = `${icono('balanza')}<span>Total que llevas: <strong>${kg(k)}</strong></span>`; };
    total();
    estado.sel.forEach((id) => {
      initStepper(c.querySelector(`#st-${id}`).closest('.stepper-cantidad'), (v) => { estado.kg[id] = v; total(); $('errores').classList.add('oculto'); });
      const inp = $(`pr-${id}`);
      inp.addEventListener('input', () => {
        /* Reformatea con separador de miles conservando la posición del cursor (contada en dígitos). */
        const digitosAntes = soloDigitos(inp.value.slice(0, inp.selectionStart ?? inp.value.length)).length;
        const limpio = soloDigitos(inp.value).replace(/^0+/, '').slice(0, 7);
        estado.precio[id] = Number(limpio) || 0;
        inp.value = limpio ? miles(limpio) : '';
        let pos = 0, vistos = 0;
        while (pos < inp.value.length && vistos < digitosAntes) { if (/\d/.test(inp.value[pos])) vistos++; pos++; }
        inp.setSelectionRange(pos, pos); if (inp.closest('.campo').classList.contains('campo--error')) quitarError(inp.closest('.campo')); });
    });
  }

  if (estado.paso === 2) {
    const f = fechaElegida();
    c.innerHTML = `<h1 tabindex="-1">¿Cuándo llegas a Bogotá?</h1>
      <div class="pila pila--sm"><span class="campo__label" id="dia-et">Día de llegada</span>
        <div class="chips-fila" role="group" aria-labelledby="dia-et">${[['hoy', 'Hoy'], ['manana', 'Mañana'], ['otro', 'Otro día']].map(([k, t]) => `<button type="button" class="chip chip--grande" data-dia="${k}" aria-pressed="${estado.dia === k}">${t}</button>`).join('')}</div></div>
      <div class="campo ${estado.dia === 'otro' ? '' : 'oculto'}" id="campo-fecha" data-component="CampoTexto"><label class="campo__label" for="fecha">Elige la fecha</label>
        <div class="campo__control"><input class="campo__input" type="date" id="fecha" min="${hoyISO()}" value="${estado.fechaOtro}"></div></div>
      <div class="campo" data-component="CampoTexto"><label class="campo__label" for="hora">Hora aproximada de llegada</label>
        <div class="campo__control"><select class="campo__input" id="hora">${horas.map((h) => `<option value="${h}" ${h === estado.hora ? 'selected' : ''}>${etiquetaHora(h)}</option>`).join('')}</select></div></div>
      <div class="campo" data-component="CampoTexto"><label class="campo__label" for="origen">Municipio de donde sales</label>
        <div class="campo__control"><input class="campo__input" id="origen" value="${esc(estado.origen)}" placeholder="Ej. Fusagasugá"></div></div>
      <fieldset class="pila pila--sm" style="border:0;padding:0;margin:0"><legend class="campo__label" style="padding:0;margin-bottom:var(--esp-2)">Punto de entrega en Bogotá</legend>
        ${PUNTOS_ENCUENTRO.map((p) => `<label class="opcion-tarjeta"><input type="radio" name="punto" value="${p.id}" ${estado.punto === p.id ? 'checked' : ''}><span class="opcion-tarjeta__cuerpo"><strong>${icono('ubicacion', { clase: 'icono--sm' })} ${esc(p.nombre)}</strong><span class="texto-suave">${esc(p.detalle)}</span></span></label>`).join('')}</fieldset>
      <section class="tarjeta pila" aria-labelledby="t-res" data-component="ResumenViaje"><h2 id="t-res">Resumen de tu viaje</h2><div id="resumen"></div></section>`;
    const resumen = () => {
      const fe = fechaElegida(), k = estado.sel.reduce((a, id) => a + estado.kg[id], 0), ing = estado.sel.reduce((a, id) => a + estado.kg[id] * estado.precio[id], 0);
      $('resumen').innerHTML = `<ul class="pila pila--sm">${estado.sel.map((id) => `<li class="fila fila--entre"><span>${esc(cat(id).nombre)} · ${kg(estado.kg[id])}</span><span>${cop(estado.precio[id])}/kg</span></li>`).join('')}</ul>
        <p class="fila fila--entre"><span>Total</span><strong>${kg(k)}</strong></p>
        <p class="fila fila--entre"><span>Si vendes todo</span><strong>${cop(ing)}</strong></p>
        <p class="fila fila--entre"><span>Llegada</span><strong>${fe ? `${fe.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })} · ${etiquetaHora(estado.hora)}` : 'Elige la fecha'}</strong></p>`;
    };
    resumen();
    c.querySelectorAll('[data-dia]').forEach((b) => b.addEventListener('click', () => {
      estado.dia = b.dataset.dia;
      c.querySelectorAll('[data-dia]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      $('campo-fecha').classList.toggle('oculto', estado.dia !== 'otro'); resumen();
    }));
    $('fecha').addEventListener('change', (e) => { estado.fechaOtro = e.target.value; quitarError($('fecha').closest('.campo')); resumen(); });
    $('hora').addEventListener('change', (e) => { estado.hora = Number(e.target.value); resumen(); });
    $('origen').addEventListener('input', (e) => { estado.origen = e.target.value; if (e.target.closest('.campo').classList.contains('campo--error')) quitarError(e.target.closest('.campo')); });
    c.querySelectorAll('input[name=punto]').forEach((r) => r.addEventListener('change', () => { estado.punto = r.value; }));
  }
  const h1 = c.querySelector('h1');
  if (pasoCambio) { h1.focus(); }
  pasoCambio = false;
}
let pasoCambio = false;
const ir = (n) => { estado.paso = n; pasoCambio = true; pintarPaso(); window.scrollTo({ top: 0 }); };

/* ---- Validación por paso ------------------------------------------------- */
function mostrarError(msg) { const e = $('errores'); e.innerHTML = `${icono('alerta')}<span>${esc(msg)}</span>`; e.classList.remove('oculto'); }

function validarPaso() {
  if (estado.paso === 0) {
    if (!estado.sel.length) { mostrarError('Toca al menos un producto para continuar.'); return false; }
    return true;
  }
  if (estado.paso === 1) {
    const sin = estado.sel.filter((id) => !(estado.kg[id] > 0));
    const sinPrecio = estado.sel.filter((id) => !(estado.precio[id] > 0));
    sinPrecio.forEach((id) => ponerError($(`pr-${id}`).closest('.campo'), 'Escribe el precio por kilo'));
    if (sin.length) { mostrarError(`No puedes publicar con 0 kilos. Sube los kilos de: ${sin.map((id) => cat(id).nombre.toLowerCase()).join(', ')}.`); return false; }
    if (sinPrecio.length) { mostrarError('Falta el precio de algún producto.'); $(`pr-${sinPrecio[0]}`).focus(); return false; }
    return true;
  }
  const f = fechaElegida(), mal = [];
  if (estado.dia === 'otro' && !estado.fechaOtro) { ponerError($('fecha').closest('.campo'), 'Elige la fecha de llegada'); mal.push('fecha'); }
  if (!estado.origen.trim()) { ponerError($('origen').closest('.campo'), 'Escribe el municipio de donde sales'); mal.push('origen'); }
  if (mal.length) { mostrarError('Completa los datos que faltan.'); $(mal[0]).focus(); return false; }
  if (f < new Date()) { mostrarError('Esa hora ya pasó. Elige una hora más tarde o el día de mañana.'); return false; }
  return true;
}

/** Lleva el error del servidor junto al campo que lo causó (HU01). */
function errorDelServidor(e) {
  const producto = /^productos\.(\d+)\.(kg|precio_kg)$/.exec(e.campo ?? '');
  if (producto) {
    ir(1);
    const id = estado.sel[Number(producto[1])];
    if (producto[2] === 'precio_kg') ponerError($(`pr-${id}`).closest('.campo'), e.message);
    else mostrarError(`${cat(id).nombre}: ${e.message}`);
    return;
  }
  if (e.campo === 'origen') ponerError($('origen').closest('.campo'), e.message);
  mostrarError(e.message);
}

$('form-viaje').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validarPaso()) return;
  if (estado.paso < 2) return ir(estado.paso + 1);
  $('btn-siguiente').disabled = true;
  try {
    await crearViaje({ productos: estado.sel.map((id) => ({ id, kg: estado.kg[id], precio: estado.precio[id] })), fecha: fechaElegida().toISOString(), origen: estado.origen.trim(), puntoEntrega: estado.punto });
  } catch (err) {
    $('btn-siguiente').disabled = false;
    return errorDelServidor(err);
  }
  toast('¡Tu viaje fue publicado!', 'exito');
  setTimeout(() => { location.href = urlPagina('productor/mis-viajes.html'); }, 1200);
});
$('btn-anterior').addEventListener('click', () => ir(estado.paso - 1));
$('btn-atras').addEventListener('click', (e) => { if (estado.paso > 0) { e.stopImmediatePropagation(); ir(estado.paso - 1); } }, true);

pintarPaso();
