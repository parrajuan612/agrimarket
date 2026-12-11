import '../ui.js';
import { aplicarTemaProductor, panelDeRol } from '../ui.js';
import { pasosProgreso, toast, modal, esc } from '../componentes.js';
import { solicitarCodigo, registrar, nombreCorto } from '../sesion.js';
import { validar, validarEnLinea, errorCelular, soloDigitos, ponerError } from '../validacion.js';

const $ = (id) => document.getElementById(id);
const secciones = [...document.querySelectorAll('[data-paso]')];
const ETIQUETAS = ['Tu rol', 'Tus datos', 'Confirmar'];
let paso = 0;
let primeraVez = true;

const rolElegido = () => document.querySelector('input[name="rol"]:checked')?.value ?? null;
const campo = (id) => $(id).closest('.campo');

/* ---- Reglas de cada campo ---------------------------------------------- */
const errorNombre = (v) => (v.length < 3 ? 'Escribe tu nombre completo' : '');
const errorCel = errorCelular;
const errorUbic = (v) => (!v ? (rolElegido() === 'productor' ? 'Escribe el municipio de donde sales' : 'Escribe tu barrio y ciudad') : '');
const errorCodigo = (v) => (/^\d{4}$/.test(v) ? '' : 'Escribe los 4 números del código');
const errorTerminos = (v) => (v ? '' : 'Debes aceptar los términos para crear tu cuenta');
validarEnLinea(campo('nombre'), errorNombre);
validarEnLinea(campo('celular'), errorCel);
validarEnLinea(campo('ubicacion'), errorUbic);
validarEnLinea(campo('terminos'), errorTerminos);
validarEnLinea(campo('codigo'), errorCodigo);
$('codigo').addEventListener('input', (e) => { e.target.value = soloDigitos(e.target.value).slice(0, 4); });
$('celular').addEventListener('input', (e) => { e.target.value = soloDigitos(e.target.value).slice(0, 10); });

/* ---- Rol: ajusta textos y activa el tema productor --------------------- */
function aplicarRol() {
  const esProd = rolElegido() === 'productor';
  aplicarTemaProductor(esProd);
  $('ubicacion-label').textContent = esProd ? 'Municipio de donde sales' : 'Barrio y ciudad';
  $('ubicacion').placeholder = esProd ? 'Ej. Fusagasugá' : 'Ej. Chapinero, Bogotá';
  $('campo-finca').classList.toggle('oculto', !esProd);
  $('rol-error').textContent = '';
}
document.querySelectorAll('input[name="rol"]').forEach((r) => r.addEventListener('change', aplicarRol));
const previo = new URLSearchParams(location.search).get('rol');
if (previo === 'productor' || previo === 'consumidor') {
  document.querySelector(`input[name="rol"][value="${previo}"]`).checked = true;
  aplicarRol();
}

/* ---- Pasos --------------------------------------------------------------- */
function pintar() {
  $('pasos').innerHTML = pasosProgreso(ETIQUETAS, paso);
  secciones.forEach((s, i) => s.classList.toggle('oculto', i !== paso));
  $('btn-anterior').classList.toggle('oculto', paso === 0);
  $('btn-siguiente').textContent = paso === 2 ? 'Crear cuenta' : 'Continuar';
  if (paso === 2) resumen();
  if (!primeraVez) { const h = secciones[paso].querySelector('h1'); h.setAttribute('tabindex', '-1'); h.focus(); }
  primeraVez = false;
}

function resumen() {
  const esProd = rolElegido() === 'productor';
  const filas = [['Rol', esProd ? 'Productor' : 'Comprador'], ['Nombre', $('nombre').value.trim()], ['Celular', `+57 ${$('celular').value}`],
    [esProd ? 'Municipio' : 'Ciudad', $('ubicacion').value.trim()]];
  if (esProd && $('finca').value.trim()) filas.push(['Finca', $('finca').value.trim()]);
  $('resumen-registro').innerHTML = filas.map(([k, v]) => `<div class="resumen-registro__fila"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
}

function validarPaso() {
  if (paso === 0) {
    if (rolElegido()) return true;
    $('rol-error').innerHTML = 'Elige una opción para continuar';
    $('rol-error').style.display = 'flex';
    document.querySelector('input[name="rol"]').focus();
    return false;
  }
  if (paso === 1) {
    const r = [validar(campo('nombre'), errorNombre), validar(campo('celular'), errorCel), validar(campo('ubicacion'), errorUbic)];
    const mal = ['nombre', 'celular', 'ubicacion'].find((_, i) => !r[i]);
    if (mal) { $(mal).focus(); return false; }
    return true;
  }
  if (!validar(campo('codigo'), errorCodigo)) { $('codigo').focus(); return false; }
  if (!validar(campo('terminos'), errorTerminos)) { $('terminos').focus(); return false; }
  return true;
}

$('form-registro').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validarPaso()) return;
  const boton = $('btn-siguiente');
  const celular = $('celular').value;
  boton.disabled = true;
  let creada = false;
  try {
    if (paso === 1) {
      // Se pide el código al pasar a "Confirmar"; si el celular ya existe, se avisa aquí.
      if ((await solicitarCodigo(celular)).registrado) {
        ponerError(campo('celular'), 'Este celular ya tiene cuenta. Inicia sesión.');
        return $('celular').focus();
      }
    }
    if (paso < 2) { paso += 1; return pintar(); }
    const u = await registrar({ rol: rolElegido(), nombre: $('nombre').value.trim(), celular, municipio: $('ubicacion').value.trim(), finca: $('finca').value.trim(), codigo: $('codigo').value });
    creada = true;
    toast(`¡Cuenta creada! Te damos la bienvenida, ${nombreCorto(u.nombre)}`, 'exito');
    setTimeout(() => { location.href = panelDeRol(u.rol); }, 1200);
    return;
  } catch (err) {
    if (err.campo === 'codigo') ponerError(campo('codigo'), err.message);
    else toast(err.message, 'error');
  } finally {
    if (!creada) boton.disabled = false;
  }
});
$('btn-anterior').addEventListener('click', () => { paso -= 1; pintar(); });
$('btn-atras').addEventListener('click', () => { if (paso > 0) { paso -= 1; pintar(); } else if (document.referrer) history.back(); else location.href = 'bienvenida.html'; });

$('ver-terminos').addEventListener('click', (e) => {
  e.preventDefault();
  modal({ titulo: 'Términos y condiciones', texto: '<p>Esta es una versión de demostración académica. Los datos que registres se guardan en un servidor de prueba y se borran cuando se reinicia. No escribas datos sensibles.</p>', confirmar: 'Entendido', cancelar: '' });
});

pintar();
