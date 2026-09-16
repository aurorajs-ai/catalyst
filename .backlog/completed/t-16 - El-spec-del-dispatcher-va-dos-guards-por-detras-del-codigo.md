---
id: T-16
title: El spec del dispatcher va dos guards por detras del codigo
status: Done
assignee: []
created_date: '2026-09-08 15:33'
updated_date: '2026-09-11 13:22'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-14
priority: medium
type: docs
ordinal: 62500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`openspec/specs/backlog-task-dispatcher/spec.md` describe la cadena de guards del dispatcher y va DOS por detras del codigo.

- Linea ~150: "Requirement: Six dispatch guards over the selected task", y enumera seis. La cadena real tiene ocho: el guard 1b (composicion de permisos) entro sin delta de spec, y el guard 4b (`missing-parent-branch`, T-14) tampoco lo trae.
- Lineas ~198-213, "Slot acquisition and branch resolution": describe la resolucion de rama sin mencionar que desde T-14 LANZA cuando la rama del padre falta en el remoto, en lugar de caer a `origin/main`.

Un spec que va por detras del codigo no es documentacion incompleta: es documentacion que MIENTE al siguiente lector, y el siguiente lector aqui es un agente que la trata como contrato.

Hallado por la revision adversaria de T-14 (defecto D7). El guard 1b sento el precedente de entrar sin delta, asi que esto es deuda acumulada, no un olvido de T-14.

Ojo con la via: sincronizar un spec principal es trabajo del flujo opsx (`/opsx:sync`), no una edicion a mano del fichero. Decidir eso es parte de la tarea.

Test command: pnpm test:backlog

Files to touch:
- openspec/specs/backlog-task-dispatcher/spec.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El spec enumera los ocho guards reales, en el orden en que corren
- [x] #2 La seccion de resolucion de rama dice que lanza cuando falta la rama del padre, y por que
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
2026-09-11 lote task/T-34: spec enumera los diez guards reales en orden (1,1c,1d,1b,2,3,4,4b,5,6) verificados contra guards.ts evaluateGuards; seccion 'Slot acquisition and branch resolution' documenta el throw de slots.ts resolveBranch; openspec validate --specs OK. La nota 'Dispatch, paso a paso' del diagrama del usuario tambien dice seis: la actualiza el.

PR: https://github.com/avvale/aurora-catalyst/pull/154 (lote, rama task/T-34)
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
openspec/specs/backlog-task-dispatcher/spec.md enumerates the ten real guards in order and documents the throw on a missing parent branch. PR #154.
<!-- SECTION:FINAL_SUMMARY:END -->
