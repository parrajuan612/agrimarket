/* ==========================================================================
   AgriMarket · Estado en localStorage (SDD §10)
   Claves: agm_sesion, agm_carrito, agm_reservas, agm_viajes, agm_wireframe
   (+ agm_historial, extensión para los reportes de R05).
   ========================================================================== */
import { PRODUCTORES, USUARIOS_DEMO, CATALOGO, PUNTOS_ENCUENTRO, DOMICILIO, semilla, fechaRelativa, cierreOfertas } from './datos.js';

const K = { sesion: 'agm_sesion', carrito: 'agm_carrito', reservas: 'agm_reservas', viajes: 'agm_viajes', wireframe: 'agm_wireframe', historial: 'agm_historial', usuarios: 'agm_usuarios' };

/* ---- Almacenamiento seguro (cae a memoria si localStorage no está disponible) */
const memoria = new Map();
const almacen = (() => {
  try { const t = '__agm'; localStorage.setItem(t, '1'); localStorage.removeItem(t); return localStorage; } catch { return null; }
})();
const leer = (k) => { try { const v = almacen ? almacen.getItem(k) : memoria.get(k); return v == null ? null : JSON.parse(v); } catch { return null; } };
const escribir = (k, v) => { const s = JSON.stringify(v); try { almacen ? almacen.setItem(k, s) : memoria.set(k, s); } catch { memoria.set(k, s); } };
const borrar = (k) => { try { almacen ? almacen.removeItem(k) : memoria.delete(k); } catch { memoria.delete(k); } };
const avisar = (nombre) => { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(nombre)); };

/** Primer arranque: carga los datos semilla. */
function asegurarSemilla() {
  if (leer(K.viajes) && leer(K.reservas)) return;
  const s = semilla();
  escribir(K.viajes, s.viajes);
  escribir(K.reservas, s.reservas);
  escribir(K.historial, s.historial);
  if (!leer(K.carrito)) escribir(K.carrito, []);
}
asegurarSemilla();

const guardarViajes = (v) => escribir(K.viajes, v);
const guardarReservas = (r) => escribir(K.reservas, r);

/* ---- Sesión ------------------------------------------------------------ */
export const obtenerSesion = () => leer(K.sesion);
export function iniciarSesion(usuario) {
  const u = typeof usuario === 'string' ? USUARIOS_DEMO[usuario] : usuario;
  escribir(K.sesion, u); avisar('agm:sesion'); return u;
}
export function cerrarSesion() { borrar(K.sesion); avisar('agm:sesion'); }
/** Crea una cuenta nueva (registro simulado) e inicia sesión. */
export function registrarUsuario({ rol, nombre, celular, ubicacion, finca = '' }) {
  const id = `u${Date.now()}`;
  const corto = nombre.trim().split(/\s+/)[0];
  const u = { id, rol, nombre: nombre.trim(), corto: rol === 'productor' ? `Don ${corto}` : corto, telefono: celular, correo: '', ubicacion, finca,
    ...(rol === 'productor' ? { productorId: id } : {}) };
  escribir(K.usuarios, [...(leer(K.usuarios) ?? []), u]);
  return iniciarSesion(u);
}

/** Busca una cuenta demo o registrada por celular o correo. */
export function buscarUsuario({ celular, correo }) {
  const todos = [...Object.values(USUARIOS_DEMO), ...(leer(K.usuarios) ?? [])];
  const c = (correo || '').trim().toLowerCase();
  return todos.find((u) => (celular && u.telefono === celular) || (c && u.correo && u.correo.toLowerCase() === c)) ?? null;
}

/* ---- Productores ------------------------------------------------------- */
export function obtenerProductor(id) {
  if (PRODUCTORES[id]) return PRODUCTORES[id];
  const s = obtenerSesion();
  if (s && s.productorId === id) {
    const ini = s.nombre.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
    return { id, nombre: s.nombre, corto: s.corto, finca: s.finca || 'Productor independiente', municipio: s.ubicacion, verificado: false, calificacion: 0, resenas: 0, telefono: s.telefono, iniciales: ini };
  }
  return { id, nombre: 'Productor', corto: 'El productor', finca: '', municipio: '', verificado: false, calificacion: 0, resenas: 0, telefono: '', iniciales: 'P' };
}

