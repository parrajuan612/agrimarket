import '../ui.js';
import { alternarWireframe } from '../ui.js';
import { icono, esc, toast, modal } from '../componentes.js';
import { GRUPOS, PANTALLAS } from '../pantallas-registro.js';
import { reiniciar, iniciarSesion, obtenerSesion, wireframeActivo } from '../estado.js';

document.getElementById('grupos').innerHTML = GRUPOS.map((g) => {
  const lista = PANTALLAS.filter((p) => p.grupo === g.id && p.id !== 'P00');
  return `
  <section aria-labelledby="g-${g.id}" data-component="GrupoPantallas">
    <h2 id="g-${g.id}" class="fila">${icono(g.icono)}${esc(g.titulo)}</h2>
    <ul class="rejilla rejilla--auto">${lista.map((p) => `
      <li><a class="tarjeta hub-pantalla" href="${p.href}" data-component="TarjetaPantalla">
        <span class="hub-pantalla__id">${p.id}</span>
        <span class="hub-pantalla__cuerpo"><strong>${esc(p.titulo)}</strong><span class="texto-suave">${esc(p.desc)}</span>${p.req ? `<span class="chip">${esc(p.req)}</span>` : ''}</span>
        ${icono('derecha')}</a></li>`).join('')}</ul></section>`;
}).join('');

/* Interruptor de wireframe */
const wf = document.getElementById('wf-interruptor');
wf.checked = wireframeActivo();
wf.addEventListener('change', () => alternarWireframe(wf.checked));

/* Sesión de prueba */
const pintarSesion = () => {
  const s = obtenerSesion();
  document.getElementById('sesion-actual').innerHTML = s
    ? `${icono('check-circulo', { clase: 'icono--sm' })} Sesión: <strong>${esc(s.nombre)}</strong> (${s.rol})`
    : `${icono('info', { clase: 'icono--sm' })} Sin sesión iniciada`;
};
pintarSesion();
document.querySelectorAll('[data-entrar]').forEach((b) => b.addEventListener('click', () => {
  const u = iniciarSesion(b.dataset.entrar);
  pintarSesion();
  toast(`Entraste como ${u.nombre}`, 'info');
}));

/* Reiniciar datos de prueba */
document.getElementById('btn-reiniciar').addEventListener('click', async () => {
  const ok = await modal({ titulo: '¿Reiniciar datos de prueba?', texto: '<p>Se borran la sesión, el carrito, las reservas y los viajes creados. Vuelven los datos de ejemplo.</p>', confirmar: 'Sí, reiniciar', peligro: true });
  if (!ok) return;
  reiniciar();
  pintarSesion();
  toast('Datos de prueba restaurados', 'exito');
});
