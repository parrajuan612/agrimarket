import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { ErrorApi } from '../errores.js';
import { requiereSesion, usuarioPublico } from '../middleware/auth.js';
import { validar, esquemaSolicitarCodigo, esquemaIngresar, esquemaRegistro } from '../validacion.js';

/* No hay SMS real (SDD §2.3): el código de demostración siempre es este. */
export const CODIGO_DEMO = '1234';
const MINUTOS_CODIGO = 10;
const DIAS_SESION = 7;
const MAX_INTENTOS = 5;

const enFuturo = (ms) => new Date(Date.now() + ms).toISOString();

export default function rutasAuth(db) {
  const rutas = Router();
  const buscar = (destino) => db.prepare('SELECT * FROM usuarios WHERE celular = ? OR lower(correo) = ?').get(destino, destino);

  /** Comprueba el código y lo consume. Cuenta los intentos fallidos. */
  function consumirCodigo(destino, codigo, estadoError) {
    const fila = db.prepare('SELECT * FROM codigos_verificacion WHERE destino = ?').get(destino);
    const fallar = (mensaje) => { throw new ErrorApi(estadoError, mensaje, { campo: 'codigo' }); };
    if (!fila || fila.expira_en < new Date().toISOString()) fallar('El código venció. Pide uno nuevo.');
    if (fila.intentos >= MAX_INTENTOS) fallar('Demasiados intentos. Pide un código nuevo.');
    if (fila.codigo !== codigo) {
      db.prepare('UPDATE codigos_verificacion SET intentos = intentos + 1 WHERE destino = ?').run(destino);
      fallar('El código no es correcto');
    }
    db.prepare('DELETE FROM codigos_verificacion WHERE destino = ?').run(destino);
  }

  function crearSesion(usuarioId) {
    const token = randomBytes(32).toString('hex');
    db.prepare('INSERT INTO sesiones (token, usuario_id, expira_en) VALUES (?, ?, ?)')
      .run(token, usuarioId, enFuturo(DIAS_SESION * 86_400_000));
    return token;
  }

  rutas.post('/solicitar-codigo', (req, res) => {
    const { destino } = validar(esquemaSolicitarCodigo, req.body);
    db.prepare(`INSERT INTO codigos_verificacion (destino, codigo, expira_en, intentos) VALUES (?, ?, ?, 0)
      ON CONFLICT(destino) DO UPDATE SET codigo = excluded.codigo, expira_en = excluded.expira_en, intentos = 0`)
      .run(destino, CODIGO_DEMO, enFuturo(MINUTOS_CODIGO * 60_000));
    res.json({ ok: true, registrado: !!buscar(destino) });
  });

  rutas.post('/registro', (req, res) => {
    const d = validar(esquemaRegistro, req.body);
    for (const campo of ['celular', 'correo']) {
      if (d[campo] && buscar(d[campo])) {
        throw new ErrorApi(409, `Este ${campo} ya tiene cuenta. Inicia sesión.`, { campo });
      }
    }
    consumirCodigo(d.celular ?? d.correo, d.codigo, 400);
    const { lastInsertRowid: id } = db.prepare(`INSERT INTO usuarios (rol, nombre, celular, correo, municipio, finca)
      VALUES (?, ?, ?, ?, ?, ?)`).run(d.rol, d.nombre, d.celular ?? null, d.correo ?? null, d.municipio || null,
      d.rol === 'productor' ? d.finca || null : null);
    const usuario = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(id);
    res.status(201).json({ token: crearSesion(id), usuario: usuarioPublico(usuario) });
  });

  rutas.post('/ingresar', (req, res) => {
    const { destino, codigo } = validar(esquemaIngresar, req.body);
    consumirCodigo(destino, codigo, 401);
    const usuario = buscar(destino);
    if (!usuario) throw new ErrorApi(401, 'No encontramos una cuenta con esos datos');
    res.json({ token: crearSesion(usuario.id), usuario: usuarioPublico(usuario) });
  });

  rutas.post('/salir', requiereSesion, (req, res) => {
    db.prepare('DELETE FROM sesiones WHERE token = ?').run(req.token);
    res.status(204).end();
  });

  rutas.get('/yo', requiereSesion, (req, res) => res.json({ usuario: usuarioPublico(req.usuario) }));

  return rutas;
}