/* ---- Cálculos de producto y viaje -------------------------------------- */
export const disponible = (p) => Math.max(0, +(p.total - p.vendido).toFixed(2));
export const precioFinal = (p) => (p.descuento ? Math.round(p.precio * (1 - p.descuento.pct / 100)) : p.precio);
export const totalesViaje = (v) => ({
  totales: v.productos.reduce((a, p) => a + p.total, 0),
  vendidos: +v.productos.reduce((a, p) => a + p.vendido, 0).toFixed(2),
  disponibles: +v.productos.reduce((a, p) => a + disponible(p), 0).toFixed(2),
});
export const liquidacionActiva = (v) => v.productos.some((p) => p.descuento && disponible(p) > 0);

/** 'normal' | 'pocos' | 'ofertas' | 'agotado' (para TarjetaViaje) */
export function estadoTarjeta(v) {
  const t = totalesViaje(v);
  if (t.disponibles <= 0) return 'agotado';
  if (liquidacionActiva(v)) return 'ofertas';
  if (t.disponibles / t.totales <= 0.15) return 'pocos';
  return 'normal';
}

/** "Hoy · 7:00 a. m." / "Mañana · 6:00 a. m." / "Sáb 14 nov · 5:30 a. m." */
export function formatoLlegada(iso) {
  const d = new Date(iso), h = new Date();
  const dia0 = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const dif = Math.round((dia0(d) - dia0(h)) / 86400000);
  const hora = d.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s/g, ' ');
  const dia = dif === 0 ? 'Hoy' : dif === 1 ? 'Mañana' : dif === 2 ? 'Pasado mañana'
    : d.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
  return `${dia} · ${hora}`;
}
export const formatoFecha = (iso) => new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }).replace(/\./g, '');
export const formatoHora = (iso) => new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s/g, ' ');

/** Minutos simulados para que llegue el camión (seguimiento en C08). */
export function minutosParaLlegar(v) {
  if (v.estado === 'Llegó') return 0;
  const min = Math.round((new Date(v.llegada) - new Date()) / 60000);
  return v.estado === 'En ruta' ? Math.min(Math.max(min, 5), 45) : Math.max(min, 60);
}

/** Datos listos para la TarjetaViaje. */
export function resumenViaje(v) {
  const p = obtenerProductor(v.productorId), t = totalesViaje(v);
  return { productor: p.nombre, origen: v.origen, llegada: formatoLlegada(v.llegada), productos: v.productos.map((x) => x.nombre),
    vendidos: Math.round(t.vendidos), totales: t.totales, estado: v.estado };
}

/* ---- Viajes ------------------------------------------------------------ */
export const obtenerViajes = () => leer(K.viajes) ?? [];
export const obtenerViaje = (id) => obtenerViajes().find((v) => v.id === id) ?? null;
export const obtenerHistorial = () => leer(K.historial) ?? [];

/**
 * Publica un viaje del productor en sesión.
 * datos: { productos: [{id, kg, precio}], fecha: ISO, origen, puntoEntrega }
 */
export function crearViaje(datos) {
  const s = obtenerSesion();
  const productos = (datos.productos || []).filter((p) => p.kg > 0);
  if (!productos.length) return { ok: false, mensaje: 'Agrega al menos 1 kilo para publicar tu viaje' };
  const viajes = obtenerViajes();
  const n = viajes.reduce((m, v) => Math.max(m, Number(String(v.id).replace(/\D/g, '')) || 0), 0) + 1;
  const viaje = {
    id: `v${n}`, productorId: s?.productorId ?? 'p1', estado: 'En preparación', llegada: datos.fecha, origen: datos.origen,
    puntoEntrega: datos.puntoEntrega ?? 'norte', liquidacionHasta: null,
    productos: productos.map((p) => { const c = CATALOGO.find((x) => x.id === p.id); return { id: c.id, nombre: c.nombre, img: c.img, precio: p.precio ?? c.precio, total: p.kg, vendido: 0, descuento: null }; }),
  };
  viajes.push(viaje); guardarViajes(viajes); avisar('agm:viajes');
  return { ok: true, viaje };
}

export function marcarLlegado(viajeId) {
  const viajes = obtenerViajes(), v = viajes.find((x) => x.id === viajeId);
  if (!v) return { ok: false, mensaje: 'No encontramos ese viaje' };
  v.estado = 'Llegó'; v.llegadaReal = new Date().toISOString();
  guardarViajes(viajes); avisar('agm:viajes');
  return { ok: true, viaje: v };
}

