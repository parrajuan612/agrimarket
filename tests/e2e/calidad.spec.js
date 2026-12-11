/* Accesibilidad (axe, SDD §11.1) y sin desplazamiento horizontal a 360, 768 y 1440 px (SDD §15). */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ingresar, reiniciar } from './ayudas.js';

const GRUPOS = [
  ['públicas y de diseño', null, ['index', 'bienvenida', 'login', 'registro', 'diseno/guia-estilos', 'diseno/user-flow', 'diseno/journey-map', 'diseno/mapa-sitio', 'diseno/arquitectura'].map((r) => `${r}.html`)],
  ['del comprador', '3105551234', ['panel.html', 'viajes.html', 'viaje-detalle.html?id=1', 'carrito.html', 'checkout.html', 'confirmacion.html', 'ofertas.html', 'reservas.html'].map((r) => `consumidor/${r}`)],
  ['del productor', '3105550101', ['panel', 'nuevo-viaje', 'mis-viajes', 'liquidar', 'reportes'].map((r) => `productor/${r}.html`)],
];

test.beforeAll(({ request }) => reiniciar(request));

for (const [nombre, celular, rutas] of GRUPOS) {
  test(`axe y ancho: pantallas ${nombre}`, async ({ page }) => {
    test.setTimeout(180_000);
    const violaciones = [];
    const desbordes = [];
    if (celular) await ingresar(page, celular);
    for (const ruta of rutas) {
      for (const ancho of [360, 768, 1440]) {
        await page.setViewportSize({ width: ancho, height: 900 });
        await page.goto(`/${ruta}`, { waitUntil: 'networkidle' });
        const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (sobra > 0) desbordes.push(`${ruta} a ${ancho}px: +${sobra}px`);
        if (ancho === 768) continue;
        const { violations } = await new AxeBuilder({ page }).analyze();
        for (const v of violations.filter((x) => ['serious', 'critical'].includes(x.impact))) {
          violaciones.push(`${ruta} @${ancho} [${v.impact}] ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')} (${v.nodes.length})`);
        }
      }
    }
    expect.soft(desbordes, 'desplazamiento horizontal').toEqual([]);
    expect.soft(violaciones, 'violaciones serias o críticas').toEqual([]);
  });
}
