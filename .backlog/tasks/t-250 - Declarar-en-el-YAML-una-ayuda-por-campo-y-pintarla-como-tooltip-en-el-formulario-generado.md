---
id: T-250
title: >-
  Declarar en el YAML una ayuda por campo y pintarla como tooltip en el
  formulario generado
status: Done
assignee: []
created_date: '2026-10-08 09:01'
updated_date: '2026-10-20 23:26'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-11
dependencies:
  - T-156
references:
  - T-156
  - packages/cli/src/templates/codegen/partials/form/field-label.eta
  - 'https://github.com/avvale/aurora-catalyst/pull/506'
  - 'https://github.com/avvale/aurora-json-schema/pull/14'
priority: medium
type: feature
ordinal: 120001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el YAML no puede declarar una ayuda para un campo. Un formulario con campos técnicos, como las fuentes de sap-pull-source (service, entitySet, expand, select), no explica qué es cada campo ni da un ejemplo. En T-156 los tooltips se escribieron a mano en el formulario generado, y la próxima regeneración obliga a conciliarlos en cada módulo.
Evidencia: ni el esquema del YAML ni las plantillas del generador tienen una propiedad de ayuda por campo (medido en T-156, 2026-10-08). Precedente manual: frontend/src/app/domains/admin/apps/sap-integration/sap-pull-source/.
Hecho cuando: un campo del YAML puede declarar una ayuda con texto y ejemplo, el formulario generado la muestra como un icono «i» con tooltip junto a la etiqueta, y un campo sin ayuda se genera igual que hoy.

Es un cambio del contrato del generador (Architectural Artifact Gate): la forma de la propiedad se decide en la sesión con el responsable.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/templates/codegen/partials/form/field-label.eta
- packages/cli/src/
- blueprint/sap-integration/sap-pull-source.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un campo del YAML puede declarar una ayuda con un texto y un ejemplo, y el esquema del YAML la valida
- [x] #2 El formulario generado muestra junto a la etiqueta un icono «i» con un tooltip de Spartan que contiene el texto y el ejemplo, traducibles por i18n
- [x] #3 Un campo sin ayuda declarada se genera exactamente igual que hoy
- [x] #4 Los tooltips escritos a mano en sap-pull-source pasan a declararse en su YAML y el formulario regenerado los conserva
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
## Registro de ejecución

- **Modo:** supervisada — cambio del contrato del generador (Architectural Artifact Gate), forma decidida con el responsable
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #506
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 23:08
---
Evidencia de los criterios (cambio OpenSpec `add-field-hint-tooltip`, rama `task/T-250`):

- **#1** `widget.hint: { text, example? }` en `PropertyWidget` (`packages/cli/src/generator/domain/model.ts`) y en `widgetDefinition` de `aurora-2.0.json` (avvale/aurora-json-schema#14). Ajv estricto: el esquema compila, el fixture positivo pasa y los dos negativos fallan en `required` y `additionalProperties`; el YAML de sap-pull-source con 20 ayudas valida.
- **#2** `partials/form/field-hint.eta` emite el icono `lucideInfo` con `[hlmTooltip]` y `role="button"` junto a la etiqueta (17 parciales con `field-label.eta` + `boolean-field.eta`). Claves `<Campo>Hint`, `<Campo>Example` y `Example`, escritas en en/es solo si faltan. Tests: `field-hint.test.ts`, `code-writer-translations.test.ts`. Navegador: 20 tooltips en es y en; axe sin violaciones en los iconos.
- **#3** Los goldens byte a byte (`excluded-api-ui-emission-baseline.test.ts`, `encrypted-field-form.test.ts`) pasan sin tocar ningún fixture; las importaciones de tooltip solo se emiten si un campo renderizado declara ayuda.
- **#4** 20 `widget.hint` en `blueprint/sap-integration/sap-pull-source.aurora.yaml`; el formulario regenerado es salida pura del generador (sin `.origin`, hash del lock igual) con 20 tooltips. Las claves compartidas `WatermarkHint`/`CreationWatermarkHint` pasan a una por campo, con la traducción al español copiada.

Puertas: conformidad con la spec 4/4; judgment-day con dos jueces APPROVED (2 hallazgos reales corregidos); `/code-review high` (2 aplicados, 6 descartados). Suite del CLI: 4873 tests pasan; packager 363/0.
---

created: 2026-10-20 23:26
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
