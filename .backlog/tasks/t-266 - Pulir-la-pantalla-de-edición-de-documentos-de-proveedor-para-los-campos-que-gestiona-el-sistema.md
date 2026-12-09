---
id: T-266
title: Agrupar por pestañas el detalle de business-partner como en legal-entity
status: Done
assignee: []
created_date: 2026-10-13 12:49
updated_date: '2026-11-18T11:55:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
references:
  - blueprint/business-partner-portal/legal-entity.module.yaml
priority: low
type: enhancement
ordinal: 136001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la pantalla de detalle de business-partner muestra todos los campos en un único formulario y, solo al editar, apila debajo las secciones Contactos, Campos de extracción del partner y Direcciones. La pantalla de legal-entity ya agrupa sus campos por pestañas (tab/group en blueprint/business-partner-portal/legal-entity.module.yaml). business-partner.module.yaml no declara ningún tab.

Objetivo: dejar el detalle de business-partner con la misma composición que legal-entity, con cuatro pestañas en este orden:
1. Detalle del partner (campos propios del partner)
2. Direcciones (addresses)
3. Contactos (contacts)
4. Campos de extracción (extractionFields)

De paso, acortar la traducción española "Campos de extracción del partner" a "Campos de extracción" (título de la sección/pestaña y entrada de navegación).

Enfoque: la composición se declara en el YAML (widget.tab, widget.group, detailSort), como en legal-entity, y se regenera con catalyst generate; el código propio solo donde el YAML no llegue. El manual de usuario (blueprint/business-partner-portal/manual/es/business-partner.md y extraction-template-field.md) describe hoy las secciones apiladas y el texto largo: se actualiza a las pestañas y al texto corto.

Test command: cd frontend && npx ng test --include='src/app/domains/admin/apps/business-partner-portal/**/*.spec.ts' --watch=false

Files to touch:
- blueprint/business-partner-portal/business-partner.module.yaml
- frontend/src/app/domains/admin/apps/business-partner-portal/business-partner/ (regenerado)
- packages/cli/src/templates/frontend/packages/business-partner-portal/public/i18n/business-partner-portal/es.json
- packages/cli/src/templates/frontend/navigation-i18n/business-partner-portal/es.json
- blueprint/business-partner-portal/manual/es/business-partner.md
- blueprint/business-partner-portal/manual/es/extraction-template-field.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El detalle de business-partner muestra cuatro pestañas en este orden: Detalle del partner, Direcciones, Contactos, Campos de extracción
- [x] #2 La pestaña Detalle del partner contiene los campos propios del partner; las otras tres contienen su tabla de relación (addresses, contacts, extractionFields)
- [x] #3 La composición está declarada en business-partner.module.yaml con widget.tab, igual que legal-entity, y sobrevive a un catalyst generate
- [x] #4 La traducción española "Campos de extracción del partner" pasa a "Campos de extracción" en el título de la sección y en la navegación
- [x] #5 El manual de usuario en español describe las pestañas y usa el texto corto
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
## Evidencia de los criterios (commit bbc417953, rama task/T-266)

- #1 Pestañas en orden Detalle del partner, Direcciones, Contactos, Campos de extracción: business-partner-form.component.ts:93-125 (triggers detail, addresses, contacts, extractionFields).
- #2 La pestaña detail contiene todos los campos propios y el grupo del tenant (BR-BPP-001): business-partner-form.component.ts:132-421; las relaciones se proyectan en sus pestañas: business-partner-detail.component.ts:91-146.
- #3 Declarado en business-partner.module.yaml con widget.tab y detailSort (campos 1-9, addresses 10, contacts 11, extractionFields 12) y regenerado con catalyst generate front; customizaciones AI conservadas.
- #4 "Campos de extracción": frontend/public/i18n/business-partner-portal/es.json:675 y frontend/public/i18n/navigation/es.json:173, más sus espejos del packager.
- #5 Manual: blueprint/business-partner-portal/manual/es/business-partner.md:34,46,83,96 y extraction-template-field.md:23 (también el manual en inglés, cuya frase de secciones bajo el formulario quedaba falsa).

Verificación: ng test de business-partner-portal (35 ficheros, 464 tests) en verde; tsc y ngc sin errores; Prettier conforme; tests del packager 26/26; judgment-day (1 juez) APROBADO con conformidad 5/5; /code-review medium: 1 hallazgo verificado (espejo del packager sin regenerar) corregido con scripts/packager/publish.mjs, el resto refutado (pedido explícito, código generado o sin incidente).

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised y tarea reformulada por el responsable en sesión
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: corrección de triaje
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #743
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-18T11:55:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
