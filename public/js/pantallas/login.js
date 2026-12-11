import '../ui.js';
import { panelDeRol } from '../ui.js';
import { toast, urlPagina, esc } from '../componentes.js';
import { buscarUsuario, iniciarSesion } from '../estado.js';
import { validar, validarEnLinea, ponerError, quitarError, errorCelular, esCorreo, soloDigitos } from '../validacion.js';

const $ = (id) => document.getElementById(id);

/* ---- Redirección según rol (respeta ?next= si corresponde al rol) ------- */
function entrar(usuario) {
  const u = iniciarSesion(usuario);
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

let usuarioPendiente = null;
$('form-celular').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validar(campoCelular, errorCelular)) return inputCelular.focus();
  const u = buscarUsuario({ celular: inputCelular.value });
  if (!u) {
    ponerError(campoCelular, 'No encontramos una cuenta con este celular. Usa el enlace “Regístrate” para crearla.');
    return inputCelular.focus();
  }
  usuarioPendiente = u;
  const n = inputCelular.value;
  $('otp-mensaje').innerHTML = `Enviamos un código al <strong>+57 ${esc(n.slice(0, 3))} ${esc(n.slice(3, 6))} ${esc(n.slice(6))}</strong>. <span class="texto-suave">(Demo: usa 1234 o cualquier código)</span>`;
  $('form-celular').classList.add('oculto');
  $('form-otp').classList.remove('oculto');
  $('otp-1').focus();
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
  entrar(usuarioPendiente);
});
$('cambiar-numero').addEventListener('click', () => {
  casillas.forEach((c) => { c.value = ''; });
  quitarError(campoOtp);
  $('form-otp').classList.add('oculto');
  $('form-celular').classList.remove('oculto');
  inputCelular.focus();
});

/* ---- Correo ------------------------------------------------------------- */
const campoCorreo = $('correo').closest('.campo');
const campoClave = $('clave').closest('.campo');
const errorCorreo = (v) => (!v ? 'Escribe tu correo' : !esCorreo(v) ? 'Revisa el correo: falta el @ o el dominio (ej. nombre@correo.com)' : '');
const errorClave = (v) => (!v ? 'Escribe tu contraseña' : v.length < 4 ? 'La contraseña tiene mínimo 4 caracteres' : '');
validarEnLinea(campoCorreo, errorCorreo);
validarEnLinea(campoClave, errorClave);
$('form-correo').addEventListener('submit', (e) => {
  e.preventDefault();
  const okC = validar(campoCorreo, errorCorreo), okP = validar(campoClave, errorClave);
  if (!okC) return $('correo').focus();
  if (!okP) return $('clave').focus();
  const u = buscarUsuario({ correo: $('correo').value });
  if (!u) { ponerError(campoCorreo, 'No encontramos una cuenta con este correo'); return $('correo').focus(); }
  entrar(u);
});

/* ---- Acceso rápido de demostración -------------------------------------- */
document.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => entrar(b.dataset.demo)));
