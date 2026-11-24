---
id: T-368
title: Una entidad puede tener una máquina de estados por campo
status: Done
assignee: []
created_date: '2026-11-05T19:37:00Z'
updated_date: '2026-11-08T08:39:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:automation
dependencies: []
priority: medium
type: enhancement
ordinal: 240001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una entidad solo puede tener una máquina de estados. La factura ya usa la suya en stateId y necesita otra para el estado que informa el ERP (contabilizada, pagada, anulada).
Evidencia: state-machine-machine.aurora.yaml (entityType con index unique: «a consuming entity has exactly one machine»); el registrador, el lector (findStateByCode) y el transicionador resuelven la máquina solo por entityType (backend/src/@bridges/automation/state-machine/adapters/).
Decisión de la sesión (2026-11-05): clave única compuesta entityType + field, donde field es la columna que gobierna la máquina (stateId, erpStatusId). Las máquinas actuales toman field = stateId. Consumidores hoy: fixture y purchase-invoice-header. Un futuro filtro por select en el listado (T-255) pedirá los estados de (entityType, field).

Experimento: vía directa con plan (doc-14). Escribir el Implementation Plan antes de la primera delegación. Antes de push: node scripts/packager/publish.mjs si cambia código espejado.

Test command: pnpm --filter aurora-back test src/@bridges/automation/ src/@app/automation/

Files to touch:
- blueprint/automation/state-machine-machine.aurora.yaml
- blueprint/automation/business-rules/state-machine.md
- blueprint/automation/CONTEXT.md
- backend/src/@app/automation/state-machine-machine/
- backend/src/@api/automation/state-machine-machine/
- backend/src/@bridges/automation/state-machine/
- backend/src/@api/graphql.ts
- backend/src/database/migrations/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@app/fixture/
- backend/.claude/skills/catalyst-automation/SKILL.md
- frontend/src/app/domains/admin/apps/automation/state-machine-machine/
- frontend/src/app/aurora.types.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una máquina se identifica por entityType + field, con índice único compuesto, y una migración asigna field = stateId a las máquinas que ya existen
- [x] #2 El registrador, el lector y el transicionador reciben el campo y resuelven la máquina por entityType + field
- [x] #3 Una misma entidad puede registrar dos máquinas en campos distintos, y una transición en una no cambia la otra
- [x] #4 Los consumidores actuales (fixture y purchase-invoice-header) siguen funcionando con su máquina en stateId
- [x] #5 La skill catalyst-automation documenta la clave entityType + field
- [x] #6 Procesos y reglas de negocio de automation revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Experimento: vía directa con plan (doc-14).

## 1. Consulta de catálogos

- Reglas de negocio (automation): BR-AUTOMATION-STATE-MACHINE-003 (caso 8: «no hay máquina registrada para `entityType`»), -005 (registro «buscados por `entityType` / `code`»), -006 (`entityType` createOnly), -007 (el consumidor guarda el estado en un `stateId`), BR-AUTOMATION-RULES-ENGINE-009 (`MOVE_TO_STATE` resuelve `stateCode` con el lector). Glosario de state-machine.md:35 y CONTEXT.md:11 dicen «`entityType` único / una fila por entidad».
- Ninguna regla enuncia como tal «una máquina por entidad»: no hay contradicción que bloquee; sí hay enunciados que quedan cortos (ver declaraciones).
- Reglas del harness (byPath): HR-CODEGEN-001, HR-BARRELS-002, HR-BRIDGES-001..004, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001, HR-MODULES-001 (blocking); HR-BARRELS-001/003/004/005, HR-MODES-001, HR-ARTIFACTS-001 (informativas). Ningún VIOLATE previsto.

## 2. Declaraciones

