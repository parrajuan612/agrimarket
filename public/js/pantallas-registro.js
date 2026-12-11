/* AgriMarket · Registro único de pantallas (hub, mapa del sitio, journey y user flow lo usan) */
import { urlPagina } from './componentes.js';

export const GRUPOS = [
  { id: 'acceso', titulo: 'Acceso', icono: 'usuario' },
  { id: 'consumidor', titulo: 'Consumidor · Laura', icono: 'carrito' },
  { id: 'productor', titulo: 'Productor · Don José', icono: 'camion' },
  { id: 'diseno', titulo: 'Diseño', icono: 'lista' },
];

/* [id, grupo, ruta, título, descripción, requisitos] */
const FILAS = [
  ['P00', 'acceso', 'index.html', 'Índice de pantallas', 'Acceso a todas las pantallas', ''],
  ['P01', 'acceso', 'bienvenida.html', 'Bienvenida', 'Propuesta de valor y accesos rápidos', ''],
  ['P02', 'acceso', 'login.html', 'Iniciar sesión', 'Celular + código, o correo', 'RF01'],
  ['P03', 'acceso', 'registro.html', 'Crear cuenta', 'Registro en 3 pasos con rol', 'RF01'],
  ['C01', 'consumidor', 'consumidor/panel.html', 'Panel principal', 'Camiones, ofertas y reservas activas', 'RF03'],
  ['C02', 'consumidor', 'consumidor/viajes.html', 'Catálogo de viajes', 'Filtros y lista de camiones', 'RF03'],
  ['C03', 'consumidor', 'consumidor/viaje-detalle.html?id=1', 'Detalle del camión', 'Productos, estado y reserva de kg', 'RF03 · HU02'],
  ['C04', 'consumidor', 'consumidor/carrito.html', 'Carrito', 'Agrupado por camión', 'RF03'],
  ['C05', 'consumidor', 'consumidor/checkout.html', 'Checkout', 'Entrega, pago y resumen', 'RF04'],
  ['C06', 'consumidor', 'consumidor/confirmacion.html', 'Confirmación', 'Comprobante con código QR', 'RF04 · HU02'],
  ['C07', 'consumidor', 'consumidor/ofertas.html', 'Ofertas', 'Productos imperfectos con descuento', 'RF05 · HU03'],
  ['C08', 'consumidor', 'consumidor/reservas.html', 'Mis reservas', 'En la barra inferior: activas, historial y cancelar', 'Gestión'],
  ['R01', 'productor', 'productor/panel.html', 'Panel principal', 'Cuánto llevas vendido y 4 acciones', 'RNF01'],
  ['R02', 'productor', 'productor/nuevo-viaje.html', 'Registrar viaje', 'Asistente de 3 pasos', 'RF02 · HU01'],
  ['R03', 'productor', 'productor/mis-viajes.html', 'Mis viajes', 'Inventario y pedidos por separar', 'RF02 · RF04'],
  ['R04', 'productor', 'productor/liquidar.html', 'Liquidar sobrante', 'Descuentos de 10 a 50%', 'RF05 · HU03'],
  ['R05', 'productor', 'productor/reportes.html', 'Mis ventas', 'KPI, gráficos y últimos viajes', 'Reportes'],
  ['D01', 'diseno', 'diseno/guia-estilos.html', 'Guía de estilos', 'UI Kit: color, tipografía y componentes', ''],
  ['D02', 'diseno', 'diseno/user-flow.html', 'User Flow', 'Flujo de consumidor y productor', ''],
  ['D03', 'diseno', 'diseno/journey-map.html', 'Customer Journey Map', 'Dos mapas con emociones', ''],
  ['D04', 'diseno', 'diseno/mapa-sitio.html', 'Mapa del sitio', 'Arquitectura de la información', ''],
  ['D05', 'diseno', 'diseno/arquitectura.html', 'Arquitectura', 'Capas, modelo de datos y API', 'RNF04 · RNF05'],
];

export const PANTALLAS = FILAS.map(([id, grupo, ruta, titulo, desc, req]) => ({ id, grupo, ruta, titulo, desc, req, href: urlPagina(ruta) }));
export const pantalla = (id) => PANTALLAS.find((p) => p.id === id);
export const hrefDe = (id) => pantalla(id)?.href ?? '#';
