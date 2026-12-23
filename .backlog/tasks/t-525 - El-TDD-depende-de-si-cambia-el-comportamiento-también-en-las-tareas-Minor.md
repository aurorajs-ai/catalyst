---
id: T-525
title: El TDD depende de si cambia el comportamiento, también en las tareas Minor
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-23T08:51:30Z'
updated_date: '2026-12-23T08:53:33Z'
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
- [ ] #1 «Quality Gates by Task Weight» y «TDD forwarding» de CLAUDE.md exigen TDD cuando cambia el comportamiento de código escrito a mano, en cualquier tier; al corregir un error, la prueba que lo reproduce se escribe y se ve fallar antes
- [ ] #2 CLAUDE.md mantiene la exención del código generado y dice que un arreglo Minor que no se puede probar de forma razonable lo declara en la PR con el motivo, sin una prueba vacía
- [ ] #3 «Exception — dispatched Minor» deja de presentar el TDD como excepción y conserva solo la revisión
- [ ] #4 catalyst-user-manual ya no afirma que una Minor no cambia el comportamiento
- [ ] #5 polish.md pide la prueba que falla antes de aplicar un arreglo que corrige un comportamiento; los ajustes visuales siguen igual
- [ ] #6 openspec/config.yaml revisado: sin cambios | ajustado si contradice la regla nueva
- [ ] #7 Una búsqueda de «Minor» y «TDD» en CLAUDE.md, .claude/, openspec/config.yaml y scripts/backlog/ no encuentra ningún texto que contradiga la regla
- [ ] #8 Espejo del packager regenerado con scripts/packager/publish.mjs
- [ ] #9 Procesos y reglas de negocio de harness revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #10 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
