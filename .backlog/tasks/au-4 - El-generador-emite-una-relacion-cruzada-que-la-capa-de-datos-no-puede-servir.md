---
id: AU-4
title: El generador emite una relacion cruzada que la capa de datos no puede servir
status: Blocked
assignee: []
created_date: '2026-09-07 00:50'
updated_date: '2026-09-08 12:50'
labels:
  - 'tier:complex'
  - 'bc:framework'
  - 'kind:bug'
dependencies: []
references:
  - docs/PRD-RELACIONES-CRUZADAS.md
  - packages/cli/src/generator/domain/relations-builder.ts
  - backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md
priority: high
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Un agregado puede declarar en su YAML una relacion hacia otro bounded context, y el generador la emite en TODAS las capas menos en la unica que tiene que resolverla. El documento de referencia es `docs/PRD-RELACIONES-CRUZADAS.md`, escrito y luego corregido con mediciones; esta tarea es su entrada en el backlog, no su duplicado.

**Alcance medido:** 30 referencias cruzadas, 12 parejas de contextos, unos 18 modulos. No es un caso aislado de `biller`.

**El origen esta confirmado, no supuesto.** `packages/cli/src/generator/domain/relations-builder.ts:146` salta la relacion a proposito (`if (!isSameBoundedContext(schema, property)) return null;`), y hace bien: el esquema que recibe `defineRelations` contiene unicamente las tablas del propio contexto, y ninguno de los doce `*.relations.ts` importa una tabla ajena. Lo incoherente es que las otras capas la prometan: el YAML, el field schema, el fragmento GraphQL y las columnas del listado. La regla existe en un solo sitio y no viaja.

**Dos modos de fallo, los dos medidos en la aplicacion corriendo. Que decide cual te toca NO esta identificado, y esa es la primera pregunta a responder.**

- **Ruidoso.** `/biller/billing-run` pedia `relations: { launchedByAccount: true }` y el servidor rechazaba la consulta entera con `Unknown relation`. Cero filas, y la tabla decia "No se encontraron procesos" sobre cinco que si estaban en la base de datos.
- **Silencioso.** `/business-partner-portal/supplier-document` pide `relations: { tenant: true, ... }`, el servidor responde `total: 1` SIN ningun error, y la columna Tenant sale en blanco. `tenant` tampoco esta declarada en las relaciones de ese contexto.

La sospecha esta en `assertKnownRelations` (`packages/core-back/.../drizzle-base.repository.ts`), que empieza con `if (!tableRelations) return;`: si el registro de relaciones no resuelve la tabla del agregado, la comprobacion se salta y la relacion desconocida se ignora. Sin confirmarlo, cualquier estimacion de cuantos de los 30 casos revientan es una conjetura.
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
<!-- COMMENTS:END -->
