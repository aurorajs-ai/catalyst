---
id: T-523
title: >-
  Gestor de agentes de IA versionados con batería de pruebas, y migración de los
  agentes de facturas y del asistente
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-22T19:13:55Z'
updated_date: '2026-12-22T22:43:33Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
  - bc:business-partner-portal
milestone: m-37
dependencies:
  - T-472
references:
  - https://github.com/aurorajs-ai/catalyst/pull/11
documentation:
  - openspec/changes/add-agent-manager/proposal.md
  - openspec/changes/add-agent-manager/design.md
priority: medium
type: feature
ordinal: 395001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cambiar el prompt o el modelo de un agente de IA exige un deploy, no hay vuelta atrás por agente y no se puede medir si una versión nueva es mejor que la activa.

Evidencia: exploración y propuesta aprobadas en T-472 (PR #11). El diseño, las specs y las tareas están en `openspec/changes/add-agent-manager/`.

Hecho cuando: los cuatro primeros agentes (`invoice-step-one`, `invoice-fields`, `invoice-review` y `assistant`) se ejecutan con el gestor, y una persona puede mejorar, probar y activar una versión desde Aurora sin deploy.

Se trabaja con /openspec-apply-change, después de fusionar la PR #11. Va supervisada: toca `package.json` del backend, `.claude/skills/` y la autorización, y pide decisiones y revisión visual de una persona.

Test command: pnpm --filter aurora-back test src/@app/tools/

Files to touch:
- blueprint/tools/
- blueprint/business-partner-portal/
- blueprint/packages/tools.yaml
- blueprint/harness-rules/types-acl.md
- backend/package.json
- backend/src/@app/tools/
- backend/src/@api/tools/
- backend/src/@bridges/tools/
- backend/src/@config/
- backend/src/@app/business-partner-portal/
- backend/src/database/
- backend/test/
- frontend/src/app/domains/admin/apps/tools/
- frontend/public/i18n/
- packages/cli/
- scripts/packager/
- .claude/skills/
- backend/.claude/skills/catalyst-tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Todos los requisitos de las specs de add-agent-manager están implementados, según el informe SPEC CONFORMITY en contexto limpio
- [ ] #2 La versión 1.0 de cada agente envía al proveedor la misma petición que el código que sustituye
- [ ] #3 Una persona edita, prueba con la batería y activa una versión desde Aurora sin deploy, y puede volver a la anterior
- [ ] #4 La migración conserva los modelos configurados y convierte el tope global del asistente en el límite mensual de su agente
- [ ] #5 La revisión de seguridad (/security-review) y la verificación final (judgment-day y /code-review high) no dejan hallazgos confirmados sin arreglar
- [ ] #6 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #7 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #9 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #10 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
