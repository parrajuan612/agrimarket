/* AgriMarket · Validación de formularios (SDD §11.3: errores con aria-describedby) */
import { icono, esc } from './componentes.js';

export const esCelular = (v) => /^3\d{9}$/.test(v);
export const soloDigitos = (v) => v.replace(/\D/g, '');
export const esCorreo = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

/** Marca el campo (contenedor .campo) con error y enlaza el mensaje al input. */
export function ponerError(campo, mensaje) {
  const input = campo.querySelector('input, select, textarea');
  let msg = campo.querySelector('.campo__error');
  if (!msg) {
    msg = document.createElement('p');
    msg.className = 'campo__error';
    msg.id = `${input.id}-error`;
    msg.setAttribute('aria-live', 'polite');
    campo.append(msg);
  }
  msg.innerHTML = `${icono('error', { clase: 'icono--sm' })}<span>${esc(mensaje)}</span>`;
  campo.classList.add('campo--error');
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', msg.id);
  return false;
}

export function quitarError(campo) {
  const input = campo.querySelector('input, select, textarea');
  campo.classList.remove('campo--error');
  input.removeAttribute('aria-invalid');
  input.removeAttribute('aria-describedby');
  const msg = campo.querySelector('.campo__error');
  if (msg) msg.textContent = '';
  return true;
}

/** Valida con una función que devuelve '' (ok) o el mensaje de error. */
export function validar(campo, fn) {
  const input = campo.querySelector('input, select, textarea');
  const error = fn(input.type === 'checkbox' ? input.checked : input.value.trim());
  return error ? ponerError(campo, error) : quitarError(campo);
}

/** Valida al salir del campo y al corregirlo si ya tenía error. */
export function validarEnLinea(campo, fn) {
  const input = campo.querySelector('input, select, textarea');
  input.addEventListener('blur', () => validar(campo, fn));
  input.addEventListener('input', () => { if (campo.classList.contains('campo--error')) validar(campo, fn); });
  input.addEventListener('change', () => { if (campo.classList.contains('campo--error')) validar(campo, fn); });
}

export const errorCelular = (v) => (!v ? 'Escribe tu número de celular' : !/^\d+$/.test(v) ? 'Escribe solo números, sin espacios' : v.length !== 10 ? `Faltan dígitos: el celular tiene 10 números (llevas ${v.length})` : !v.startsWith('3') ? 'El celular debe empezar por 3' : '');
