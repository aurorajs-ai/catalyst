---
id: T-182
title: Mostrar el nombre traducido de una entidad i18n a través de una relación
status: In Progress
assignee: []
created_date: '2026-09-22 21:11'
updated_date: '2026-09-22 21:11'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:framework'
dependencies: []
references:
  - T-180
  - T-129
priority: medium
type: feature
ordinal: 58001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una entidad con i18nStrategy table (hoy common/country) guarda sus campos traducidos en una tabla compañera. Cuando otro módulo la carga como relación, el nombre llega null: nadie pide la fila de traducción filtrada por idioma ni la aplana sobre la subrelación. Los listados de áreas administrativas y de sociedades muestran por eso el código ISO en lugar del nombre del país.
Evidencia: backend/test/acceptance/common/administrative-area-level-1-country-relation.e2e-spec.ts (name null a través de la relación, con traducción existente). coreAddI18nConstraintService.add solo escribe en la raíz (packages/core-back/src/infrastructure/i18n/core-add-i18n-constraint.service.ts:89-95). Las plantillas del CLI ya emiten add y el aplanado para la raíz; no para una relación. Incidentes: T-180 y T-129.
Hecho cuando: un módulo con una relación hacia una entidad i18n table muestra el campo traducido en el idioma de Content-Language, generado por el CLI a partir del YAML de destino. Buscar y ordenar por el campo traducido quedan fuera (alcance B); la primera tarea del cambio mide si la búsqueda por nombre en el listado propio de países falla hoy.

Test command: pnpm cli:test

Files to touch:
- openspec/changes/
- packages/core-back/src/infrastructure/i18n/
- packages/cli/src/templates/codegen/backend/
- packages/cli/src/generator/
- packages/cli/test/
- backend/src/@app/common/
- backend/src/@api/common/
- backend/src/@app/business-partner-portal/legal-entity/
- backend/src/@api/business-partner-portal/legal-entity/
- backend/test/acceptance/common/
- frontend/src/app/domains/admin/apps/common/
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un e2e con dos idiomas cargados muestra el nombre del país a través de una relación en el idioma de Content-Language, y en APP_FALLBACK_LANG sin cabecera
- [ ] #2 El CLI emite la petición anidada y el aplanado en los handlers de lectura de un módulo cuya relación apunta a una entidad con i18nStrategy table, a partir del YAML de destino y sin nada nuevo en el YAML consumidor
- [ ] #3 Los resolvers de lectura de ese módulo reciben Content-Language
- [ ] #4 Los listados de áreas administrativas y de legal-entity vuelven a mostrar el nombre del país en lugar del código ISO
- [ ] #5 Está medido y registrado si buscar un país por nombre en su propio listado falla hoy
- [ ] #6 judgment-day con dos jueces y /code-review high en contexto fresco, hallazgos confirmados corregidos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
