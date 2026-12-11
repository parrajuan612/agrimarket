import { describe, test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { crearApp } from '../server/app.js';
import { abrirBase } from '../server/db.js';
import { sembrar } from '../server/seed.js';

const JOSE = '3105550101';
const MARINA = '3105550102';
const LAURA = '3105551234';
const CAMILA = '3105550201';

let db;
let app;
beforeEach(() => {
  db = abrirBase(':memory:');
  sembrar(db);
  app = crearApp(db);
});

/** Pide el código, ingresa y devuelve la cabecera de autorización. */
async function ingresar(destino) {
  await request(app).post('/api/auth/solicitar-codigo').send({ destino }).expect(200);
  const r = await request(app).post('/api/auth/ingresar').send({ destino, codigo: '1234' }).expect(200);
  return { Authorization: `Bearer ${r.body.token}` };
}

describe('RF01 · autenticación', () => {
  test('ingresa con el código correcto y consulta su usuario', async () => {
    const auth = await ingresar(LAURA);
    const r = await request(app).get('/api/auth/yo').set(auth).expect(200);
    assert.equal(r.body.usuario.nombre, 'Laura Gómez');
    assert.equal(r.body.usuario.rol, 'consumidor');
  });

  test('ingresa con correo', async () => {
    await ingresar('laura@agrimarket.co');
  });

  test('rechaza un código incorrecto y bloquea tras 5 intentos', async () => {
    await request(app).post('/api/auth/solicitar-codigo').send({ destino: LAURA }).expect(200);
    for (let i = 0; i < 5; i += 1) {
      await request(app).post('/api/auth/ingresar').send({ destino: LAURA, codigo: '0000' }).expect(401);
    }
    const r = await request(app).post('/api/auth/ingresar').send({ destino: LAURA, codigo: '1234' }).expect(401);
    assert.match(r.body.error, /Demasiados intentos/);
  });

  test('registra un productor y rechaza un celular repetido', async () => {
    const datos = { rol: 'productor', nombre: 'Pedro Díaz', celular: '3001234567', municipio: 'Choachí', codigo: '1234' };
    await request(app).post('/api/auth/solicitar-codigo').send({ destino: datos.celular }).expect(200);
    const r = await request(app).post('/api/auth/registro').send(datos).expect(201);
    assert.equal(r.body.usuario.rol, 'productor');
    assert.ok(r.body.token);
    await request(app).post('/api/auth/registro').send(datos).expect(409);
  });

  test('valida las entradas e indica el campo', async () => {
    const r = await request(app).post('/api/auth/registro')
      .send({ rol: 'consumidor', nombre: 'Ana', celular: '12', codigo: '1234' }).expect(400);
    assert.equal(r.body.campo, 'celular');
  });

  test('salir invalida la sesión', async () => {
    const auth = await ingresar(LAURA);
    await request(app).post('/api/auth/salir').set(auth).expect(204);
    await request(app).get('/api/auth/yo').set(auth).expect(401);
  });
});

const manana = () => new Date(Date.now() + 86_400_000).toISOString();
const viajeNuevo = (cambios = {}) => ({
  origen: 'Fusagasugá', punto_entrega: 'norte', fecha_llegada: manana(),
  productos: [{ producto: 'papa', kg: 100, precio_kg: 2800 }], ...cambios,
});
const idViaje = (estado) => db.prepare('SELECT id FROM viajes WHERE estado = ?').get(estado).id;

describe('HU01 · viajes', () => {
  test('el productor publica un viaje y aparece en el catálogo público', async () => {
    const auth = await ingresar(JOSE);
    const r = await request(app).post('/api/viajes').set(auth).send(viajeNuevo()).expect(201);
    assert.equal(r.body.viaje.estado, 'en_preparacion');
    const catalogo = await request(app).get('/api/viajes').expect(200);
    assert.ok(catalogo.body.viajes.some((v) => v.id === r.body.viaje.id));
  });

  test('un consumidor no puede crear viajes (403) y sin sesión es 401', async () => {
    const auth = await ingresar(LAURA);
    await request(app).post('/api/viajes').set(auth).send(viajeNuevo()).expect(403);
    await request(app).post('/api/viajes').send(viajeNuevo()).expect(401);
  });

  test('rechaza datos inválidos (400) señalando el campo', async () => {
    const auth = await ingresar(JOSE);
    const casos = [
      [{ origen: '' }, 'origen'],
      [{ productos: [] }, 'productos'],
      [{ productos: [{ producto: 'papa', kg: 0, precio_kg: 2800 }] }, 'productos.0.kg'],
      [{ productos: [{ producto: 'papa', kg: 10, precio_kg: 0 }] }, 'productos.0.precio_kg'],
      [{ productos: [{ producto: 'oro', kg: 10, precio_kg: 10 }] }, 'productos.0.producto'],
      [{ fecha_llegada: '2020-01-01T10:00:00Z' }, 'fecha_llegada'],
    ];
    for (const [cambios, campo] of casos) {
      const r = await request(app).post('/api/viajes').set(auth).send(viajeNuevo(cambios)).expect(400);
      assert.equal(r.body.campo, campo);
    }
  });

  test('el catálogo filtra y no expone datos de contacto', async () => {
    const r = await request(app).get('/api/viajes?q=papa&estado=en_ruta').expect(200);
    assert.equal(r.body.viajes.length, 1);
    assert.equal(r.body.viajes[0].kg_vendido, 320);
    assert.equal(r.body.viajes[0].productor.celular, undefined);
    await request(app).get('/api/viajes/999').expect(404);
  });

  test('el estado solo avanza en orden y solo lo cambia el dueño', async () => {
    const id = idViaje('en_ruta');
    const otro = await ingresar(MARINA);
    await request(app).patch(`/api/viajes/${id}/estado`).set(otro).send({ estado: 'llego' }).expect(403);
    const auth = await ingresar(JOSE);
    await request(app).patch(`/api/viajes/${id}/estado`).set(auth).send({ estado: 'cerrado' }).expect(409);
    await request(app).patch(`/api/viajes/${id}/estado`).set(auth).send({ estado: 'llego' }).expect(200);
  });
});

const producto = (estado, nombre) => db.prepare(`SELECT p.* FROM viaje_productos p JOIN viajes v ON v.id = p.viaje_id
  WHERE v.estado = ? AND p.producto = ?`).get(estado, nombre);
const pedido = (p, kg, cambios = {}) => ({
  viaje_id: p.viaje_id, items: [{ viaje_producto_id: p.id, kg }],
  metodo_pago: 'contra_entrega', entrega: { tipo: 'punto', punto: 'norte' }, ...cambios,
});
const disponible = (id) => db.prepare('SELECT kg_disponible AS kg FROM viaje_productos WHERE id = ?').get(id).kg;

describe('HU02 · reservas', () => {
  test('reserva dentro del stock: código, QR, total y baja el inventario', async () => {
    const auth = await ingresar(LAURA);
    const papa = producto('en_ruta', 'papa');
    const r = await request(app).post('/api/reservas').set(auth).send(pedido(papa, 3)).expect(201);
    assert.equal(r.body.reserva.codigo, `AGM-${new Date().getFullYear()}-0007`);
    assert.equal(r.body.reserva.total, 8400);
    assert.match(r.body.reserva.qr, /^data:image\/png;base64,/);
    assert.equal(disponible(papa.id), 67);
  });

  test('el domicilio suma su costo, calculado en el servidor', async () => {
    const auth = await ingresar(LAURA);
    const r = await request(app).post('/api/reservas').set(auth)
      .send(pedido(producto('en_ruta', 'papa'), 1.5, { entrega: { tipo: 'domicilio' }, total: 1 })).expect(201);
    assert.equal(r.body.reserva.entrega.costo, 6000);
    assert.equal(r.body.reserva.total, 10200);
  });

  test('más del stock: 409 con mensaje y no descuenta nada (ni de los otros productos)', async () => {
    const auth = await ingresar(LAURA);
    const papa = producto('en_ruta', 'papa');
    const tomate = producto('en_ruta', 'tomate');
    const antes = db.prepare('SELECT COUNT(*) AS n FROM reservas').get().n;
    const r = await request(app).post('/api/reservas').set(auth).send({
      ...pedido(tomate, 5), items: [{ viaje_producto_id: tomate.id, kg: 5 }, { viaje_producto_id: papa.id, kg: 71 }],
    }).expect(409);
    assert.equal(r.body.error, 'Solo quedan 70 kg de papa');
    assert.equal(r.body.disponible, 70);
    assert.equal(disponible(papa.id), 70);
    assert.equal(disponible(tomate.id), 45);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM reservas').get().n, antes);
  });

  test('dos reservas simultáneas por el último kg: solo una pasa', async () => {
    const papa = producto('en_ruta', 'papa');
    db.prepare('UPDATE viaje_productos SET kg_disponible = 1 WHERE id = ?').run(papa.id);
    const sesiones = [await ingresar(LAURA), await ingresar(CAMILA)];
    const servidor = app.listen(0);
    try {
      const respuestas = await Promise.all(sesiones.map((auth) => request(servidor).post('/api/reservas').set(auth).send(pedido(papa, 1))));
      assert.deepEqual(respuestas.map((r) => r.status).sort(), [201, 409]);
      assert.equal(disponible(papa.id), 0);
    } finally {
      servidor.close();
    }
  });

  test('rechaza cantidades inválidas y productos de otro camión', async () => {
    const auth = await ingresar(LAURA);
    const papa = producto('en_ruta', 'papa');
    for (const kg of [0, -1, 0.3, '2']) await request(app).post('/api/reservas').set(auth).send(pedido(papa, kg)).expect(400);
    const mora = producto('llego', 'mora');
    await request(app).post('/api/reservas').set(auth).send(pedido(papa, 1, { items: [{ viaje_producto_id: mora.id, kg: 1 }] })).expect(400);
    const productor = await ingresar(JOSE);
    await request(app).post('/api/reservas').set(productor).send(pedido(papa, 1)).expect(403);
  });

  test('cancelar devuelve los kg, solo una vez y solo el dueño', async () => {
    const auth = await ingresar(LAURA);
    const papa = producto('en_ruta', 'papa');
    const { body } = await request(app).post('/api/reservas').set(auth).send(pedido(papa, 3)).expect(201);
    const url = `/api/reservas/${body.reserva.id}/cancelar`;
    await request(app).patch(url).set(await ingresar(CAMILA)).expect(403);
    await request(app).patch(url).set(auth).expect(200);
    assert.equal(disponible(papa.id), 70);
    await request(app).patch(url).set(auth).expect(409);
    assert.equal(disponible(papa.id), 70);
  });

  test('mis reservas trae solo las propias, con QR', async () => {
    const r = await request(app).get('/api/reservas/mias').set(await ingresar(LAURA)).expect(200);
    assert.equal(r.body.reservas.length, 4);
    assert.ok(r.body.reservas.every((x) => x.qr && x.viaje.productor.celular));
  });

  test('el productor ve el pedido y lo marca separado y entregado', async () => {
    const compra = await request(app).post('/api/reservas').set(await ingresar(LAURA))
      .send(pedido(producto('en_ruta', 'papa'), 3)).expect(201);
    const url = `/api/productor/reservas/${compra.body.reserva.id}/estado`;
    const auth = await ingresar(JOSE);
    const r = await request(app).get('/api/productor/viajes').set(auth).expect(200);
    assert.ok(r.body.viajes[0].pedidos.some((p) => p.id === compra.body.reserva.id && p.cliente === 'Laura Gómez'));
    await request(app).patch(url).set(await ingresar(MARINA)).send({ estado: 'separada' }).expect(403);
    await request(app).patch(url).set(auth).send({ estado: 'separada' }).expect(200);
    await request(app).patch(url).set(auth).send({ estado: 'entregada' }).expect(200);
    await request(app).patch(url).set(auth).send({ estado: 'separada' }).expect(409);
  });
});

describe('HU03 · liquidación y ofertas', () => {
  const liquidacion = (p, cambios = {}) => ({ items: [{ viaje_producto_id: p.id, descuento_pct: 30, imperfecto: true, ...cambios }] });

  test('antes de llegar es 409; al llegar aplica el descuento y aparece en ofertas', async () => {
    const auth = await ingresar(JOSE);
    const papa = producto('en_ruta', 'papa');
    const url = `/api/viajes/${papa.viaje_id}`;
    await request(app).post(`${url}/liquidar`).set(auth).send(liquidacion(papa)).expect(409);
    await request(app).patch(`${url}/estado`).set(auth).send({ estado: 'llego' }).expect(200);
    await request(app).post(`${url}/liquidar`).set(auth).send(liquidacion(papa)).expect(200);

    const { body } = await request(app).get('/api/ofertas').expect(200);
    const oferta = body.ofertas.find((o) => o.id === papa.id);
    assert.equal(oferta.precio_kg, 2800);
    assert.equal(oferta.precio_final, 1960);
    assert.equal(oferta.imperfecto, true);

    const compra = await request(app).post('/api/reservas').set(await ingresar(LAURA))
      .send(pedido({ ...papa }, 2)).expect(201);
    assert.equal(compra.body.reserva.total, 3920);
  });

  test('solo el dueño liquida, con porcentajes permitidos y productos del camión', async () => {
    const mora = producto('llego', 'mora');
    const url = `/api/viajes/${mora.viaje_id}/liquidar`;
    await request(app).post(url).set(await ingresar(JOSE)).send(liquidacion(mora)).expect(403);
    const auth = await ingresar(MARINA);
    await request(app).post(url).set(auth).send(liquidacion(mora, { descuento_pct: 25 })).expect(400);
    await request(app).post(url).set(auth).send(liquidacion(producto('en_ruta', 'papa'))).expect(400);
  });

  test('reiniciar datos solo existe en modo demostración', async () => {
    await request(crearApp(db, { demo: false })).post('/api/demo/reiniciar').expect(404);
    await request(crearApp(db, { demo: true })).post('/api/demo/reiniciar').expect(204);
  });

  test('un JSON roto responde 400 en español', async () => {
    const r = await request(app).post('/api/auth/ingresar').set('Content-Type', 'application/json').send('{').expect(400);
    assert.match(r.body.error, /No pudimos leer/);
  });
});
