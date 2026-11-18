---
id: T-266
title: Agrupar por pestañas el detalle de business-partner como en legal-entity
status: In Progress
assignee: []
created_date: 2026-10-13 12:49
updated_date: '2026-11-18T10:22:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
references:
  - cliter/business-partner-portal/legal-entity.module.yaml
priority: low
type: enhancement
ordinal: 136001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la pantalla de detalle de business-partner muestra todos los campos en un único formulario y, solo al editar, apila debajo las secciones Contactos, Campos de extracción del partner y Direcciones. La pantalla de legal-entity ya agrupa sus campos por pestañas (tab/group en cliter/business-partner-portal/legal-entity.module.yaml). business-partner.module.yaml no declara ningún tab.

Objetivo: dejar el detalle de business-partner con la misma composición que legal-entity, con cuatro pestañas en este orden:
1. Detalle del partner (campos propios del partner)
2. Direcciones (addresses)
3. Contactos (contacts)
4. Campos de extracción (extractionFields)

De paso, acortar la traducción española "Campos de extracción del partner" a "Campos de extracción" (título de la sección/pestaña y entrada de navegación).

Enfoque: la composición se declara en el YAML (widget.tab, widget.group, detailSort), como en legal-entity, y se regenera con catalyst generate; el código propio solo donde el YAML no llegue. El manual de usuario (cliter/business-partner-portal/manual/es/business-partner.md y extraction-template-field.md) describe hoy las secciones apiladas y el texto largo: se actualiza a las pestañas y al texto corto.

Test command: cd frontend && npx ng test --include='src/app/domains/admin/apps/business-partner-portal/business-partner/**' --watch=false

Files to touch:
- cliter/business-partner-portal/business-partner.module.yaml
- frontend/src/app/domains/admin/apps/business-partner-portal/business-partner/ (regenerado)
- packages/cli/src/templates/frontend/packages/business-partner-portal/public/i18n/business-partner-portal/es.json
- packages/cli/src/templates/frontend/navigation-i18n/business-partner-portal/es.json
- cliter/business-partner-portal/manual/es/business-partner.md
- cliter/business-partner-portal/manual/es/extraction-template-field.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El detalle de business-partner muestra cuatro pestañas en este orden: Detalle del partner, Direcciones, Contactos, Campos de extracción
- [ ] #2 La pestaña Detalle del partner contiene los campos propios del partner; las otras tres contienen su tabla de relación (addresses, contacts, extractionFields)
- [ ] #3 La composición está declarada en business-partner.module.yaml con widget.tab, igual que legal-entity, y sobrevive a un catalyst generate
- [ ] #4 La traducción española "Campos de extracción del partner" pasa a "Campos de extracción" en el título de la sección y en la navegación
- [ ] #5 El manual de usuario en español describe las pestañas y usa el texto corto
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
