---
id: T-275
title: >-
  Crear los perfiles de extracción global, por sociedad y por proveedor, con
  herencia al leer
status: Done
assignee: []
created_date: '2026-10-15 11:00'
updated_date: '2026-10-18 07:58'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-274
  - T-283
documentation:
  - >-
    .backlog/docs/doc-12 -
    PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md
priority: high
type: feature
ordinal: 144001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cada proveedor pone sus campos especiales en un sitio distinto, y el paso 2 necesita saber qué buscar para cada uno. Mantener la configuración proveedor a proveedor no escala cuando la lista crece.
Evidencia: PRD doc-12, decisiones 6 y 7 (sesión con el propietario del 2026-10-15); hoy no existe ninguna configuración de extracción por proveedor ni por sociedad.
Hecho cuando: hay una plantilla global, una plantilla por sociedad y un perfil por proveedor; cada uno declara campos (obligatorios o no), un contexto propio y valores admitidos; y un servicio calcula el perfil efectivo de una factura al leer, sin copiar.

Artefactos nuevos permitidos: los módulos de plantilla y perfil de extracción en business-partner-portal, generados desde su YAML en blueprint/business-partner-portal/ (backend y frontend).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- blueprint/business-partner-portal/
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existen la plantilla global, la plantilla por sociedad y el perfil por proveedor, declarados en YAML; cada fila referencia un campo del diccionario y lleva obligatorio sí/no, contexto propio y valores admitidos
- [x] #2 El perfil efectivo de una factura combina global, sociedad de la factura y proveedor al leer: el nivel más concreto manda campo a campo con la fila entera (obligatorio, contexto y valores admitidos), sin sumar contextos entre niveles; el contexto del diccionario se devuelve aparte, con tests
- [x] #3 Un cambio en una plantilla llega a todos sus proveedores sin copiar filas, con tests
- [x] #4 Los valores admitidos se gestionan por campo y nivel, y el perfil efectivo los devuelve
- [x] #5 Un administrador gestiona las plantillas desde el panel y el perfil desde la ficha del proveedor
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-16 — La salida a revisión por «obligatorio y ausente» tras el paso 2 se asigna a T-276 (decisión del propietario en la sesión de T-275). T-275 solo devuelve isRequired en el perfil efectivo.

2026-10-18 — Evidencia de los criterios:
- #1: blueprint/business-partner-portal/{extraction-template-field,legal-entity-extraction-field,partner-extraction-field}.aurora.yaml; migración 20261017221654_add-extraction-profiles (tres tablas, índices únicos por nivel y campo).
- #2: business-partner-portal-extraction-profile.merge.ts y .service.ts, con 25 tests; mutaciones comprobadas (orden de niveles invertido: fallan 8; contextos concatenados: fallan 7). Probado con una factura real: gana la fila de la sociedad entera y el contexto del diccionario va aparte.
- #3: service.spec.ts, caso «un cambio en la plantilla global llega a dos proveedores sin fila propia»; el servicio lee en el momento y no copia filas.
- #4: admittedValues como varchar(128)[] con widget dialog-string-list en los tres niveles; el perfil efectivo los devuelve (NULL → []).
- #5: probado en el navegador: plantilla global (alta, edición, valores admitidos), rejilla de la sociedad y rejilla del proveedor (alta con precargado y borrado). Para que funcionara se arregló el generador: la lista embebida carga las opciones de sus relaciones y se las pasa al formulario embebido, excluyendo la FK del padre.

## Registro de ejecución

- **Modo:** supervisada — tier complex con cambios en la plantilla del generador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #465
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-16 16:33
---
2026-10-16 — CA2 reescrito con el propietario durante la exploración: la fila más concreta reemplaza a las demás entera; el contexto ya no se suma entre niveles, porque dos contextos de ubicación se contradicen («arriba a la derecha» frente a «abajo a la izquierda»). El contexto del diccionario va aparte porque describe qué es el campo, no dónde está. Edición tras In Progress autorizada por el propietario: tarea supervisada, sin snapshot del despachador.
---

created: 2026-10-16 17:34
---
2026-10-16 — Depende de T-283: admittedValues necesita el widget string-list generado (consentimiento del propietario a la puerta de artefactos arquitectónicos). Edición hecha pasando por To Do.
---

created: 2026-10-17 17:40
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-275/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-10-17 21:22
---
2026-10-17 — Desbloqueada por el propietario. El Blocked venía del reconciliador (In Progress huérfano, sin cambios en 24 h) mientras se hacía T-283, de la que depende. T-274 y T-283 están en Done; la sesión interactiva retoma T-275 en su worktree.
---

created: 2026-10-18 07:58
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
