---
id: T-106
title: Importar el campo password en la plantilla embed del formulario
status: Done
assignee: []
created_date: '2026-09-16 10:37'
updated_date: '2026-09-17 17:45'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
  - 'mode:headless'
milestone: m-11
dependencies:
  - T-110
references:
  - T-102
priority: medium
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un formulario embed con una propiedad `password` genera un componente Angular que no compila. La plantilla embed no importa lo que la partial emite ni declara el miembro que enlaza.

Evidencia: `partials/fields/password-field.eta` emite `<aurora-password-input>` y `<au-hlm-password-strength [rules]="passwordRules">`, y `form-body.eta` la despacha igual para las dos variantes. La plantilla normal tiene las tres piezas: `hasPasswordField` (línea 174), los dos imports en `auroraImports` y en `componentImports` (líneas 235-236 y 321-322) y el miembro `passwordRules` (líneas 510-511). En la plantilla embed la palabra `password` aparece una sola vez, en la línea 189, dentro de la lista de tipos de `hasInputField`. Defecto anterior a T-102, confirmado durante su revisión sin tocarlo.

Hecho cuando: un formulario embed con un campo `password` declara los mismos imports y el mismo miembro que la variante normal, y un test del generador lo impide en el futuro.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta
- packages/cli/test/codegen/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un formulario embed con una propiedad password declara AuroraPasswordInput y HlmPasswordStrength en sus imports
- [x] #2 Ese mismo formulario embed declara el miembro passwordRules que la partial enlaza
- [x] #3 Un test del generador en packages/cli/test/codegen/frontend falla si cualquiera de las tres piezas vuelve a faltar
- [x] #4 La variante normal del formulario no cambia su salida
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
TDD aplicado. Nuevo test packages/cli/test/codegen/frontend/password-field-embed-widget.test.ts, con fixture credential-embed.aurora.yaml de nombre iam. Paso rojo confirmado: 3 fallos antes del arreglo, sobre AC1 y AC2. Arreglo en el eta de la plantilla embed, __module_name__-form-embed.component.ts.eta: se anade hasPasswordField, se empujan AuroraPasswordInput y HlmPasswordStrength en auroraImports y en componentImports, se anade el miembro passwordRules, y se retira password de la lista de hasInputField para igualar la plantilla normal, ya que ese campo nunca usa hlmInput. Paso verde confirmado: 5 tests pasando con pnpm cli:test menos grep T-106. AC4: la plantilla normal queda intacta, verificado con un assert propio y con la suite completa. Suite completa pnpm cli:test: 2912 tests en verde, pnpm lint sin errores nuevos, solo los avisos preexistentes.

Puerta de calidad Medium via directa: judgment-day con un solo juez ciego, cero hallazgos, las cuatro conformidades presentes con evidencia archivo y linea. code-review medium: sin hallazgos, diff minimo espejo de la plantilla normal. Sin superficie de seguridad tocada, no aplica security-review. Ficheros: eta de form-embed, test nuevo password-field-embed-widget.test.ts, fixture credential-embed.aurora.yaml.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-106/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-17 17:23
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/245
---

created: 2026-09-17 17:45
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
