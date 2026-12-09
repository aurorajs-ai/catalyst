---
id: T-311
title: 'Cargar las reglas genéricas, los roles y la activación de scripts de IAG7'
status: Done
assignee: []
created_date: '2026-10-22 11:45'
updated_date: '2026-10-22 22:24'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:iag7'
milestone: m-20
dependencies:
  - T-169
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una instalación nueva de IAG7 debe arrancar con las reglas genéricas del PRD (sección 1.2), los roles de back-office y la secuencia del número de factura activa. Hoy nada de eso se puede cargar por código desde @app/iag7: faltan puertos.
Evidencia: separada de T-169 el 2026-10-22. Medido en el código: no hay puerto para guardar definiciones del motor de reglas, crear roles de IAM, asignar roles a transiciones ni activar y ejecutar migraciones y procedimientos de tools.
Hecho cuando: una instalación nueva de IAG7 arranca con esos datos cargados y una factura de prueba recorre el flujo completo.

Test command: pnpm --filter aurora-back test src/@bridges/iag7/

Files to touch:
- backend/src/@app/iag7/
- backend/src/@bridges/iag7/
- backend/src/@bridges/automation/
- backend/src/@bridges/iam/
- backend/src/@bridges/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La especificación de las reglas genéricas de IAG7 (blueprint/iag7/CONTEXT.md, T-311.3) llega a main
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
PR #526 abierta de task/T-311 a main: https://github.com/avvale/aurora-catalyst/pull/526. Diff: solo blueprint/iag7/CONTEXT.md. El criterio #1 se cumple con su merge.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #526
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-22 11:45
---
Medido el 2026-10-22 al separarla de T-169 (exploración de solo lectura, rutas bajo backend/src):
- Reglas: la única vía de escritura es AutomationSaveRulesEngineDefinitionHandler (@app/automation/rules-engine-definition/application/save/). Las columnas citan ids aleatorios del catálogo (búsqueda por código tras el registro), exige una cuenta con permisos y sustituye la definición entera (hace falta una puerta por registro).
- Carrera en el primer arranque: el registro del motor lee las definiciones de campo personalizado una sola vez al arrancar; en una base vacía CF_agencyCode puede no existir aún cuando el cargador guarde la regla.
- Roles: solo IamBootstrapSeeder crea un rol (Administrator). No hay puerto en @bridges/iam para crear roles. El registrador de la máquina de estados escribe roleIds solo cuando la máquina no existía.
- Scripts: isActive lo controla el operador y run-scripts no lo toca; no hay puerto en @bridges/tools para activar y ejecutar.
- Criterio del perfil de extracción: los proveedores llegan con la sincronización de SAP y la lista de obligados no está en el repo.
- Catálogo: el genérico ya se siembra en todas las instalaciones (puerta de tabla vacía) y no lleva marca de provisional.
- Plantilla de equivalencia de CIF: ASSOCIATE_TO_SUPPLIER solo admite proveedores con externalId existente.
---

created: 2026-10-22 14:14
---
2026-10-22, revisión de T-169: la misma carrera del primer arranque afecta al diccionario de extracción. El seeder de campos personalizados emite sus eventos antes del commit de su transacción y el reconciliador de extraction-field corre en la misma ola de onApplicationBootstrap, así que en una base vacía las filas CUSTOM de agencyCode y locator pueden faltar hasta el segundo arranque. Afecta al criterio del perfil de extracción (isRequired del código de agencia) igual que la regla FORWARD_PDF depende de CF_agencyCode en el motor.
---

created: 2026-10-22 15:32
---
2026-10-22, medido arrancando el backend con iag7PurchaseInvoiceCustomFieldBindings contra la base compartida (sin grupos iag7 antes): en el PRIMER arranque se crearon a la vez (17:32:19) los dos grupos, las filas CUSTOM del diccionario (HEADER agencyCode, LINE locator) y los campos del motor CF_agencyCode y LINE_CF_locator. La carrera del primer arranque anotada arriba no se reprodujo en esta medición; una sola medición no prueba que no pueda ocurrir, así que no diseñar un remedio sin reproducirla antes.
---

created: 2026-10-22 20:31
---
2026-10-22, dividida en subtareas en sesión interactiva, aprobado por el propietario: cada pieza de infraestructura es independiente y dos criterios dependen de datos de IAG7.
- T-311.1: scripts de tools (antiguo criterio #6).
- T-311.2: roles de back-office y roles en las transiciones manuales (antiguo #5).
- T-311.3: reglas genéricas y reparto por código (antiguos #2 y #3).
- T-311.4: catálogo provisional y perfil de extracción, a la espera de los datos de IAG7 (antiguos #1 y #7). El #1 nombraba los tipos de operación, cuya tabla ya no existe (migración 20260928153045_add-fiscal-bounded-context, línea 47).
La padre conserva solo el recorrido de punta a punta (antiguo #4), que necesita las cuatro subtareas en Done.
---

created: 2026-10-22 20:41
---
2026-10-22: T-311.1 archivada sin código. La activación de los scripts del número de factura pasa a T-170 como paso manual del banner del instalador del portal, igual que production-planning. Para la factura de prueba del criterio #1, el operador activa y ejecuta esos scripts a mano con run-scripts.
---

created: 2026-10-22 20:51
---
2026-10-22: T-311.2 archivada sin código. Los roles de back-office y su asignación a las transiciones manuales se configuran desde las pantallas de IAM y automation; el paso pasa a T-170. Para la factura de prueba del criterio #1, la transición manual que haga falta necesita un rol asignado a mano.
---

created: 2026-10-22 22:11
---
2026-10-23: T-311.4 archivada sin código; el catálogo acordado y los proveedores obligados al código de agencia pasan a T-170 como pasos de instalación. De las cuatro subtareas, solo T-311.3 produjo cambios (blueprint/iag7/CONTEXT.md, PR #523 mergeada en task/T-311).
---

created: 2026-10-22 22:18
---
2026-10-23, por decisión del propietario: el criterio de la factura de prueba de punta a punta sale de esta tarea porque es el mismo que T-170 #4, que depende de T-311. El único entregable de T-311 es blueprint/iag7/CONTEXT.md (T-311.3, PR #523 en task/T-311); el nuevo criterio es que llegue a main con la PR de task/T-311.
---

created: 2026-10-22 22:20
---
Bloqueado: la tarea está declarada mode:supervised — necesita una persona en sesión, nunca se despacha a un worker headless. Dos salidas: trabájala en una sesión interactiva, o quítale la etiqueta y ponle la otra en el MISMO edit — backlog task edit <id> --remove-label mode:supervised --add-label mode:headless — y vuelve a encolarla (--add-label por sí solo AÑADE, no sustituye, y dejaría las dos etiquetas mode: puestas a la vez).
---

created: 2026-10-22 22:24
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