- Procesos afectados: None previsto (shape-lifecycle y author-decision-table no cambian de pasos). Se confirma con /processes:check al cerrar.
- Reglas de negocio (se escriben en este PR con business-rules-guard, sin promote; nunca se edita el enunciado de una activa):
  - Nueva: una máquina se identifica por `entityType + field`; una entidad puede tener varias máquinas en campos distintos y una transición en una no cambia la otra.
  - Deroga y sustituye: BR-AUTOMATION-STATE-MACHINE-005 (registro busca por `entityType + field` / `code`), -007 (el consumidor guarda el estado en la columna `field` que declara, no en un `stateId` fijo), -003 solo si su caso 8 cambia de texto (máquina no registrada para `entityType + field`).
  - Deroga y sustituye: BR-AUTOMATION-RULES-ENGINE-009 (`stateCode` = `field:code`; la acción mueve la máquina de ese campo).
  - Mantiene: 001, 002, 004, 006, 008.
- Reglas del harness: COMPLY en todas. HR-CODEGEN-001: los generados se regeneran con `catalyst generate` y los `.origin` se concilian. HR-BRIDGES-*: los puertos siguen en `@bridges/automation/`.

## 3. Diseño

Decisiones tomadas con el usuario (2026-11-07):

- Clave de la máquina: `entityType + field` (varchar, createOnly, NOT NULL), índice único compuesto con `indexName` explícito; desaparece el índice único de `entityType`.
- Registrador, lector y transicionador reciben `field` y resuelven la máquina por `entityType + field`. Sin valor por defecto: el consumidor lo declara siempre (regla de oro 1).
- Motor de reglas, opción A (elegida frente a B «dos parámetros con selector dependiente» y C «el guardado parte el valor»):
  - El binding pasa de `stateMachine?: {...}` a `stateMachines?: { field, readStateId, writeStateId }[]`; campos repetidos se rechazan en el registro.
  - `MOVE_TO_STATE` mantiene un solo parámetro `stateCode`, con valor `field:code` (se divide por el primer `:`).
  - El servicio de opciones devuelve los estados de todas las máquinas de los campos del binding, con etiqueta `<label de la máquina>: <nombre del estado>`.
  - La acción busca el binding del campo, mueve esa máquina y escribe ese campo; el estado de la ejecución se lleva por campo.
  - Motivo: B exige una capacidad nueva del contrato del motor (opciones dependientes) para todas las acciones y sin consumidor; A es reversible con una migración mecánica del JSON.
- Migraciones:
  - Drizzle (generada desde el schema regenerado): añadir `field`; el `migration.sql` añade la columna con `DEFAULT 'stateId'` y después `DROP DEFAULT`, para que el estado final case con el snapshot; cambio de índice único.
  - Migración de datos aparte (`pnpm db:generate --name <x> --custom`): los parámetros guardados de `MOVE_TO_STATE` (acciones de regla y celdas de definición) pasan de `CODE` a `stateId:CODE`.
- Frontend: solo lo que regenera el CLI (columna y campo `field` en el admin de máquinas, `aurora.types.ts`). El panel de reglas no cambia.
- Consumidores: fixture y purchase-invoice-header pasan `field: 'stateId'` en registro, lector, transicionador y binding.
- Estrategia de test: Vitest unitario en adaptadores (lector, registrador, transicionador, validador), servicios de `MOVE_TO_STATE` y de opciones, y specs de los consumidores. Criterio #3 con un test de adaptadores de dos máquinas en la misma entidad, y en el e2e `state-machine-capability` (lo lanza el usuario: BD compartida).
- Runner: `pnpm --filter aurora-back test src/@bridges/automation/ src/@app/automation/` (+ rutas de fixture y business-partner-portal tocadas).

## 4. Pasos (TDD: test en rojo antes de cada implementación)

1. YAML `state-machine-machine.aurora.yaml`: propiedad `field` + índice compuesto; actualizar descripciones. `catalyst generate` back y front; conciliar `.origin`.
2. Migración drizzle de la columna e índice; migración custom de los parámetros de `MOVE_TO_STATE`.
3. Puertos y DTO de declaración con `field`; adaptadores registrador, lector y transicionador por `entityType + field` (tests rojos primero, incluido el de dos máquinas).
4. Binding `stateMachines[]` del motor de reglas, servicio de opciones y `MOVE_TO_STATE` con `field:code` (tests rojos primero).
5. Consumidores fixture y purchase-invoice-header (y sus specs).
6. Reglas de negocio, CONTEXT.md y skill catalyst-automation; regenerar REGISTRY.md.
7. Prettier, barrels lint, tests acotados, `node scripts/packager/publish.mjs` y `pnpm test:packager`.
8. Puerta Complex: judgment-day (dos jueces) con veredicto doble de conformidad, `/processes:check`, `/business-rules:check`, comprobación de requisitos de dominio en contexto nuevo.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de los criterios de aceptación

