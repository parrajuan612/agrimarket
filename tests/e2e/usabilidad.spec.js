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
