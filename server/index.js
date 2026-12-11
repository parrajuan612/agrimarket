import { crearApp } from './app.js';
import { abrirBase } from './db.js';
import { sembrarSiVacia } from './seed.js';

const db = abrirBase();
if (sembrarSiVacia(db)) console.log('Base vacía: se cargaron los datos de demostración.');

const puerto = Number(process.env.PORT) || 3000;
crearApp(db).listen(puerto, () => console.log(`AgriMarket en http://localhost:${puerto}`));
