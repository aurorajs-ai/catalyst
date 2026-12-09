---
id: T-386
title: >-
  El formulario embebido de un módulo con hasAssistant: true se registra en el
  asistente
status: Done
assignee: []
created_date: '2026-11-11T10:01:00Z'
updated_date: '2026-11-11T11:44:00Z'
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
- [x] #1 Con hasAssistant: true, el formulario embebido generado se registra en AssistedFormService con los mismos descriptores que el formulario normal, enmascarados incluidos
- [x] #2 Sin hasAssistant: true, el formulario embebido se genera igual byte a byte que hoy
- [x] #3 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Evidencia (2026-11-11):
- AC1: __module_name__-form-embed.component.ts.eta:255-277 (descriptores) y :704-728 (constructor con register); test 'declares the same descriptors as the normal form, masked ones included' compara con el formulario normal. Prueba de mutación: incluir la FK del padre hace fallar 2 tests.
- AC2: todo va tras hasAssistant; baseline byte a byte credential-embed-form-baseline.txt (encrypted-field-form.test.ts:226) en verde; tests sin flag (sin flag, false, hijo de módulo con flag) sin referencia al registro.
- AC3: procesos de tools sin cambios (processes:validate y manual:compile OK; el diff no cambia pantallas ni orden). Reglas: br:check 0 impactadas; actualizada la evidencia de BR-TOOLS-ASSISTANT-USAGE-005 (Implementa + Tests), enunciado intacto; br:validate OK.
- pnpm cli:test: 5155 passing; lint del CLI sin errores.
- Juez ciego (judgment-day, 1 juez) + /code-review medium: hallazgo verificado y corregido (test de exclusión de la FK era tautológico). Registro de un solo hueco en AssistedFormService: sin incidente, sin acción.

PR: https://github.com/avvale/aurora-catalyst/pull/687

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #687
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-11T11:44:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
