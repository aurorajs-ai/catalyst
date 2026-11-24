---
id: T-274
title: Crear el diccionario de campos de extracción con un contexto por campo
status: Done
assignee: []
created_date: '2026-10-15 10:59'
updated_date: '2026-10-16 10:34'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
documentation:
  - >-
    .backlog/docs/doc-12 -
    PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md
priority: high
type: feature
ordinal: 143001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el modelo del paso 2 necesita saber qué es cada campo y dónde suele estar. Hoy solo recibe el nombre técnico de un campo personalizado, sin ningún contexto.
Evidencia: la extracción envía solo la `key` de las definiciones de campos personalizados (supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts, readExtraFieldNames); la definición no tiene una columna de contexto. PRD doc-12, decisión 5.
Hecho cuando: el portal tiene un diccionario gestionable con los campos fijos de cabecera y línea y los campos personalizados, cada uno con un texto de contexto, y un campo personalizado nuevo aparece en él con el texto vacío.

Artefactos nuevos permitidos: el módulo del diccionario en business-partner-portal, generado desde su YAML en blueprint/business-partner-portal/ (backend y frontend).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- blueprint/business-partner-portal/
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe un diccionario de campos de extracción en el portal, declarado en YAML, con ámbito (cabecera o línea), código del campo, origen (fijo o personalizado) y texto de contexto
- [x] #2 Los campos fijos de cabecera y línea del resultado normalizado están sembrados en el diccionario con el contexto vacío
- [x] #3 Un campo personalizado activo de cabecera o de línea aparece en el diccionario con el contexto vacío, sin intervención manual, con tests
- [x] #4 Un administrador edita el contexto de un campo desde el panel
- [x] #5 Un servicio del portal devuelve el contexto de un conjunto de campos, para que el paso 2 lo añada al prompt, con tests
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
Evidencia de los criterios de aceptación (rama task/T-274, cambio OpenSpec add-extraction-field-dictionary):
- CA1: blueprint/business-partner-portal/extraction-field.aurora.yaml declara scope (HEADER|LINE), code, origin (FIXED|CUSTOM) y context; índice único (scope, origin, code).
- CA2: fixed-seed.data.ts + fixed.seeder.ts siembran 16 campos de cabecera y 4 de línea con contexto vacío; medido en la BD de desarrollo (16 HEADER + 4 LINE FIXED).
- CA3: custom-reconciler.service.ts + custom-field-changed.listener.ts (arranque y eventos tools.customFieldDefinition.* / tools.customFieldGroup.*); tests: custom-reconciler.service.spec.ts (12) y custom-field-changed.listener.spec.ts (7, EventEmitterModule real).
- CA4: comprobado en el navegador: menú Portal de Partners → Diccionario de extracción, el diálogo solo edita el contexto y el valor se conserva al recargar; la API solo expone updateById con id y context.
- CA5: context.service.ts main(scope, origin, codes); test context.service.spec.ts (5).
Verificación: 98 ficheros / 1421 tests del BC en verde, app.e2e verde, builds de back y front, db:check y br:validate limpios, conformidad con la especificación, /security-review y judgment-day (dos jueces) aprobados.

## Registro de ejecución

- **Modo:** supervisada — tier:complex con mode:supervised; SDD interactivo con el propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #457
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-16 10:34
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
