---
id: T-4
title: El generador emite una relacion cruzada que la capa de datos no puede servir
status: Done
assignee: []
created_date: '2026-09-07 00:50'
updated_date: '2026-09-16 13:48'
labels:
  - 'tier:complex'
  - 'bc:framework'
  - 'kind:bug'
  - 'lane:frontier'
  - 'path:sdd'
milestone: m-1
dependencies: []
references:
  - .backlog/archive/docs/T-4/PRD-RELACIONES-CRUZADAS.md
  - packages/cli/src/generator/domain/relations-builder.ts
  - backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md
priority: high
type: bug
ordinal: 125
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Un agregado puede declarar en su YAML una relacion hacia otro bounded context, y el generador la emite en TODAS las capas menos en la unica que tiene que resolverla. El documento de referencia es `.backlog/archive/docs/T-4/PRD-RELACIONES-CRUZADAS.md`, escrito y luego corregido con mediciones; esta tarea es su entrada en el backlog, no su duplicado.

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
- [x] #1 Esta confirmado, con una medicion y no con una lectura, que decide si un caso revienta o calla; y con eso, cuantos de los 30 estan en cada grupo
- [x] #2 El generador no emite seleccion de relacion ni entrada `type: 'relation'` cuando el destino cruza de contexto, y si emite siempre el escalar de clave ajena
- [x] #3 Ninguna columna de ningun listado muestra un valor vacio por una relacion que el backend no puede resolver: o el dato se resuelve, o la columna no existe
- [x] #4 Existe una prueba que falla si una plantilla vuelve a emitir una seleccion de relacion cruzada
- [x] #5 Los 18 modulos afectados estan revisados, no solo `biller`
- [x] #6 Esta decidido y escrito si el validador de esquema rechaza tambien un `modulePath` que cruce de contexto, para que el error aparezca al escribir el YAML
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

