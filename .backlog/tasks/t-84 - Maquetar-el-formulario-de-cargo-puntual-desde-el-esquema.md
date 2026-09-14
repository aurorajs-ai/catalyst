---
id: T-84
title: Maquetar el formulario de cargo puntual desde el esquema
status: In Progress
assignee: []
created_date: '2026-09-14 11:37'
updated_date: '2026-09-14 12:03'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-5
dependencies: []
references:
  - T-80
  - T-74
  - T-73
  - T-51
  - T-39
  - 'http://localhost:4200/biller/charge'
priority: medium
type: enhancement
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Maquetar el formulario de cargo puntual con la skill `catalyst-form-composer-auditor` (frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md), declarando el resultado en el esquema y regenerando. Misma serie que T-39, T-51, T-73, T-74 y T-80: el maquetado vive en el YAML, nunca en una edición a mano del componente generado.

Problema: `cliter/biller/charge.aurora.yaml` no declara `widget.group`, `widget.span` ni `widget.detailSort` en ninguna propiedad. Los cinco campos del dialog salen planos, con los anchos del fallback, y la primera fila queda corta. Pantalla: http://localhost:4200/biller/charge (alta y edición en dialog).

Evidencia (medida el 2026-09-14 en `frontend/src/app/domains/admin/apps/biller/charge/features/charge-form.component.ts`, clases `md:col-span-*`): customerId 4, deviceId 4, concept 12, amount 4, chargedAt 8. Las filas resuelven a 8, 12 y 12: la primera deja cuatro columnas vacías, y `chargedAt` llega a 8 solo porque `applyAutoExpand` lo ensancha. `billedAt` es `readonly` y no aparece en el formulario; debe seguir fuera. Verifica estas cifras antes de cambiar nada.

Contexto de dominio: un cargo es un importe manual que un operador emite contra un cliente y, opcionalmente, uno de sus dispositivos. `chargedAt` decide qué periodo lo factura. El agrupado debe separar a quién se cobra (cliente, dispositivo) de qué se cobra (concepto, importe, fecha). El módulo sigue en `detailMode: dialog`.

Reglas de maquetado (filas que cierran en 12, `detailSort` global y contiguo por grupo, títulos de grupo sin colisión con etiquetas de campo) y mecánica de regeneración (`pnpm cli:build`, luego `node packages/cli/bin/run.js generate front module --name=biller/charge --force`, revisar `git status` de `biller-icons.providers.ts`/`biller.navigation.ts` y `catalyst origin list`): las mismas que describe T-80.

Hecho cuando: el formulario de cargo abre agrupado y sin filas cortas, y todo el maquetado está declarado en el esquema.

Test command: pnpm --filter aurora-front test

Files to touch:
- cliter/biller/charge.aurora.yaml
- frontend/src/app/domains/admin/apps/biller/charge/
- frontend/public/i18n/biller/es.json
- frontend/public/i18n/biller/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 charge.aurora.yaml declara widget.group, detailSort y span en cada campo visible del formulario, y ninguna propiedad de maquetado queda escrita a mano en el componente
- [ ] #2 Cada fila del formulario regenerado cierra en 12 exactos: applyAutoExpand no ensancha ningún campo respecto a lo declarado (hoy la primera fila resuelve a 8)
- [ ] #3 Cliente y dispositivo forman un grupo titulado distinto del de concepto, importe y fecha del cargo
- [ ] #4 billedAt sigue fuera del formulario de alta y edición
- [ ] #5 Los títulos de grupo están traducidos en frontend/public/i18n/biller/es.json y en.json, y ninguno colisiona con la etiqueta de un campo del módulo
- [ ] #6 Una regeneración limpia reproduce el maquetado byte a byte: no queda ninguna edición a mano en charge-form.component.ts
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1) Leer skill catalyst-form-composer-auditor y un ejemplo previo de la serie (T-80/T-73) para el patrón de widget.group/span/detailSort. 2) Declarar el maquetado en cliter/biller/charge.aurora.yaml: grupo cliente+dispositivo, grupo concepto+importe+fecha, filas a 12. 3) pnpm cli:build + generate front module biller/charge --force. 4) Revisar git status (icons/navigation providers) y catalyst origin list. 5) Traducir títulos de grupo en i18n es/en sin colisión. 6) Test pnpm --filter aurora-front test. 7) Code-review con checklist de conformidad (path:direct, Medium) en contexto fresco. 8) Marcar los 6 AC con evidencia.
<!-- SECTION:PLAN:END -->
