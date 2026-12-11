import { alternarWireframe, wireframeActivo } from '../ui.js';
import { icono, esc, toast, modal } from '../componentes.js';
import { GRUPOS, PANTALLAS } from '../pantallas-registro.js';
import { api } from '../api.js';
import { obtenerSesion, cargarSesion, ingresarDemo } from '../sesion.js';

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
cargarSesion().then(pintarSesion).catch(pintarSesion);
document.querySelectorAll('[data-entrar]').forEach((b) => b.addEventListener('click', async () => {
  try {
    const u = await ingresarDemo(b.dataset.entrar);
    pintarSesion();
    toast(`Entraste como ${u.nombre}`, 'info');
  } catch (e) { toast(e.message, 'error'); }
}));

/* Reiniciar datos de prueba: solo si el servidor está en modo demo */
const reiniciar = document.getElementById('btn-reiniciar');
api.get('/salud').then(({ demo }) => reiniciar.classList.toggle('oculto', !demo)).catch(() => {});
reiniciar.addEventListener('click', async () => {
  const ok = await modal({ titulo: '¿Reiniciar datos de prueba?', texto: '<p>Se borran las cuentas nuevas, las reservas y los viajes creados, <strong>para todas las personas</strong>. Vuelven los datos de ejemplo.</p>', confirmar: 'Sí, reiniciar', peligro: true });
  if (!ok) return;
  try {
    await api.post('/demo/reiniciar');
    toast('Datos de prueba restaurados', 'exito');
    await cargarSesion();
    pintarSesion();
  } catch (e) { toast(e.message, 'error'); }
});