2026-09-13, intento de cierre del padre: NO se ejecutaron las puertas. La premisa del brief es falsa: la rama task/T-4 está en ae3ae463c (2026-09-08, merge de AU-4.1, fuera del linaje de origin/main) y no contiene nada de T-4. Las subtareas fusionaron contra main (PR #117 T-4.1, #165 T-4.3, #166 T-4.4; T-4.2 = change archivado openspec/changes/archive/2026-09-09-generate-cross-bc-drizzle-relations, con SPEC CONFORMITY, /security-review y judgment-day ya cerrados en su tasks.md). Además, las AC #2 y #4 contradicen el diseño elegido en T-4.2 (resolver la relación cruzada en vez de dejar de emitirla). Detalle y preguntas en el informe del intento.

2026-09-13 cancelacion manual del intento automatico de cierre del padre: la rama task/T-4 esta 478 commits por detras de main y su unico contenido propio son 12 lineas mas antiguas que las de main; un cierre desde ella abriria una PR que revertiria main. El padre se cierra a mano tras borrar la rama.

2026-09-13 cierre a mano del padre. AC1 (T-4.1, PR #117): medido que no existe modo silencioso en la guarda; la diferencia la marca si la relacion esta en el esquema fusionado. AC2 (T-4.2): resuelto al reves de como se redacto: el generador EMITE el lado que sirve la relacion (crossBcRelations, isCrossBc) en vez de suprimir la seleccion; las 18 referencias alcanzables resuelven. AC3 (T-4.3, PR #165): business-partner pide la relacion; billing-run recupera la columna; hub/app elimina la suya (BR-HUB-APP-003); marcador relationCell en las columnas cruzadas de cardinalidad uno. AC4 (T-4.3): guardian app.cross-context.spec.ts para el unico borrado; billing-run con guardian positivo por AST. AC5 (T-4.3): inventario de las 30 referencias con veredicto en las notas de T-4.3. AC6 (T-4.4, PR #166): no se rechaza cruzar; se rechaza un modulePath cuyo YAML destino no existe, al generar. Las cuatro subtareas entraron en main por PR propia; la rama task/T-4 (478 commits por detras, 12 lineas mas antiguas que main) borrada sin PR.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (needs-guidance)
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: corrección de triaje
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-4/intento-1

2026-09-16 intento 2 de cierre del padre: sin trabajo que verificar. La rama task/T-4 apunta a 70fd8e585, el mismo commit que origin/main, y el diff acumulado esta vacio. Las seis AC ya estaban marcadas por el cierre a mano del 2026-09-13, y las puertas del change archivado 2026-09-09-generate-cross-bc-drizzle-relations constan en su tasks.md: 10.1 y 12.1 marcadas, 7.4 aplazada a T-21, 7.6 abierta. El despacho reabrio una tarea ya cerrada a mano; se devuelve como needs-guidance.

2026-09-16 intento 3 de cierre del padre: nada cambio desde el intento 2. La rama task/T-4 solo suma a origin/main el commit e927f07d7, un autoguardado vacio sin ficheros. El reintento empezo unos 5 minutos despues del bloqueo del intento 2 y sin respuesta a sus preguntas, lo que apunta a un bucle automatico de cierre del padre. No se ejecuto ninguna puerta y no se toco codigo, git ni estado.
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

created: 2026-09-12 22:04
---
needs-guidance
No cerré T-4. No ejecuté las puertas de verificación y no marqué ningún criterio de aceptación. El brief dice que la rama `task/T-4` acumula el trabajo de las subtareas, y eso es falso.

## Qué medí

1. **La rama `task/T-4` está desfasada y no tiene nada de T-4.**
   - Su HEAD es `ae3ae463c`, del 2026-09-08: el merge del PR #113 de `task/AU-4.1`.
   - `git merge-base --is-ancestor HEAD origin/main` sale con código 1. La historia de `main` se reescribió cuando el prefijo pasó de `AU-` a `T-` (`01039099a`).
   - El diff frente a `origin/main` solo trae los ficheros de AU-4.1 (`graphql.ts` y `account.resolvers.ts` de `iam`). `main` ya tiene ese contenido; solo cambian 2 líneas del renombrado.
   - Ningún fichero de `packages/cli/src/generator/` cambia en la rama.

2. **Las subtareas fusionaron contra `main`, no contra `task/T-4`.**
   - T-4.1: PR #117 (`907d45877`).
   - T-4.2: está en `main` como el change `openspec/changes/archive/2026-09-09-generate-cross-bc-drizzle-relations`, ya archivado.
   - T-4.3: PR #165 (`6c40ac449`).
   - T-4.4: PR #166 (`4a1a6958c`).

3. **Las puertas del change ya se ejecutaron cuando se archivó.** Su `tasks.md` en `origin/main` recoge la evidencia:
   - 10.1 SPEC CONFORMITY: encontró un fallo real (faltaba comprobar el lado propietario) y se corrigió con TDD.
   - 11.1 `/security-review`: un hallazgo MEDIUM, aplazado a T-22.
   - 12.1 `judgment-day`: APPROVED en la segunda ronda.
   - Quedan abiertos a propósito: 7.4 (pasa a T-21) y 7.6 (la prueba de arranque de DI nunca se ejecutó y espera a una persona con el entorno de desarrollo).

4. **Las AC #2 y #4 de T-4 contradicen el diseño que se eligió.**
   - Piden que el generador deje de emitir la relación entre contextos, y una prueba que falle si una plantilla vuelve a emitirla.
   - T-4.2 hizo lo contrario: el generador ahora emite la relación en `crossBcRelations`, así que el backend sí puede resolverla.
   - La AC #3 ("o el dato se resuelve, o la columna no existe") sí encaja con ese diseño.

## Por qué paré

- Si ejecuto las puertas sobre el diff de `task/T-4`, reviso código que no es de T-4.
- Si las ejecuto sobre `main`, repito puertas que ya se cerraron. Además, el brief pide expresamente el diff de la rama.
- Si el cierre abre el PR `task/T-4` → `main`, ese PR lleva un diff viejo de AU-4.1 y nada del change.

Añadí una nota con este hallazgo en T-4. No toqué git, el estado, las AC ni el código.

## Preguntas para la persona que revisa

1. **¿Cómo se cierra T-4?** Recomiendo cerrarla a mano como `Done`, porque sus cuatro hijas están `Done` y en `main`. Antes, borrar la rama `task/T-4`: si queda, un cierre a mano puede volver atrás por esa rama. Otra opción es rehacer la rama desde `origin/main` y volver a despachar; así el PR sale vacío.
2. **¿Qué se hace con las AC #2 y #4?** Recomiendo cambiarlas para que describan el diseño real: la relación se resuelve, y hay una prueba que lo vigila. Otra opción es marcarlas como sustituidas por la decisión de T-4.2. Tal como están escritas, no se pueden marcar con honestidad.
3. **¿Quién cierra la tarea 7.6 del change archivado?** Hay que ejecutar `app.e2e-spec` en

(pregunta truncada; ver el log del intento)
Rama: task/T-4
Log: .backlog/.dispatch/T-4/intento-1/run.log
Rutas prohibidas que el intento dejó en el slot (el reintento las restaura; revísalas a mano): packages/cli/src/templates/frontend/application/src/@aurora/modules/graphql/graphql.spec.ts, packages/cli/src/templates/frontend/application/src/@aurora/modules/graphql/graphql.ts, packages/cli/src/templates/frontend/packages/iam/src/app/domains/admin/apps/iam/account/data-access/account.resolvers.spec.ts, packages/cli/src/templates/frontend/packages/iam/src/app/domains/admin/apps/iam/account/data-access/account.resolvers.ts, packages/cli/src/templates/frontend/packages/iam/src/app/domains/admin/apps/iam/account/features/account-detail.component.spec.ts
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-16 10:42
---
needs-guidance
No cerré T-4 porque no hay nada que cerrar. El despacho abrió de nuevo una tarea que una persona ya cerró a mano el 2026-09-13. No ejecuté ninguna puerta, no cambié código y no toqué git ni el estado. Solo añadí una nota a la tarea.

## Qué medí

- **La rama `task/T-4` es igual que `main`.** Las dos apuntan a `70fd8e585`, el merge del PR #233. El diff acumulado de `git diff --stat origin/main...HEAD` está vacío, así que las puertas no tienen nada que revisar.
- **Las seis AC ya están marcadas.** El cierre a mano del 2026-09-13 las marcó con su evidencia. El resumen final dice: «Padre cerrado a mano… Rama task/T-4 obsoleta borrada; sin PR propia».
- **Las puertas del change ya se ejecutaron.** En `openspec/changes/archive/2026-09-09-generate-cross-bc-drizzle-relations/tasks.md`:
  - 10.1 SPEC CONFORMITY está marcada (línea 123).
  - 12.1 `judgment-day` está marcada (línea 208).
  - 7.4 queda aplazada a T-21 (línea 53).
  - 7.6 sigue abierta (línea 55): nadie ejecutó `app.e2e-spec` después del cambio.

## Por qué paro

- Con el diff vacío, el cierre intentaría abrir un PR `task/T-4` → `main` sin commits.
- Si marco `completed`, no añado evidencia nueva: las AC ya estaban marcadas antes de este intento.
- Esto parece el fallo que ya pasó antes: alguien cierra una tarea a mano como `Done`, y una rama `task/<id>` que sigue viva la vuelve a abrir. La rama se borró el 2026-09-13, pero ahora existe otra vez, creada desde `main`.

## Preguntas para la persona que revisa

1. **¿Pasa T-4 otra vez a `Done` a mano?** Recomiendo que sí. Antes, borre la rama `task/T-4` y compruebe que nada vuelve a poner la tarea en `Queued`.
2. **¿Quién cierra la tarea 7.6 del change archivado?** Es la prueba de arranque de DI (`app.e2e-spec`), y necesita a una persona con el entorno de desarrollo. Recomiendo abrir una tarea propia para ella y no dejarla como condición del padre.

En resumen: T-4 ya estaba cerrada, la rama es igual que `main` y no hay nada que verificar. Hay que volver a pasarla a `Done` a mano y averiguar por qué el despacho la abrió de nuevo.

status: needs-guidance
Rama: task/T-4
Log: .backlog/.dispatch/T-4/intento-2/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-16 10:47
---
needs-guidance
No cerré T-4 porque sigue sin haber nada que cerrar. El motivo del bloqueo anterior no se corrigió, y el reintento repite la misma situación. No ejecuté ninguna puerta, no cambié código y no toqué git ni el estado. Solo añadí una nota a la tarea.

## Qué medí

- **El diff frente a `main` está vacío.** La rama `task/T-4` tiene un solo commit que no está en `origin/main`: `e927f07d7` («wip dispatcher auto-save»). Ese commit no cambia ningún fichero, y `git diff --stat origin/main...HEAD` no muestra nada.
- **La tarea está igual que en el intento 2.** Las seis AC ya están marcadas desde el cierre a mano del 2026-09-13. El resumen final dice que la rama `task/T-4` se borró y que el padre no tiene PR propia.
- **Las puertas del change ya se ejecutaron.** Constan en `openspec/changes/archive/2026-09-09-generate-cross-bc-drizzle-relations/tasks.md`: SPEC CONFORMITY (10.1) y `judgment-day` (12.1) están marcadas. No hay código nuevo que revisar.
- **Nadie respondió al bloqueo anterior.** El intento 2 se bloqueó a las 10:42 UTC. El autoguardado de este intento es de las 10:42 UTC, y la tarea se actualizó a las 10:47 UTC. Eso deja unos 5 minutos sin respuesta a las preguntas. Mi hipótesis es que el reintento es automático: el despacho ve que todas las hijas están `Done` y vuelve a lanzar el cierre del padre.

## Por qué paro

- Si marco `completed`, el cierre abre un PR `task/T-4` → `main` con un solo commit vacío. Ese PR no aporta nada y ensucia `main`.
- Si vuelvo a bloquear y nadie corta la causa, el despacho puede repetir el ciclo sin fin.

## Preguntas para la persona que revisa

1. **¿Pasa T-4 a `Done` a mano?** Recomiendo que sí, en este orden:
   1. Borre la rama `task/T-4`.
   2. Pase la tarea a `Done`.
   3. No la mueva a `Queued`.
2. **¿Por qué el despacho vuelve a lanzar el cierre de un padre que ya se cerró a mano?** Recomiendo buscar la regla que pone en cola el cierre de un padre cuando todas sus hijas están `Done`. Esa regla debe saltar un padre que ya tiene resumen final o que ya pasó por `Done`. Esto es un incidente real del harness, y merece su propia tarea `bc:harness`.
3. **¿Quién cierra la tarea 7.6 del change archivado?** Es la prueba de arranque de DI (`app.e2e-spec`), y necesita a una persona con el entorno de desarrollo. Recomiendo abrir una tarea propia para ella.

En resumen: T-4 ya está cerrada y la rama no trae cambios. Hay que pasarla a `Done` a mano, sin volver a ponerla en cola, y averiguar por qué el despacho sigue lanzando su cierre.

status: needs-guidance
Rama: task/T-4
Log: .backlog/.dispatch/T-4/intento-3/run.log
Se agotaron los 3 intentos de dispatch; revisa el fallo manualmente, no se reintentará solo.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Padre cerrado a mano tras las cuatro subtareas (T-4.1 #117, T-4.2, T-4.3 #165, T-4.4 #166). El generador emite y sirve las relaciones cruzadas (crossBcRelations); los listados con columna cruzada piden la relacion y marcan la ausente; hub/app elimina su columna irresoluble; un modulePath sin YAML destino falla al generar. Rama task/T-4 obsoleta borrada; sin PR propia.
<!-- SECTION:FINAL_SUMMARY:END -->
