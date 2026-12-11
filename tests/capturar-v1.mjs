// Abre las 21 pantallas del prototipo v1, falla si hay errores o 404 y guarda capturas en capturas/v1/.
// Uso: python3 -m http.server 4173 --directory public   y luego   node tests/capturar-v1.mjs
import { chromium } from 'playwright';
import { USUARIOS_DEMO } from '../public/js/datos.js';

const BASE = process.env.BASE_URL ?? 'http://localhost:4173';
const SALIDA = process.env.OUT_DIR ?? 'capturas/v1';
const CARRITO = [{ viajeId: 'v1', productoId: 'papa', kg: 3 }, { viajeId: 'v2', productoId: 'mora', kg: 2 }];
const siguiente = (p) => p.click('#btn-siguiente');

const PANTALLAS = [
  ['P00', 'index.html'], ['P01', 'bienvenida.html'], ['P02', 'login.html'], ['P03', 'registro.html'],
  ['C01', 'consumidor/panel.html'], ['C02', 'consumidor/viajes.html'], ['C03', 'consumidor/viaje-detalle.html?id=v1'],
  ['C04', 'consumidor/carrito.html'], ['C05', 'consumidor/checkout.html'], ['C06', 'consumidor/confirmacion.html?codigos=AGM-2026-0001'],
  ['C07', 'consumidor/ofertas.html'], ['C08', 'consumidor/reservas.html'],
  ['R01', 'productor/panel.html'], ['R02', 'productor/nuevo-viaje.html'], ['R03', 'productor/mis-viajes.html'],
  ['R04', 'productor/liquidar.html'], ['R05', 'productor/reportes.html'],
  ['D01', 'diseno/guia-estilos.html'], ['D02', 'diseno/user-flow.html'], ['D03', 'diseno/journey-map.html'], ['D04', 'diseno/mapa-sitio.html'],
  // Estados internos que sirven de "antes" para H4 y H5
  ['P02-codigo', 'login.html', async (p) => { await p.fill('#celular', USUARIOS_DEMO.jose.telefono); await p.click('#form-celular [type=submit]'); }],
  ['R02-precio', 'productor/nuevo-viaje.html', async (p) => { await p.locator('#contenido-paso label').first().click(); await siguiente(p); }],
];

const browser = await chromium.launch({ channel: 'chrome' });
const problemas = [];
for (const [ancho, alto] of [[390, 844], [1440, 900]]) {
  for (const [id, ruta, accion] of PANTALLAS) {
    const usuario = id[0] === 'C' ? USUARIOS_DEMO.laura : id[0] === 'R' ? USUARIOS_DEMO.jose : null;
    const contexto = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-CO', timezoneId: 'America/Bogota' });
    await contexto.addInitScript(([u, c]) => {
      if (u) localStorage.setItem('agm_sesion', JSON.stringify(u));
      localStorage.setItem('agm_carrito', JSON.stringify(c));
    }, [usuario, CARRITO]);
    const page = await contexto.newPage();
    const anotar = (m) => problemas.push(`${id} ${ancho}px: ${m}`);
    page.on('console', (m) => m.type() === 'error' && anotar(m.text()));
    page.on('pageerror', (e) => anotar(e.message));
    page.on('response', (r) => r.status() >= 400 && anotar(`${r.status()} ${r.url()}`));
    await page.goto(`${BASE}/${ruta}`, { waitUntil: 'networkidle' });
    if (accion) await accion(page);
    await page.evaluate(() => document.fonts.ready);
    const final = new URL(page.url()).pathname;
    if (usuario && final.includes('login')) anotar('redirigió a login');
    // La ventana crece hasta el alto del contenido para que la barra fija quede al final y no a media página.
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width: ancho, height: Math.max(alto, total) });
    await page.screenshot({ path: `${SALIDA}/${id}-${ancho}.png` });
    await contexto.close();
  }
}
await browser.close();
console.log(problemas.length ? problemas.join('\n') : `OK: ${PANTALLAS.length} vistas x 2 anchos sin errores ni 404`);
process.exitCode = problemas.length ? 1 : 0;
