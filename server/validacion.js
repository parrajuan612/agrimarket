/* Esquemas zod por endpoint. Todas las reglas de entrada se validan aquí (RNF05). */
import { z } from 'zod';
import { ErrorApi } from './errores.js';
import { PRODUCTOS } from './productos.js';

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

const ESTADOS_VIAJE = ['en_preparacion', 'en_ruta', 'llego', 'cerrado'];
const punto = z.enum(['norte', 'centro'], { error: 'Elige el punto de encuentro' });
/** Kilos en pasos de 0,5. */
const kilos = z.number({ error: 'Escribe los kilos' }).positive('Los kilos deben ser mayores que 0')
  .max(20000, 'Son demasiados kilos').multipleOf(0.5, 'Usa cantidades de medio en medio kilo');
const sinRepetidos = (llave) => (lista) => new Set(lista.map((x) => x[llave])).size === lista.length;

export const esquemaFiltroViajes = z.object({
  q: z.string().trim().max(40).optional(),
  estado: z.enum(ESTADOS_VIAJE.slice(0, 3), { error: 'Ese estado no existe' }).optional(),
});
export const esquemaViaje = z.object({
  origen: texto('Escribe desde dónde sales'),
  punto_entrega: punto,
  fecha_llegada: z.iso.datetime({ offset: true, error: 'Elige el día y la hora de llegada' })
    .refine((f) => new Date(f) > new Date(), 'La llegada debe ser en el futuro'),
  productos: z.array(z.object({
    producto: z.enum(Object.keys(PRODUCTOS), { error: 'Ese producto no está en el catálogo' }),
    kg: kilos,
    precio_kg: z.number({ error: 'Escribe el precio por kilo' }).int('El precio va sin decimales')
      .positive('El precio debe ser mayor que 0').max(1_000_000, 'Revisa el precio'),
  }), { error: 'Elige al menos un producto' }).min(1, 'Elige al menos un producto')
    .refine(sinRepetidos('producto'), 'Hay un producto repetido'),
});
export const esquemaEstadoViaje = z.object({ estado: z.enum(ESTADOS_VIAJE, { error: 'Ese estado no existe' }) });

const idPositivo = z.number({ error: 'Falta el producto' }).int().positive();

export const esquemaReserva = z.object({
  viaje_id: z.number({ error: 'Falta el camión' }).int().positive(),
  items: z.array(z.object({ viaje_producto_id: idPositivo, kg: kilos }), { error: 'Tu carrito está vacío' })
    .min(1, 'Tu carrito está vacío').max(20)
    .refine(sinRepetidos('viaje_producto_id'), 'Hay un producto repetido'),
  metodo_pago: z.enum(['contra_entrega', 'transferencia'], { error: 'Elige cómo vas a pagar' }),
  entrega: z.object({
    tipo: z.enum(['punto', 'domicilio'], { error: 'Elige dónde recoges tu pedido' }),
    punto: punto.optional(),
  }, { error: 'Elige dónde recoges tu pedido' })
    .refine((e) => e.tipo === 'domicilio' || e.punto, { message: 'Elige el punto de encuentro', path: ['punto'] }),
});
export const esquemaEstadoPedido = z.object({ estado: z.enum(['separada', 'entregada'], { error: 'Ese estado no existe' }) });

export const esquemaLiquidar = z.object({
  items: z.array(z.object({
    viaje_producto_id: idPositivo,
    descuento_pct: z.literal([10, 20, 30, 50], { error: 'Elige un descuento de 10, 20, 30 o 50 %' }),
    imperfecto: z.boolean({ error: 'Indica si el producto es imperfecto' }).default(false),
  }), { error: 'Elige qué productos liquidar' }).min(1, 'Elige qué productos liquidar').max(20)
    .refine(sinRepetidos('viaje_producto_id'), 'Hay un producto repetido'),
});
