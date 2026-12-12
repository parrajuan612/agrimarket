# AgriMarket

Preventa logística que conecta pequeños productores agrícolas con consumidores urbanos: el productor publica la carga de su camión antes de viajar y los consumidores reservan fracciones en kilos. Al llegar, el sobrante y los productos con imperfecciones estéticas se liquidan con descuento.

Proyecto de Análisis y Diseño de Sistemas · Universidad Iberoamericana · Docente: Tatiana Cabrera · Autor: Juan Camilo Parra Mancera.

## Estado

MVP funcional (Sprint 3): el frontend consume una API REST, los datos se guardan en SQLite y están aplicadas las mejoras de usabilidad H1–H8 ([cambios](CHANGELOG.md)). Está publicado en Render. Las pruebas de usabilidad fueron una simulación por perfiles ([resultados](docs/pruebas-usabilidad.md)); faltan pruebas con personas.

## Cómo ejecutarlo

Requiere Node.js 20 o superior.

```bash
npm install
DEMO=1 npm start # http://localhost:3000 (DEMO=1 permite reiniciar los datos)
npm run seed     # borra los datos y recarga los de demostración
```

La base SQLite se crea en `data/agrimarket.db`; si está vacía, el servidor carga los datos de demostración al arrancar. Ver el [modelo de datos](docs/modelo-datos.md).

## Pruebas

```bash
npm test         # pruebas de la API (base en memoria)
npm run e2e      # recorridos, accesibilidad (axe) y ancho de pantalla (requiere Google Chrome)
npm run capturas # pantallas a 390 y 1440 px en capturas/v2/
```

## API

Prefijo `/api`, JSON, autenticación con `Authorization: Bearer <token>`. Los errores llegan como `{ "error": "...", "campo": "..." }`. La tabla completa de rutas está en el [SDD, sección 8](docs/SDD.md).

## Limitaciones del MVP

- No hay SMS real: el código de verificación es siempre `1234`, así que cualquiera puede entrar a las cuentas de demostración.
- Con `DEMO=1`, cualquiera puede reiniciar los datos (`POST /api/demo/reiniciar`).
- En el plan gratuito de Render la base se borra en cada reinicio y se recarga con los datos de ejemplo.

## Usuarios de demostración

| Rol | Nombre | Celular | Código |
|---|---|---|---|
| Productor | Don José Ramírez | 3105550101 | 1234 |
| Consumidora | Laura Gómez | 3105551234 | 1234 |

## Carpetas

| Carpeta | Contenido |
|---|---|
| `public/` | Frontend (HTML, CSS y JavaScript) |
| `server/` | Servidor Express |
| `docs/` | Especificación (SDD) y decisiones |
| `capturas/` | Pantallas antes (`v1`) y después (`v2`) |
| `tests/` | Verificaciones automáticas |

## Documentos

[SDD](docs/SDD.md) · [Decisiones](docs/decisiones.md) · [Modelo de datos](docs/modelo-datos.md) · [Backlog](docs/backlog.md) · [Retrospectivas](docs/retrospectivas.md) · [Pruebas de usabilidad](docs/pruebas-usabilidad.md) · [Commits](docs/commits.md)

## Enlaces

- Aplicación publicada: https://agrimarket-hrx6.onrender.com (plan gratuito: tras un rato sin uso, la primera carga puede tardar cerca de un minuto)
- Tablero: https://github.com/users/parrajuan612/projects/1
- Video: pendiente
