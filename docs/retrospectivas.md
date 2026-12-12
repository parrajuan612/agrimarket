# Retrospectivas

Formato: qué salió bien, qué mejorar y acciones. Son borradores: el autor debe revisarlos antes de incluirlos en el documento final.

## Sprint 1 (Actividad 1)

- **Bien:** se identificó un problema real y una propuesta diferenciada (preventa y economía circular).
- **Mejorar:** estructura de los requisitos, normas APA, conclusiones y referencias.
- **Acciones:** plantilla de requisitos en tabla y revisión APA antes de entregar.

## Sprint 2 (Actividad 2)

- **Bien:** se atendió toda la retroalimentación, se diseñó en código y quedaron 21 pantallas coherentes.
- **Mejorar:** no hubo repositorio en GitHub, las pruebas no fueron con usuarios reales y el código solo existía en un equipo (se perdió).
- **Acciones:** usar GitHub desde el primer día y probar con personas.

## Sprint 3 (Actividad 3)

- **Bien:**
  - La especificación (SDD) revisada antes de programar, con Claude Code como asistente, permitió avanzar por fases verificables y un commit por tarea.
  - El prototipo v1 se pudo recuperar desde la versión publicada en Netlify.
  - Las reglas del negocio quedaron en el servidor y con pruebas, incluida la reserva simultánea del último kilo.
  - La revisión con axe encontró dos problemas de accesibilidad que no se veían a simple vista.
  - Probar la aplicación ya publicada, a tamaño de celular, destapó que Liquidar se salía del ancho y no dejaba pulsar el botón; se corrigió.
- **Mejorar:**
  - El repositorio remoto se creó tarde: durante las primeras fases el código solo estaba en un equipo, el mismo riesgo del Sprint 2.
  - El despliegue quedó para después de la integración, aunque el plan lo ponía antes.
  - Las pruebas de ancho solo revisaban cada pantalla en su estado inicial; hay que probar también los estados que aparecen al usarla.
  - Las pruebas de usabilidad con personas no se alcanzaron a hacer; se simuló el recorrido con tres perfiles y se declaró así. Sirvió para encontrar fallos con letra grande, pero no reemplaza a las personas.
  - Se recortaron los reportes con datos reales (R05) para cumplir la fecha.
- **Acciones:** crear el remoto y el despliegue en el primer día del siguiente proyecto; completar esta sección con lo que salga de las pruebas de usabilidad.