1. Clave `entityType + field`: `blueprint/automation/state-machine-machine.aurora.yaml:30-48` (índice único compuesto `automation_state_machine_machine_entity_type_field`), schema drizzle `:21`. Migración `20261107212415_state-machine-machine-field` (columna con `DEFAULT 'stateId'`, `DROP DEFAULT`, cambio de índice). Regla BR-AUTOMATION-STATE-MACHINE-009 (caso 9).
2. Puertos con `field`: lector `automation-state-machine-reader.adapter.ts:23-30`, registrador `...registrar.adapter.ts:74-86`, transicionador `...transitioner.adapter.ts:41-49, 85-96, 201-212`. Reglas BR-AUTOMATION-STATE-MACHINE-009 y -010.
3. Dos máquinas en una entidad: unitarios en `automation-state-machine-transitioner.adapter.spec.ts:399-486` (describe «two machines on the same entity type, one per field»), registrador y lector; e2e «records a transition in the machine of its field and leaves the other machine untouched» en `test/acceptance/fixture/state-machine-capability.e2e-spec.ts`. Reglas BR-AUTOMATION-STATE-MACHINE-009 (casos 1, 4, 5) y -011 (caso 7).
4. Consumidores en `stateId`: fixture (`FIXTURE_STATEFUL_ITEM_STATE_FIELD`) y portal (`BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD`); specs del portal y de fixture en verde; e2e `state-machine-capability` y `rules-engine-capability` 141/141 desde el worktree (2026-11-08). Regla BR-AUTOMATION-STATE-MACHINE-011.
5. Skill: `backend/.claude/skills/catalyst-automation/SKILL.md` sección «Machine identity: `entityType` + `field`» (v1.3); REGISTRY.md regenerado.
6. Procesos (`/processes:check`): automation, fixture y business-partner-portal sin cambios. Reglas (`/business-rules:check`): automation actualizados — nuevas BR-AUTOMATION-STATE-MACHINE-009, -010, -011 y BR-AUTOMATION-RULES-ENGINE-031; derogadas STATE-MACHINE-005, -007 y RULES-ENGINE-009; reformuladas sin cambio de significado STATE-MACHINE-003, -004 y RULES-ENGINE-005, -024, -029. business-partner-portal y fixture sin cambios.

## Motor de reglas (opción A, decidida con el usuario el 2026-11-07)

Binding `stateMachines: { field, readStateId, writeStateId }[]`; `MOVE_TO_STATE` con un solo parámetro `stateCode` = `field:code`; opciones de todas las máquinas enlazadas. Migración de datos `20261107212445_move-to-state-state-code-with-field`.

## Verificación

- Tests unitarios backend completos: 634 ficheros, 7604 tests en verde. `test:packager` 509/509. `br:validate` 0 errores, 0 avisos.
- judgment-day ronda 1 (dos jueces): 3 hallazgos graves verificados (limpieza del e2e con FK, texto desfasado en reglas activas, bloque de validación extraíble) + sugerencias de comentarios y manual; corregidos.
- judgment-day ronda 2 (un juez): 4/4 resueltos; 0 hallazgos graves de código; 3 detalles de documentación corregidos (columna Campo en manual y es.json, citas de líneas, sucesora de STATE-MACHINE-007). JUDGMENT: APPROVED.
- Comprobación de requisitos de dominio (doc-14): todos documentados en reglas; las contradicciones que encontró entran en la ronda 1.
- e2e: el primer lanzamiento desde el worktree falló en 5 casos de `MOVE_TO_STATE` (el e2e enviaba `stateCode` sin campo); corregido en `20fefa3d4`; segundo lanzamiento 141/141.

PR: https://github.com/avvale/aurora-catalyst/pull/660. Métricas doc-14: judgment-day ronda 1 = 3 hallazgos graves verificados; ronda 2 = 0 graves (3 detalles de documentación).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #660
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-08T08:39:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
