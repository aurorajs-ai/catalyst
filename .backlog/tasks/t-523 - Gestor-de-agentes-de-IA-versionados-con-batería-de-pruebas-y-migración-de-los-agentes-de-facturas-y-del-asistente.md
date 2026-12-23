---
id: T-523
title: >-
  Gestor de agentes de IA versionados con batería de pruebas, y migración de los
  agentes de facturas y del asistente
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-22T19:13:55Z'
updated_date: '2026-12-23T17:13:11Z'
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
  - https://github.com/aurorajs-ai/catalyst/pull/18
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
- [x] #1 Todos los requisitos de las specs de add-agent-manager están implementados, según el informe SPEC CONFORMITY en contexto limpio
- [x] #2 La versión 1.0 de cada agente envía al proveedor la misma petición que el código que sustituye
- [x] #3 Una persona edita, prueba con la batería y activa una versión desde Aurora sin deploy, y puede volver a la anterior
- [x] #4 La migración conserva los modelos configurados y convierte el tope global del asistente en el límite mensual de su agente
- [x] #5 La revisión de seguridad (/security-review) y la verificación final (judgment-day y /code-review high) no dejan hallazgos confirmados sin arreglar
- [x] #6 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #7 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #9 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #10 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Evidencia de los criterios (2026-12-23):
#1 Informe SPEC CONFORMITY en contexto limpio: 74 requisitos; los dos parciales quedan cerrados (tarea 11.3 de openspec/changes/add-agent-manager/tasks.md).
#2 Pruebas de equivalencia de los cuatro agentes contra la petición del código que sustituyen; solo puede cambiar la posición de "description" en el esquema.
#3 Recorrido en el navegador: editar, batería, activar y volver a la versión anterior (tarea 9.8).
#4 Scripts 0008 y 0009, con sus pruebas de extremo a extremo.
#5 /security-review sin hallazgos altos y borrado corregido (11.4); dos jueces, /code-review high y un juez de repaso: hallazgos confirmados corregidos (11.5).
#6 tools. Procesos: actualizados tools.improve-agent-version y tools.review-agent-corrections. Reglas: BR-TOOLS-ASSISTANT-USAGE-001 y BR-TOOLS-ASSISTANT-USAGE-POLICY-001 se sustituyen y entran las nuevas de tools/agent con /business-rules:promote al archivar.
#7 business-partner-portal. Procesos: sin cambios. Reglas: BR-BPP-SUPPLIER-DOCUMENT-026 se sustituye y BR-BPP-PURCHASE-INVOICE-HEADER-069, -080 y -090 se amplían con /business-rules:promote al archivar.
#9 Manual de tools: actualizados agent, assistant-conversation, assistant-usage y assistant-usage-policy (es y en), y el recorrido guiado de agent.
#10 Manual de business-partner-portal: sin cambios; el diff no toca sus pantallas.
#8 queda abierto: se cierra después de fusionar la PR.

PR #18 abierta. El criterio #8 (documentación técnica) queda pendiente hasta después de fusionar. Prettier pasa en el diff salvo backend/src/@bridges/providers/index.ts, que conserva su orden a propósito, y dos snapshots de Drizzle generados. Lectura real (tarea 11.1): tres facturas y una pregunta al asistente, siete ejecuciones completadas.

## Registro de ejecución

- **Modo:** supervisada — toca autorización, .claude/skills/ y package.json, y pide decisiones de una persona
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 6 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #18

Archivado y promoción de reglas en la PR #21. Reglas nuevas: BR-TOOLS-AGENT-001 a -008, BR-TOOLS-ASSISTANT-USAGE-014, BR-TOOLS-ASSISTANT-USAGE-POLICY-002 y BR-BPP-SUPPLIER-DOCUMENT-045. Ampliadas: BR-BPP-PURCHASE-INVOICE-HEADER-068, -069, -080 y -090.

Criterio 8: documentación técnica actualizada en la PR 65 del repositorio docs (concepto, guía y referencia de los agentes, en inglés y español).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T16:13:48Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
