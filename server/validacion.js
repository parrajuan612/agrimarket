/* Esquemas zod por endpoint. Todas las reglas de entrada se validan aquí (RNF05). */
import { z } from 'zod';
import { ErrorApi } from './errores.js';

/** Devuelve los datos limpios o lanza 400 con el primer error y el campo afectado. */
export function validar(esquema, datos) {
  const r = esquema.safeParse(datos ?? {});
  if (r.success) return r.data;
  const [primero] = r.error.issues;
  throw new ErrorApi(400, primero.message, primero.path.length ? { campo: primero.path.join('.') } : {});
}

const texto = (mensaje, max = 80) => z.string({ error: mensaje }).trim().min(2, mensaje).max(max, `Máximo ${max} caracteres`);
const celular = z.string({ error: 'Escribe tu número de celular' }).trim().regex(/^3\d{9}$/, 'El celular tiene 10 números y empieza por 3');
const correo = z.string({ error: 'Escribe tu correo' }).trim().toLowerCase().max(120).pipe(z.email('Revisa el correo: falta el @ o el dominio'));
const codigo = z.string({ error: 'Escribe los 4 números del código' }).regex(/^\d{4}$/, 'Escribe los 4 números del código');
const destino = z.string({ error: 'Escribe tu celular o correo' }).trim().toLowerCase()
  .refine((v) => /^3\d{9}$/.test(v) || z.email().safeParse(v).success, 'Escribe un celular de 10 números o un correo válido');

export const esquemaSolicitarCodigo = z.object({ destino });
export const esquemaIngresar = z.object({ destino, codigo });
export const esquemaRegistro = z.object({
  rol: z.enum(['productor', 'consumidor'], { error: 'Elige si eres productor o comprador' }),
  nombre: texto('Escribe tu nombre completo'),
  celular: celular.optional(),
  correo: correo.optional(),
  municipio: z.string().trim().max(80).optional(),
  finca: z.string().trim().max(80).optional(),
  codigo,
}).refine((d) => d.celular || d.correo, { message: 'Escribe tu celular o tu correo', path: ['celular'] });
