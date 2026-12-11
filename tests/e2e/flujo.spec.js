/* HU01 → HU02 → HU03 con productor y comprador en navegadores separados. */
import { test, expect } from '@playwright/test';
import { vigilar, ingresar, reiniciar } from './ayudas.js';

test.beforeEach(({ request }) => reiniciar(request));

test('publicar, reservar, separar, liquidar y cancelar', async ({ browser }) => {
  const errores = [];
  const abrir = async () => { const p = await (await browser.newContext()).newPage(); vigilar(p, errores); return p; };
  const productor = await abrir();
  const comprador = await abrir();

  // HU01 · el productor publica un viaje
  await ingresar(productor, '3105550101');
  await productor.goto('/productor/nuevo-viaje.html');
  await productor.locator('label.producto-selector', { hasText: 'Aguacate' }).click();
  await productor.click('#btn-siguiente');
  await productor.click('#btn-siguiente');
  await productor.fill('#origen', 'Choachí');
  await productor.click('#btn-siguiente');
  await expect(productor.getByText('¡Tu viaje fue publicado!')).toBeVisible();
  await productor.waitForURL(/mis-viajes/);

  // El comprador lo ve en el catálogo desde otro navegador y reserva 3 kg
  await ingresar(comprador, '3105551234');
  await comprador.goto('/consumidor/viajes.html');
  await comprador.getByRole('link', { name: /Choachí/ }).click();
  await comprador.fill('#st-aguacate', '3');
  await comprador.locator('#st-aguacate').blur();
  await comprador.click('[data-agregar="aguacate"]');
  await comprador.goto('/consumidor/checkout.html');
  await comprador.locator('input[value="norte"]').check();
  await comprador.locator('input[value="contra-entrega"]').check();
  await comprador.click('#confirmar');
  await expect(comprador.getByRole('heading', { name: '¡Reserva confirmada!' })).toBeVisible();
  const codigo = (await comprador.locator('.codigo-qr__codigo').innerText()).trim();
  expect(codigo).toMatch(/^AGM-\d{4}-\d{4}$/);
  await expect(comprador.locator('.codigo-qr img')).toHaveAttribute('src', /^data:image\/png/);
  await comprador.goto('/consumidor/reservas.html');
  await expect(comprador.getByRole('heading', { name: codigo })).toBeVisible();

  // El productor ve el pedido, lo separa y lo entrega
  await productor.reload();
  const pedido = productor.locator('.pedido', { hasText: codigo });
  await expect(pedido).toContainText('Laura Gómez');
  await pedido.locator('[data-separar]').check();
  await expect(pedido.locator('[data-separar]')).toBeDisabled();
  await pedido.locator('[data-entregar]').click();
  await expect(pedido).toContainText('Entregada');

  // HU03 · marca llegada en su camión en ruta y liquida
  const enRuta = productor.locator('.viaje-activo', { hasText: 'En ruta' });
  await enRuta.locator('[data-llegado]').click();
  await productor.getByRole('button', { name: 'Sí, ya llegué' }).click();
  await expect(productor.getByText('¿Te sobró carga?')).toBeVisible();
  await productor.goto('/productor/liquidar.html');
  await productor.locator('#imperfecto').check();
  await productor.click('#activar');
  await productor.getByRole('button', { name: 'Sí, activar' }).click();
  await expect(productor.getByRole('heading', { name: '¡Liquidación activada!' })).toBeVisible();

  await comprador.goto('/consumidor/ofertas.html');
  const grupo = comprador.locator('[data-component="GrupoOfertas"]', { hasText: 'Don José' });
  await expect(grupo).toContainText('-30%');
  await expect(grupo).toContainText('Imperfecto pero 100% fresco');

  // Cancelar una reserva activa devuelve los kilos
  await comprador.goto('/consumidor/reservas.html');
  await comprador.locator('[data-cancelar]').first().click();
  await comprador.getByRole('button', { name: 'Sí, cancelar' }).click();
  await expect(comprador.getByText('Reserva cancelada.')).toBeVisible();

  expect(errores).toEqual([]);
});

test('si otra persona compra antes, el servidor avisa cuántos kilos quedan', async ({ browser, request }) => {
  const comprador = await (await browser.newContext()).newPage();
  await ingresar(comprador, '3105551234');
  await comprador.goto('/consumidor/viaje-detalle.html?id=1');
  await comprador.fill('#st-papa', '70');
  await comprador.locator('#st-papa').blur();
  await comprador.click('[data-agregar="papa"]');
  await comprador.goto('/consumidor/checkout.html');
  await comprador.locator('input[value="norte"]').check();
  await comprador.locator('input[value="contra-entrega"]').check();

  // Mientras tanto, Camila reserva 60 kg
  await request.post('/api/auth/solicitar-codigo', { data: { destino: '3105550201' } });
  const { token } = await (await request.post('/api/auth/ingresar', { data: { destino: '3105550201', codigo: '1234' } })).json();
  const r = await request.post('/api/reservas', { headers: { Authorization: `Bearer ${token}` },
    data: { viaje_id: 1, items: [{ viaje_producto_id: 1, kg: 60 }], metodo_pago: 'contra_entrega', entrega: { tipo: 'punto', punto: 'norte' } } });
  expect(r.status()).toBe(201);

  await comprador.click('#confirmar');
  await expect(comprador.getByText('Solo quedan 10 kg de papa')).toBeVisible();
});

test('registro con código e ingreso por correo', async ({ browser }) => {
  const page = await (await browser.newContext()).newPage();
  await page.goto('/registro.html?rol=consumidor');
  await page.click('#btn-siguiente');
  await page.fill('#nombre', 'Ana Prueba');
  await page.fill('#celular', '3009998877');
  await page.fill('#ubicacion', 'Suba, Bogotá');
  await page.click('#btn-siguiente');
  await page.fill('#codigo', '1234');
  await page.locator('#terminos').check();
  await page.click('#btn-siguiente');
  await page.waitForURL(/consumidor\/panel/);
  await expect(page.getByRole('heading', { name: 'Hola, Ana' })).toBeVisible();

  const otra = await (await browser.newContext()).newPage();
  await otra.goto('/login.html');
  await otra.click('#tab-correo');
  await otra.fill('#correo', 'laura@agrimarket.co');
  await otra.click('#form-correo [type=submit]');
  for (const [i, n] of [...'1234'].entries()) await otra.fill(`#otp-${i + 1}`, n);
  await otra.click('#form-otp [type=submit]');
  await otra.waitForURL(/consumidor\/panel/);
});
