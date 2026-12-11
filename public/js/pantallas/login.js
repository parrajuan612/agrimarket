import '../ui.js';
import { panelDeRol } from '../ui.js';
import { toast, urlPagina, esc } from '../componentes.js';
import { solicitarCodigo, ingresar, ingresarDemo } from '../sesion.js';
import { validar, validarEnLinea, ponerError, quitarError, errorCelular, esCorreo, soloDigitos } from '../validacion.js';

const $ = (id) => document.getElementById(id);

/* ---- Redirección según rol (respeta ?next= si corresponde al rol) ------- */
function entrar(u) {
  const next = new URLSearchParams(location.search).get('next') || '';
  const carpeta = u.rol === 'productor' ? 'productor/' : 'consumidor/';
  const destino = next.startsWith(carpeta) && !next.includes('..') ? urlPagina(next) : panelDeRol(u.rol);
  toast(`¡Hola, ${u.corto}!`, 'exito');
  setTimeout(() => { location.href = destino; }, 600);
}

/* ---- Pestañas (flechas del teclado) ------------------------------------- */
const tabs = [$('tab-celular'), $('tab-correo')];
const paneles = { 'tab-celular': $('panel-celular'), 'tab-correo': $('panel-correo') };
function elegirTab(tab, enfocar = false) {
  tabs.forEach((t) => {
    const activa = t === tab;
    t.setAttribute('aria-selected', activa);
    t.tabIndex = activa ? 0 : -1;
    paneles[t.id].classList.toggle('oculto', !activa);
  });
  if (enfocar) tab.focus();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => elegirTab(t));
  t.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); elegirTab(tabs[(i + 1) % 2], true); }
  });
});

/* ---- Celular ------------------------------------------------------------ */
const campoCelular = $('celular').closest('.campo');
const inputCelular = $('celular');
inputCelular.addEventListener('input', () => { inputCelular.value = soloDigitos(inputCelular.value).slice(0, 10); });
validarEnLinea(campoCelular, errorCelular);

/* ---- H4: reenviar el código tras 30 segundos ---------------------------- */
const reenviar = $('reenviar');
let reloj = null;
function iniciarContador(segundos = 30) {
  clearInterval(reloj);
  let quedan = segundos;
  const pintar = () => {
    reenviar.disabled = quedan > 0;
    reenviar.textContent = quedan > 0 ? `Reenviar código (${quedan} s)` : 'Reenviar código';
  };
  pintar();
  reloj = setInterval(() => { quedan -= 1; pintar(); if (quedan <= 0) clearInterval(reloj); }, 1000);
}
reenviar.addEventListener('click', async () => {
  reenviar.disabled = true;
  try {
    await solicitarCodigo(destino);
    toast('Te enviamos un código nuevo', 'info');
    iniciarContador();
  } catch (e) { toast(e.message, 'error'); reenviar.disabled = false; }
});

/* ---- Pedir el código (celular o correo) --------------------------------- */
let destino = null;
async function pedirCodigo({ valor, campo, input, formulario, mensaje, noExiste }) {
  const boton = formulario.querySelector('[type=submit]');
  boton.disabled = true;
  try {
    const { registrado } = await solicitarCodigo(valor);
    if (!registrado) { ponerError(campo, noExiste); input.focus(); return; }
  } catch (e) { ponerError(campo, e.message); input.focus(); return; } finally { boton.disabled = false; }
  destino = valor;
  $('otp-mensaje').innerHTML = mensaje;
  iniciarContador();
  $('panel-celular').classList.add('oculto');
  $('panel-correo').classList.add('oculto');
  $('form-otp').classList.remove('oculto');
  $('otp-1').focus();
}

$('form-celular').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validar(campoCelular, errorCelular)) return inputCelular.focus();
  const n = inputCelular.value;
  pedirCodigo({ valor: n, campo: campoCelular, input: inputCelular, formulario: e.currentTarget,
    mensaje: `Te enviamos un código por SMS al <strong>${esc(n.slice(0, 3))} *** ${esc(n.slice(6))}</strong>`,
    noExiste: 'No encontramos una cuenta con este celular. Usa el enlace “Regístrate” para crearla.' });
});

/* ---- OTP ---------------------------------------------------------------- */
const casillas = [1, 2, 3, 4].map((n) => $(`otp-${n}`));
const campoOtp = $('campo-otp');
casillas.forEach((c, i) => {
  c.addEventListener('input', () => {
    c.value = soloDigitos(c.value).slice(-1);
    if (c.value && casillas[i + 1]) casillas[i + 1].focus();
    if (campoOtp.classList.contains('campo--error') && casillas.every((x) => x.value)) quitarError(campoOtp);
  });
  c.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && !c.value && casillas[i - 1]) casillas[i - 1].focus();
  });
  c.addEventListener('paste', (e) => {
    const t = soloDigitos(e.clipboardData.getData('text')).slice(0, 4);
    if (!t) return;
    e.preventDefault();
    [...t].forEach((d, k) => { casillas[k].value = d; });
    casillas[Math.min(t.length, 3)].focus();
  });
});
$('form-otp').addEventListener('submit', (e) => {
  e.preventDefault();
  if (casillas.some((c) => !c.value)) {
    ponerError(campoOtp, 'Escribe los 4 números del código');
    return casillas.find((c) => !c.value).focus();
  }
  quitarError(campoOtp);
  ingresar(destino, casillas.map((c) => c.value).join('')).then(entrar).catch((err) => {
    casillas.forEach((c) => { c.value = ''; });
    ponerError(campoOtp, err.message);
    casillas[0].focus();
  });
});
function volverAlInicio() {
  casillas.forEach((c) => { c.value = ''; });
  quitarError(campoOtp);
  $('form-otp').classList.add('oculto');
  const activa = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
  elegirTab(activa);
}
$('cambiar-numero').addEventListener('click', () => { volverAlInicio(); inputCelular.focus(); });
tabs.forEach((t) => t.addEventListener('click', () => $('form-otp').classList.add('oculto')));

/* ---- Correo ------------------------------------------------------------- */
const campoCorreo = $('correo').closest('.campo');
const errorCorreo = (v) => (!v ? 'Escribe tu correo' : !esCorreo(v) ? 'Revisa el correo: falta el @ o el dominio (ej. nombre@correo.com)' : '');
validarEnLinea(campoCorreo, errorCorreo);
$('form-correo').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validar(campoCorreo, errorCorreo)) return $('correo').focus();
  const correo = $('correo').value.trim().toLowerCase();
  pedirCodigo({ valor: correo, campo: campoCorreo, input: $('correo'), formulario: e.currentTarget,
    mensaje: `Te enviamos un código al correo <strong>${esc(correo.replace(/^(.{2})[^@]*/, '$1***'))}</strong>`, noExiste: 'No encontramos una cuenta con este correo' });
});

/* ---- Acceso rápido de demostración -------------------------------------- */
document.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => {
  ingresarDemo(b.dataset.demo).then(entrar).catch((e) => toast(e.message, 'error'));
}));
