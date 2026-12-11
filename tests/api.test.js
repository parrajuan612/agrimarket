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
