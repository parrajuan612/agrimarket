/* Capturas de la versión 2 en capturas/v2/, con los mismos nombres que las v1.
   Todas: npm run capturas · Algunas: SOLO=R04,C07 npm run capturas */
import { test, expect } from '@playwright/test';
import { reiniciar } from './ayudas.js';

const LAURA = '3105551234';
const JOSE = '3105550101';
const CARRITO = [{ viajeId: '1', productoId: 'papa', kg: 3 }, { viajeId: '2', productoId: 'mora', kg: 2 }];
const pedirCodigo = async (p) => { await p.fill('#celular', JOSE); await p.click('#form-celular [type=submit]'); await expect(p.locator('#form-otp')).toBeVisible(); };
const pasoPrecio = async (p) => { await p.locator('label.producto-selector').first().click(); await p.click('#btn-siguiente'); };

const PANTALLAS = [
  ['P00', 'index.html'], ['P01', 'bienvenida.html'], ['P02', 'login.html'], ['P03', 'registro.html'],
  ['C01', 'consumidor/panel.html'], ['C02', 'consumidor/viajes.html'], ['C03', 'consumidor/viaje-detalle.html?id=1'],
  ['C04', 'consumidor/carrito.html'], ['C05', 'consumidor/checkout.html'], ['C06', 'consumidor/confirmacion.html?codigos=AGM-2026-0001'],
  ['C07', 'consumidor/ofertas.html'], ['C08', 'consumidor/reservas.html'],
  ['R01', 'productor/panel.html'], ['R02', 'productor/nuevo-viaje.html'], ['R03', 'productor/mis-viajes.html'],
  ['R04', 'productor/liquidar.html'], ['R05', 'productor/reportes.html'],
  ['D01', 'diseno/guia-estilos.html'], ['D02', 'diseno/user-flow.html'], ['D03', 'diseno/journey-map.html'], ['D04', 'diseno/mapa-sitio.html'], ['D05', 'diseno/arquitectura.html'],
  ['P02-codigo', 'login.html', pedirCodigo],
  ['R02-precio', 'productor/nuevo-viaje.html', pasoPrecio],
];
const solo = process.env.SOLO?.split(',');

test.beforeAll(({ request }) => reiniciar(request));

for (const [id, ruta, accion] of PANTALLAS.filter(([i]) => !solo || solo.includes(i))) {
  test(`captura ${id}`, async ({ browser, request }) => {
    const celular = id[0] === 'C' ? LAURA : id[0] === 'R' ? JOSE : null;
    let token = null;
    if (celular) {
      await request.post('/api/auth/solicitar-codigo', { data: { destino: celular } });
      token = (await (await request.post('/api/auth/ingresar', { data: { destino: celular, codigo: '1234' } })).json()).token;
    }
    for (const [ancho, alto] of [[390, 844], [1440, 900]]) {
      const contexto = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-CO', timezoneId: 'America/Bogota' });
      await contexto.addInitScript(([t, c]) => {
        if (t) { localStorage.setItem('agm_token', t); localStorage.setItem('agm_carrito', JSON.stringify(c)); }
      }, [token, CARRITO]);
      const page = await contexto.newPage();
      await page.goto(`/${ruta}`, { waitUntil: 'networkidle' });
      if (accion) await accion(page);
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready);
      // La ventana crece hasta el alto del contenido para que la barra fija quede al final.
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width: ancho, height: Math.max(alto, total) });
      await page.screenshot({ path: `capturas/v2/${id}-${ancho}.png` });
      await contexto.close();
    }
  });
}
