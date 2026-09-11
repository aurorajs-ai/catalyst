---
id: T-4
title: El generador emite una relacion cruzada que la capa de datos no puede servir
status: In Progress
assignee: []
created_date: '2026-09-07 00:50'
updated_date: '2026-09-11 20:48'
labels:
  - 'tier:complex'
  - 'bc:framework'
  - 'kind:bug'
  - 'lane:frontier'
  - 'path:sdd'
milestone: m-1
dependencies: []
references:
  - .backlog/docs/PRD-RELACIONES-CRUZADAS.md
  - packages/cli/src/generator/domain/relations-builder.ts
  - backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md
priority: high
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Un agregado puede declarar en su YAML una relacion hacia otro bounded context, y el generador la emite en TODAS las capas menos en la unica que tiene que resolverla. El documento de referencia es `.backlog/docs/PRD-RELACIONES-CRUZADAS.md`, escrito y luego corregido con mediciones; esta tarea es su entrada en el backlog, no su duplicado.

**Alcance medido:** 30 referencias cruzadas, 12 parejas de contextos, unos 18 modulos. No es un caso aislado de `biller`.

**El origen esta confirmado, no supuesto.** `packages/cli/src/generator/domain/relations-builder.ts:146` salta la relacion a proposito (`if (!isSameBoundedContext(schema, property)) return null;`), y hace bien: el esquema que recibe `defineRelations` contiene unicamente las tablas del propio contexto, y ninguno de los doce `*.relations.ts` importa una tabla ajena. Lo incoherente es que las otras capas la prometan: el YAML, el field schema, el fragmento GraphQL y las columnas del listado. La regla existe en un solo sitio y no viaja.

**Dos modos de fallo, los dos medidos en la aplicacion corriendo. Que decide cual te toca NO esta identificado, y esa es la primera pregunta a responder.**

- **Ruidoso.** `/biller/billing-run` pedia `relations: { launchedByAccount: true }` y el servidor rechazaba la consulta entera con `Unknown relation`. Cero filas, y la tabla decia "No se encontraron procesos" sobre cinco que si estaban en la base de datos.
- **Silencioso.** `/business-partner-portal/supplier-document` pide `relations: { tenant: true, ... }`, el servidor responde `total: 1` SIN ningun error, y la columna Tenant sale en blanco. `tenant` tampoco esta declarada en las relaciones de ese contexto.

La sospecha esta en `assertKnownRelations` (`packages/core-back/.../drizzle-base.repository.ts`), que empieza con `if (!tableRelations) return;`: si el registro de relaciones no resuelve la tabla del agregado, la comprobacion se salta y la relacion desconocida se ignora. Sin confirmarlo, cualquier estimacion de cuantos de los 30 casos revientan es una conjetura.

**Tarea paraguas.** El trabajo real vive en las subtareas T-4.1 a T-4.4. Esta tarea guarda el diagnostico y sus criterios de aceptacion son la suma de los de sus hijas.

**NO ES DESPACHABLE.** `packages/cli/` esta en `FORBIDDEN_PATHS` (`scripts/backlog/close.ts:77`) en LOS DOS carriles, asi que el dispatcher rechaza cualquier intento sobre el generador. Se trabaja en sesion interactiva y en modo framework. La etiqueta `lane:frontier` esta puesta porque `tier:complex` la exige por taxonomia, no porque se vaya a encolar.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/generator/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria

