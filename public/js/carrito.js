/* AgriMarket · Carrito en localStorage: [{ viajeId, productoId, kg }] */
const CLAVE = 'agm_carrito';

export const obtenerCarrito = () => {
  try { const c = JSON.parse(localStorage.getItem(CLAVE)); return Array.isArray(c) ? c : []; } catch { return []; }
};
export function guardarCarrito(lineas) {
  localStorage.setItem(CLAVE, JSON.stringify(lineas));
  window.dispatchEvent(new CustomEvent('agm:carrito'));
}
export const contarCarrito = () => obtenerCarrito().length;
export const vaciarCarrito = () => guardarCarrito([]);
