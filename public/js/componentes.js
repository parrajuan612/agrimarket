/* ==========================================================================
   AgriMarket · Render de componentes (SDD §5). JS vanilla, módulo ES.
   Las funciones devuelven strings HTML (para innerHTML) salvo las que
   operan sobre el DOM (toast, modal, initStepper).
   ========================================================================== */

const RAIZ = new URL('../', import.meta.url);
export const urlAsset = (ruta) => new URL(ruta, RAIZ).href;
export const urlPagina = (ruta) => new URL(ruta, RAIZ).href;

/** Escapa texto para insertarlo en HTML. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Formato COP: $ 3.500 */
/** Número entero con separador de miles: 3.500 */
export const miles = (n) => Math.round(Number(n) || 0).toLocaleString('es-CO');
export const cop = (n) => '$ ' + miles(n);

/** Formato de kilos con coma decimal: 12,5 kg */
export const kg = (n) => `${Number(n).toLocaleString('es-CO', { maximumFractionDigits: 1 })} kg`;

/** Ícono del sprite. Decorativo salvo que se pase `etiqueta`. */
export function icono(nombre, { clase = '', etiqueta = '' } = {}) {
  const a11y = etiqueta ? `role="img" aria-label="${esc(etiqueta)}"` : 'aria-hidden="true"';
  return `<svg class="icono ${clase}" ${a11y} focusable="false"><use href="${urlAsset('assets/icons.svg')}#i-${nombre}"/></svg>`;
}

/* ---- Insignia ---------------------------------------------------------- */
const INSIGNIAS = {
  oferta: ['oferta', 'Oferta'],
  imperfecto: ['imperfecto', 'Imperfecto pero 100% fresco'],
  verificado: ['verificado', 'Productor verificado'],
  'en-ruta': ['camion', 'En ruta'],
  llego: ['llegada', 'Llegó'],
  preparacion: ['preparacion', 'En preparación'],
  agotado: ['x', 'Agotado'],
  reservada: ['lista', 'Reservada'],
  separada: ['caja', 'Separada'],
  entregada: ['check-circulo', 'Entregada'],
  cancelada: ['x', 'Cancelada'],
};
export function insignia(tipo, texto) {
  const [ic, defecto] = INSIGNIAS[tipo];
  return `<span class="insignia insignia--${tipo}" data-component="Insignia">${icono(ic)}${esc(texto ?? defecto)}</span>`;
}
export const insigniaEstado = (estado) => insignia({ 'En preparación': 'preparacion', 'En ruta': 'en-ruta', 'Llegó': 'llego' }[estado] ?? 'preparacion', estado);

/* ---- BarraProgreso ----------------------------------------------------- */
export function barraProgreso(vendidos, totales) {
  const pct = totales ? Math.round((vendidos / totales) * 100) : 0;
  return `<div class="barra-progreso" data-component="BarraProgreso">
    <div class="barra-progreso__pista" role="progressbar" aria-valuemin="0" aria-valuemax="${totales}" aria-valuenow="${vendidos}" aria-label="Kilos vendidos">
      <div class="barra-progreso__relleno" style="width:${pct}%"></div></div>
    <p class="barra-progreso__texto">${vendidos} de ${totales} kg vendidos (${pct}%)</p></div>`;
}

/* ---- TarjetaViaje ------------------------------------------------------ */
/** opciones: { href, estadoTarjeta: 'normal'|'pocos'|'ofertas'|'agotado' } */
export function tarjetaViaje(v, { href = '#', estadoTarjeta = 'normal' } = {}) {
  const avisos = [];
  if (estadoTarjeta === 'pocos') avisos.push(`<span class="insignia insignia--preparacion">${icono('alerta')}Pocos kg</span>`);
  if (estadoTarjeta === 'ofertas') avisos.push(insignia('oferta', 'Con ofertas'));
  if (estadoTarjeta === 'agotado') avisos.push(insignia('agotado'));
  const clase = estadoTarjeta === 'normal' ? '' : ` tarjeta-viaje--${estadoTarjeta}`;
  return `<article class="tarjeta tarjeta-viaje${clase}" data-component="TarjetaViaje">
    <a class="tarjeta-viaje__enlace" href="${esc(href)}">
      <div class="tarjeta-viaje__cabecera">
        <h3 class="tarjeta-viaje__titulo">${esc(v.productor)}</h3>${insigniaEstado(v.estado)}
      </div>
      <p class="tarjeta-viaje__meta">
        <span class="tarjeta-viaje__meta-item">${icono('ubicacion', { clase: 'icono--sm' })}${esc(v.origen)}</span>
        <span class="tarjeta-viaje__meta-item">${icono('reloj', { clase: 'icono--sm' })}${esc(v.llegada)}</span>
      </p>
      <div class="tarjeta-viaje__chips">${v.productos.map((p) => `<span class="chip">${esc(p)}</span>`).join('')}</div>
      ${barraProgreso(v.vendidos, v.totales)}
      ${avisos.length ? `<div class="tarjeta-viaje__avisos">${avisos.join('')}</div>` : ''}
    </a></article>`;
}

