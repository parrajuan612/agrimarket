/* AgriMarket · Constantes del catálogo (las claves deben coincidir con server/productos.js). */
export const CATALOGO = [
  { id: 'papa', nombre: 'Papa pastusa', img: 'papa', precio: 2800 },
  { id: 'tomate', nombre: 'Tomate chonto', img: 'tomate', precio: 3500 },
  { id: 'cebolla', nombre: 'Cebolla cabezona', img: 'cebolla', precio: 3000 },
  { id: 'zanahoria', nombre: 'Zanahoria', img: 'zanahoria', precio: 2200 },
  { id: 'mazorca', nombre: 'Mazorca', img: 'mazorca', precio: 2500 },
  { id: 'aguacate', nombre: 'Aguacate hass', img: 'aguacate', precio: 6500 },
  { id: 'mora', nombre: 'Mora', img: 'mora', precio: 7000 },
  { id: 'lulo', nombre: 'Lulo', img: 'lulo', precio: 6000 },
];

export const PUNTOS_ENCUENTRO = [
  { id: 'norte', nombre: 'Punto Norte', detalle: 'Calle 127 con Autopista' },
  { id: 'centro', nombre: 'Punto Centro', detalle: 'Parque de los Periodistas' },
];

/* El costo real lo calcula el servidor; este es el que se muestra antes de confirmar. */
export const DOMICILIO = { costo: 6000, detalle: 'Entrega en tu dirección (costo simulado)' };

export const DATOS_PAGO = {
  transferencia: 'Nequi o Daviplata al celular del productor (aparece en tu comprobante)',
};
