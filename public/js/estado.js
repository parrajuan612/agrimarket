/* ==========================================================================
   AgriMarket · Datos de las pantallas
   Pide los datos a la API y los entrega con la forma que ya usaban las vistas
   del prototipo v1. Nada de esto se guarda en el navegador (solo el carrito).
   ========================================================================== */
import { api } from './api.js';
import { obtenerSesion, nombreCorto } from './sesion.js';
import { obtenerCarrito, guardarCarrito, contarCarrito, vaciarCarrito } from './carrito.js';
import { PUNTOS_ENCUENTRO, DOMICILIO, CATALOGO } from './productos.js';

const ESTADO_VIAJE = { en_preparacion: 'En preparación', en_ruta: 'En ruta', llego: 'Llegó', cerrado: 'Cerrado' };
const ESTADO_RESERVA = { activa: 'Reservada', separada: 'Separada', entregada: 'Entregada', cancelada: 'Cancelada' };
const PAGO = { contra_entrega: 'contra-entrega', transferencia: 'transferencia' };

const viajes = new Map();
const productores = new Map();
let reservas = [];
const pedidos = new Map(); // viajeId → pedidos (solo productor)

/* ---- Conversión desde la API ------------------------------------------- */
function guardarProductor(id, u) {
  productores.set(id, {
    id, nombre: u.nombre, corto: nombreCorto(u.nombre), finca: u.finca || 'Productor independiente',
    municipio: u.municipio || '', verificado: !!u.verificado, telefono: u.celular || productores.get(id)?.telefono || '',
    iniciales: u.nombre.replace(/^(Don|Doña)\s+/i, '').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase(),
  });
}

const aProducto = (p) => ({
  id: p.producto, vpId: p.id, nombre: p.nombre, img: p.producto, precio: p.precio_kg,
  total: p.kg_total, vendido: +(p.kg_total - p.kg_disponible).toFixed(2),
  descuento: p.descuento_pct ? { pct: p.descuento_pct, imperfecto: p.imperfecto } : null,
});

function aViaje(v) {
  const productorId = String(v.productor.id);
  guardarProductor(productorId, v.productor);
  const viaje = {
    id: String(v.id), productorId, estado: ESTADO_VIAJE[v.estado], llegada: v.fecha_llegada, origen: v.origen,
    puntoEntrega: v.punto_entrega, productos: (v.productos ?? []).map(aProducto),
  };
  viajes.set(viaje.id, viaje);
  return viaje;
}

const aItem = (i) => ({ productoId: i.producto, nombre: i.nombre, img: i.producto, kg: i.kg, precioUnit: i.precio_kg_aplicado,
  ahorroUnit: Math.max(0, i.precio_kg_original - i.precio_kg_aplicado) });

const aReserva = (r) => ({
  id: r.id, codigo: r.codigo, viajeId: String(r.viaje_id), cliente: r.cliente, items: r.items.map(aItem), total: r.total,
  ahorro: r.items.reduce((a, i) => a + Math.max(0, i.precio_kg_original - i.precio_kg_aplicado) * i.kg, 0),
  entrega: r.entrega, pago: PAGO[r.metodo_pago], estado: ESTADO_RESERVA[r.estado], separado: r.estado !== 'activa',
  creada: r.creado_en, qr: r.qr,
});

/** Una reserva trae un resumen de su camión: se usa si no está cargado completo. */
function guardarCamionDeReserva(v) {
  const id = String(v.id), productorId = `reserva-${id}`;
  guardarProductor(productorId, v.productor);
  const previo = viajes.get(id);
  if (previo) {
    const p = productores.get(previo.productorId);
    if (p) p.telefono = v.productor.celular || '';
    return;
  }
  viajes.set(id, { id, productorId, estado: ESTADO_VIAJE[v.estado], llegada: v.fecha_llegada, origen: v.origen, puntoEntrega: v.punto_entrega, productos: [], resumen: true });
}

/* ---- Cargas ------------------------------------------------------------ */
export async function cargarViajes() {
  const { viajes: lista } = await api.get('/viajes');
  viajes.clear();
  const cargados = lista.map(aViaje);
  // El carrito olvida los camiones que ya no están disponibles.
  const carrito = obtenerCarrito();
  const vigentes = carrito.filter((l) => viajes.get(l.viajeId)?.productos.some((p) => p.id === l.productoId));
  if (vigentes.length !== carrito.length) guardarCarrito(vigentes);
  return cargados;
}

