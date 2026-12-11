/* Datos de demostración (SDD §6.3): los mismos del prototipo v1.
   `npm run seed` BORRA los datos actuales y vuelve a cargar estos. */
import { pathToFileURL } from 'node:url';
import { abrirBase } from './db.js';
import { PRODUCTOS } from './productos.js';

const TABLAS = ['reserva_items', 'reservas', 'viaje_productos', 'viajes', 'sesiones', 'codigos_verificacion', 'usuarios'];
const DESFASE_COLOMBIA = 5 * 3600_000; // UTC-5, sin horario de verano

/** Fecha relativa a hoy en hora de Colombia, devuelta en ISO UTC (el servidor puede estar en otra zona). */
export function fechaColombia(dias, hora, minuto = 0, ahora = new Date()) {
  const local = new Date(ahora.getTime() - DESFASE_COLOMBIA);
  const utc = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + dias, hora, minuto);
  return new Date(utc + DESFASE_COLOMBIA).toISOString().replace('.000Z', 'Z');
}

const USUARIOS = {
  jose: ['productor', 'Don José Ramírez', '3105550101', 'jose@agrimarket.co', 'Fusagasugá', 'Asociación Agrosiempre', 1],
  marina: ['productor', 'Doña Marina Chaparro', '3105550102', null, 'Ubaté', 'Finca La Esperanza', 1],
  hernan: ['productor', 'Hernán Rojas', '3105550103', null, 'Zipaquirá', 'Finca El Rosal', 0],
  laura: ['consumidor', 'Laura Gómez', '3105551234', 'laura@agrimarket.co', 'Chapinero, Bogotá', null, 0],
  camila: ['consumidor', 'Camila Torres', '3105550201', null, 'Bogotá', null, 0],
  surco: ['consumidor', 'Restaurante El Surco', '3105550202', null, 'Bogotá', null, 0],
};

/* productos: [clave, kg totales, kg vendidos, % descuento, imperfecto] */
const VIAJES = {
  ruta: { productor: 'jose', origen: 'Fusagasugá', punto: 'norte', estado: 'en_ruta', llegada: [1, 6],
    productos: [['papa', 200, 130], ['tomate', 150, 105], ['cebolla', 150, 85]] },
  llego: { productor: 'marina', origen: 'Ubaté', punto: 'centro', estado: 'llego', llegada: [0, 7],
    productos: [['mora', 60, 40, 30], ['lulo', 40, 25, 30], ['zanahoria', 100, 70, 30, 1]] },
  preparacion: { productor: 'hernan', origen: 'Zipaquirá', punto: 'norte', estado: 'en_preparacion', llegada: [2, 5, 30],
    productos: [['mazorca', 120, 14], ['aguacate', 80, 10]] },
};

/* Los kg de las reservas no canceladas ya están incluidos en los "vendidos" de arriba. */
const RESERVAS = [
  ['laura', 'ruta', [['papa', 10], ['tomate', 5]], 'activa', 'norte', 'contra_entrega'],
  ['laura', 'llego', [['mora', 3], ['zanahoria', 5]], 'separada', 'centro', 'contra_entrega'],
  ['camila', 'ruta', [['papa', 20], ['cebolla', 8]], 'activa', 'norte', 'contra_entrega'],
  ['surco', 'ruta', [['papa', 25], ['tomate', 30], ['cebolla', 15]], 'activa', 'centro', 'transferencia'],
  ['laura', 'llego', [['lulo', 2]], 'entregada', 'centro', 'contra_entrega'],
  ['laura', 'ruta', [['cebolla', 2]], 'cancelada', 'norte', 'contra_entrega'],
];

export function sembrar(db) {
  const insertar = (tabla, fila) => {
    const columnas = Object.keys(fila);
    return db.prepare(`INSERT INTO ${tabla} (${columnas.join(',')}) VALUES (${columnas.map((c) => `@${c}`).join(',')})`)
      .run(fila).lastInsertRowid;
  };

  db.transaction(() => {
    TABLAS.forEach((t) => db.prepare(`DELETE FROM ${t}`).run());
    db.prepare('DELETE FROM sqlite_sequence').run(); // los códigos vuelven a empezar en 0001

    const usuarios = {};
    for (const [clave, [rol, nombre, celular, correo, municipio, finca, verificado]] of Object.entries(USUARIOS)) {
      usuarios[clave] = insertar('usuarios', { rol, nombre, celular, correo, municipio, finca, verificado });
    }

    const viajes = {};
    for (const [clave, v] of Object.entries(VIAJES)) {
      const id = insertar('viajes', { productor_id: usuarios[v.productor], origen: v.origen, punto_entrega: v.punto,
        fecha_llegada: fechaColombia(...v.llegada), estado: v.estado });
      const productos = {};
      for (const [producto, total, vendido, descuento = 0, imperfecto = 0] of v.productos) {
        const precio = PRODUCTOS[producto].precio;
        productos[producto] = { precio, id: insertar('viaje_productos', { viaje_id: id, producto, kg_total: total,
          kg_disponible: total - vendido, precio_kg: precio, descuento_pct: descuento, imperfecto }) };
      }
      viajes[clave] = { id, productos };
    }

    const creado = fechaColombia(-1, 19);
    const anio = new Date().getFullYear();
    RESERVAS.forEach(([cliente, viaje, items, estado, punto, pago], i) => {
      const v = viajes[viaje];
      const lineas = items.map(([producto, kg]) => {
        const { id, precio } = v.productos[producto];
        return { viaje_producto_id: id, kg, precio_kg_aplicado: precio, subtotal: Math.round(kg * precio) };
      });
      const reservaId = insertar('reservas', { codigo: `AGM-${anio}-${String(i + 1).padStart(4, '0')}`,
        consumidor_id: usuarios[cliente], viaje_id: v.id, metodo_pago: pago, estado, entrega_tipo: 'punto', punto,
        costo_entrega: 0, total: lineas.reduce((a, l) => a + l.subtotal, 0), creado_en: creado });
      lineas.forEach((l) => insertar('reserva_items', { reserva_id: reservaId, ...l }));
    });
  })();
}

/** Carga la semilla solo si la base está vacía (arranque del servidor). */
export function sembrarSiVacia(db) {
  if (db.prepare('SELECT COUNT(*) AS n FROM usuarios').get().n > 0) return false;
  sembrar(db);
  return true;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const db = abrirBase();
  sembrar(db);
  const n = (t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
  console.log(`Datos de demostración cargados: ${n('usuarios')} usuarios, ${n('viajes')} viajes, ${n('viaje_productos')} productos, ${n('reservas')} reservas.`);
  db.close();
}
