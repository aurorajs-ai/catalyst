---
id: T-325
title: Manual de usuario dentro de la aplicación y su mecanismo de redacción (fase 1)
status: In Progress
assignee: []
created_date: '2026-10-28T21:50:00Z'
updated_date: '2026-10-29T07:44:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies: []
documentation:
  - openspec/changes/add-in-app-user-manual/proposal.md
  - openspec/changes/add-in-app-user-manual/design.md
priority: medium
type: feature
ordinal: 197001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El manual del usuario final viaja hoy como PDF, se desfasa de la versión instalada y no está donde trabaja el usuario. Esta fase entrega el manual en Markdown por pantalla e idioma, compilado en el build, servido por el backend filtrado por permiso y leído en /manual y en un panel de ayuda por pantalla; el sidecar del paquete; y el mecanismo de redacción (script de dossier, skill catalyst-user-manual y comandos /manual:*).

Cambio OpenSpec: openspec/changes/add-in-app-user-manual (grupos 1 a 6 de tasks.md).

Test command: pnpm test:manual

Files to touch:
- scripts/manual/
- backend/src/@aurora/modules/manual/
- backend/test/acceptance/manual/
- frontend/src/@aurora/modules/manual/
- packages/cli/src/templates/codegen/partials/
- packages/cli/src/generator/handlers/add-package.handler.ts
- scripts/packager/
- .github/workflows/cli-template-drift-check.yml
- .claude/skills/catalyst-user-manual/
- .claude/commands/manual/
- .claude/skills/REGISTRY.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La compilación genera manual.<lang>.json y manual-index.<lang>.json saneados, con ids estables, sin versionar
- [ ] #2 El backend sirve índice y capítulo filtrados por permiso; sin token responde 401
- [ ] #3 /manual y el panel de ayuda muestran el capítulo de la pantalla actual; un capítulo prohibido no se ve
- [ ] #4 Los vídeos se reproducen en línea, mudos y en bucle, y no arrancan solos con movimiento reducido
- [ ] #5 La cabecera generada muestra la acción de ayuda solo si existe capítulo
- [ ] #6 catalyst add copia el manual del paquete con la semántica de --force de las reglas
- [ ] #7 El dossier por BC y rango de versiones es determinista y llega a los PRD por el campo documentation de las tareas
- [ ] #8 La skill y los comandos /manual:* existen y REGISTRY.md está regenerado
- [ ] #9 Piloto /manual:write tools revisado con el dueño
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
created: 2026-10-29T07:44:00Z

---

T-329 corrige el comportamiento de los valores SECRET de key-value. Cuando T-329 llegue a main, la sección «Guardar un valor secreto» de cliter/tools/manual/es/key-value.md debe describir este comportamiento:
- La API nunca devuelve el valor de una clave SECRET. Al editarla, el campo Valor aparece vacío, con un aviso.
- Guardar con el campo Valor vacío conserva el secreto actual.
- Para cambiar el tipo de SECRET a otro tipo, o de otro tipo a SECRET, hay que escribir un valor nuevo en la misma petición. Sin valor, el formulario no deja guardar y la API rechaza la petición.
- No hay forma de vaciar un secreto: para cambiarlo, se escribe un valor nuevo.
El capítulo solo existe en el worktree de T-325, por eso T-329 no lo edita.

---
<!-- COMMENTS:END -->
