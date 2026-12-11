import { ErrorApi } from '../errores.js';

/** Datos del usuario que se pueden devolver al propio usuario. */
export const usuarioPublico = (u) => ({
  id: u.id, rol: u.rol, nombre: u.nombre, celular: u.celular, correo: u.correo,
  municipio: u.municipio, finca: u.finca, verificado: !!u.verificado,
});

export function requiereSesion(req, res, next) {
  const [tipo, token] = (req.get('authorization') ?? '').split(' ');
  const usuario = tipo === 'Bearer' && token
    ? req.app.locals.db.prepare(`SELECT u.* FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
        WHERE s.token = ? AND s.expira_en > ?`).get(token, new Date().toISOString())
    : undefined;
  if (!usuario) return next(new ErrorApi(401, 'Inicia sesión para continuar'));
  req.usuario = usuario;
  req.token = token;
  return next();
}

export const requiereRol = (rol) => [requiereSesion, (req, res, next) => (req.usuario.rol === rol
  ? next()
  : next(new ErrorApi(403, rol === 'productor' ? 'Esta acción es solo para productores' : 'Esta acción es solo para compradores')))];
