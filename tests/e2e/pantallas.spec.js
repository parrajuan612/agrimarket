/* Las 22 pantallas cargan con datos reales, sin errores de consola ni respuestas fallidas. */
import { test, expect } from '@playwright/test';
import { vigilar, ingresar, reiniciar } from './ayudas.js';

const GRUPOS = [
  [null, ['index.html', 'bienvenida.html', 'login.html', 'registro.html', 'diseno/guia-estilos.html', 'diseno/user-flow.html', 'diseno/journey-map.html', 'diseno/mapa-sitio.html', 'diseno/arquitectura.html']],
  ['3105551234', ['panel', 'viajes', 'viaje-detalle.html?id=1', 'carrito', 'checkout', 'confirmacion', 'ofertas', 'reservas'].map((r) => `consumidor/${r.includes('.') ? r : `${r}.html`}`)],
  ['3105550101', ['panel', 'nuevo-viaje', 'mis-viajes', 'liquidar', 'reportes'].map((r) => `productor/${r}.html`)],
];

test.beforeAll(({ request }) => reiniciar(request));

for (const [celular, rutas] of GRUPOS) {
  test(`pantallas ${celular === null ? 'públicas y de diseño' : celular.endsWith('1234') ? 'del comprador' : 'del productor'}`, async ({ page }) => {
    const errores = [];
    if (celular) await ingresar(page, celular);
    vigilar(page, errores);
    for (const ruta of rutas) {
      await page.goto(`/${ruta}`, { waitUntil: 'networkidle' });
      await expect(page.locator('[data-component="Esqueleto"], [data-component="ErrorCarga"]'), ruta).toHaveCount(ruta.includes('guia-estilos') ? 2 : 0); // la guía los muestra como ejemplo
      expect(page.url(), ruta).toContain(ruta.split('?')[0]);
    }
    expect(errores).toEqual([]);
  });
}

test('sin sesión o con otro rol no se entra a las páginas protegidas', async ({ page }) => {
  await page.goto('/productor/panel.html');
  await page.waitForURL(/login/);
  await ingresar(page, '3105551234');
  await page.goto('/productor/panel.html');
  await page.waitForURL(/consumidor\/panel/);
});
