import '../ui.js';
import { icono, insignia, barraProgreso, tarjetaViaje, tarjetaProducto, stepperCantidad, initStepper, estadoVacio,
  pasosProgreso, codigoQR, graficoBarras, graficoDona, navInferior, encabezado, toast, modal, lineaTiempo, esqueleto } from '../componentes.js';

const $ = (id) => document.getElementById(id);

/* ---- Índice ------------------------------------------------------------ */
$('indice').innerHTML = [...document.querySelectorAll('main > section[id]')].filter((s) => s.dataset.figmaFrame)
  .map((s) => `<li><a class="chip" href="#${s.id}">${s.querySelector('h2').textContent}</a></li>`).join('');

/* ---- 1. Marca ---------------------------------------------------------- */
const logo = (extra = '') => `<span class="logo" ${extra}>${icono('hoja')}<span class="logo__texto">Agri<span class="logo__acento">Market</span></span></span>`;
$('demo-marca').innerHTML = `
  <div class="guia__celda"><div class="tarjeta">${logo()}</div><p class="guia__nota">Wordmark principal</p></div>
  <div class="guia__celda"><div class="tarjeta" style="background:var(--color-primario-700)"><span class="logo" style="color:var(--color-sobre-primario)">${icono('hoja', { clase: 'x' })}AgriMarket</span></div><p class="guia__nota">Versión sobre fondo verde</p></div>
  <div class="guia__celda"><div class="tarjeta">${icono('hoja', { clase: 'icono--xl' })}</div><p class="guia__nota">Isotipo (hoja)</p></div>
  <div class="guia__celda"><p style="max-width:32ch;margin:0"><strong>Propuesta de valor:</strong> “Del campo a tu mesa, sin intermediarios”.</p></div>`;

/* ---- 2. Color ---------------------------------------------------------- */
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const COLORES = [
  ['--color-primario-700', '#2E7D32', 'Botón principal, enlaces, encabezado', '#FFFFFF'],
  ['--color-primario-800', '#1B5E20', 'Hover y estado activo', '#FFFFFF'],
  ['--color-primario-100', '#E8F5E9', 'Fondos suaves, chips seleccionados', '#1B5E20'],
  ['--color-acento-700', '#C2410C', 'Ofertas y liquidación', '#FFFFFF'],
  ['--color-acento-100', '#FFEDD5', 'Etiqueta de oferta', '#7C2D12'],
  ['--color-fondo', '#FAF7F0', 'Fondo general (crema)', '#1F2A1F'],
  ['--color-superficie', '#FFFFFF', 'Tarjetas y formularios', '#1F2A1F'],
  ['--color-texto', '#1F2A1F', 'Texto principal', '#FAF7F0'],
  ['--color-texto-suave', '#4B5A4B', 'Texto secundario', '#FAF7F0'],
  ['--color-borde', '#D6D3C9', 'Bordes de inputs y tarjetas', null],
  ['--color-exito', '#2E7D32', 'Mensajes de éxito', '#FFFFFF'],
  ['--color-error', '#B3261E', 'Errores de validación', '#FFFFFF'],
  ['--color-info', '#1565C0', 'Estado “En ruta” y foco', '#FFFFFF'],
  ['--color-alerta', '#8A6100', 'Advertencias (sobre #FFF4CC)', '#FFF4CC'],
];
$('demo-color').innerHTML = COLORES.map(([token, hex, uso, par]) => {
  const fondo = token === '--color-alerta' ? '--color-alerta-fondo' : token;
  const fg = token === '--color-alerta' ? hex : par;
  const bg = token === '--color-alerta' ? '#FFF4CC' : hex;
  const r = par ? ratio(fg, bg) : null;
  return `<div class="muestra" data-component="MuestraColor"><div class="muestra__color" style="background:var(${fondo});color:${par ? fg : 'var(--color-texto)'}">${par ? 'Aa' : '—'}</div>
    <div class="muestra__info"><p><code>${token}</code></p><p>${hex}</p><p>${uso}</p>
    <p><strong>${r ? `Contraste ${r.toFixed(1)}:1 ${r >= 4.5 ? '✓ AA' : '✗'}` : 'Solo borde (no texto)'}</strong></p></div></div>`;
}).join('');

