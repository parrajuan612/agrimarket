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
