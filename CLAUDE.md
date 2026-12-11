# AgriMarket · reglas del proyecto

La especificación es `docs/SDD.md`; las decisiones tomadas después están en `docs/decisiones.md`.

- El SDD manda. Si algo no está especificado, elegir lo más simple y anotarlo en `docs/decisiones.md`.
- No cambiar el diseño visual (tokens, componentes, tamaños) salvo lo indicado en la sección 7 y en la sección 9.
- Sin frameworks de frontend: HTML + CSS + JavaScript (ES modules).
- Todo texto visible en español de Colombia.
- Toda regla de negocio se valida en el servidor; el frontend solo ayuda.
- Todo texto de la API que se inserte con `innerHTML` pasa por `esc()`.
- Un commit por tarea del backlog, con el ID: `feat(HU02): validar kg disponibles en servidor`.
- Trabajar por fases (SDD §12): verificar, hacer commit y esperar confirmación antes de seguir.
