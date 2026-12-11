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
import { obtenerSesion, cerrarSesion, contarCarrito, fijarWireframe, wireframeActivo } from './estado.js';
import { navInferior, urlPagina } from './componentes.js';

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
export function salir() { cerrarSesion(); irA('bienvenida.html'); }

/* ---- Contador del carrito ---------------------------------------------- */
export function actualizarContadorCarrito() {
  const n = contarCarrito();
  document.querySelectorAll('[data-contador-carrito]').forEach((el) => { el.textContent = n || ''; });
}

/* ---- Inicio de página -------------------------------------------------- */
export function iniciarPagina() {
  leerParametroWireframe();
  aplicarWireframe();
  const rol = rolDePagina();
  let sesion = null;
  if (rol !== 'publico') {
    sesion = exigirSesion(rol);
    if (!sesion) return null;
  }
  aplicarTemaProductor(rol === 'productor');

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

export const sesion = iniciarPagina();
/* Mientras se redirige, detiene la carga de la pantalla (los scripts que importan este módulo esperan aquí). */
if (redirigiendo) await new Promise(() => {});