<!-- AC:BEGIN -->
- [ ] #1 Esta confirmado, con una medicion y no con una lectura, que decide si un caso revienta o calla; y con eso, cuantos de los 30 estan en cada grupo
- [ ] #2 El generador no emite seleccion de relacion ni entrada `type: 'relation'` cuando el destino cruza de contexto, y si emite siempre el escalar de clave ajena
- [ ] #3 Ninguna columna de ningun listado muestra un valor vacio por una relacion que el backend no puede resolver: o el dato se resuelve, o la columna no existe
- [ ] #4 Existe una prueba que falla si una plantilla vuelve a emitir una seleccion de relacion cruzada
- [ ] #5 Los 18 modulos afectados estan revisados, no solo `biller`
- [ ] #6 Esta decidido y escrito si el validador de esquema rechaza tambien un `modulePath` que cruce de contexto, para que el error aparezca al escribir el YAML
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Responder la pregunta abierta del apartado 6 del PRD: medir por que un contexto tolera lo que el otro rechaza. Sin eso no se sabe el alcance real. 2. Modo framework: llevar `isSameBoundedContext` a un sitio que las plantillas puedan consultar y aplicarla en cada punto de emision. 3. Prueba primero, en `packages/cli`. 4. Decidir que se hace con los modulos ya generados que hoy llevan la seleccion. 5. Despues, el validador (opcion C del PRD). Toca `packages/cli` y el contrato de generacion, asi que exige modo framework y consentimiento explicito.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-09-07: encontrado durante la verificacion manual del panel de control de facturacion (`add-biller-billing-control-panel`, grupo 8).

**La primera version de esta tarea diagnosticaba mal, y se corrige aqui en vez de dejarlo pasar.** Decia que la mutacion de lanzamiento falla y que no se crea ninguna ejecucion: es FALSO. La mutacion funciona, la ejecucion se crea y el pipeline entero corre. Lo que fallaba era el refresco del listado que el panel lanza justo despues, y de ahi venia el sintoma que se observo. Tambien era falso que el backend traduzca la SELECCION GraphQL a una peticion de relacion: la clausula `with` de Drizzle se deriva exclusivamente de `queryStatement.relations`, y eso lo pone la COLUMNA del listado, no el fragmento. Se comprobo leyendo la cadena entera de lectura. Un arreglo aplicado en el handler de lanzamiento por ese diagnostico erroneo era inerte y se ha revertido.

**Lo local ya esta parcheado; el defecto de fondo no.** En `biller/billing-run` se retiraron la columna Cuenta y el bloque de navegacion del fragmento, y `frontend/src/app/domains/admin/apps/biller/billing-run/billing-run.cross-context.spec.ts` vigila que un regenerado no los devuelva — porque las dos ediciones son BORRADOS, y un borrado no tiene region de personalizacion donde vivir. Esa guardia protege un modulo de dieciocho. Los otros diecisiete siguen expuestos.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-08 12:50
---
Bloqueado: sin triage completo (falta tier, lane o path).
---

created: 2026-09-08 12:57
---
Triage completado en sesion interactiva (2026-09-08): faltaban lane: y path:. Se anaden lane:frontier (obligatorio con tier:complex) y path:sdd (toca el contrato de generacion). Se anade la linea Test command:, que guard 1 exige en los dos carriles. Hecho verificado que cambia el plan: packages/cli/ esta en FORBIDDEN_PATHS (scripts/backlog/close.ts:77) en los dos carriles, asi que ni esta tarea ni T-4.2/T-4.4 son despachables; se trabajan en sesion interactiva y en modo framework. La tarea queda descompuesta en T-4.1 (medicion), T-4.2 (arreglo del generador), T-4.3 (los 18 modulos) y T-4.4 (validador de esquema). Campo 'allowed new artifacts' deliberadamente VACIO: llevar isSameBoundedContext a un sitio compartido y anadir una regla al validador cambian el contrato de generacion, y esa autorizacion la da una persona en la sesion, no esta tarea.
---

created: 2026-09-08 12:59
---
Desbloqueada: el triage esta completo (tier, lane, path, bc) y la tarea esta descompuesta. Va a 'To Do', no a 'Queued', porque no es despachable: el trabajo lo hace una persona en sesion interactiva, en modo framework. Primer paso: T-4.1.
---

created: 2026-09-09 05:54
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 15.3h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-09 13:24
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 4.0h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-09 17:26
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 4.0h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-09 21:29
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 4.1h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-10 05:58
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 8.5h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-10 10:03
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 4.1h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-10 14:05
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 4.0h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-10 18:05
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 4.0h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-10 22:10
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 4.1h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-11 02:10
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 4.0h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-11 06:10
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 4.0h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-11 10:12
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 4.0h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-11 16:44
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 6.5h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-11 20:48
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-4/, y con updated_date de hace 4.0h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---
<!-- COMMENTS:END -->
