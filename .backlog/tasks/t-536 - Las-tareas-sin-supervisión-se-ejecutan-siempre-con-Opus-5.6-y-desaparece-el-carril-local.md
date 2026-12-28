---
id: T-536
title: >-
  Las tareas sin supervisión se ejecutan siempre con Opus 5.6 y desaparece el
  carril local
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-28T00:28:15Z'
updated_date: '2026-12-28T11:14:00Z'
field_updated_at:
  status: '2026-12-28T11:14:00.966Z'
  assignee: '2026-12-28T11:09:05.460Z'
  content: '2026-12-28T11:14:00.966Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies:
  - T-533
priority: medium
type: enhancement
ordinal: 408001
workflow_history:
  - at: '2026-12-28T11:09:05Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T11:14:00Z'
    from: In Progress
    status: To Do
  - at: '2026-12-28T11:14:00Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el despachador reparte las tareas entre un modelo local (Qwen en LM Studio), Sonnet y Opus. El carril local solo admite tareas `tier:minor`, depende de un servidor encendido a mano y casi no se usa.
Evidencia: T-292 y T-335 se bloquearon con el modelo sin cargar; T-294 existe porque el carril se quedaba sin contexto (`.backlog/.dispatch/T-292/intento-2`). De unas 540 tareas del historial, 14 llevan `lane:local`; ninguna está abierta.
Hecho cuando: toda tarea lanzada sin supervisión usa `claude-opus-5-6`, sea `path:direct` o `path:sdd`, y no queda rastro del carril local ni de la etiqueta `lane:`.

Decidido por el propietario (2026-12-28): retirar el carril local en lugar de cambiarle el modelo, y usar Opus 5.6 también donde hoy va Sonnet, aunque gaste más cuota. Se fija el nombre exacto del modelo, no el alias `opus`, para que no cambie solo.
Decidido por el propietario (2026-12-28), al empezar: Opus 5.6 es el worker principal; los subagentes que no declaran modelo usan Sonnet; se miden las 10 primeras tareas `path:direct` en una tarea propia.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- .claude/skills/catalyst-backlog/
- .claude/commands/polish.md
- .backlog/config.yml
- CLAUDE.md
- openspec/changes/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una tarea path:direct y una path:sdd se lanzan con el modelo claude-opus-5-6, declarado en un solo sitio de la configuración
- [ ] #2 No quedan el carril local, su configuración, la comprobación de LM Studio ni las guardas que solo servían para él
- [ ] #3 La etiqueta lane: deja de ser obligatoria y de ofrecerse; una tarea antigua que aún la lleve se lanza igual, también con lane:local
- [ ] #4 Decidido y escrito en el diseño qué revisión recibe una tarea tier:minor sin supervisión, porque el revisor automático del cierre solo existía en el carril local
- [ ] #5 Las protecciones del carril frontier siguen iguales: rutas prohibidas, rutas de seguridad y permisos del worker, con sus pruebas en verde
- [ ] #6 Un worker real lanzado en un tablero de prueba usa Opus 5.6, comprobado en su registro
- [ ] #7 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #9 Un subagente sin modelo declarado se ejecuta con Sonnet, y uno que lo declara conserva el suyo; lo que no sigue esa regla queda escrito en las instrucciones del worker
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-28T11:14:00Z

---

El alcance cambió antes de escribir código, por decisión del propietario: el modelo por defecto de los subagentes entra en esta tarea (criterio 9). El diseño está en openspec/changes/run-dispatched-work-on-opus.

---
<!-- COMMENTS:END -->
