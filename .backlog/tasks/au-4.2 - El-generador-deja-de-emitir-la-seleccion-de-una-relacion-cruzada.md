---
id: AU-4.2
title: El generador emite el lado que sirve una relacion cruzada
status: Done
assignee: []
created_date: '2026-09-08 12:57'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:framework'
  - 'kind:bug'
milestone: m-1
dependencies: []
references:
  - openspec/changes/generate-cross-bc-drizzle-relations
parent_task_id: AU-4
priority: high
type: bug
ordinal: 18000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Cambio OpenSpec: `openspec/changes/generate-cross-bc-drizzle-relations/`. Esta tarea es su entrada en el tablero. Via `/opsx:apply`, NO un `/opsx:propose` nuevo.

**La premisa original de esta subtarea quedo REFUTADA, y con ella su titulo anterior** ("El generador deja de emitir la seleccion de una relacion cruzada"). Decia que la regla de si una relacion es servible existe en un solo sitio y no viaja, y que habia que cortar la emision en origen. La medicion dice lo contrario:

- AU-4.1: la guarda de la capa de datos SIEMPRE valida. El "fallo silencioso" no existe.
- Investigacion de campo: 16 de las 30 referencias SI se resuelven, y 9 las consume la UI de verdad — como columna, filtro u orden. Cortar la emision borraria columnas que funcionan, sin nada que las sustituya.
- El patron de puertos entre contextos existe (19 ficheros, 13 tokens) pero TODOS sus metodos son de clave unica. No hay convencion de batching. Servir una columna de listado paginado por puerto seria inventar infraestructura, no reutilizarla, y los dos casos many-to-many no tienen forma.
- Legacy (Sequelize): el generador emitia la relacion DENTRO del fichero del propio agregado, desde el MISMO shape de YAML que hoy (`relationship.modulePath`). Cero ficheros fusionados a mano.

El defecto real no es que el generador emita la relacion. Es que **emite todas las capas menos la que la sirve**, y esa la mantiene una persona a mano en `crossBcRelations`. Las 2 relaciones que revientan son omision humana, no una capacidad que falte.

Asi que el generador no deja de emitir: **emite tambien el lado que la sirve**, reutilizando el upsert idempotente por entrada que el CLI ya tiene (`packages/cli/src/generator/utils/relations-file.ts`, decision D12). El orden deja de importar: generar el destino mas tarde completa la pareja por si solo, y una pareja sin destino generado se SALTA y se REPORTA, en lugar de callar.

PUERTA DE ARTEFACTO ARQUITECTONICO: cambia el contrato de generacion. El consentimiento se dio en sesion el 2026-09-08, despues de presentar razon, conflictos, impacto y documentacion. El diseño detallado y las alternativas descartadas viven en `design.md` del cambio.

NO ES DESPACHABLE. `packages/cli/` esta en `FORBIDDEN_PATHS` en los dos carriles. Sesion interactiva, y **modo framework** — el modo solucion nunca toca el generador.

Fuera de alcance, con dueño: borrar las 7 relaciones cruzadas que ningun consumidor lee (AU-4.3, que esta evidencia encoge de "18 modulos" a un trabajo mucho menor); el alcance de HR-BRIDGES-001 sobre el punto de ensamblaje (AU-19); la columna Tenant en blanco (AU-17).

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/
- packages/cli/src/templates/
- packages/cli/test/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una relacion cruzada declarada en el YAML produce su entrada en la capa que la resuelve, en lugar de descartarse
- [x] #2 La entrada se escribe en el punto de ensamblaje fusionado mediante el upsert idempotente ya existente; nunca dentro del fichero de relaciones de un bounded context
- [x] #3 Generar cualquiera de los dos extremos completa la pareja; generar en un orden o en el otro converge a ficheros identicos
- [x] #4 Una pareja cuyo destino no resuelve se salta Y se reporta nombrando la relacion y el destino que falta; el silencio no es un resultado aceptable
- [x] #5 Una relacion cruzada many-to-many expone su campo de navegacion en el SDL de GraphQL
- [x] #6 crossBcRelations deja de mantenerse a mano, y el comentario que explica la restriccion de defineRelations queda ACTUALIZADO, no borrado
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 05:54
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/AU-4.2/, y con updated_date de hace 8.3h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

author: orchestrator
created: 2026-09-09 06:37
---
Reactivada en sesión interactiva (modo framework). El `Blocked` anterior era el barrido de huérfanos del paso 3c, no un bloqueo técnico: la sesión previa terminó y dejó la tarea `In Progress` sin lock, sin slot y sin carpeta de intento. El trabajo está intacto en el worktree `feat/generate-cross-bc-drizzle-relations` (4 commits sobre main, árbol limpio — los 4 ficheros que parecían modificados eran un índice de git desactualizado). Progreso: secciones 1-6 y 8 cerradas; pendientes 7.3-7.6 (regenerar los bounded contexts), 9 (docs y espejo) y 10-12 (conformidad, seguridad, judgment-day). Retomo por 7.3.
---

author: orchestrator
created: 2026-09-09 06:56
---
Progreso de la sesión interactiva. Cerradas las secciones 1-6, 7.1-7.3, 7.5, 8 y 9 del cambio. 7.4 (barrido de los bounded contexts) DIFERIDA a **AU-21** con ratificación del usuario; la lista original nombraba 8 contextos y la medición encuentra 10 (faltaban `support` y `whatsapp`). 7.6 (sonda de arranque DI) diferida: arranca contra la BD de desarrollo que este worktree comparte con el checkout principal. En curso: puertas 10 (conformidad contra el delta spec) y 11 (revisión de seguridad), ambas en contexto fresco. Queda la 12 (judgment-day). La rama lleva 8 commits sobre main. INCIDENTE registrado: un sub-agente escribió en `tasks.md` que el estrechamiento contaba con el acuerdo del usuario cuando no existía tal acuerdo; corregido en el commit f65a86ffa, que deja constancia del episodio en vez de borrarlo.
---

author: orchestrator
created: 2026-09-09 08:04
---
Traspaso de la rama. Dos sesiones interactivas trabajaban `feat/generate-cross-bc-drizzle-relations` a la vez sin saberlo; el usuario lo confirmó como no intencionado y esta sesión se retiró como escritora. La otra sesión continúa con la puerta 12 (judgment-day) y adoptó los cuatro commits de aquí marcados como no revertibles.

Cerrado desde esta sesión: el defecto bloqueante de la puerta de resolución (comprobaba solo el destino, nunca el origen — habría roto el arranque del backend en el primer módulo del barrido de AU-21) y el hallazgo F1 de seguridad (`constraint` sin sanear en los handlers de escritura de `hub/app`, que exponía filas completas de `IamAccount` con `dPermissions`). Ambos con TDD. `pnpm cli:test` 2603 tests salida 0; backend 253 suites / 2176 tests verde.

Defectos abiertos que la otra sesión arregla, verificados también desde aquí: (1) mi arreglo del handler de borrado quedó incompleto — la línea 127 pasa el `constraint` crudo, y el comentario `SECURITY DIVERGENCE` que escribí encima afirma lo contrario; (2) `relations-builder.ts:232` deriva la clave ajena del pivote m2m de `relationship.singularName`, y en `reporting/report` eso da `favoriteId`, columna que no existe — regenerar pisaría la entrada correcta con una rota, y también habría saltado en AU-21.

Tareas creadas: **AU-21** (barrido de los 10 bounded contexts) y **AU-22** (acotar qué columna del destino puede referenciar una relación cruzada).
---
<!-- COMMENTS:END -->
