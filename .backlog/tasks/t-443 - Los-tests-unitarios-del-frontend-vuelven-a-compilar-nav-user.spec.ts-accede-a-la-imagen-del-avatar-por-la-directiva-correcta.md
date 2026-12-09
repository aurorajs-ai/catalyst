---
id: T-443
title: >-
  Los tests unitarios del frontend vuelven a compilar: nav-user.spec.ts accede a
  la imagen del avatar por la directiva correcta
status: Done
assignee: []
created_date: '2026-11-23T11:33:00Z'
updated_date: '2026-11-23T22:02:00Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:iam
milestone: m-25
dependencies: []
priority: medium
type: bug
ordinal: 317001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`pnpm --filter aurora-front test` no compila en `main` (medido el 2026-11-23 durante 13.4 de T-433.2). El error es TS7053 en `nav-user.spec.ts:83`: el helper `loadAvatarImage` lee `avatar['_image']` sobre `HlmAvatar`, pero `HlmAvatar` no hereda de `BrnAvatar`: lo aplica como `hostDirectives`, así que la propiedad no existe en su tipo. Un error de compilación detiene el bundle de tests entero, así que hoy no se ejecuta ningún test unitario del frontend.

El spec y `hlm-avatar.ts` son idénticos en `origin/main` y en `origin/task/T-433`. Ningún workflow de CI ejecuta `pnpm --filter aurora-front test`, por eso el fallo no se vio.

El helper debe llegar a la directiva de imagen de Brain (`BrnAvatarImage`, que es la que tiene `_image` / `_onLoad`) por la vía que exponga la versión instalada (`@spartan-ng/brain` 1.9.0), por ejemplo consultando la directiva con `By.directive(...)` en lugar de pasar por `HlmAvatar`.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/layout/sidebar/nav-user.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/layout/sidebar/nav-user.spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 nav-user.spec.ts compila y sus tests pasan con el Test command de la tarea
- [x] #2 pnpm --filter aurora-front test compila el bundle completo; el resultado de la suite completa queda registrado en las notas
- [x] #3 Procesos y reglas de negocio de iam revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #4 Manual de iam revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Evidencias (2026-11-23, rama task/T-443, commit 6217c42e5):
- AC1: Test command de la tarea → 1 fichero, 11 tests pasados.
- AC2: pnpm --filter aurora-front test compila el bundle completo → 284 ficheros, 4105 tests pasados, exit 0. La primera ejecución dio 1 fallo con la misma causa en account-profile-dialog.component.spec.ts:475 (TypeError avatar._image is not a function); el usuario aprobó corregirlo en esta tarea.
- AC3: sin cambios. El diff toca solo dos .spec.ts y no cambia comportamiento de iam; no afecta a procesos ni a reglas de negocio.
- AC4: sin cambios. El diff no cambia nada visible para el usuario; el manual de iam no se toca.
- DoD: Prettier sin cambios en el diff; hr:lint-barrels sin violaciones en los ficheros staged (39 hallazgos previos fuera del diff).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #765
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-23T22:02:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