/** Un viaje en otro estado no admite liquidación: solo "Llegó" (decisión de diseño). */
export function aplicarDescuento(viajeId, productoId, pct, imperfecto = false) {
  const viajes = obtenerViajes(), v = viajes.find((x) => x.id === viajeId);
  if (!v) return { ok: false, mensaje: 'No encontramos ese viaje' };
  if (v.estado !== 'Llegó') return { ok: false, mensaje: 'Solo puedes liquidar cuando el camión ya llegó' };
  if (![10, 20, 30, 50].includes(pct)) return { ok: false, mensaje: 'Elige un descuento de 10, 20, 30 o 50%' };
  const objetivo = v.productos.filter((p) => (productoId === 'todos' || p.id === productoId) && disponible(p) > 0);
  if (!objetivo.length) return { ok: false, mensaje: 'No hay kilos sin vender para liquidar' };
  objetivo.forEach((p) => { p.descuento = { pct, imperfecto: !!imperfecto }; });
  v.liquidacionHasta = cierreOfertas();
  guardarViajes(viajes); avisar('agm:viajes');
  return { ok: true, viaje: v, aplicados: objetivo.length };
}

/** Productos con descuento activo de todos los viajes (C07). */
export function productosEnOferta() {
  return obtenerViajes().flatMap((v) => v.productos.filter((p) => p.descuento && disponible(p) > 0)
    .map((p) => ({ viaje: v, producto: p })));
}

/* ---- Carrito ----------------------------------------------------------- */
export const obtenerCarrito = () => leer(K.carrito) ?? [];
export const contarCarrito = () => obtenerCarrito().length;

/** Valida contra lo disponible, sumando lo que ya está en el carrito. */
export function agregarAlCarrito(viajeId, productoId, kgNuevos) {
  const v = obtenerViaje(viajeId), p = v?.productos.find((x) => x.id === productoId);
  if (!p) return { ok: false, mensaje: 'No encontramos ese producto' };
  if (!(kgNuevos > 0)) return { ok: false, mensaje: 'Elige cuántos kilos quieres' };
  const carrito = obtenerCarrito();
  const linea = carrito.find((l) => l.viajeId === viajeId && l.productoId === productoId);
  const total = (linea?.kg ?? 0) + kgNuevos, tope = disponible(p);
  if (total > tope) {
    const restante = Math.max(0, +(tope - (linea?.kg ?? 0)).toFixed(2));
    return { ok: false, disponible: tope, mensaje: `Solo quedan ${fmt(tope)} kg de ${p.nombre.split(' ')[0].toLowerCase()} en este camión${restante < tope ? ` (ya tienes ${fmt(linea.kg)} kg en tu carrito)` : ''}` };
  }
  if (linea) linea.kg = total; else carrito.push({ viajeId, productoId, kg: kgNuevos });
  escribir(K.carrito, carrito); avisar('agm:carrito');
  return { ok: true, carrito };
}
const fmt = (n) => Number(n).toLocaleString('es-CO', { maximumFractionDigits: 1 });

export function actualizarCantidadCarrito(viajeId, productoId, kg) {
  let carrito = obtenerCarrito();
  const p = obtenerViaje(viajeId)?.productos.find((x) => x.id === productoId);
  if (p && kg > disponible(p)) return { ok: false, disponible: disponible(p), mensaje: `Solo quedan ${fmt(disponible(p))} kg de ${p.nombre.split(' ')[0].toLowerCase()} en este camión` };
  carrito = kg > 0 ? carrito.map((l) => (l.viajeId === viajeId && l.productoId === productoId ? { ...l, kg } : l))
    : carrito.filter((l) => !(l.viajeId === viajeId && l.productoId === productoId));
  escribir(K.carrito, carrito); avisar('agm:carrito');
  return { ok: true };
}
export function quitarDelCarrito(viajeId, productoId) { return actualizarCantidadCarrito(viajeId, productoId, 0); }
export function vaciarCarrito() { escribir(K.carrito, []); avisar('agm:carrito'); }

/** Carrito agrupado por camión, con precios vigentes, subtotal y ahorro. */
export function carritoDetallado() {
  const grupos = new Map();
  for (const l of obtenerCarrito()) {
    const v = obtenerViaje(l.viajeId), p = v?.productos.find((x) => x.id === l.productoId);
    if (!p) continue;
    const g = grupos.get(v.id) ?? { viaje: v, productor: obtenerProductor(v.productorId), items: [], subtotal: 0, ahorro: 0 };
    const unit = precioFinal(p);
    g.items.push({ ...l, producto: p, precioUnit: unit, precioOriginal: p.precio, linea: unit * l.kg, disponible: disponible(p) });
    g.subtotal += unit * l.kg; g.ahorro += (p.precio - unit) * l.kg;
    grupos.set(v.id, g);
  }
  const lista = [...grupos.values()];
  return { grupos: lista, subtotal: lista.reduce((a, g) => a + g.subtotal, 0), ahorro: lista.reduce((a, g) => a + g.ahorro, 0) };
}

