import express from 'express';
import { fileURLToPath } from 'node:url';
import { ErrorApi, manejarErrores } from './errores.js';
import rutasAuth from './routes/auth.js';
import rutasViajes from './routes/viajes.js';
import rutasReservas from './routes/reservas.js';
import rutasProductor from './routes/productor.js';
import rutasOfertas from './routes/ofertas.js';
import { sembrar } from './seed.js';

const PUBLICO = fileURLToPath(new URL('../public', import.meta.url));

/** Crea la aplicación sin ponerla a escuchar, para poder usarla en las pruebas. */
export function crearApp(db, { demo = process.env.DEMO === '1' } = {}) {
  const app = express();
  app.locals.db = db;
  app.disable('x-powered-by');
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/salud', (req, res) => res.json({ ok: true, demo }));
  app.use('/api/auth', rutasAuth(db));
  app.use('/api/viajes', rutasViajes(db));
  app.use('/api/reservas', rutasReservas(db));
  app.use('/api/productor', rutasProductor(db));
  app.use('/api/ofertas', rutasOfertas(db));
  // Solo en demostración (DEMO=1): vuelve a cargar los datos de ejemplo.
  if (demo) app.post('/api/demo/reiniciar', (req, res) => { sembrar(db); res.status(204).end(); });
  app.use('/api', (req, res, next) => next(new ErrorApi(404, 'Esa ruta no existe')));

  app.use(express.static(PUBLICO, { extensions: ['html'] }));
  app.use(manejarErrores);
  return app;
}
