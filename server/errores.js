/** Error pensado para el usuario: se responde como { error, campo? }. */
export class ErrorApi extends Error {
  constructor(estado, mensaje, extra = {}) {
    super(mensaje);
    this.estado = estado;
    this.extra = extra;
  }
}

export function manejarErrores(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof ErrorApi) return res.status(err.estado).json({ error: err.message, ...err.extra });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'No pudimos leer los datos enviados' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Los datos enviados son demasiado grandes' });
  console.error(err);
  return res.status(500).json({ error: 'Algo salió mal. Intenta de nuevo.' });
}