/* ---- TarjetaProducto --------------------------------------------------- */
/** p: { id, nombre, img, precio, precioDescuento?, pct?, disponible, imperfecto? } */
export function tarjetaProducto(p, { acciones = '' } = {}) {
  const desc = p.precioDescuento != null;
  return `<article class="tarjeta tarjeta-producto${desc ? ' tarjeta-producto--descuento' : ''}" data-component="TarjetaProducto">
    <img class="tarjeta-producto__ilustracion" src="${urlAsset(`assets/productos/${p.img}.svg`)}" alt="" width="72" height="72">
    <div class="tarjeta-producto__cuerpo">
      <h3 class="tarjeta-producto__nombre">${esc(p.nombre)}</h3>
      <p class="tarjeta-producto__precios">
        ${desc ? `<span class="tarjeta-producto__precio-viejo"><span class="solo-lectores">Antes </span>${cop(p.precio)}</span><span class="tarjeta-producto__precio-nuevo">${cop(p.precioDescuento)}/kg</span>` : `<span>${cop(p.precio)}/kg</span>`}
      </p>
      <p class="tarjeta-producto__disp">${kg(p.disponible)} disponibles</p>
      <div class="tarjeta-viaje__avisos">${desc ? insignia('oferta', `-${p.pct}%`) : ''}${p.imperfecto ? insignia('imperfecto') : ''}</div>
    </div>
    ${acciones ? `<div class="tarjeta-producto__acciones">${acciones}</div>` : ''}</article>`;
}

/* ---- StepperCantidad --------------------------------------------------- */
export function stepperCantidad({ id, max, paso = 0.5, valor = 0, producto = 'producto' }) {
  return `<div class="stepper-cantidad" data-component="StepperCantidad" data-max="${max}" data-paso="${paso}" data-producto="${esc(producto)}">
    <div class="stepper-cantidad__fila">
      <button type="button" class="stepper-cantidad__btn" data-accion="menos" aria-label="Quitar ${paso} kilos de ${esc(producto)}">${icono('menos')}</button>
      <input class="stepper-cantidad__valor" id="${id}" type="text" inputmode="decimal" value="${valor}" aria-label="Kilos de ${esc(producto)}">
      <button type="button" class="stepper-cantidad__btn" data-accion="mas" aria-label="Agregar ${paso} kilos de ${esc(producto)}">${icono('mas')}</button>
      <span class="stepper-cantidad__unidad">kg</span>
    </div>
    <p class="stepper-cantidad__msg" aria-live="polite"></p></div>`;
}

/** Activa la lógica de un StepperCantidad ya en el DOM. onChange(valor). */
export function initStepper(el, onChange = () => {}) {
  const max = Number(el.dataset.max);
  const paso = Number(el.dataset.paso) || 0.5;
  const producto = el.dataset.producto;
  const input = el.querySelector('.stepper-cantidad__valor');
  const menos = el.querySelector('[data-accion="menos"]');
  const mas = el.querySelector('[data-accion="mas"]');
  const msg = el.querySelector('.stepper-cantidad__msg');
  const num = () => Number(String(input.value).replace(',', '.')) || 0;
  const pintar = (intentoExcedido = false) => {
    const v = num();
    menos.disabled = v <= 0;
    mas.disabled = v >= max;
    const tope = intentoExcedido || v >= max;
    el.classList.toggle('stepper-cantidad--max', tope);
    msg.innerHTML = tope ? `${icono('alerta', { clase: 'icono--sm' })}Solo quedan ${kg(max)} de ${esc(producto)} en este camión` : '';
  };
  const poner = (n) => {
    const excede = n > max;
    const v = Math.min(max, Math.max(0, Math.round(n / paso) * paso));
    input.value = String(v).replace('.', ',');
    pintar(excede);
    onChange(v);
  };
  menos.addEventListener('click', () => poner(num() - paso));
  mas.addEventListener('click', () => poner(num() + paso));
  input.addEventListener('change', () => poner(num()));
  pintar();
  return { get valor() { return num(); }, poner };
}

