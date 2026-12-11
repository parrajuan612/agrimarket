import Database from 'better-sqlite3';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RUTA_POR_DEFECTO = fileURLToPath(new URL('../data/agrimarket.db', import.meta.url));
const ESQUEMA = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

/** Abre la base (o ':memory:' para pruebas) y crea las tablas que falten. */
export function abrirBase(ruta = process.env.DB_PATH || RUTA_POR_DEFECTO) {
  if (ruta !== ':memory:') mkdirSync(dirname(ruta), { recursive: true });
  const db = new Database(ruta);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(ESQUEMA);
  return db;
}
