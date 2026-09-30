---
id: T-223
title: Renombrar la sesión a la tarea que nombra el prompt
status: Done
assignee: []
created_date: '2026-09-30 08:32'
updated_date: '2026-09-30 11:06'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:harness'
dependencies: []
priority: medium
type: enhancement
ordinal: 95001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la sesión de Claude Code no indica en qué tarea se trabaja; /resume muestra títulos genéricos y nada desincentiva mezclar tareas en una sesión.

Evidencia: petición del propietario (sesión 2026-09-30). Claude no puede ejecutar /rename; Claude Code 2.1.285 acepta hookSpecificOutput.sessionTitle en UserPromptSubmit.

Hecho cuando: un prompt que nombra una tarea existente deja la sesión titulada con su id.

Test command: pnpm test:hooks

Files to touch:
- .claude/hooks/inject-prompt-context.ts
- .claude/hooks/inject-prompt-context.test.ts
- scripts/backlog/dispatch.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El comando /task T-nn (o T-nn.m) fija el título de la sesión al id verificado mediante hookSpecificOutput.sessionTitle
- [x] #2 Un prompt que nombra una tarea sin el comando /task inyecta su bloque de contexto pero no cambia el título
- [x] #3 Con /task, si la tarea no existe o la CLI de backlog falla, el título no cambia
- [x] #4 Los bloques BR, HR, tarea y skills se siguen inyectando con el mismo contenido, ahora vía additionalContext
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
Ajuste adyacente aprobado por el propietario: el dispatcher (scripts/backlog/dispatch.ts, runInjectPromptContext) leía el stdout del hook como texto plano; ahora parsea additionalContext del sobre JSON. Hallazgo CRITICAL del juez, verificado en dispatch.ts:1908 y prompt.ts:300.

Evidencia de criterios:
- AC1: inject-prompt-context.ts:265 pasa el taskId verificado a buildHookOutput; test de subproceso sessionTitle === T-1; prueba real con claude -p anidado: customTitle "T-127" en el transcript.
- AC2: el hook no guarda estado; cada prompt emite su propio sessionTitle.
- AC3: test de subproceso con backlog falso que sale con 1 → sin sessionTitle (verificado por mutación); tests de buildTaskBlock para tarea ausente.
- AC4: los bloques se concatenan en el mismo orden en additionalContext; línea base byte a byte de BR/HR intacta.
Verificación: pnpm test:hooks 219/219; dispatch.test.ts 163/163; hr:lint-barrels sin hallazgos en el diff; juez ciego + re-juicio APROBADO; /code-review medium: hallazgo único refutado (renombrar al preguntar es la conducta elegida por el propietario).

## Registro de ejecución

- **Modo:** supervisada — toca `.claude/`, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #365

Cambio de requisito del propietario (2026-09-30): renombrar en cualquier mención dispersaba el foco; el título solo cambia con el comando /task T-nn.

Evidencia (criterios tras el cambio a /task):
- AC1: inject-prompt-context.ts:265 + isTaskCommand (:270); test de subproceso `/task t-1` → sessionTitle T-1.
- AC2: test de subproceso `trabajemos t-1` → bloque de tarea presente, sin sessionTitle.
- AC3: test de subproceso `/task t-1` con backlog falso que falla → sin sessionTitle.
- AC4: orden BR→HR→tarea→skills en additionalContext; tests de orden y de payload exacto.
Verificación: pnpm test:hooks 222/222; re-juicio APROBADO sin hallazgos.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-30 11:06
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
