import '../ui.js';
import { misReservas, reservaActiva, cancelarReserva, obtenerViaje, obtenerProductor, minutosParaLlegar, obtenerSesion, cargarMisReservas, reservaCancelable } from '../estado.js';
import { resumenReserva, hrefConfirmacion } from '../vistas.js';
import { icono, esc, estadoVacio, toast, modal, urlPagina, cargarPantalla } from '../componentes.js';

const $ = (id) => document.getElementById(id);
const tabs = [$('tab-activas'), $('tab-historial')];
let vista = 'activas';
let cargado = false;

function seguimiento(r) {
  if (!reservaActiva(r)) return '';
  const v = obtenerViaje(r.viajeId), p = obtenerProductor(v?.productorId);
  if (!v) return '';
  if (v.estado === 'En ruta') return `<p class="aviso aviso--info" data-component="Seguimiento">${icono('camion')}<span>El camión de ${esc(p.corto)} está a <strong>${minutosParaLlegar(v)} min</strong></span></p>`;
  if (v.estado === 'Llegó') return `<p class="aviso aviso--exito" data-component="Seguimiento">${icono('check-circulo')}<span>El camión ya llegó. Tu pedido está listo para recoger.</span></p>`;
  return `<p class="aviso aviso--alerta" data-component="Seguimiento">${icono('preparacion')}<span>El camión de ${esc(p.corto)} aún se está cargando.</span></p>`;
}

function pintar() {
  if (!cargado) return;
  const todas = misReservas().sort((a, b) => new Date(b.creada) - new Date(a.creada));
  const lista = todas.filter((r) => (vista === 'activas') === reservaActiva(r));
  $('lista-reservas').innerHTML = lista.length
    ? `<div class="rejilla rejilla--auto">${lista.map((r) => resumenReserva(r, {
        seguimiento: seguimiento(r),
        acciones: `<a class="btn btn--secundario" href="${hrefConfirmacion(r.codigo)}">${icono('qr', { clase: 'icono--sm' })}Ver QR</a>${reservaCancelable(r) ? `<button type="button" class="btn btn--texto" data-cancelar="${r.codigo}">Cancelar reserva</button>` : ''}`,
      })).join('')}</div>`
    : (vista === 'activas'
      ? estadoVacio({ icono: 'lista', titulo: 'No tienes reservas activas', texto: 'Reserva kilos de un camión y aparecerán aquí.', accion: { texto: 'Ver camiones', href: urlPagina('consumidor/viajes.html') } })
      : estadoVacio({ icono: 'lista', titulo: 'Tu historial está vacío', texto: 'Aquí verás las reservas entregadas o canceladas.' }));
  $('lista-reservas').setAttribute('aria-labelledby', vista === 'activas' ? 'tab-activas' : 'tab-historial');
}

function elegir(tab, enfocar) {
  vista = tab.id === 'tab-activas' ? 'activas' : 'historial';
  tabs.forEach((t) => { t.setAttribute('aria-selected', t === tab); t.tabIndex = t === tab ? 0 : -1; });
  if (enfocar) tab.focus();
  pintar();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => elegir(t));
  t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); elegir(tabs[(i + 1) % 2], true); } });
});

$('lista-reservas').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-cancelar]'); if (!b) return;
  const codigo = b.dataset.cancelar;
  const ok = await modal({ titulo: '¿Cancelar esta reserva?', texto: `<p>Se cancela la reserva <strong>${esc(codigo)}</strong> y los kilos vuelven al camión para otros compradores.</p>`, confirmar: 'Sí, cancelar', cancelar: 'No, mantenerla', peligro: true });
  if (!ok) return;
  try {
    await cancelarReserva(codigo);
    toast('Reserva cancelada. Los kilos volvieron al camión.', 'info');
  } catch (err) { toast(err.message, 'error'); }
  await cargar();
});

/* Perfil */
const s = obtenerSesion();
if (s) {
  $('perfil-avatar').textContent = s.nombre.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();
  $('perfil-datos').textContent = [s.nombre, s.ubicacion].filter(Boolean).join(' · ');
}
function cargar() {
  return cargarPantalla([$('lista-reservas')], async () => { await cargarMisReservas(); cargado = true; pintar(); });
}
cargar();
