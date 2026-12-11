/* ==========================================================================
   AgriMarket · UI global (SDD §8, §9)
   Se importa en cada pantalla con <script type="module">. Al cargar:
   · aplica el modo wireframe (?wf=1 / ?wf=0 o el interruptor del hub)
   · protege las pantallas de rol (sin sesión → login.html)
   · activa el tema productor
   · monta la navegación donde haya un <div data-nav data-nav-activo="…">
   · conecta los botones "Atrás" y el contador del carrito
   Uso en el <body>:  data-rol="publico | consumidor | productor"
   ========================================================================== */
import { obtenerSesion, cargarSesion, cerrarSesion } from './sesion.js';
import { contarCarrito } from './carrito.js';
import { navInferior, urlPagina, errorConReintento, icono, modal, esc } from './componentes.js';

/* El modo wireframe es una preferencia visual y se guarda aparte. */
const CLAVE_WF = 'agm_wireframe';
export const wireframeActivo = () => { try { return localStorage.getItem(CLAVE_WF) === '1'; } catch { return false; } };
function fijarWireframe(on) { try { on ? localStorage.setItem(CLAVE_WF, '1') : localStorage.removeItem(CLAVE_WF); } catch { /* sin almacenamiento */ } }

export const rolDePagina = () => document.body.dataset.rol || 'publico';
export const panelDeRol = (rol) => urlPagina(rol === 'productor' ? 'productor/panel.html' : 'consumidor/panel.html');
export const irA = (ruta) => { location.href = urlPagina(ruta); };

/* ---- Modo wireframe ---------------------------------------------------- */
export function aplicarWireframe(on = wireframeActivo()) {
  document.body.classList.toggle('modo-wireframe', !!on);
}
export function alternarWireframe(on) { fijarWireframe(on); aplicarWireframe(on); }

function leerParametroWireframe() {
  const v = new URLSearchParams(location.search).get('wf');
  if (v === '1') fijarWireframe(true);
  if (v === '0') fijarWireframe(false);
}

/* ---- Tema productor ---------------------------------------------------- */
export function aplicarTemaProductor(on) { document.body.classList.toggle('tema-productor', !!on); }

/* ---- Sesión y protección ----------------------------------------------- */
let redirigiendo = false;
export function exigirSesion(rol) {
  const s = obtenerSesion();
  if (!s) {
    const destino = location.href.slice(urlPagina('').length);
    redirigiendo = true;
    location.replace(`${urlPagina('login.html')}?next=${encodeURIComponent(destino)}`);
    return null;
  }
  if (rol !== 'publico' && s.rol !== rol) { redirigiendo = true; location.replace(panelDeRol(s.rol)); return null; }
  return s;
}
export async function salir() { await cerrarSesion(); irA('bienvenida.html'); }

/* ---- H7: el perfil del comprador está en el encabezado ----------------- */
function montarPerfil(sesion) {
  const encabezado = document.querySelector('.encabezado');
  if (!encabezado) return;
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'encabezado__btn encabezado__perfil';
  boton.setAttribute('aria-label', 'Mi perfil');
  boton.innerHTML = icono('usuario');
  boton.addEventListener('click', async () => {
    const cerrar = await modal({ titulo: 'Mi perfil', texto: `<p><strong>${esc(sesion.nombre)}</strong><br>${esc(sesion.ubicacion || '')}</p>`, confirmar: 'Cerrar sesión', cancelar: 'Volver' });
    if (cerrar) salir();
  });
  encabezado.append(boton);
}

/* ---- Contador del carrito ---------------------------------------------- */
export function actualizarContadorCarrito() {
  const n = contarCarrito();
  document.querySelectorAll('[data-contador-carrito]').forEach((el) => { el.textContent = n || ''; });
}

/* ---- Inicio de página -------------------------------------------------- */
export async function iniciarPagina() {
  leerParametroWireframe();
  aplicarWireframe();
  const rol = rolDePagina();
  let sesion = null;
  if (rol !== 'publico') {
    try { await cargarSesion(); } catch (e) {
      errorConReintento([document.getElementById('contenido')], e.message, () => location.reload());
      redirigiendo = true;
      return null;
    }
    sesion = exigirSesion(rol);
    if (!sesion) return null;
  }
  aplicarTemaProductor(rol === 'productor');
  if (rol === 'consumidor') montarPerfil(sesion);

  document.querySelectorAll('[data-nav]').forEach((hueco) => {
    if (rol === 'publico') return;
    hueco.outerHTML = navInferior(rol, hueco.dataset.navActivo, { contadorCarrito: contarCarrito() });
  });
  document.querySelectorAll('[data-atras]').forEach((b) => b.addEventListener('click', () => {
    if (history.length > 1 && document.referrer) history.back();
    else location.href = b.dataset.atras ? urlPagina(b.dataset.atras) : (sesion ? panelDeRol(sesion.rol) : urlPagina('bienvenida.html'));
  }));
  document.querySelectorAll('[data-saludo]').forEach((el) => { if (sesion) el.textContent = el.dataset.saludo.replace('{nombre}', sesion.corto); });
  document.querySelectorAll('[data-cerrar-sesion]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); salir(); }));

  window.addEventListener('agm:carrito', actualizarContadorCarrito);
  window.addEventListener('storage', () => { actualizarContadorCarrito(); aplicarWireframe(); });
  window.addEventListener('agm:wireframe', () => aplicarWireframe());
  return sesion;
}

export const sesion = await iniciarPagina();
/* Mientras se redirige, detiene la carga de la pantalla (los scripts que importan este módulo esperan aquí). */
if (redirigiendo) await new Promise(() => {});