/* ---- 3. Tipografía ----------------------------------------------------- */
const escala = [['--texto-xs', 'Notas y metadatos'], ['--texto-base', 'Texto de cuerpo'], ['--texto-lg', 'Subtítulos y precios'], ['--texto-xl', 'Títulos de sección'], ['--texto-2xl', 'Título de pantalla'], ['--texto-3xl', '1.250 kg']];
const colTipo = (titulo, clase) => `<div class="guia__tipo-col ${clase}" data-component="EscalaTipografica"><h3>${titulo}</h3>
  ${escala.map(([t, ej]) => `<p style="font-size:var(${t});font-weight:var(--peso-titulo);line-height:var(--interlineado-titulo);margin-bottom:var(--esp-2)"><code style="font-size:var(--texto-xs);font-weight:400;color:var(--color-texto-suave)">${t}</code><br>${ej}</p>`).join('')}</div>`;
$('demo-tipo').innerHTML = colTipo('Consumidor', '') + colTipo('Productor (tema-productor)', 'tema-productor');

/* ---- 4. Espaciado ------------------------------------------------------ */
$('demo-esp').innerHTML = `
  <div class="pila pila--sm">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<div class="esp-barra"><code style="width:7ch">--esp-${n}</code><span class="esp-barra__caja" style="width:var(--esp-${n})"></span></div>`).join('')}</div>
  <div class="guia__demo">${['sm', 'md', 'lg', 'pill'].map((r) => `<div class="guia__celda"><div class="radio-caja" style="border-radius:var(--radio-${r})">radio-${r}</div></div>`).join('')}</div>
  <div class="guia__demo" style="background:var(--color-fondo);padding:var(--esp-4);border-radius:var(--radio-md)">${[1, 2].map((n) => `<div class="sombra-caja" style="box-shadow:var(--sombra-${n})">sombra-${n}</div>`).join('')}</div>
  <p class="guia__nota">Áreas táctiles: 48 px (consumidor) · 64 px (productor). Breakpoints: móvil 0 · tablet 768 px · escritorio 1200 px.</p>`;

/* ---- 5. Iconografía ---------------------------------------------------- */
const ICONOS = ['hoja', 'inicio', 'camion', 'oferta', 'carrito', 'usuario', 'mas', 'menos', 'atras', 'derecha', 'check', 'check-circulo', 'x', 'alerta', 'error', 'info', 'reloj', 'ubicacion', 'buscar', 'grafico', 'qr', 'telefono', 'correo', 'verificado', 'estrella', 'calendario', 'salir', 'dinero', 'caja', 'reciclaje', 'imperfecto', 'preparacion', 'ojo', 'lista', 'balanza', 'llegada'];
$('demo-iconos').innerHTML = ICONOS.map((n) => `<div class="iconos-rejilla__item" data-component="Icono">${icono(n, { clase: 'icono--lg' })}<code>${n}</code></div>`).join('');

/* ---- 6. Botones -------------------------------------------------------- */
const btn = (clase, txt, { ic, extra = '', attrs = '' } = {}) => `<button type="button" class="btn ${clase} ${extra}" data-component="Boton" ${attrs}>${ic ? icono(ic) : ''}${txt}</button>`;
const variantes = [['btn--primario', 'Primario'], ['btn--secundario', 'Secundario'], ['btn--acento', 'Acento'], ['btn--texto', 'Texto']];
const estados = [['Normal', ''], ['Hover', 'forzar-hover'], ['Foco', 'forzar-foco'], ['Deshabilitado', '', 'disabled']];
$('demo-botones').innerHTML = `
  <div class="rejilla rejilla--2" style="grid-template-columns:repeat(auto-fill,minmax(var(--ancho-variante-min),1fr))">${variantes.map(([c, t]) =>
    estados.map(([e, x, a]) => `<div class="guia__celda">${btn(c, t, { extra: x, attrs: a ?? '' })}<p class="guia__nota">${c} · ${e}</p></div>`).join('')).join('')}</div>
  <div class="guia__demo">
    <div class="guia__celda">${btn('btn--primario', 'Con ícono', { ic: 'carrito' })}<p class="guia__nota">Con ícono</p></div>
    <div class="guia__celda"><button type="button" class="btn btn--primario btn--icono" aria-label="Agregar" data-component="Boton">${icono('mas')}</button><p class="guia__nota">Solo ícono (aria-label)</p></div>
    <div class="guia__celda tema-productor tema-productor-demo" style="padding:var(--esp-3);border-radius:var(--radio-md)">
      <button type="button" class="btn btn--primario btn--grande-icono" data-component="Boton">${icono('mas')}Nuevo viaje</button><p class="guia__nota">--grande-icono (productor, 64 px)</p></div>
  </div>
  <div class="guia__celda" style="width:100%">${btn('btn--primario btn--bloque', 'Confirmar reserva')}<p class="guia__nota">--bloque (100% de ancho)</p></div>`;

/* ---- 7. Formularios ---------------------------------------------------- */
$('demo-form').innerHTML = `
  <div class="rejilla rejilla--auto">
    <div class="campo" data-component="CampoTexto"><label class="campo__label" for="f1">Nombre</label><div class="campo__control"><input class="campo__input" id="f1" placeholder="Ej. Laura Gómez"></div><p class="campo__ayuda">Estado normal</p></div>
    <div class="campo" data-component="CampoTexto"><label class="campo__label" for="f2">Celular</label><div class="campo__control"><span class="campo__prefijo">+57</span><input class="campo__input forzar-foco-campo" id="f2" inputmode="numeric" value="3105551234"></div><p class="campo__ayuda">Con prefijo y foco</p></div>
    <div class="campo campo--error" data-component="CampoTexto"><label class="campo__label" for="f3">Celular</label><div class="campo__control"><span class="campo__prefijo">+57</span><input class="campo__input" id="f3" value="12345" aria-invalid="true" aria-describedby="f3-e"></div><p class="campo__error" id="f3-e">${icono('error', { clase: 'icono--sm' })}Escribe 10 dígitos que empiecen por 3</p></div>
    <div class="campo" data-component="CampoTexto"><label class="campo__label" for="f4">Municipio</label><div class="campo__control"><input class="campo__input" id="f4" value="Fusagasugá" disabled></div><p class="campo__ayuda">Deshabilitado</p></div>
  </div>
  <div><p class="campo__label">Código de verificación</p><div class="otp" data-component="CasillasOTP">${[1, 2, 3, 4].map((n) => `<input class="campo__input otp__casilla" inputmode="numeric" maxlength="1" aria-label="Dígito ${n} de 4">`).join('')}</div></div>
  <fieldset class="selector-rol" role="radiogroup" data-component="SelectorRol"><legend class="campo__label" style="margin-bottom:var(--esp-2)">¿Cómo vas a usar AgriMarket?</legend>
    <label class="selector-rol__opcion"><input type="radio" name="rol" value="productor"><span class="selector-rol__tarjeta">${icono('camion')}Soy productor<span class="selector-rol__marca">${icono('check', { clase: 'icono--sm' })}Elegido</span></span></label>
    <label class="selector-rol__opcion"><input type="radio" name="rol" value="comprador" checked><span class="selector-rol__tarjeta">${icono('carrito')}Soy comprador<span class="selector-rol__marca">${icono('check', { clase: 'icono--sm' })}Elegido</span></span></label></fieldset>
  <div class="guia__demo"><div class="guia__celda"><p class="campo__label">StepperCantidad (máx. 12 kg)</p><div id="demo-stepper"></div></div>
    <div class="guia__celda"><p class="campo__label">Estado “máximo alcanzado”</p><div id="demo-stepper-max"></div></div></div>`;
$('demo-stepper').innerHTML = stepperCantidad({ id: 'st1', max: 12, valor: 2, producto: 'tomate' });
$('demo-stepper-max').innerHTML = stepperCantidad({ id: 'st2', max: 12, valor: 12, producto: 'tomate' });
document.querySelectorAll('.stepper-cantidad').forEach((s) => initStepper(s));

/* ---- 8. Tarjetas ------------------------------------------------------- */
const viaje = { productor: 'Don José Ramírez', origen: 'Fusagasugá', llegada: 'Mañana · 6:00 a. m.', productos: ['Papa pastusa', 'Tomate chonto', 'Cebolla'], vendidos: 320, totales: 500, estado: 'En ruta' };
const prod = { nombre: 'Tomate chonto', img: 'tomate', precio: 3500, disponible: 62.5 };
$('demo-tarjetas').innerHTML = `
  <h3>TarjetaViaje</h3>
  <div class="rejilla rejilla--auto">
    ${tarjetaViaje(viaje)}
    ${tarjetaViaje({ ...viaje, vendidos: 470 }, { estadoTarjeta: 'pocos' })}
    ${tarjetaViaje({ ...viaje, productor: 'Doña Marina Chaparro', origen: 'Ubaté', estado: 'Llegó', llegada: 'Hoy · 7:30 a. m.', vendidos: 200 }, { estadoTarjeta: 'ofertas' })}
    ${tarjetaViaje({ ...viaje, productor: 'Hernán Rojas', origen: 'Zipaquirá', vendidos: 500 }, { estadoTarjeta: 'agotado' })}
  </div>
  <h3>TarjetaProducto</h3>
  <div class="rejilla rejilla--auto">
    ${tarjetaProducto(prod)}
    ${tarjetaProducto({ ...prod, nombre: 'Mora', img: 'mora', precio: 7000, precioDescuento: 4900, pct: 30, disponible: 24 })}
    ${tarjetaProducto({ ...prod, nombre: 'Zanahoria', img: 'zanahoria', precio: 2200, precioDescuento: 1100, pct: 50, disponible: 40, imperfecto: true })}
  </div>
  <h3>Avatar y línea de tiempo</h3>
  <div class="guia__demo"><span class="avatar" aria-hidden="true">JR</span><div style="flex:1;min-width:var(--ancho-demo-col-md)">${lineaTiempo('En ruta')}</div></div>`;

/* ---- 9. Insignias ------------------------------------------------------ */
$('demo-insignias').innerHTML = `
  <div class="guia__demo">${['oferta', 'imperfecto', 'verificado', 'en-ruta', 'llego', 'preparacion'].map((t) => `<div class="guia__celda">${insignia(t)}<p class="guia__nota">--${t}</p></div>`).join('')}</div>
  <div style="max-width:var(--ancho-demo-nav)">${barraProgreso(320, 500)}</div>
  <div class="guia__demo"><span class="chip">Chip</span><button type="button" class="chip" aria-pressed="true">Seleccionado</button><button type="button" class="chip" aria-pressed="false">Sin seleccionar</button></div>
  <div class="aviso aviso--alerta">${icono('alerta')}Solo quedan pocos kilos de este producto</div>
  <div class="aviso aviso--oferta">${icono('oferta')}Productos imperfectos, 100% frescos</div>`;

/* ---- 10. Navegación ---------------------------------------------------- */
$('demo-nav').innerHTML = `
  <h3>Consumidor · móvil (NavInferior)</h3><div class="nav-demo">${navInferior('consumidor', 'viajes', { contadorCarrito: 3 })}</div>
  <h3>Productor · móvil (tema productor, 64 px)</h3><div class="nav-demo tema-productor">${navInferior('productor', 'inicio')}</div>
  <h3>Escritorio · barra superior (≥ 1200 px)</h3><div class="nav-demo nav-demo--ancha">${navInferior('consumidor', 'inicio', { contadorCarrito: 3 })}</div>
  <h3>Encabezado</h3><div class="nav-demo">${encabezado({ titulo: 'Detalle del camión', atras: true })}</div>
  <h3>Pasos de progreso (wizard / checkout)</h3><div style="max-width:var(--ancho-demo-nav)">${pasosProgreso(['¿Qué llevas?', 'Kilos y precio', '¿Cuándo llegas?'], 1)}</div>
  <h3>Pestañas</h3><div class="pestanas" role="tablist" style="max-width:var(--ancho-demo-nav)"><button class="pestanas__tab" role="tab" aria-selected="true">Activas</button><button class="pestanas__tab" role="tab" aria-selected="false">Historial</button></div>`;
document.querySelectorAll('.nav-demo a').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));

/* ---- 11. Retroalimentación -------------------------------------------- */
$('demo-fb').innerHTML = `
  <div class="guia__demo">
    <button class="btn btn--secundario" data-toast="exito">${icono('check-circulo')}Toast éxito</button>
    <button class="btn btn--secundario" data-toast="error">${icono('error')}Toast error</button>
    <button class="btn btn--secundario" data-toast="info">${icono('info')}Toast info</button>
    <button class="btn btn--acento" id="abrir-modal">${icono('oferta')}Abrir modal</button></div>
  <p class="guia__nota">Los toast son <code>role="status"</code> y se cierran a los 4 s. El modal usa <code>&lt;dialog&gt;</code>: atrapa el foco y se cierra con Esc.</p>
  <div class="rejilla rejilla--auto"><div class="tarjeta">${estadoVacio({ icono: 'carrito', titulo: 'Tu carrito está vacío', texto: 'Agrega kilos de un camión para empezar.', accion: { texto: 'Ver camiones', href: '#feedback' } })}</div></div>
  <div class="guia__demo">${codigoQR('AGM-2026-0001')}
    <div style="flex:1;min-width:var(--ancho-demo-col-lg)" class="pila">${graficoBarras([{ etiqueta: 'Papa', valor: 120 }, { etiqueta: 'Tomate', valor: 90 }, { etiqueta: 'Cebolla', valor: 70 }], { titulo: 'Ventas por producto (kg)' })}</div></div>
  <div style="max-width:var(--ancho-demo-dona)">${graficoDona([{ etiqueta: 'Preventa', valor: 320 }, { etiqueta: 'Liquidación', valor: 110 }, { etiqueta: 'Sin vender', valor: 70 }], { titulo: 'Destino de la carga (kg)' })}</div>`;
const mensajes = { exito: '¡Tu viaje fue publicado!', error: 'Solo quedan 12 kg de tomate en este camión', info: 'Tu camión sale en 30 minutos' };
document.querySelectorAll('[data-toast]').forEach((b) => b.addEventListener('click', () => toast(mensajes[b.dataset.toast], b.dataset.toast)));
$('abrir-modal').addEventListener('click', async () => {
  const ok = await modal({ titulo: '¿Activar la liquidación?', texto: '<p>Se aplicará 30% de descuento a 4 productos. Los compradores lo verán de inmediato.</p>', confirmar: 'Sí, activar', acento: true });
  toast(ok ? 'Liquidación activada' : 'No se hicieron cambios', ok ? 'exito' : 'info');
});

/* ---- 12. Accesibilidad ------------------------------------------------- */
const PRINCIPIOS = [
  ['check-circulo', 'Contraste WCAG 2.1 AA', '4,5:1 en texto y 3:1 en componentes; verificado arriba en la paleta.'],
  ['ojo', 'Foco visible', 'Anillo de 3 px azul con separación de 2 px en todo elemento interactivo.'],
  ['telefono', 'Áreas táctiles', '48 px para el consumidor y 64 px en el tema productor.'],
  ['lista', 'Etiquetas visibles', 'Todo campo tiene label; los errores se asocian con aria-describedby.'],
  ['alerta', 'Nunca solo color', 'Cada estado combina ícono, texto y color (insignias, errores, avisos).'],
  ['info', 'Cambios anunciados', 'Carrito, toasts y validación usan aria-live="polite".'],
  ['reloj', 'Movimiento reducido', 'Se respeta prefers-reduced-motion.'],
  ['usuario', 'Lenguaje del usuario', '“Kilos”, “camión” y “separar pedido”; sin tecnicismos.'],
];
$('demo-a11y').innerHTML = PRINCIPIOS.map(([ic, t, d]) => `<li>${icono(ic)}<div><strong>${t}</strong><br><span class="texto-suave">${d}</span></div></li>`).join('');

/* ---- 13. Componentes nuevos de la versión 2 ----------------------------- */
$('demo-v2').innerHTML = `
  <h3>Aviso “Modo demo”</h3>
  <p class="aviso aviso--info" data-component="AvisoDemo">${icono('info')}<span>Modo demo: tu código es <strong>1234</strong></span></p>
  <h3>Contador de reenvío de código</h3>
  <div class="guia__demo"><button type="button" class="btn btn--texto" disabled data-component="ContadorReenvio">Reenviar código (30 s)</button><button type="button" class="btn btn--texto">Reenviar código</button></div>
  <h3>Estado cargando (esqueleto)</h3>
  ${esqueleto(2)}
  <h3>Estado de error con “Reintentar”</h3>
  <div class="aviso aviso--alerta" data-component="ErrorCarga">${icono('alerta')}<span>No hay conexión con el servidor. Revisa tu internet.</span></div>
  <div><button type="button" class="btn btn--secundario">Reintentar</button></div>`;
