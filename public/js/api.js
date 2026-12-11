/* AgriMarket · Cliente de la API (SDD §9.1) */
const CLAVE_TOKEN = 'agm_token';
const RAIZ = new URL('../', import.meta.url);

export const obtenerToken = () => { try { return localStorage.getItem(CLAVE_TOKEN); } catch { return null; } };
export const guardarToken = (t) => localStorage.setItem(CLAVE_TOKEN, t);
export const borrarToken = () => localStorage.removeItem(CLAVE_TOKEN);

export class ErrorServidor extends Error {
  constructor(mensaje, estado, datos = {}) {
    super(mensaje);
    this.estado = estado;
    this.campo = datos.campo;
    this.datos = datos;
  }
}

async function pedir(metodo, ruta, cuerpo) {
  const token = obtenerToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';
  let r;
  try {
    r = await fetch(new URL(`api${ruta}`, RAIZ), { method: metodo, headers, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
  } catch {
    throw new ErrorServidor('No hay conexión con el servidor. Revisa tu internet.', 0);
  }
  const datos = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (r.ok) return datos;
  // Sesión vencida: se borra y se vuelve a ingresar (un 401 al ingresar es solo un código equivocado).
  if (r.status === 401 && token && ruta !== '/auth/ingresar') {
    borrarToken();
    if (document.body.dataset.rol !== 'publico') location.replace(new URL('login.html', RAIZ));
  }
  throw new ErrorServidor(datos.error || 'Algo salió mal. Intenta de nuevo.', r.status, datos);
}

export const api = {
  get: (ruta) => pedir('GET', ruta),
  post: (ruta, cuerpo = {}) => pedir('POST', ruta, cuerpo),
  patch: (ruta, cuerpo = {}) => pedir('PATCH', ruta, cuerpo),
};
