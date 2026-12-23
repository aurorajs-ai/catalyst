---
id: T-525
title: El TDD depende de si cambia el comportamiento, también en las tareas Minor
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-23T08:51:30Z'
updated_date: '2026-12-23T10:13:54Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:harness
dependencies: []
priority: medium
type: chore
ordinal: 397001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una tarea Minor nunca lleva TDD, aunque corrija un error, así que el mismo error puede volver sin que nadie lo note.
Evidencia: `CLAUDE.md`, «Quality Gates by Task Weight», fila Minor (TDD: No) y «Objective exemptions: Minor changes (no logic to test)»; `.claude/skills/catalyst-user-manual/SKILL.md`, «A Minor does not change behavior». No hay un incidente medido: es una decisión del propietario del 23-12-2026.
Hecho cuando: decide el comportamiento y no el tamaño. Un cambio que altera el comportamiento de código escrito a mano lleva TDD en cualquier tier; textos, traducciones, documentación, comentarios, formato y ajustes solo visuales no.

Límites: son cambios de texto sobre frases existentes, sin hooks, scripts ni secciones nuevas. Minor sigue sin SDD, sin tarea obligatoria y sin revisión con contexto nuevo. El espejo de `packages/cli/src/templates/` se regenera con `node scripts/packager/publish.mjs`, nunca a mano.

Test command: pnpm test:packager

Files to touch:
- CLAUDE.md
- .claude/skills/catalyst-user-manual/SKILL.md
- .claude/commands/polish.md
- openspec/config.yaml
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 «Quality Gates by Task Weight» y «TDD forwarding» de CLAUDE.md exigen TDD cuando cambia el comportamiento de código escrito a mano, en cualquier tier; al corregir un error, la prueba que lo reproduce se escribe y se ve fallar antes
- [x] #2 CLAUDE.md mantiene la exención del código generado y dice que un arreglo Minor que no se puede probar de forma razonable lo declara en la PR con el motivo, sin una prueba vacía
- [x] #3 «Exception — dispatched Minor» deja de presentar el TDD como excepción y conserva solo la revisión
- [x] #4 catalyst-user-manual ya no afirma que una Minor no cambia el comportamiento
- [x] #5 polish.md pide la prueba que falla antes de aplicar un arreglo que corrige un comportamiento; los ajustes visuales siguen igual
- [x] #6 openspec/config.yaml revisado: sin cambios | ajustado si contradice la regla nueva
- [x] #7 Una búsqueda de «Minor» y «TDD» en CLAUDE.md, .claude/, openspec/config.yaml y scripts/backlog/ no encuentra ningún texto que contradiga la regla
- [x] #8 Espejo del packager regenerado con scripts/packager/publish.mjs
- [x] #9 Procesos y reglas de negocio de harness revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #10 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia de los criterios (commit 33234b057c):
- #1 y #2: CLAUDE.md, tabla de «Quality Gates by Task Weight», «TDD forwarding» y el párrafo de exenciones.
- #3: CLAUDE.md, «Exception — dispatched Minor»; la spec `openspec/specs/headless-harness-execution/spec.md` decía lo mismo y queda alineada.
- #4: catalyst-user-manual, «Sources of a later change». #5: polish.md, sección 5, paso 1.
- #6: ajustado. La guía de tareas exigía la prueba por tamaño («non-trivial») y ahora por comportamiento.
- #7: la búsqueda encontró además frases antiguas en catalyst-backlog/SKILL.md, worker-system-prompt.md, close.ts y launch.ts (comentarios); corregidas. Un juez ciego repitió la búsqueda.
- #8: publish.mjs ejecutado al final; test:packager 617, test:backlog 1684, cli:test 5798, sin fallos.
- #9: sin cambios. `harness` no tiene processes.yaml; processes:validate correcto; br:check, 0 reglas afectadas.
- #10: pendiente. Se revisa tras fusionar la PR, porque la skill lee el diff de la PR fusionada.
- DoD 2: ningún fichero del diff está en un workspace con Prettier; los avisos de hr:lint-barrels son de ficheros que no se tocan.

## Registro de ejecución

- **Modo:** supervisada — la tarea lleva `mode:supervised` y toca `CLAUDE.md` y `.claude/`
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #16

Evidencia del criterio #10: actualizada https://github.com/aurorajs-ai/docs/pull/61 (referencia del harness, en y es).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T10:13:54Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
