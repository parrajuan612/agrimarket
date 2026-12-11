import express from 'express';
import { fileURLToPath } from 'node:url';

const PUBLICO = fileURLToPath(new URL('../public', import.meta.url));

/** Crea la aplicación sin ponerla a escuchar, para poder usarla en las pruebas. */
export function crearApp(db) {
  const app = express();
  app.locals.db = db;
  app.disable('x-powered-by');
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/salud', (req, res) => res.json({ ok: true }));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Esa ruta no existe' }));

  app.use(express.static(PUBLICO, { extensions: ['html'] }));
  return app;
}