/** Un camión; null si no existe. */
export async function cargarViaje(id) {
  try { return aViaje((await api.get(`/viajes/${encodeURIComponent(id ?? '')}`)).viaje); } catch (e) {
    if (e.estado === 404) return null;
    throw e;
  }
}

export async function cargarOfertas() {
  const { ofertas } = await api.get('/ofertas');
  return ofertas.map((o) => ({ viaje: aViaje(o.viaje), producto: aProducto(o) }));
}

export async function cargarMisReservas() {
  const { reservas: lista } = await api.get('/reservas/mias');
  lista.forEach((r) => guardarCamionDeReserva(r.viaje));
  reservas = lista.map(aReserva);
  return reservas;
}

export async function cargarMisViajes() {
  const { viajes: lista } = await api.get('/productor/viajes');
  viajes.clear();
  pedidos.clear();
  lista.forEach((v) => { const viaje = aViaje(v); pedidos.set(viaje.id, v.pedidos.map(aReserva)); });
}

/* ---- Consultas sobre lo cargado ---------------------------------------- */
export const obtenerViajes = () => [...viajes.values()].filter((v) => !v.resumen && v.estado !== 'Cerrado');
export const obtenerViaje = (id) => viajes.get(String(id)) ?? null;
export const obtenerProductor = (id) => productores.get(id)
  ?? { id, nombre: 'Productor', corto: 'El productor', finca: '', municipio: '', verificado: false, telefono: '', iniciales: 'P' };

export const disponible = (p) => Math.max(0, +(p.total - p.vendido).toFixed(2));
export const precioFinal = (p) => (p.descuento ? Math.round(p.precio * (1 - p.descuento.pct / 100)) : p.precio);
export const totalesViaje = (v) => ({
  totales: v.productos.reduce((a, p) => a + p.total, 0),
  vendidos: +v.productos.reduce((a, p) => a + p.vendido, 0).toFixed(2),
  disponibles: +v.productos.reduce((a, p) => a + disponible(p), 0).toFixed(2),
});
export const liquidacionActiva = (v) => v.estado === 'Llegó' && v.productos.some((p) => p.descuento && disponible(p) > 0);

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

export function resumenViaje(v) {
  const p = obtenerProductor(v.productorId), t = totalesViaje(v);
  return { productor: p.nombre, origen: v.origen, llegada: formatoLlegada(v.llegada), productos: v.productos.map((x) => x.nombre),
    vendidos: Math.round(t.vendidos), totales: t.totales, estado: v.estado };
}

export function productosEnOferta() {
  return obtenerViajes().filter(liquidacionActiva).flatMap((v) => v.productos
    .filter((p) => p.descuento && disponible(p) > 0).map((p) => ({ viaje: v, producto: p })));
}

/* ---- Carrito ----------------------------------------------------------- */
const fmt = (n) => Number(n).toLocaleString('es-CO', { maximumFractionDigits: 1 });
const corto = (p) => p.nombre.split(' ')[0].toLowerCase();

/** Valida contra lo disponible, sumando lo que ya está en el carrito (el servidor vuelve a validar). */
export function agregarAlCarrito(viajeId, productoId, kgNuevos) {
  const p = obtenerViaje(viajeId)?.productos.find((x) => x.id === productoId);
  if (!p) return { ok: false, mensaje: 'No encontramos ese producto' };
  if (!(kgNuevos > 0)) return { ok: false, mensaje: 'Elige cuántos kilos quieres' };
  const carrito = obtenerCarrito();
  const linea = carrito.find((l) => l.viajeId === viajeId && l.productoId === productoId);
  const total = (linea?.kg ?? 0) + kgNuevos, tope = disponible(p);
  if (total > tope) return { ok: false, mensaje: `Solo quedan ${fmt(tope)} kg de ${corto(p)} en este camión${linea ? ` (ya tienes ${fmt(linea.kg)} kg en tu carrito)` : ''}` };
  if (linea) linea.kg = total; else carrito.push({ viajeId, productoId, kg: kgNuevos });
  guardarCarrito(carrito);
  return { ok: true };
}

