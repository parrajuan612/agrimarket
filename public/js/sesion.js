/* AgriMarket · Sesión: en el navegador solo se guarda el token; el usuario se pide a la API. */
import { api, obtenerToken, guardarToken, borrarToken } from './api.js';
import { vaciarCarrito } from './carrito.js';

export const CODIGO_DEMO = '1234';
export const DEMOS = { jose: '3105550101', laura: '3105551234' };

let actual = null;
export const obtenerSesion = () => actual;

export const nombreCorto = (nombre) => {
  const partes = String(nombre).trim().split(/\s+/);
  return /^(don|doña)$/i.test(partes[0]) ? partes.slice(0, 2).join(' ') : partes[0];
};

function formar(u) {
  actual = { ...u, corto: nombreCorto(u.nombre), ubicacion: u.municipio, productorId: u.rol === 'productor' ? String(u.id) : undefined };
  return actual;
}

/** Usuario del token guardado, o null si no hay sesión válida. */
export async function cargarSesion() {
  if (!obtenerToken()) { actual = null; return null; }
  try { return formar((await api.get('/auth/yo')).usuario); } catch (e) {
    if (e.estado === 401) { actual = null; return null; }
    throw e;
  }
}

export const solicitarCodigo = (destino) => api.post('/auth/solicitar-codigo', { destino });

function entrarCon({ token, usuario }) {
  guardarToken(token);
  vaciarCarrito();
  return formar(usuario);
}
export const ingresar = async (destino, codigo) => entrarCon(await api.post('/auth/ingresar', { destino, codigo }));
export const registrar = async (datos) => entrarCon(await api.post('/auth/registro', datos));

/** Acceso rápido para la demostración. */
export async function ingresarDemo(clave) {
  await solicitarCodigo(DEMOS[clave]);
  return ingresar(DEMOS[clave], CODIGO_DEMO);
}

export async function cerrarSesion() {
  try { await api.post('/auth/salir'); } catch { /* la sesión local se borra igual */ }
  borrarToken();
  vaciarCarrito();
  actual = null;
}
