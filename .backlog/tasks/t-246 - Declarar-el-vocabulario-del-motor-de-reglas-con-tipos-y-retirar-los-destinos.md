---
id: T-246
title: Declarar el vocabulario del motor de reglas con tipos y retirar los destinos
status: Done
assignee: []
created_date: '2026-10-07 11:01'
updated_date: '2026-10-07 20:12'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:rules-engine'
milestone: m-17
dependencies: []
references:
  - openspec/changes/add-rules-engine-decision-tables
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: low
type: feature
ordinal: 117001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el vocabulario del motor (campos y acciones) no declara tipos, así que el panel solo podría pedir JSON a un usuario de negocio. Además, los buzones y códigos de destino son un concepto de IAG7 metido en el núcleo genérico.
Evidencia: automation-rules-engine-declaration.dto.ts (sin tipos; destinations en el contexto de la acción); BR-AUTOMATION-RULES-ENGINE-010; exploración de T-139 (cambio add-rules-engine-decision-tables).
Hecho cuando: cada campo declara su tipo de valor, cada acción declara sus parámetros tipados con opciones resueltas por el backend, y los destinos ya no existen en el motor.

Test command: pnpm --filter aurora-back test src/@app/automation/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un campo declara su tipo de valor y una acción declara sus parámetros tipados en la declaración del registro
- [x] #2 Una consulta genérica devuelve las opciones de un parámetro de tipo referencia, con búsqueda, resueltas por el contexto que lo declara
- [x] #3 Los buzones, los códigos de destino y destinations del contexto de la acción ya no existen, y BR-010 queda derogada
- [x] #4 El fixture declara un vocabulario de prueba que imita las acciones del PRD (reenviar, retener N días, asociar a un socio, pasar a estado)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Consentimiento del propietario (2026-10-07, sesión de T-139): a la pregunta «¿Das tu consentimiento explícito a estos seis artefactos (A1–A6 de openspec/changes/add-rules-engine-decision-tables/proposal.md) para pasar a /opsx:apply con T-246?» respondió «si».

Tarea 1.3 (medido 2026-10-07 con pnpm db:query en la BD de desarrollo): 18 permisos automation.rulesEngineMailbox% / automation.rulesEngineDestinationCode% (incluye DestinationCodeMailbox); 0 vínculos en iam_permission_role.

Evidencia de los criterios (2026-10-07):
- #1: automation-rules-engine-declaration.dto.ts (valueType de campo; parameters tipados de acción); validador y registrador sincronizan los metadatos (BR-AUTOMATION-RULES-ENGINE-011).
- #2: consulta automation/rules-engine-entity/get-options (GraphQL y REST, búsqueda, máximo 50), handler automation-get-options-rules-engine-entity.handler.ts; e2e rules-engine-capability (incluye 401 anónimo).
- #3: tablas, permisos (migración --custom de purga) y destinations del contexto eliminados; BR-010 derogada (y BR-006 sustituida por BR-011).
- #4: fixture-rules-engine.registration.ts declara FORWARD (EMAIL_LIST), HOLD (NUMBER), ASSOCIATE_PARTNER (OPTIONS), FAIL y MOVE_TO_STATE.
DoD: tests acotados 25 ficheros / 247 correctos; e2e 72/72; Prettier limpio salvo graphql.ts y snapshot.json, salida de herramientas ya sin formatear en main; lint de barrels sin violaciones blocking; judgment-day APPROVED.
PR: https://github.com/avvale/aurora-catalyst/pull/414

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #414
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-07 20:12
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