/* ---- EstadoVacio ------------------------------------------------------- */
export function estadoVacio({ icono: ic, titulo, texto, accion }) {
  return `<div class="estado-vacio" data-component="EstadoVacio">
    ${icono(ic, { clase: 'estado-vacio__ilustracion' })}
    <h2 class="estado-vacio__titulo">${esc(titulo)}</h2><p class="estado-vacio__texto">${esc(texto)}</p>
    ${accion ? `<a class="btn btn--primario" href="${esc(accion.href)}">${esc(accion.texto)}</a>` : ''}</div>`;
}

/* ---- PasosProgreso ----------------------------------------------------- */
export function pasosProgreso(etiquetas, actual) {
  return `<ol class="pasos-progreso" data-component="PasosProgreso" aria-label="Pasos">${etiquetas.map((t, i) => {
    const estado = i < actual ? 'hecho' : i === actual ? 'actual' : 'pendiente';
    return `<li class="pasos-progreso__paso${estado === 'hecho' ? ' pasos-progreso__paso--hecho' : ''}"${estado === 'actual' ? ' aria-current="step"' : ''}>
      <span class="pasos-progreso__num">${estado === 'hecho' ? icono('check', { clase: 'icono--sm' }) : i + 1}</span>
      <span>${esc(t)}<span class="solo-lectores">${estado === 'hecho' ? ' (completado)' : estado === 'actual' ? ' (paso actual)' : ' (pendiente)'}</span></span></li>`;
  }).join('')}</ol>`;
}

/* ---- Línea de tiempo del viaje ----------------------------------------- */
export function lineaTiempo(estado) {
  const pasos = [['En preparación', 'preparacion'], ['En ruta', 'camion'], ['Llegó', 'llegada']];
  const i = pasos.findIndex(([t]) => t === estado);
  return `<ol class="linea-tiempo" data-component="LineaTiempo" aria-label="Estado del viaje">${pasos.map(([t, ic], k) =>
    `<li class="linea-tiempo__paso${k < i ? ' linea-tiempo__paso--hecho' : ''}${k === i ? ' linea-tiempo__paso--actual' : ''}"${k === i ? ' aria-current="step"' : ''}>
      <span class="linea-tiempo__punto">${k < i ? icono('check', { clase: 'icono--sm' }) : icono(ic, { clase: 'icono--sm' })}</span>${t}</li>`).join('')}</ol>`;
}

