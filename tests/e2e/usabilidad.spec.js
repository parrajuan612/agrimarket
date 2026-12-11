/* Mejoras de usabilidad H1–H8 (SDD §7). */
import { test, expect } from '@playwright/test';
import { ingresar, reiniciar } from './ayudas.js';

const LAURA = '3105551234';
const JOSE = '3105550101';

test.beforeEach(({ request }) => reiniciar(request));

test('H3 · en Liquidar se marca la llegada sin salir de la pantalla', async ({ page }) => {
  await ingresar(page, JOSE);
  await page.goto('/productor/liquidar.html');
  await page.getByRole('button', { name: 'Ya llegué: marcar llegada' }).click();
  await page.getByRole('button', { name: 'Sí, ya llegué' }).click();
  await expect(page.getByRole('button', { name: 'Activar liquidación' })).toBeVisible();
  expect(page.url()).toContain('liquidar');
});

test('H4 · código por SMS con número oculto, aviso de demo y reenvío a los 30 s', async ({ page }) => {
  await page.clock.install();
  await page.goto('/login.html');
  await page.fill('#celular', JOSE);
  await page.click('#form-celular [type=submit]');
  await expect(page.getByText('Te enviamos un código por SMS al 310 *** 0101')).toBeVisible();
  await expect(page.getByText('Modo demo: tu código es 1234')).toBeVisible();
  const reenviar = page.locator('#reenviar');
  await expect(reenviar).toBeDisabled();
  await page.clock.runFor(31_000);
  await expect(reenviar).toBeEnabled();
  await reenviar.click();
  await expect(page.getByText('Te enviamos un código nuevo')).toBeVisible();
  await expect(reenviar).toBeDisabled();
});

test('H1 · los paneles muestran el logo y no la flecha de volver', async ({ browser }) => {
  for (const [celular, ruta] of [[LAURA, 'consumidor'], [JOSE, 'productor']]) {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await ingresar(page, celular);
    await page.goto(`/${ruta}/panel.html`);
    await expect(page.locator('.encabezado__logo')).toBeVisible();
    await expect(page.locator('.encabezado [data-atras]')).toHaveCount(0);
  }
});

test('H2 · "Mis ventas" se llama igual en el botón, la pestaña y el título', async ({ page }) => {
  await ingresar(page, JOSE);
  await expect(page.locator('.acciones-productor').getByRole('link', { name: 'Mis ventas' })).toBeVisible();
  await page.locator('.nav-inferior').getByRole('link', { name: 'Mis ventas' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mis ventas' })).toBeVisible();
  await expect(page).toHaveTitle(/Mis ventas/);
});

test('H5 · el precio viene prellenado, se puede cambiar y lo dice la ayuda', async ({ page }) => {
  await ingresar(page, JOSE);
  await page.goto('/productor/nuevo-viaje.html');
  await page.locator('label.producto-selector', { hasText: 'Papa' }).click();
  await page.click('#btn-siguiente');
  await expect(page.locator('#pr-papa')).toHaveValue('2.800');
  await expect(page.getByText('Precio sugerido, puedes cambiarlo')).toBeVisible();
  await page.fill('#pr-papa', '3100');
  await expect(page.locator('#pr-papa')).toHaveValue('3.100');
});

test('H6 · el carrito explica que hay una reserva por camión', async ({ page }) => {
  await ingresar(page, LAURA);
  await page.goto('/consumidor/viaje-detalle.html?id=1');
  await page.fill('#st-papa', '2');
  await page.locator('#st-papa').blur();
  await page.click('[data-agregar="papa"]');
  await page.goto('/consumidor/carrito.html');
  await expect(page.getByText('Harás una reserva por cada camión; pagas a cada productor al recibir')).toBeVisible();
});

test('H7 · "Mis reservas" en la navegación y el perfil en el encabezado', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await ingresar(page, LAURA);
  const nav = page.locator('.nav-inferior');
  await expect(nav.getByRole('link', { name: 'Perfil' })).toHaveCount(0);
  // Todas las etiquetas de la barra miden lo mismo de alto: ninguna se parte en dos líneas.
  const altos = await nav.locator('.nav-inferior__enlace > span:not(.nav-inferior__contador)').evaluateAll((e) => e.map((x) => x.getBoundingClientRect().height));
  expect(new Set(altos).size).toBe(1);
  await nav.getByRole('link', { name: 'Mis reservas' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mis reservas' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.getByRole('button', { name: 'Mi perfil' }).click();
  await expect(page.getByRole('dialog')).toContainText('Laura Gómez');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.waitForURL(/bienvenida/);
});

test('H8 · en Ofertas el botón dice "Reservar"', async ({ page }) => {
  await ingresar(page, LAURA);
  await page.goto('/consumidor/ofertas.html');
  await expect(page.locator('#ofertas').getByRole('link', { name: 'Reservar', exact: true }).first()).toBeVisible();
  await expect(page.getByText('Reservar en este camión')).toHaveCount(0);
});
