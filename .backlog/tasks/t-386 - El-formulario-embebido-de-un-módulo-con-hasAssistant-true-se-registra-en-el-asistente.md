---
id: T-386
title: >-
  El formulario embebido de un módulo con hasAssistant: true se registra en el
  asistente
status: In Progress
assignee: []
created_date: '2026-11-11T10:01:00Z'
updated_date: '2026-11-11T11:05:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:tools
milestone: m-30
dependencies:
  - T-371
priority: low
type: feature
ordinal: 258001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: con hasAssistant: true solo el formulario normal (*-form.component.ts) se registra en AssistedFormService. El formulario embebido (*-form-embed.component.ts, módulos con embedSupport: true dentro del detalle del padre) ignora la declaración: el asistente no ve su foto, no explica sus campos y no escribe en él. Rompe la regla de oro 1 (el YAML declara). El prefill de acciones guiadas no se ve afectado: el ejecutor nunca abre un formulario embebido.

Evidencia: /code-review high de T-371 (2026-11-11); el bloque de registro existe solo en __module_name__-form.component.ts.eta (~809), no en __module_name__-form-embed.component.ts.eta. Hoy ningún module.yaml declara hasAssistant: true.

Hecho cuando: el formulario embebido de un módulo con hasAssistant: true se registra igual que el formulario normal.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta
- packages/cli/test/codegen/frontend/assisted-form-registration.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con hasAssistant: true, el formulario embebido generado se registra en AssistedFormService con los mismos descriptores que el formulario normal, enmascarados incluidos
- [ ] #2 Sin hasAssistant: true, el formulario embebido se genera igual byte a byte que hoy
- [ ] #3 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