/* ---- CodigoQR: imagen del servidor; sin ella, un dibujo de muestra (guía de estilos) */
export function codigoQR(codigo, imagen = '', N = 25) {
  if (imagen) return `<figure class="codigo-qr" data-component="CodigoQR">
    <img class="codigo-qr__svg" src="${esc(imagen)}" alt="Código QR de la reserva ${esc(codigo)}" width="320" height="320">
    <figcaption class="codigo-qr__codigo">${esc(codigo)}</figcaption></figure>`;
  let h = 2166136261;
  for (const c of codigo) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => ((h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296);
  const buscador = (x, y) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
  const marco = (x, y) => {
    const f = (ox, oy) => { const dx = x - ox, dy = y - oy; const d = Math.max(Math.abs(dx - 3), Math.abs(dy - 3)); return d === 3 || d <= 1; };
    if (x < 7 && y < 7) return f(0, 0);
    if (x >= N - 7 && y < 7) return f(N - 7, 0);
    return f(0, N - 7);
  };
  let celdas = '';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const on = buscador(x, y) ? marco(x, y) : rnd() > 0.52;
    if (on) celdas += `<rect class="codigo-qr__celda" x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return `<figure class="codigo-qr" data-component="CodigoQR">
    <svg class="codigo-qr__svg" viewBox="-1 -1 ${N + 2} ${N + 2}" role="img" aria-label="Código QR de la reserva ${esc(codigo)}" shape-rendering="crispEdges">${celdas}</svg>
    <figcaption class="codigo-qr__codigo">${esc(codigo)}</figcaption></figure>`;
}

/* ---- Gráficos ---------------------------------------------------------- */
/** datos: [{ etiqueta, valor }] */
export function graficoBarras(datos, { titulo = 'Gráfico de barras', unidad = 'kg' } = {}) {
  const W = 480, H = 240, base = 190, izq = 16, ancho = (W - izq * 2) / datos.length;
  const max = Math.max(...datos.map((d) => d.valor), 1);
  const barras = datos.map((d, i) => {
    const h = Math.round((d.valor / max) * 140);
    const x = izq + i * ancho + ancho * 0.18;
    return `<rect class="grafico__barra" x="${x}" y="${base - h}" width="${ancho * 0.64}" height="${h}" rx="6"/>
      <text class="grafico__valor" x="${x + ancho * 0.32}" y="${base - h - 6}" text-anchor="middle">${d.valor}</text>
      <text class="grafico__etiqueta" x="${x + ancho * 0.32}" y="${base + 20}" text-anchor="middle">${esc(d.etiqueta)}</text>`;
  }).join('');
  return `<figure class="grafico" data-component="GraficoBarras">
    <svg class="grafico__svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}"><line class="grafico__eje" x1="${izq}" y1="${base}" x2="${W - izq}" y2="${base}"/>${barras}</svg>
    <details class="tabla-detalle" open><summary>Ver como tabla</summary>
      <div class="tabla-scroll" tabindex="0" role="region" aria-label="${esc(titulo)}"><table class="tabla"><caption>${esc(titulo)}</caption><thead><tr><th scope="col">Producto</th><th scope="col" class="num">${esc(unidad)}</th></tr></thead>
      <tbody>${datos.map((d) => `<tr><th scope="row">${esc(d.etiqueta)}</th><td class="num">${d.valor}</td></tr>`).join('')}</tbody></table></div></details></figure>`;
}

/** segmentos: [{ etiqueta, valor }] (hasta 3: series 1, 2 y 3) */
export function graficoDona(segmentos, { titulo = 'Gráfico de dona', unidad = 'kg' } = {}) {
  const R = 70, C = 2 * Math.PI * R, total = segmentos.reduce((a, s) => a + s.valor, 0) || 1;
  let acum = 0;
  const arcos = segmentos.map((s, i) => {
    const largo = (s.valor / total) * C;
    const el = `<circle class="grafico__dona-segmento grafico__serie--${i + 1}" cx="100" cy="100" r="${R}" stroke-dasharray="${largo} ${C - largo}" stroke-dashoffset="${-acum}" transform="rotate(-90 100 100)"/>`;
    acum += largo; return el;
  }).join('');
  return `<figure class="grafico" data-component="GraficoDona">
    <svg class="grafico__svg" viewBox="0 0 200 200" width="200" height="200" role="img" aria-label="${esc(titulo)}">${arcos}<text class="grafico__dona-total" x="100" y="108">${total}</text></svg>
    <ul class="leyenda">${segmentos.map((s, i) => `<li class="leyenda__item"><span class="leyenda__muestra leyenda__muestra--${i + 1}"></span>${esc(s.etiqueta)}: ${s.valor} ${esc(unidad)} (${Math.round((s.valor / total) * 100)}%)</li>`).join('')}</ul>
    <details class="tabla-detalle"><summary>Ver como tabla</summary>
      <div class="tabla-scroll" tabindex="0" role="region" aria-label="${esc(titulo)}"><table class="tabla"><caption>${esc(titulo)}</caption><thead><tr><th scope="col">Categoría</th><th scope="col" class="num">${esc(unidad)}</th><th scope="col" class="num">%</th></tr></thead>
      <tbody>${segmentos.map((s) => `<tr><th scope="row">${esc(s.etiqueta)}</th><td class="num">${s.valor}</td><td class="num">${Math.round((s.valor / total) * 100)}%</td></tr>`).join('')}</tbody></table></div></details></figure>`;
}

/* ---- NavInferior ------------------------------------------------------- */
const NAV = {
  consumidor: [
    ['inicio', 'Inicio', 'consumidor/panel.html', 'inicio'],
    ['viajes', 'Viajes', 'consumidor/viajes.html', 'camion'],
    ['ofertas', 'Ofertas', 'consumidor/ofertas.html', 'oferta'],
    ['carrito', 'Carrito', 'consumidor/carrito.html', 'carrito'],
    ['reservas', 'Mis reservas', 'consumidor/reservas.html', 'lista'],
  ],
  productor: [
    ['inicio', 'Inicio', 'productor/panel.html', 'inicio'],
    ['nuevo', 'Nuevo viaje', 'productor/nuevo-viaje.html', 'mas'],
    ['viajes', 'Mis viajes', 'productor/mis-viajes.html', 'camion'],
    ['reportes', 'Mis ventas', 'productor/reportes.html', 'grafico'],
  ],
};
export function navInferior(rol, activo, { contadorCarrito = 0 } = {}) {
  return `<nav class="nav-inferior" data-component="NavInferior" aria-label="Navegación principal">
    <a class="nav-inferior__logo" href="${urlPagina('bienvenida.html')}">${icono('hoja', { clase: 'icono--lg' })}<span class="logo__texto">Agri<span class="logo__acento">Market</span></span></a>
    <ul class="nav-inferior__lista">${NAV[rol].map(([id, texto, ruta, ic]) => `<li class="nav-inferior__item">
      <a class="nav-inferior__enlace" href="${urlPagina(ruta)}"${id === activo ? ' aria-current="page"' : ''}>${icono(ic)}<span>${texto}</span>
      ${id === 'carrito' ? `<span class="nav-inferior__contador" aria-live="polite" data-contador-carrito>${contadorCarrito || ''}</span>` : ''}</a></li>`).join('')}</ul></nav>`;
}

/* ---- Encabezado -------------------------------------------------------- */
export function encabezado({ titulo, atras = true, accion = '' }) {
  return `<header class="encabezado" data-component="Encabezado">
    ${atras ? `<button type="button" class="encabezado__btn" data-atras aria-label="Volver">${icono('atras')}<span class="solo-lectores">Atrás</span></button>` : ''}
    <p class="encabezado__titulo" role="presentation">${esc(titulo)}</p>${accion}</header>`;
}

/* ---- Toast ------------------------------------------------------------- */
const ICONO_TOAST = { exito: 'check-circulo', error: 'error', info: 'info' };
export function toast(mensaje, tipo = 'exito', ms = 4000, accion) {
  let zona = document.querySelector('.toast-zona');
  if (!zona) {
    zona = document.createElement('div');
    zona.className = 'toast-zona';
    zona.setAttribute('role', 'status');
    zona.setAttribute('aria-live', 'polite');
    document.body.append(zona);
  }
  const t = document.createElement('div');
  t.className = `toast toast--${tipo}`;
  t.dataset.component = 'Toast';
  t.innerHTML = `${icono(ICONO_TOAST[tipo])}<span>${esc(mensaje)}</span><button type="button" class="toast__cerrar" aria-label="Cerrar aviso">${icono('x')}</button>`;
  const cerrar = () => { t.classList.add('toast--sale'); setTimeout(() => t.remove(), 200); };
  t.querySelector('button').addEventListener('click', cerrar);
  if (accion) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn--texto toast__accion';
    b.textContent = accion.texto;
    b.addEventListener('click', () => { t.remove(); accion.alPulsar(); });
    t.querySelector('span').after(b);
  }
  zona.append(t);
  setTimeout(cerrar, ms);
  return t;
}

/* ---- Modal de confirmación (<dialog>: atrapa foco y cierra con Esc) ---- */
export function modal({ titulo, texto, confirmar = 'Confirmar', cancelar = 'Cancelar', acento = false, peligro = false }) {
  return new Promise((resolver) => {
    const d = document.createElement('dialog');
    d.className = 'modal';
    d.dataset.component = 'Modal';
    d.setAttribute('aria-labelledby', 'modal-titulo');
    d.innerHTML = `<h2 class="modal__titulo" id="modal-titulo">${esc(titulo)}</h2><div>${texto}</div>
      <div class="modal__acciones">${cancelar ? `<button type="button" class="btn btn--secundario" value="no">${esc(cancelar)}</button>` : ''}
      <button type="button" class="btn ${peligro ? 'btn--peligro' : acento ? 'btn--acento' : 'btn--primario'}" value="si" autofocus>${esc(confirmar)}</button></div>`;
    d.addEventListener('close', () => { d.remove(); resolver(d.returnValue === 'si'); });
    d.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => d.close(b.value)));
    document.body.append(d);
    d.showModal();
  });
}


/* ---- Cargando y error (SDD §9.3) --------------------------------------- */
export const esqueleto = (n = 3) => `<div class="pila" role="status" data-component="Esqueleto"><span class="solo-lectores">Cargando…</span>${'<div class="tarjeta esqueleto" aria-hidden="true"></div>'.repeat(n)}</div>`;

export function errorConReintento(contenedores, mensaje, reintentar) {
  contenedores.forEach((el, i) => {
    el.innerHTML = i ? '' : `<div class="aviso aviso--alerta" role="alert" data-component="ErrorCarga">${icono('alerta')}<span>${esc(mensaje)}</span></div>
      <button type="button" class="btn btn--secundario" data-reintentar>Reintentar</button>`;
  });
  contenedores[0]?.querySelector('[data-reintentar]').addEventListener('click', reintentar);
  toast(mensaje, 'error', 6000, { texto: 'Reintentar', alPulsar: reintentar });
}

/** Muestra el esqueleto mientras corre la tarea y el error con "Reintentar" si falla. */
export async function cargarPantalla(contenedores, tarea) {
  contenedores.forEach((el) => { el.innerHTML = esqueleto(); });
  try { await tarea(); } catch (e) {
    console.warn(e);
    errorConReintento(contenedores, e.message, () => cargarPantalla(contenedores, tarea));
  }
}