/* ---- Reservas ---------------------------------------------------------- */
export const obtenerReservas = () => leer(K.reservas) ?? [];
export const obtenerReserva = (codigo) => obtenerReservas().find((r) => r.codigo === codigo) ?? null;
/** Reservas del consumidor en sesión (incluye las semilla de Laura). */
export function misReservas() {
  const s = obtenerSesion();
  return s ? obtenerReservas().filter((r) => r.clienteId === s.id) : [];
}
export const reservasDeViaje = (viajeId) => obtenerReservas().filter((r) => r.viajeId === viajeId && r.estado !== 'Cancelada');
export const reservaActiva = (r) => r.estado === 'Reservada' || r.estado === 'Separada';

function siguienteCodigo(reservas) {
  const n = reservas.reduce((m, r) => Math.max(m, Number(r.codigo.split('-').pop()) || 0), 0) + 1;
  return `AGM-${new Date().getFullYear()}-${String(n).padStart(4, '0')}`;
}

/**
 * Convierte el carrito en reservas: UNA por camión, cada una con su código.
 * opciones: { entrega: { tipo: 'punto'|'domicilio', punto?, costo }, pago: 'contra-entrega'|'transferencia' }
 * Vuelve a validar los kilos y los descuenta de cada viaje.
 */
export function confirmarReserva({ entrega, pago } = {}) {
  const s = obtenerSesion();
  if (!s) return { ok: false, mensaje: 'Inicia sesión para reservar' };
  const { grupos } = carritoDetallado();
  if (!grupos.length) return { ok: false, mensaje: 'Tu carrito está vacío' };
  if (!entrega || !pago) return { ok: false, mensaje: 'Completa el punto de entrega y el método de pago' };

  for (const g of grupos) for (const i of g.items) {
    if (i.kg > i.disponible) return { ok: false, mensaje: `Solo quedan ${fmt(i.disponible)} kg de ${i.producto.nombre.toLowerCase()}. Ajusta tu carrito.` };
  }
  const viajes = obtenerViajes(), reservas = obtenerReservas(), creadas = [];
  for (const g of grupos) {
    const v = viajes.find((x) => x.id === g.viaje.id);
    const codigo = siguienteCodigo(reservas);
    const items = g.items.map((i) => ({ productoId: i.productoId, nombre: i.producto.nombre, img: i.producto.img, kg: i.kg, precioUnit: i.precioUnit, ahorroUnit: i.precioOriginal - i.precioUnit }));
    items.forEach((i) => { v.productos.find((p) => p.id === i.productoId).vendido = +(v.productos.find((p) => p.id === i.productoId).vendido + i.kg).toFixed(2); });
    const costo = entrega.tipo === 'domicilio' ? (entrega.costo ?? DOMICILIO.costo) : 0;
    const r = { codigo, viajeId: v.id, clienteId: s.id, cliente: s.nombre, items, total: g.subtotal + costo, ahorro: g.ahorro,
      entrega: { tipo: entrega.tipo, punto: entrega.punto ?? v.puntoEntrega, costo }, pago, estado: 'Reservada', separado: false, creada: new Date().toISOString() };
    reservas.push(r); creadas.push(r);
  }
  guardarViajes(viajes); guardarReservas(reservas); vaciarCarrito();
  avisar('agm:viajes'); avisar('agm:reservas');
  return { ok: true, reservas: creadas };
}

/** Cancela una reserva activa y devuelve los kilos al viaje. */
export function cancelarReserva(codigo) {
  const reservas = obtenerReservas(), r = reservas.find((x) => x.codigo === codigo);
  if (!r) return { ok: false, mensaje: 'No encontramos esa reserva' };
  if (!reservaActiva(r)) return { ok: false, mensaje: 'Esta reserva ya no se puede cancelar' };
  const viajes = obtenerViajes(), v = viajes.find((x) => x.id === r.viajeId);
  if (v) r.items.forEach((i) => { const p = v.productos.find((x) => x.id === i.productoId); if (p) p.vendido = Math.max(0, +(p.vendido - i.kg).toFixed(2)); });
  r.estado = 'Cancelada';
  guardarViajes(viajes); guardarReservas(reservas); avisar('agm:viajes'); avisar('agm:reservas');
  return { ok: true, reserva: r };
}

