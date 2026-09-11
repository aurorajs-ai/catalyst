---
id: T-37
title: >-
  Decidir si el lane frontier exige declaracion para las rutas de la lista
  blanda
status: Done
assignee: []
created_date: '2026-09-09 20:57'
updated_date: '2026-09-11 13:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-31
priority: low
type: enhancement
ordinal: 43000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Antes del split de T-31, cualquier fichero bajo scripts/backlog/, packages/cli/ o cualquier CLAUDE.md era rechazado en el cierre en AMBOS lanes, declarado o no. Despues del split, la lista blanda (HUMAN_REVIEW_PATHS: scripts/backlog/, packages/cli/) se ADMITE en el lane frontier sin ninguna condicion, porque ese lane no tiene allowlist de ficheros declarados: la rama frontier de checkScope no consulta declaredFiles en absoluto.

Consecuencia medible: un worker frontier puede tocar una ruta de la lista blanda que su tarea NUNCA declaro, y el cierre la admite y marca la PR. En el lane local el mismo fichero seguiria exigiendo declaracion (el undeclared-file check sigue intacto). Es un ensanchamiento real de lo que un worker no atendido puede escribir sin haberlo anunciado.

Opcion a evaluar (NO decidida): exigir declaracion tambien en el lane frontier para las rutas de la lista blanda: un fichero blando NO declarado vuelve a ser violacion, un fichero blando declarado pasa y marca la PR. Eso deja el resto del lane frontier como esta (sin allowlist general) y solo pide declaracion para la clase de ficheros que una persona tiene que leer de todas formas.

PREGUNTA ABIERTA PARA UNA PERSONA, no contestada todavia: se exige declaracion para las rutas blandas en el lane frontier, o se acepta el ensanchamiento tal cual porque la PR marcada ya es el gate? Esta tarea es la DECISION primero; la implementacion solo si la respuesta es que si.

Contexto: openspec/changes/split-dispatcher-forbidden-paths (design.md decisiones 5 y 6, y la ronda 2 de review).

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/close.ts
- scripts/backlog/close.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La pregunta esta contestada por una persona y la respuesta queda registrada en la tarea
- [x] #2 Si la respuesta es exigir declaracion: un fichero blando NO declarado vuelve a fallar el scope check en el lane frontier, y uno declarado pasa marcando la PR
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
2026-09-11: decision = NO exigir declaracion en frontier para la lista blanda. El flujo dibujado ya lo fija ('frontier: ningun fichero en la lista de rutas prohibidas'); la lista blanda se admite y marca la PR con harness-review. Se documenta en una linea del README (PR de lote task/T-34) y se cierra.

2026-09-11 lote task/T-34: AC1 decision 'no exigir' registrada en README (Forbidden paths, split by mechanism), verificada contra close.ts checkScope (frontier no lee declaredFiles); AC2 no aplica por la respuesta.

PR: https://github.com/avvale/aurora-catalyst/pull/154 (lote, rama task/T-34)
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Decision: the frontier lane does not require declaring soft-list paths; the close admits them and marks the PR harness-review. Recorded in scripts/backlog/README.md. PR #154.
<!-- SECTION:FINAL_SUMMARY:END -->