export function actualizarCantidadCarrito(viajeId, productoId, kg) {
  const p = obtenerViaje(viajeId)?.productos.find((x) => x.id === productoId);
  if (p && kg > disponible(p)) return { ok: false, mensaje: `Solo quedan ${fmt(disponible(p))} kg de ${corto(p)} en este camión` };
  const carrito = obtenerCarrito();
  guardarCarrito(kg > 0 ? carrito.map((l) => (l.viajeId === viajeId && l.productoId === productoId ? { ...l, kg } : l))
    : carrito.filter((l) => !(l.viajeId === viajeId && l.productoId === productoId)));
  return { ok: true };
}
export const quitarDelCarrito = (viajeId, productoId) => actualizarCantidadCarrito(viajeId, productoId, 0);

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
export const misReservas = () => [...reservas];
export const obtenerReserva = (codigo) => reservas.find((r) => r.codigo === codigo) ?? null;
export const reservaActiva = (r) => r.estado === 'Reservada' || r.estado === 'Separada';
export const reservaCancelable = (r) => r.estado === 'Reservada';

/**
 * Una petición por camión (SDD §9.14). Lo que se reserva sale del carrito;
 * lo que falla se queda y se devuelve su mensaje.
 */
export async function confirmarReserva({ entrega, pago }) {
  const creadas = [], errores = [];
  for (const g of carritoDetallado().grupos) {
    try {
      const { reserva } = await api.post('/reservas', {
        viaje_id: Number(g.viaje.id),
        items: g.items.map((i) => ({ viaje_producto_id: i.producto.vpId, kg: i.kg })),
        metodo_pago: pago === 'transferencia' ? 'transferencia' : 'contra_entrega',
        entrega: entrega.tipo === 'domicilio' ? { tipo: 'domicilio' } : { tipo: 'punto', punto: entrega.punto },
      });
      creadas.push(reserva.codigo);
      guardarCarrito(obtenerCarrito().filter((l) => l.viajeId !== g.viaje.id));
    } catch (e) { errores.push(e.message); }
  }
  return { creadas, errores };
}

export const cancelarReserva = (codigo) => api.patch(`/reservas/${obtenerReserva(codigo)?.id}/cancelar`);

/* ---- Productor --------------------------------------------------------- */
export const viajeActivo = (v) => v.estado !== 'Cerrado' && (v.estado !== 'Llegó' || totalesViaje(v).disponibles > 0);
export const viajesDeProductor = () => [...viajes.values()].sort((a, b) => new Date(a.llegada) - new Date(b.llegada));
export const viajesActivosDe = () => viajesDeProductor().filter(viajeActivo);
export const viajeActual = () => viajesActivosDe()[0] ?? null;
export const reservasDeViaje = (viajeId) => pedidos.get(viajeId) ?? [];
export const pedidosPorSeparar = (viajeId) => reservasDeViaje(viajeId).filter((r) => !r.separado);

export const crearViaje = ({ productos, fecha, origen, puntoEntrega }) => api.post('/viajes', {
  origen, punto_entrega: puntoEntrega, fecha_llegada: fecha,
  productos: productos.map((p) => ({ producto: p.id, kg: p.kg, precio_kg: p.precio })),
});

/** El servidor exige pasar por "en ruta" antes de "llegó". */
export async function marcarLlegado(viajeId) {
  if (obtenerViaje(viajeId)?.estado === 'En preparación') await api.patch(`/viajes/${viajeId}/estado`, { estado: 'en_ruta' });
  await api.patch(`/viajes/${viajeId}/estado`, { estado: 'llego' });
}

export const liquidar = (viaje, productos, pct, imperfecto) => api.post(`/viajes/${viaje.id}/liquidar`, {
  items: productos.map((p) => ({ viaje_producto_id: p.vpId, descuento_pct: pct, imperfecto })),
});

export async function cambiarEstadoPedido(pedido, estado) {
  const { reserva } = await api.patch(`/productor/reservas/${pedido.id}/estado`, { estado });
  pedido.estado = ESTADO_RESERVA[reserva.estado];
  pedido.separado = reserva.estado !== 'activa';
}

export { PUNTOS_ENCUENTRO, DOMICILIO, CATALOGO, obtenerSesion, obtenerCarrito, contarCarrito, vaciarCarrito };
