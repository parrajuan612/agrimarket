import { expect } from '@playwright/test';

/** Anota errores de consola, de script y respuestas fallidas de una página. */
export function vigilar(page, errores) {
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errores.push(`${page.url()} · ${m.text()}`); });
  page.on('pageerror', (e) => errores.push(`${page.url()} · ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) errores.push(`${r.status()} ${r.url()}`); });
}

export async function ingresar(page, celular) {
  await page.goto('/login.html');
  await page.fill('#celular', celular);
  await page.click('#form-celular [type=submit]');
  await expect(page.locator('#form-otp')).toBeVisible();
  for (const [i, n] of [...'1234'].entries()) await page.fill(`#otp-${i + 1}`, n);
  await page.click('#form-otp [type=submit]');
  await page.waitForURL(/(productor|consumidor)\/panel/);
}

export const reiniciar = (request) => request.post('/api/demo/reiniciar');