/** Casilla "Separado ✓" del productor (R03). */
export function marcarSeparado(codigo, separado = true) {
  const reservas = obtenerReservas(), r = reservas.find((x) => x.codigo === codigo);
  if (!r) return { ok: false };
  r.separado = separado; r.estado = separado ? 'Separada' : 'Reservada';
  guardarReservas(reservas); avisar('agm:reservas');
  return { ok: true, reserva: r };
}


/* ---- Productor: viajes activos, pedidos y reportes ---------------------- */
/** Un viaje está "activo" mientras no haya llegado o aún le quede carga por vender. */
export const viajeActivo = (v) => v.estado !== 'Llegó' || totalesViaje(v).disponibles > 0;
export const viajesDeProductor = (pid) => obtenerViajes().filter((v) => v.productorId === pid).sort((a, b) => new Date(a.llegada) - new Date(b.llegada));
export const viajesActivosDe = (pid) => viajesDeProductor(pid).filter(viajeActivo);
export const viajeActual = (pid) => viajesActivosDe(pid)[0] ?? null;
/** Pedidos del viaje que el productor aún no separa. */
export const pedidosPorSeparar = (viajeId) => reservasDeViaje(viajeId).filter((r) => !r.separado);

/** Datos de una fila de reporte a partir de un viaje real (sin inventar cifras). */
function filaDeViaje(v) {
  const t = totalesViaje(v), rs = reservasDeViaje(v.id);
  let kgLiq = 0, ingresos = 0;
  v.productos.forEach((p) => {
    const items = rs.flatMap((r) => r.items).filter((i) => i.productoId === p.id);
    const liq = items.filter((i) => i.ahorroUnit > 0), lk = liq.reduce((a, i) => a + i.kg, 0);
    kgLiq += lk;
    ingresos += liq.reduce((a, i) => a + i.kg * i.precioUnit, 0) + Math.max(0, p.vendido - lk) * p.precio;
  });
  kgLiq = +kgLiq.toFixed(1);
  return { id: v.id, fecha: v.llegada, estado: v.estado, kgTotal: t.totales, kgPreventa: +(t.vendidos - kgLiq).toFixed(1), kgLiquidacion: kgLiq, kgSinVender: t.disponibles, ingresos: Math.round(ingresos) };
}

/** Reporte del productor: últimos 5 viajes (reales + historial), KPIs, barras y dona coherentes entre sí. */
export function reporteProductor(pid) {
  const reales = viajesDeProductor(pid).slice().reverse();
  const filas = reales.slice(0, 5).map(filaDeViaje);
  const hist = pid === 'p1' ? [...obtenerHistorial()].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)) : [];
  hist.slice(0, 5 - filas.length).forEach((h) => filas.push({ ...h, estado: 'Cerrado' }));
  const suma = (k) => filas.reduce((a, f) => a + f[k], 0);
  const total = suma('kgTotal');
  const kpis = { kgPreventa: Math.round(suma('kgPreventa')), ingresos: suma('ingresos'), pctPreventa: total ? Math.round((suma('kgPreventa') / total) * 100) : 0, kgSalvados: Math.round(suma('kgLiquidacion')) };
  const porProducto = new Map();
  reales.slice(0, 5).forEach((v) => v.productos.forEach((p) => porProducto.set(p.nombre, (porProducto.get(p.nombre) ?? 0) + p.vendido)));
  return { filas, kpis, dona: { preventa: Math.round(suma('kgPreventa')), liquidacion: Math.round(suma('kgLiquidacion')), sinVender: Math.round(suma('kgSinVender')) },
    ventasPorProducto: [...porProducto].map(([etiqueta, valor]) => ({ etiqueta: etiqueta.split(' ')[0], valor: Math.round(valor) })).filter((x) => x.valor > 0), hayViajeReal: reales.length > 0 };
}

/* ---- Modo wireframe ---------------------------------------------------- */
export const wireframeActivo = () => leer(K.wireframe) === true;
export function fijarWireframe(on) { on ? escribir(K.wireframe, true) : borrar(K.wireframe); avisar('agm:wireframe'); }

/* ---- Reinicio ---------------------------------------------------------- */
/** Limpia todo y vuelve a cargar los datos semilla. Conserva el modo wireframe. */
export function reiniciar() {
  const wf = wireframeActivo();
  Object.values(K).forEach(borrar);
  if (wf) escribir(K.wireframe, true);
  asegurarSemilla();
  ['agm:sesion', 'agm:carrito', 'agm:reservas', 'agm:viajes'].forEach(avisar);
}

export { PUNTOS_ENCUENTRO, DOMICILIO, CATALOGO, PRODUCTORES, USUARIOS_DEMO };
